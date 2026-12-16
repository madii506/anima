// ANIMA core: helpers, live data (Jupiter, Solana RPC, DEX Screener), wallets, hashing. Classic script, loaded first.
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const short = a => a ? a.slice(0, 4) + '…' + a.slice(-4) : '';
const isAddr = s => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s || '');
const isSig = s => /^[1-9A-HJ-NP-Za-km-z]{80,90}$/.test(s || '');
const pct = (x, d = 2) => x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(d) + '%';
const usd = (x, d) => {
  if (x == null || !isFinite(x)) return '—';
  const dd = d != null ? d : x >= 1000 ? 0 : x >= 1 ? 2 : x >= 0.01 ? 4 : 8;
  return '$' + x.toLocaleString('en-US', { minimumFractionDigits: Math.min(dd, 2), maximumFractionDigits: dd });
};
const big = x => x == null || !isFinite(x) ? '—' : x >= 1e9 ? '$' + (x / 1e9).toFixed(2) + 'B' : x >= 1e6 ? '$' + (x / 1e6).toFixed(2) + 'M' : x >= 1e3 ? '$' + (x / 1e3).toFixed(1) + 'K' : '$' + x.toFixed(0);
const num = (x, d = 0) => x == null || !isFinite(x) ? '—' : x >= 1e9 ? (x / 1e9).toFixed(2) + 'B' : x >= 1e6 ? (x / 1e6).toFixed(2) + 'M' : x >= 1e4 ? (x / 1e3).toFixed(1) + 'K' : x.toLocaleString('en-US', { maximumFractionDigits: d });
const mb = b => (b / 1048576).toFixed(1) + ' MB';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const toastEl = () => $('#toast'); let toastT;
const toast = m => { const t = toastEl(); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3000); };
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const b58 = bytes => { let n = 0n; for (const b of bytes) n = n * 256n + BigInt(b); let s = ''; while (n > 0n) { s = B58[Number(n % 58n)] + s; n /= 58n; } for (const b of bytes) { if (b) break; s = '1' + s; } return s; };
const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const bytesToB64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const hexOf = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
document.documentElement.classList.add('js');
const CFG = window.ANIMA_CONFIG;

