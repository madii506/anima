// Her mind: one open model file, fetched from Hugging Face, checked byte for byte against its SHA-256, then run by
// llama.cpp compiled to WebAssembly (wllama) inside this browser tab. Nothing she thinks is sent anywhere.
import { Wllama } from '../vendor/wllama/index.js';
import { sha256 } from '../vendor/sha256.js';

const C = window.ANIMA_CONFIG, S = window.ANIMA_SOUL;
const url = C.mindUrl || `https://huggingface.co/${C.model.repo}/resolve/${C.model.rev}/${C.model.file}`;
const CACHE = 'anima-mind-v1';
const hex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');

export const mind = {
  state: 'asleep',         // asleep | fetching | checking | loading | awake | failed
  url, wl: null, info: null, verified: null, fromCache: false, loadMs: 0, error: null,
  busy: false,
};

// stream the file, hashing as the bytes arrive. Returns a Blob only if the fingerprint matches.
async function fetchVerified(onProgress, signal) {
  const h = sha256.create();
  let blob = null;
  try {
    if ('caches' in window) {
      const c = await caches.open(CACHE), hit = await c.match(url);
      if (hit) { blob = await hit.blob(); mind.fromCache = true; }
    }
  } catch (e) { blob = null; }
  if (blob) {
    // already here from an earlier visit: check it again anyway, a cache can be edited
    mind.state = 'checking';
    const r = blob.stream().getReader(); let done = 0;
    for (;;) { const { value, done: end } = await r.read(); if (end) break; h.update(value); done += value.length; onProgress({ phase: 'checking', loaded: done, total: blob.size }); }
  } else {
    mind.state = 'fetching';
    const res = await fetch(url, { signal, cache: 'no-store' });
    if (!res.ok || !res.body) throw new Error('Hugging Face answered ' + res.status);
    const total = +res.headers.get('content-length') || C.model.bytes;
    const r = res.body.getReader(), parts = []; let done = 0; const t0 = performance.now();
    for (;;) {
      const { value, done: end } = await r.read(); if (end) break;
      h.update(value); parts.push(value); done += value.length;
      onProgress({ phase: 'fetching', loaded: done, total, rate: done / Math.max(.001, (performance.now() - t0) / 1000) });
    }
    blob = new Blob(parts, { type: 'application/octet-stream' });
  }
  const got = hex(h.digest());
  mind.verified = { expected: C.model.sha256, got, bytes: blob.size, ok: got === C.model.sha256 && blob.size === C.model.bytes };
  onProgress({ phase: 'verified', ...mind.verified });
  if (!mind.verified.ok) {
    try { const c = await caches.open(CACHE); await c.delete(url); } catch (e) { }
    throw new Error('Fingerprint mismatch. This is not her file, so she will not load it.');
  }
  if (!mind.fromCache) try { const c = await caches.open(CACHE); await c.put(url, new Response(blob, { headers: { 'content-type': 'application/octet-stream', 'content-length': String(blob.size) } })); } catch (e) { /* storage full or private window: fine, she just downloads again next time */ }
  return blob;
}

export async function wake(onProgress = () => { }, signal) {
  if (mind.state === 'awake') return mind;
  mind.error = null;
  try {
    const blob = await fetchVerified(onProgress, signal);
    mind.state = 'loading'; onProgress({ phase: 'loading' });
    const t0 = performance.now();
    mind.wl = new Wllama({ default: new URL('../vendor/wllama/wllama.wasm', import.meta.url).href }, { suppressNativeLog: true, allowOffline: true });
    await mind.wl.loadModel([blob], { n_ctx: S.doc.sampling.n_ctx, n_gpu_layers: S.doc.sampling.gpu_layers, seed: S.doc.sampling.seed, warmup: false });
    mind.loadMs = Math.round(performance.now() - t0);
    try { mind.info = await mind.wl.getLoadedContextInfo(); } catch (e) { mind.info = null; }
    mind.state = 'awake'; onProgress({ phase: 'awake', ms: mind.loadMs });
    return mind;
  } catch (e) {
    mind.state = 'failed'; mind.error = e.message || String(e); onProgress({ phase: 'failed', error: mind.error });
    throw e;
  }
}

// one decision: the soul as the system prompt, the brief as the only input, greedy decoding.
// mode 'schema' holds the output to a JSON schema with a grammar; 'text' asks for the same JSON in words (used if a runtime
// can't build the grammar). The receipt records the mode, so a replay runs the same way.
const FORMAT = 'Answer with one JSON object and nothing else: {"action": "BUY" or "SKIP", "size_sol": number, "confidence": 0 to 100, "reason": "one short sentence"}';
export function parseDecision(text) {
  const m = text && text.match(/\{[\s\S]*\}/); if (!m) return null;
  try { const j = JSON.parse(m[0]); if (j.action !== 'BUY' && j.action !== 'SKIP') return null;
    return { action: j.action, size_sol: Math.max(0, +j.size_sol || 0), confidence: Math.max(0, Math.min(100, Math.round(+j.confidence || 0))), reason: String(j.reason || '').slice(0, 180) }; }
  catch (e) { return null; }
}
export async function decide(brief, onText = () => { }, signal, mode) {
  if (mind.state !== 'awake') throw new Error('She is asleep');
  if (mind.busy) throw new Error('She is still thinking');
  const m = mode || (mind.noSchema ? 'text' : 'schema');
  mind.busy = true;
  const sp = S.doc.sampling; let text = ''; const t0 = performance.now();
  const opts = {
    messages: [{ role: 'system', content: S.prompt }, { role: 'user', content: m === 'schema' ? brief : brief + '\n' + FORMAT }],
    temperature: sp.temperature, seed: sp.seed, max_tokens: sp.max_tokens, stream: true, abortSignal: signal,
    onData: ch => { const d = ch && ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content; if (d) { text += d; onText(text); } },
  };
  if (m === 'schema') opts.response_format = { type: 'json_schema', json_schema: { name: 'decision', schema: S.decision, strict: true } };
  try { await mind.wl.createChatCompletion(opts); }
  catch (e) {
    mind.busy = false;
    if (m === 'schema' && !mode && /sampler|grammar|schema|json/i.test(String(e && e.message))) { mind.noSchema = true; return decide(brief, onText, signal, 'text'); }
    throw e;
  }
  mind.busy = false;
  return { text, parsed: parseDecision(text), ms: Math.round(performance.now() - t0), mode: m };
}

// free conversation, same soul, same greedy decoding
export async function ask(history, onText = () => { }, signal) {
  if (mind.state !== 'awake') throw new Error('She is asleep');
  if (mind.busy) throw new Error('She is still thinking');
  mind.busy = true; let text = ''; const t0 = performance.now();
  try {
    await mind.wl.createChatCompletion({
      messages: [{ role: 'system', content: S.prompt + '\nWhen someone talks to you instead of sending a brief, answer in at most three short sentences.' }, ...history.slice(-8)],
      temperature: 0, seed: S.doc.sampling.seed, max_tokens: 200, stream: true, abortSignal: signal,
      onData: ch => { const d = ch && ch.choices && ch.choices[0] && ch.choices[0].delta && ch.choices[0].delta.content; if (d) { text += d; onText(text); } },
    });
  } finally { mind.busy = false; }
  return { text, ms: Math.round(performance.now() - t0) };
}

export async function forget() { try { const c = await caches.open(CACHE); await c.delete(url); } catch (e) { } }
export const mindUrl = url;