// ---------------------------------------------------------------- hashing: canonical JSON, SHA-256
// canonical = keys sorted at every level, no whitespace. The same object always gives the same bytes, so the same hash.
const canon = v => v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
const sha256hex = async str => hexOf(new Uint8Array(await crypto.subtle.digest('SHA-256', typeof str === 'string' ? new TextEncoder().encode(str) : str)));
// short links for receipts: deflate + base64url when the browser can, plain base64url otherwise
const b64url = u => bytesToB64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = s => b64ToBytes(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
async function pack(str) {
  const raw = new TextEncoder().encode(str);
  if (!window.CompressionStream) return 'r' + b64url(raw);
  const cs = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return 'z' + b64url(new Uint8Array(await new Response(cs).arrayBuffer()));
}
async function unpack(s) {
  const k = s[0], body = unb64url(s.slice(1));
  if (k === 'r') return new TextDecoder().decode(body);
  if (k !== 'z' || !window.DecompressionStream) throw new Error('This browser cannot open that link');
  const ds = new Blob([body]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new TextDecoder().decode(await new Response(ds).arrayBuffer());
}

// ---------------------------------------------------------------- live data
const JUP = 'https://lite-api.jup.ag';
const SOL_MINT = 'So11111111111111111111111111111111111111112', USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', TOKEN22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
const MEMO = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
async function jget(path, ms = 9000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { const r = await fetch(JUP + path, { signal: ctl.signal }); const j = await r.json().catch(() => null); if (!r.ok || j == null) throw new Error('Jupiter unavailable'); return j; }
  catch (e) { throw new Error(e.name === 'AbortError' ? 'Jupiter timed out' : e.message || 'Jupiter unavailable'); }
  finally { clearTimeout(t); }
}
const searchTokens = async q => { const j = await jget('/tokens/v2/search?query=' + encodeURIComponent(q)); return Array.isArray(j) ? j : []; };
const trending = async (kind = 'toptrending', interval = '1h', limit = 24) => { const j = await jget(`/tokens/v2/${kind}/${interval}?limit=${limit}`); return Array.isArray(j) ? j : []; };
const recentTokens = async () => { const j = await jget('/tokens/v2/recent'); return Array.isArray(j) ? j : []; };
const priceOf = async mints => jget('/price/v3?ids=' + mints.join(','));
async function quote(inMint, outMint, raw, slippageBps = 100, maxAccounts = 40) {
  const t0 = performance.now();
  const r = await fetch(`${JUP}/swap/v1/quote?inputMint=${inMint}&outputMint=${outMint}&amount=${raw}&slippageBps=${slippageBps}&restrictIntermediateTokens=true&maxAccounts=${maxAccounts}`);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error || !j.outAmount) throw new Error(j.error || 'no route');
  j._ms = Math.round(performance.now() - t0); return j;
}
const routeLabel = q => [...new Set((q.routePlan || []).map(p => p.swapInfo && p.swapInfo.label).filter(Boolean))].join(' → ') || 'Jupiter';
async function swapInstructions(q, user) {
  const r = await fetch(`${JUP}/swap/v1/swap-instructions`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
    quoteResponse: q, userPublicKey: user, wrapAndUnwrapSol: true, dynamicComputeUnitLimit: true,
    prioritizationFeeLamports: { priorityLevelWithMaxLamports: { maxLamports: 600000, priorityLevel: 'high' } } }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.swapInstruction) throw new Error(j.error || 'swap unavailable');
  return j;
}
let rpcId = 0;
async function rpc(method, params = [], ms = 15000) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch('/api/rpc', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) throw new Error((j.error && (j.error.message || j.error)) || 'Solana RPC unavailable');
    return j.result;
  } catch (e) { throw new Error(e.name === 'AbortError' ? 'Solana RPC timed out' : e.message); }
  finally { clearTimeout(t); }
}
async function confirmSig(sig, timeout = 75000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    await sleep(1600);
    try { const r = await rpc('getSignatureStatuses', [[sig], { searchTransactionHistory: false }]); const s = r && r.value && r.value[0];
      if (s) { if (s.err) throw new Error('Transaction failed on chain'); if (s.confirmationStatus === 'confirmed' || s.confirmationStatus === 'finalized') return true; } }
    catch (e) { if (/failed on chain/.test(e.message)) throw e; }
  }
  return false;
}
// every memo in a transaction, as text
async function memosOf(sig) {
  const tx = await rpc('getTransaction', [sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0, commitment: 'confirmed' }]);
  if (!tx) return null;
  const ixs = (tx.transaction && tx.transaction.message && tx.transaction.message.instructions) || [];
  const memos = ixs.filter(ix => ix.programId === MEMO || ix.program === 'spl-memo').map(ix => typeof ix.parsed === 'string' ? ix.parsed : '');
  const signer = ((tx.transaction.message.accountKeys || [])[0] || {}).pubkey || '';
  return { memos, slot: tx.slot, time: tx.blockTime, signer, err: tx.meta && tx.meta.err };
}
const solscan = s => `https://solscan.io/tx/${s}`;
const solscanAcct = a => `https://solscan.io/account/${a}`;
async function dex(ca) {
  const r = await fetch('https://api.dexscreener.com/tokens/v1/solana/' + ca); const j = await r.json().catch(() => null);
  if (!r.ok || !Array.isArray(j)) throw new Error('DEX Screener unavailable');
  return j.sort((a, b) => ((b.liquidity && b.liquidity.usd) || 0) - ((a.liquidity && a.liquidity.usd) || 0))[0] || null;
}

// ---------------------------------------------------------------- wallets (Wallet Standard: Phantom, Solflare, Backpack and the rest)
const WAL = { list: [], cur: null, acct: null };
(() => { const reg = (...ws) => { for (const w of ws) if (!WAL.list.includes(w)) WAL.list.push(w); };
  addEventListener('wallet-standard:register-wallet', e => { try { e.detail({ register: reg }); } catch (er) { } });
  try { dispatchEvent(new CustomEvent('wallet-standard:app-ready', { detail: { register: reg } })); } catch (e) { } })();
const solWallets = () => WAL.list.filter(w => w.features && w.features['standard:connect'] && (w.chains || []).some(c => c.startsWith('solana:')));
const KNOWN = [['Phantom', 'https://phantom.app/download', u => `https://phantom.app/ul/browse/${encodeURIComponent(u)}?ref=${encodeURIComponent(location.origin)}`],
  ['Solflare', 'https://solflare.com/download', u => `https://solflare.com/ul/v1/browse/${encodeURIComponent(u)}?ref=${encodeURIComponent(location.origin)}`],
  ['Backpack', 'https://backpack.app/download', null]];
const phone = () => /Android|iPhone|iPad/i.test(navigator.userAgent);
const WKEY = 'anima:wallet', remember = n => { try { n ? localStorage.setItem(WKEY, n) : localStorage.removeItem(WKEY); } catch (e) { } }, remembered = () => { try { return localStorage.getItem(WKEY); } catch (e) { return null; } };
const setWalletUI = () => {
  $$('[data-connect]').forEach(b => { b.classList.toggle('on', !!WAL.acct); const l = b.querySelector('.wlbl'); if (l) l.textContent = WAL.acct ? short(WAL.acct.address) : (b.dataset.label || 'Connect'); });
  dispatchEvent(new CustomEvent('anima:wallet', { detail: WAL.acct }));
};
function pickWallet() {
  return new Promise(resolve => {
    const box = $('#wpick'), list = $('#wpList'), ws = solWallets(); if (!box) return resolve(null); box.hidden = false;
    const have = ws.map((w, i) => `<button type="button" data-i="${i}">${w.icon ? `<img src="${esc(w.icon)}" alt="">` : `<i>${esc(w.name[0])}</i>`}<span>${esc(w.name)}</span><small>Detected</small></button>`);
    const miss = KNOWN.filter(([n]) => !ws.some(w => w.name.toLowerCase().includes(n.toLowerCase()))).map(([n, dl, deep]) => `<a href="${esc(phone() && deep ? deep(location.href) : dl)}" target="_blank" rel="noopener"><i>${n[0]}</i><span>${n}</span><small>${phone() && deep ? 'Open in app' : 'Install'}</small></a>`);
    list.innerHTML = have.join('') + miss.join('');
    requestAnimationFrame(() => box.classList.add('on'));
    const close = v => { box.classList.remove('on'); setTimeout(() => { box.hidden = true; }, 220); box.onclick = null; resolve(v); };
    box.onclick = async e => {
      if (e.target === box || e.target.closest('[data-close]')) return close(null);
      const b = e.target.closest('button[data-i]'); if (!b) return;
      const w = ws[+b.dataset.i];
      try { const r = await w.features['standard:connect'].connect(); const a = (r && r.accounts && r.accounts[0]) || w.accounts[0]; if (!a) throw new Error('no account');
        WAL.cur = w; WAL.acct = a; remember(w.name); setWalletUI(); toast('Connected ' + short(a.address)); close(a); }
      catch (er) { toast('Connection cancelled'); }
    };
  });
}
async function disconnect() { try { WAL.cur && WAL.cur.features['standard:disconnect'] && await WAL.cur.features['standard:disconnect'].disconnect(); } catch (e) { } WAL.cur = null; WAL.acct = null; remember(null); setWalletUI(); toast('Disconnected'); }
addEventListener('keydown', e => { if (e.key === 'Escape') { const b = $('#wpick'); if (b && !b.hidden) b.click(); } });
document.addEventListener('click', e => { const b = e.target.closest('[data-connect]'); if (!b) return; if (!WAL.acct) pickWallet(); else disconnect(); });
(() => { const name = remembered(); if (!name) return; let tried = false;
  const scan = async () => { if (tried || WAL.acct) return; const w = solWallets().find(x => x.name === name); if (!w) return; tried = true;
    try { const r = await w.features['standard:connect'].connect({ silent: true }); const a = (r && r.accounts && r.accounts[0]) || w.accounts[0]; if (a) { WAL.cur = w; WAL.acct = a; setWalletUI(); } } catch (e) { } };
  scan(); addEventListener('wallet-standard:register-wallet', () => setTimeout(scan, 0)); setTimeout(scan, 700); })();
async function signAndSend(bytes) {
  if (!WAL.cur || !WAL.acct) throw new Error('Connect a wallet first');
  const f = WAL.cur.features['solana:signAndSendTransaction'];
  if (f) { const [r] = await f.signAndSendTransaction({ account: WAL.acct, chain: 'solana:mainnet', transaction: bytes, options: { skipPreflight: false, maxRetries: 3 } }); return b58(r.signature); }
  const g = WAL.cur.features['solana:signTransaction'];
  if (!g) throw new Error('This wallet cannot sign transactions');
  const [r] = await g.signTransaction({ account: WAL.acct, chain: 'solana:mainnet', transaction: bytes });
  return await rpc('sendTransaction', [bytesToB64(r.signedTransaction), { encoding: 'base64', skipPreflight: false, maxRetries: 3 }]);
}
// a memo-only transaction (legacy), signed by the connected wallet
async function memoTx(text) {
  const W = window.solanaWeb3; if (!W) throw new Error('Signing library missing');
  const me = new W.PublicKey(WAL.acct.address), bh = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const tx = new W.Transaction({ feePayer: me, recentBlockhash: bh.value.blockhash });
  tx.add(new W.TransactionInstruction({ programId: new W.PublicKey(MEMO), keys: [{ pubkey: me, isSigner: true, isWritable: false }], data: new TextEncoder().encode(text) }));
  return tx.serialize({ requireAllSignatures: false, verifySignatures: false });
}

// ---------------------------------------------------------------- motion helpers
function reveal(root = document) {
  const els = $$('.rv:not(.vis)', root); if (!els.length) return;
  if (RM || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('vis')); return; }
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vis'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  els.forEach(e => io.observe(e));
  setTimeout(() => els.forEach(e => { const r = e.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) e.classList.add('vis'); }), 1800);
}
function countTo(el, to, fmt, ms = 900) {
  if (!el) return;
  if (to == null || !isFinite(to)) { el.textContent = '—'; return; }
  const from = +el.dataset.v || 0; el.dataset.v = to;
  if (RM) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), ease = t => 1 - Math.pow(1 - t, 3);
  const step = now => { const t = clamp((now - t0) / ms, 0, 1); el.textContent = fmt(from + (to - from) * ease(t)); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); setTimeout(() => { el.textContent = fmt(to); }, ms + 250);
}
// text that settles out of noise into its real value (hashes, addresses)
function scramble(el, text, ms = 900) {
  if (!el) return; if (RM) { el.textContent = text; return; }
  const glyphs = '0123456789abcdef', t0 = performance.now();
  const step = now => { const t = clamp((now - t0) / ms, 0, 1), n = Math.floor(t * text.length);
    el.textContent = text.slice(0, n) + [...text.slice(n)].map(c => c === ' ' || c === '…' ? c : glyphs[(Math.random() * 16) | 0]).join('');
    if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); setTimeout(() => { el.textContent = text; }, ms + 250);
}
window.ANIMA = { $, $$, esc, short, isAddr, isSig, pct, usd, big, num, mb, sleep, toast, b58, b64ToBytes, bytesToB64, hexOf, canon, sha256hex, pack, unpack,
  JUP, SOL_MINT, USDC_MINT, TOKEN, TOKEN22, MEMO, jget, searchTokens, trending, recentTokens, priceOf, quote, routeLabel, swapInstructions, rpc, confirmSig, memosOf, solscan, solscanAcct, dex,
  WAL, pickWallet, disconnect, signAndSend, memoTx, reveal, countTo, scramble, clamp, RM, CFG };
