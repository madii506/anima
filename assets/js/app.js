// ANIMA app: wake her, brief her, check the rules, quote, sign, seal, replay. Every number on this page is read live or computed here.
import { mind, wake, decide, ask, forget, mindUrl } from './mind.js';
const A = window.ANIMA, C = window.ANIMA_CONFIG, S = window.ANIMA_SOUL;
const { $, $$, esc, short, isAddr, isSig, pct, usd, big, num, mb, toast, canon, sha256hex, pack, unpack, rpc, WAL, RM } = A;

// ---------------------------------------------------------------- shared state
const ST = { soulCanon: canon(S.doc), soulHash: null, token: null, chain: null, brief: '', slot: null, out: null, receipt: null, hash: null, quote: null, rulesRes: null, final: null, kind: 'toptrending', list: [], chat: [] };
const RKEY = 'anima:receipts', LKEY = 'anima:rules', TKEY = 'anima:trades';
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
const go = sel => { const el = $(sel); if (el) el.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); };
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { e.preventDefault(); closeMenu(); go(b.dataset.go); } });

// ---------------------------------------------------------------- nav, menu, links that only exist once there is something to link to
const menu = $('#menu'), menuBtn = $('#menuBtn');
function closeMenu() { if (!menu || menu.hidden) return; menu.classList.remove('on'); menuBtn.setAttribute('aria-expanded', 'false'); setTimeout(() => { menu.hidden = true; }, 300); document.documentElement.style.overflow = ''; }
function openMenu() { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('on')); menuBtn.setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; $$('.menu-in a').forEach((a, i) => { a.style.transitionDelay = (RM ? 0 : 40 + i * 35) + 'ms'; }); }
menuBtn && menuBtn.addEventListener('click', () => menu.hidden ? openMenu() : closeMenu());
menu && menu.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(); });
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
if (C.x) { const x = $('#navX'); x.href = C.x; x.hidden = false; }
if (C.ca && isAddr(C.ca)) {
  const buy = C.buy || `https://pump.fun/coin/${C.ca}`, chart = `https://dexscreener.com/solana/${C.ca}`;
  [['#navBuy', buy], ['#navChart', chart], ['#tBuy', buy], ['#tChart', chart]].forEach(([s, h]) => { const a = $(s); a.href = h; a.hidden = false; });
  $('#token').hidden = false; $$('.tok-only').forEach(a => { a.hidden = false; });
}

// ---------------------------------------------------------------- 02: her mind
const box = $('#mindBox'), M = C.model;
$('#mSpec').innerHTML = [['Model', M.name], ['Maker', M.maker], ['Parameters', M.params.toLocaleString('en-US')], ['Architecture', M.arch], ['Quantization', M.quant], ['File', M.file], ['Size', mb(M.bytes) + ' · ' + M.bytes.toLocaleString('en-US') + ' B'], ['Trained context', M.ctxTrain.toLocaleString('en-US') + ' tokens'], ['Revision', M.rev.slice(0, 7)], ['SHA-256', M.sha256.slice(0, 16) + '…'], ['License', M.license], ['Runtime', C.runtime]]
  .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
const setState = s => { box.dataset.state = s; $('#mState em').textContent = { asleep: 'Asleep', fetching: 'Fetching', checking: 'Checking', loading: 'Loading', awake: 'Awake', failed: 'Failed' }[s] || s; };
(async () => { try { if ('caches' in window) { const c = await caches.open('anima-mind-v1'); if (await c.match(mindUrl)) { $('#wakeBtn').textContent = 'Wake her · cached'; $('#forgetBtn').hidden = false; $('#mNote').textContent = 'Her file is already in this browser. Waking checks its fingerprint again before she loads.'; } } } catch (e) { } })();
$('#forgetBtn').addEventListener('click', async () => { await forget(); $('#forgetBtn').hidden = true; $('#wakeBtn').textContent = 'Wake her · 218.7 MB'; toast('Cached file removed from this browser'); });
$('#wakeBtn').addEventListener('click', async () => {
  const btn = $('#wakeBtn'); if (mind.state === 'awake') { go('#console'); return; }
  btn.disabled = true; $('#mProg').hidden = false; $('#mHash').hidden = true;
  const bar = $('#mBar'), ph = $('#mPhase'), nums = $('#mNums');
  try {
    await wake(p => {
      if (p.phase === 'fetching') { setState('fetching'); bar.style.width = (p.loaded / p.total * 100).toFixed(1) + '%'; ph.textContent = 'Fetching from Hugging Face'; nums.textContent = `${mb(p.loaded)} / ${mb(p.total)} · ${(p.rate / 1048576).toFixed(1)} MB/s`; }
      else if (p.phase === 'checking') { setState('checking'); bar.style.width = (p.loaded / p.total * 100).toFixed(1) + '%'; ph.textContent = 'Checking the cached file'; nums.textContent = `${mb(p.loaded)} / ${mb(p.total)}`; }
      else if (p.phase === 'verified') { $('#mHash').hidden = false; A.scramble($('#mHashGot'), p.got, 700); const ok = $('#mHashOk'); ok.textContent = p.ok ? '✓ matches her soul, byte for byte' : '✕ does not match. She will not load it'; ok.className = p.ok ? 'ok' : 'bad'; }
      else if (p.phase === 'loading') { setState('loading'); bar.style.width = '100%'; ph.textContent = 'Loading into WebAssembly'; nums.textContent = 'llama.cpp'; }
      else if (p.phase === 'awake') { setState('awake'); ph.textContent = 'Awake'; nums.textContent = `loaded in ${(p.ms / 1000).toFixed(1)} s${mind.fromCache ? ' · from cache' : ''}`; }
      else if (p.phase === 'failed') { setState('failed'); ph.textContent = 'Failed'; nums.textContent = '—'; }
    });
    btn.textContent = 'Awake'; $('#forgetBtn').hidden = false; $('#speedBtn').hidden = false;
    $('#mNote').textContent = 'She runs on this device now. Pick a coin and let her decide, or ask her something.';
    refreshDecideBtn(); toast('She is awake');
    say('sys', 'She is awake. Ask her anything.');
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Try again';
    $('#mNote').textContent = /Failed to fetch|NetworkError|Load failed/i.test(e.message) ? 'Hugging Face could not be reached from this browser. Check the connection and try again.' : e.message;
    toast(e.message.slice(0, 120));
  }
});

// ---------------------------------------------------------------- how fast she is on this device: a fixed prompt, timed
$('#speedBtn').addEventListener('click', async () => {
  if (mind.state !== 'awake' || mind.busy) return; const b = $('#speedBtn'); b.disabled = true; b.textContent = 'Measuring…'; $('#speed').hidden = false;
  try {
    mind.busy = true; refreshDecideBtn(); const t0 = performance.now();
    const r = await mind.wl.createChatCompletion({ messages: [{ role: 'user', content: 'Count from one to thirty in words, separated by commas.' }], temperature: 0, seed: 1, max_tokens: 96 });
    const ms = performance.now() - t0, u = r.usage || {}, tm = r.timings || {};
    const read = tm.prompt_per_second || (u.prompt_tokens && tm.prompt_ms ? u.prompt_tokens / tm.prompt_ms * 1000 : null);
    const write = tm.predicted_per_second || (u.completion_tokens ? u.completion_tokens / (ms / 1000) : null);
    A.countTo($('#spRead'), read, x => Math.round(x).toLocaleString('en-US')); A.countTo($('#spWrite'), write, x => x.toFixed(1));
    let th = 1; try { th = mind.wl.getNumThreads(); } catch (e) { }
    $('#spThr').textContent = th; $('#spThrN').textContent = th > 1 ? 'WebAssembly threads' : 'single thread';
    $('#spNote').textContent = `${u.completion_tokens || '—'} tokens written, ${u.prompt_tokens || '—'} read, ${(ms / 1000).toFixed(1)} s in total on this device`;
  } catch (e) { toast(e.message); }
  mind.busy = false; refreshDecideBtn(); b.disabled = false; b.textContent = 'Measure again';
});

// ---------------------------------------------------------------- console tabs
$$('.ctabs>button').forEach(b => b.addEventListener('click', () => {
  $$('.ctabs>button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
  $$('.pane').forEach(p => { p.hidden = p.dataset.p !== b.dataset.t; });
}));

// ---------------------------------------------------------------- coin picker
const TOK = {};
const ageH = t => t.firstPool && t.firstPool.createdAt ? (Date.now() - Date.parse(t.firstPool.createdAt)) / 36e5 : null;
const ageTxt = h => h == null ? 'unknown' : h < 1 ? Math.max(1, Math.round(h * 60)) + ' minutes ago' : h < 48 ? Math.round(h) + ' hours ago' : h < 24 * 60 ? Math.round(h / 24) + ' days ago' : (h / 24 / 365).toFixed(1) + ' years ago';
const icon = (t, cls = 'ti') => t.icon ? `<img src="${esc(t.icon)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-l="${esc((t.symbol || '?')[0])}">` : `<i class="${cls}">${esc((t.symbol || '?')[0])}</i>`;
// a coin icon that fails to load becomes its first letter (no inline handlers: the CSP forbids them)
document.addEventListener('error', e => { const im = e.target; if (im && im.tagName === 'IMG' && im.dataset.l != null) { const i = document.createElement('i'); i.className = 'ti'; i.textContent = im.dataset.l; im.replaceWith(i); } }, true);
function paintList(arr) {
  const L = $('#pkList');
  if (!arr.length) { L.innerHTML = '<div class="empty">No coins came back from Jupiter.</div>'; return; }
  L.innerHTML = arr.map(t => { TOK[t.id] = t; const ch = t.stats1h && t.stats1h.priceChange; return `<button type="button" class="tk${ST.token && ST.token.id === t.id ? ' on' : ''}" data-m="${esc(t.id)}">${icon(t)}<div><b>${esc(t.symbol || short(t.id))}</b><small>${usd(t.usdPrice)} <span class="${ch >= 0 ? 'up' : 'dn'}">${pct(ch, 1)}</span></small></div></button>`; }).join('');
}
async function loadList(kind) {
  ST.kind = kind; $$('.pk-tabs>button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
  $('#pkList').innerHTML = '<div class="empty">Loading coins from Jupiter…</div>';
  try {
    const arr = kind === 'recent' ? (await A.recentTokens()).slice(0, 30) : await A.trending(kind, '1h', 30);
    ST.list = arr.filter(t => t && t.id && t.id !== A.SOL_MINT && t.id !== A.USDC_MINT); paintList(ST.list);
  } catch (e) { $('#pkList').innerHTML = `<div class="empty">Jupiter is not answering right now (${esc(e.message)}). Paste a mint address instead.</div>`; }
}
$$('.pk-tabs>button').forEach(b => b.addEventListener('click', () => loadList(b.dataset.k)));
$('#pkList').addEventListener('click', e => { const b = e.target.closest('.tk'); if (b) pickCoin(b.dataset.m); });
$('#pkForm').addEventListener('submit', async e => {
  e.preventDefault(); const q = $('#pkQ').value.trim(); if (!q) return;
  if (isAddr(q)) return pickCoin(q);
  $('#pkList').innerHTML = '<div class="empty">Searching Jupiter…</div>';
  try { const arr = await A.searchTokens(q); ST.list = arr.slice(0, 30); paintList(ST.list); } catch (e2) { $('#pkList').innerHTML = `<div class="empty">${esc(e2.message)}</div>`; }
});

// ---------------------------------------------------------------- the brief: Jupiter's view of the coin, plus the mint read from Solana
function trapsOf(info) {
  const out = [];
  for (const e of info.extensions || []) {
    const s = e.state || {};
    if (e.extension === 'permanentDelegate' && s.delegate) out.push('permanent delegate');
    else if (e.extension === 'transferFeeConfig') { const bps = ((s.newerTransferFee || s.olderTransferFee) || {}).transferFeeBasisPoints || 0; if (bps > 0) out.push(`transfer fee ${(bps / 100).toFixed(2)}%`); }
    else if (e.extension === 'transferHook' && s.programId) out.push('transfer hook');
    else if (e.extension === 'nonTransferable') out.push('non-transferable');
    else if (e.extension === 'defaultAccountState' && s.accountState === 'frozen') out.push('frozen by default');
    else if (e.extension === 'pausableConfig') out.push('pausable');
  }
  return out;
}
async function readChain(mint) {
  const ch = { read: false, program: 'unknown', mintOff: null, freezeOff: null, traps: [] };
  try {
    const mi = await rpc('getAccountInfo', [mint, { encoding: 'jsonParsed' }]), v = mi && mi.value, info = v && v.data && v.data.parsed && v.data.parsed.info;
    if (info) { ch.read = true; ch.program = v.owner === A.TOKEN22 ? 'Token-2022' : v.owner === A.TOKEN ? 'Token' : short(v.owner); ch.mintOff = !info.mintAuthority; ch.freezeOff = !info.freezeAuthority; ch.traps = trapsOf(info); }
  } catch (e) { ch.err = e.message; }
  try { ST.slot = await rpc('getSlot', [{ commitment: 'confirmed' }]); } catch (e) { ST.slot = null; }
  return ch;
}
function rulesNow() { const base = S.rules, mine = load(LKEY, {}); const r = { ...base }; for (const k of Object.keys(mine)) if (k in base && typeof base[k] === 'number') r[k] = tighten(k, mine[k]); return r; }
function tighten(k, v) { const b = S.rules[k]; if (typeof v !== 'number' || !isFinite(v)) return b; return /^(min)/.test(k) ? Math.max(b, v) : Math.min(b, v); }
function makeBrief(t, ch, R) {
  const s5 = t.stats5m || {}, s1 = t.stats1h || {}, s24 = t.stats24h || {}, a = t.audit || {};
  const vol = (s1.buyVolume || 0) + (s1.sellVolume || 0), buys = vol > 0 ? (s1.buyVolume || 0) / vol * 100 : null;
  const f = (x, fn) => x == null || !isFinite(x) ? 'unknown' : fn(x);
  const mintA = ch.read ? (ch.mintOff ? 'OFF' : 'ON') : a.mintAuthorityDisabled == null ? 'unknown' : a.mintAuthorityDisabled ? 'OFF' : 'ON';
  const frzA = ch.read ? (ch.freezeOff ? 'OFF' : 'ON') : a.freezeAuthorityDisabled == null ? 'unknown' : a.freezeAuthorityDisabled ? 'OFF' : 'ON';
  return [
    `COIN: ${t.symbol || '?'} · ${t.name || '?'}`,
    `MINT: ${t.id}`,
    `PRICE: ${f(t.usdPrice, usd)}`,
    `MARKET CAP: ${f(t.mcap, big)}`,
    `LIQUIDITY: ${f(t.liquidity, big)}`,
    `HOLDERS: ${f(t.holderCount, x => x.toLocaleString('en-US'))}`,
    `MOVE 5M / 1H / 24H: ${f(s5.priceChange, x => pct(x, 2))} / ${f(s1.priceChange, x => pct(x, 2))} / ${f(s24.priceChange, x => pct(x, 2))}`,
    `VOLUME 1H: ${vol > 0 ? big(vol) : 'unknown'} · BUYS ${f(buys, x => x.toFixed(0) + '%')} OF IT`,
    `ORGANIC SCORE: ${f(t.organicScore, x => Math.round(x) + '/100')}`,
    `TOP 10 HOLDERS: ${f(a.topHoldersPercentage, x => x.toFixed(1) + '%')}`,
    `MINT AUTHORITY: ${mintA} · FREEZE AUTHORITY: ${frzA}`,
    `TOKEN PROGRAM: ${ch.program}${ch.traps.length ? ' · ' + ch.traps.join(', ') : ''}`,
    `FIRST POOL: ${ageTxt(ageH(t))}`,
    `LIMIT: ${R.maxSolPerTrade} SOL`,
    'Decide: BUY or SKIP.',
  ].join('\n');
}
async function pickCoin(mint) {
  if (!isAddr(mint)) { toast('That is not a Solana address'); return; }
  $$('.tk').forEach(b => b.classList.toggle('on', b.dataset.m === mint));
  $('#bSrc').textContent = 'reading Jupiter and Solana…'; $('#bText').textContent = '…'; $('#verdict').hidden = true; ST.out = null; ST.quote = null; refreshDecideBtn();
  try {
    let t = TOK[mint];
    const fresh = await A.searchTokens(mint); t = fresh.find(x => x.id === mint) || t;
    if (!t) throw new Error('Jupiter has no data for that mint');
    TOK[mint] = t;
    const ch = await readChain(mint), R = rulesNow();
    ST.token = t; ST.chain = ch; ST.brief = makeBrief(t, ch, R); ST.at = new Date().toISOString();
    $('#bText').textContent = ST.brief; $('#bSrc').textContent = `${t.symbol} · read ${new Date().toLocaleTimeString()}${ch.read ? ' · mint read on chain' : ' · mint not readable right now'}`;
    if (mind.state === 'awake') try { const tk = await mind.wl.tokenize(ST.brief); if (Array.isArray(tk)) $('#bSrc').textContent += ` · ${tk.length} tokens`; } catch (e) { }
  } catch (e) { ST.token = null; $('#bText').textContent = '—'; $('#bSrc').textContent = e.message; }
  refreshDecideBtn();
}
function refreshDecideBtn() {
  const b = $('#decideBtn'), h = $('#bHint'), awake = mind.state === 'awake';
  b.disabled = !(awake && ST.token && !mind.busy); const wb = $('#watchBtn'); if (wb && !watchT) wb.disabled = !(awake && ST.token);
  h.textContent = !awake ? 'Wake her first, then pick a coin.' : !ST.token ? 'Pick a coin above.' : mind.busy ? 'She is thinking…' : 'She will read exactly the text above.';
}

// ---------------------------------------------------------------- her journal + watch mode (only while this tab is open; she never signs)
const JKEY = 'anima:journal';
function journal(entry) { const j = load(JKEY, []); if (entry) { j.unshift(entry); save(JKEY, j.slice(0, 60)); } paintJournal(); }
function paintJournal() {
  const j = load(JKEY, []), ul = $('#jList'); if (!ul) return;
  ul.innerHTML = j.length ? j.map(e => `<li><time>${esc(new Date(e.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</time><b class="${e.final === 'BUY' ? 'buy' : 'skip'}">${esc(e.final)}</b><span>${esc(e.sym)}${e.said !== e.final ? ` · she said ${esc(e.said)}, a rule said no` : ''} · ${esc(e.why || '')}</span></li>`).join('') : '<li class="empty">Nothing yet.</li>';
}
let watchT = null, watchMint = null;
const WATCH_MS = 5 * 60 * 1000;
$('#watchBtn').addEventListener('click', async () => {
  const b = $('#watchBtn');
  if (watchT) { clearInterval(watchT); watchT = null; watchMint = null; b.setAttribute('aria-pressed', 'false'); b.textContent = 'Watch it'; $('#jNote').textContent = 'every decision she makes in this browser'; toast('She stopped watching'); return; }
  if (!ST.token || mind.state !== 'awake') return;
  watchMint = ST.token.id; b.setAttribute('aria-pressed', 'true'); b.textContent = 'Watching ' + (ST.token.symbol || short(watchMint));
  $('#jNote').textContent = `re-reading ${ST.token.symbol || short(watchMint)} every 5 minutes while this tab is open`;
  try { if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission(); } catch (e) { }
  toast('She will re-read it every 5 minutes. You still sign every trade.');
  watchT = setInterval(async () => {
    if (mind.busy || mind.state !== 'awake' || !watchMint) return;
    await pickCoin(watchMint); if (!ST.token) return;
    $('#decideBtn').click();
  }, WATCH_MS);
});
function notifyBuy(sym, why) { try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('ANIMA: BUY ' + sym, { body: why || 'Every rule passed. Open the tab to see the quote and sign.', icon: '/favicon-192.png' }); } catch (e) { } }

// ---------------------------------------------------------------- the rules, in code
function checkRules(t, ch, out, R) {
  const a = t.audit || {}, h = ageH(t), trades = load(TKEY, []), now = Date.now();
  const day = trades.filter(x => now - x.t < 864e5).reduce((s, x) => s + x.sol, 0), last = trades.length ? Math.max(...trades.map(x => x.t)) : 0;
  const size = Math.min(+(out && out.size_sol) || 0, R.maxSolPerTrade);
  const r = (id, label, ok, have, need) => ({ id, label, ok, have, need });
  return [
    r('size', 'Size within the cap', true, size.toFixed(3) + ' SOL', '≤ ' + R.maxSolPerTrade),
    r('day', 'Daily total within the cap', day + size <= R.maxSolPerDay + 1e-9, (day + size).toFixed(3) + ' SOL', '≤ ' + R.maxSolPerDay),
    r('cool', 'Cooldown since the last trade', !last || now - last >= R.cooldownMinutes * 6e4, last ? Math.round((now - last) / 6e4) + ' min' : 'none', '≥ ' + R.cooldownMinutes + ' min'),
    r('liq', 'Liquidity', t.liquidity == null ? false : t.liquidity >= R.minLiquidityUsd, big(t.liquidity), '≥ ' + big(R.minLiquidityUsd)),
    r('org', 'Organic score', t.organicScore == null ? false : t.organicScore >= R.minOrganicScore, t.organicScore == null ? 'unknown' : Math.round(t.organicScore) + '', '≥ ' + R.minOrganicScore),
    r('top', 'Top 10 holders', a.topHoldersPercentage == null ? false : a.topHoldersPercentage <= R.maxTop10Pct, a.topHoldersPercentage == null ? 'unknown' : a.topHoldersPercentage.toFixed(1) + '%', '≤ ' + R.maxTop10Pct + '%'),
    r('age', 'Pool age', h == null ? false : h >= R.minPoolAgeHours, h == null ? 'unknown' : h < 48 ? Math.round(h) + ' h' : Math.round(h / 24) + ' d', '≥ ' + R.minPoolAgeHours + ' h'),
    r('mint', 'Mint authority off', ch.read ? ch.mintOff : a.mintAuthorityDisabled === true, ch.read ? (ch.mintOff ? 'off' : 'on') : a.mintAuthorityDisabled == null ? 'unknown' : a.mintAuthorityDisabled ? 'off' : 'on', 'off'),
    r('frz', 'Freeze authority off', ch.read ? ch.freezeOff : a.freezeAuthorityDisabled === true, ch.read ? (ch.freezeOff ? 'off' : 'on') : a.freezeAuthorityDisabled == null ? 'unknown' : a.freezeAuthorityDisabled ? 'off' : 'on', 'off'),
    r('trap', 'No Token-2022 traps', ch.read ? !ch.traps.length : null, ch.read ? (ch.traps.length ? ch.traps.join(', ') : 'none') : 'not read', 'none'),
    r('slip', 'Slippage cap', true, (R.slippageBps / 100).toFixed(2) + '%', '≤ ' + (S.rules.slippageBps / 100) + '%'),
    r('impact', 'Price impact', null, 'at quote', '≤ ' + R.maxPriceImpactPct + '%'),
  ];
}

// ---------------------------------------------------------------- decide
$('#decideBtn').addEventListener('click', async () => {
  if (!ST.token || mind.state !== 'awake') return;
  const R = rulesNow(), t = ST.token, ch = ST.chain;
  $('#verdict').hidden = false; $('#vTrade').hidden = true; $('#vRules').innerHTML = ''; $('#vFinal').textContent = '—'; $('#vAct').textContent = '…'; $('#vAct').className = 'vact'; $('#vWhy').textContent = ''; ['#vSize', '#vConf', '#vMs'].forEach(s => { $(s).textContent = '—'; }); $('#vHash').textContent = '—';
  const raw = $('#vRaw'); raw.textContent = ''; raw.classList.add('typing'); refreshDecideBtn();
  let res;
  try { res = await decide(ST.brief, txt => { raw.textContent = txt; }); }
  catch (e) { raw.classList.remove('typing'); raw.textContent = e.message; refreshDecideBtn(); return; }
  raw.classList.remove('typing'); refreshDecideBtn();
  const out = res.parsed || { action: 'SKIP', size_sol: 0, confidence: 0, reason: 'Her answer did not parse, so the code reads it as SKIP.' };
  ST.out = { ...out, text: res.text, ms: res.ms, mode: res.mode };
  const act = $('#vAct'); act.textContent = out.action; act.className = 'vact ' + (out.action === 'BUY' ? 'buy' : 'skip');
  $('#vSize').textContent = (+out.size_sol || 0).toFixed(3) + ' SOL'; $('#vConf').textContent = (out.confidence | 0) + '/100'; $('#vMs').textContent = (res.ms / 1000).toFixed(1) + ' s'; $('#vWhy').textContent = out.reason || '';
  const rr = checkRules(t, ch, out, R); ST.rulesRes = rr;
  $('#vRules').innerHTML = rr.map((x, i) => `<li class="${x.ok === true ? 'ok' : x.ok === false ? 'no' : 'na'}" style="animation-delay:${RM ? 0 : i * 60}ms"><i>${x.ok === true ? '✓' : x.ok === false ? '✕' : '·'}</i><span>${esc(x.label)}</span><code>${esc(x.have)} <small>${esc(x.need)}</small></code></li>`).join('');
  const pass = rr.every(x => x.ok !== false), final = out.action === 'BUY' && pass && (+out.size_sol || 0) > 0 ? 'BUY' : 'SKIP';
  ST.final = final; const fe = $('#vFinal');
  fe.textContent = final === 'BUY' ? 'final: BUY' : out.action === 'BUY' ? 'final: SKIP, a rule said no' : 'final: SKIP'; fe.className = final === 'BUY' ? 'buy' : 'skip';
  ST.quote = null; await sealReceipt();
  journal({ t: Date.now(), sym: t.symbol || short(t.id), said: out.action, final, why: out.reason || '' });
  if (final === 'BUY') { prepTrade(Math.min(+out.size_sol, R.maxSolPerTrade), R); notifyBuy(t.symbol || short(t.id), out.reason); }
  pushAnatomy();
});

// ---------------------------------------------------------------- receipts
async function soulHash() { if (!ST.soulHash) ST.soulHash = await sha256hex(ST.soulCanon); return ST.soulHash; }
async function sealReceipt() {
  const R = rulesNow();
  ST.receipt = {
    v: 1, agent: 'ANIMA', soul: await soulHash(),
    model: { file: C.model.file, sha256: C.model.sha256, rev: C.model.rev }, runtime: C.runtime, sampling: S.doc.sampling,
    input: { mint: ST.token.id, symbol: ST.token.symbol || '', at: ST.at, slot: ST.slot, brief: ST.brief },
    output: { text: ST.out.text, mode: ST.out.mode },
    rules: { limits: R, results: ST.rulesRes.map(x => ({ id: x.id, ok: x.ok, have: x.have })) },
    final: ST.final,
    trade: ST.quote ? { in: A.SOL_MINT, out: ST.token.id, inLamports: ST.quote.inAmount, outQuoted: ST.quote.outAmount, minOut: ST.quote.otherAmountThreshold, impactPct: +ST.quote.priceImpactPct * 100, slippageBps: ST.quote.slippageBps, route: A.routeLabel(ST.quote) } : null,
  };
  ST.hash = await sha256hex(canon(ST.receipt));
  A.scramble($('#vHash'), 'anima:1:' + ST.hash, 800);
}
$('#vShare').addEventListener('click', () => {
  if (!ST.receipt) return; const sym = ST.token && ST.token.symbol ? '$' + ST.token.symbol : short(ST.receipt.input.mint);
  const why = (ST.out && ST.out.reason || '').slice(0, 140);
  const text = `ANIMA read ${sym} and said ${ST.final}.${why ? `\n"${why}"` : ''}\nShe ran in my browser. Receipt anima:1:${ST.hash.slice(0, 16)}…\n${location.origin}`;
  open('https://x.com/intent/post?text=' + encodeURIComponent(text), '_blank', 'noopener');
});
$('#vSave').addEventListener('click', () => { if (!ST.receipt) return; keep({ hash: ST.hash, receipt: ST.receipt, sig: null }); toast('Receipt kept in this browser'); });
function keep(rec) { const all = load(RKEY, []); const i = all.findIndex(x => x.hash === rec.hash); if (i >= 0) all[i] = { ...all[i], ...rec }; else all.unshift(rec); save(RKEY, all.slice(0, 60)); paintMine(); }
function paintMine() {
  const all = load(RKEY, []), ul = $('#mineList'); $('#mineN').textContent = all.length;
  if (!all.length) { ul.innerHTML = '<li class="empty">None yet. Let her decide on a coin and keep the receipt.</li>'; return; }
  ul.innerHTML = all.map((r, i) => `<li><b class="${r.receipt.final === 'BUY' ? 'buy' : r.receipt.final === 'SELL' ? 'sell' : 'skip'}">${r.receipt.final}</b><span>${esc(r.receipt.input.symbol || short(r.receipt.input.mint))} · ${esc(new Date(r.receipt.input.at).toLocaleString())}${r.sig ? ' · sealed' : ''}</span><span class="acts">${r.sig ? `<a class="lnk" href="${A.solscan(r.sig)}" target="_blank" rel="noopener">Solscan</a>` : ''}<button class="lnk" type="button" data-rp="${i}">Replay</button><button class="lnk" type="button" data-ln="${i}">Link</button><button class="lnk" type="button" data-dl="${i}">JSON</button></span></li>`).join('');
}
$('#mineList').addEventListener('click', async e => {
  const all = load(RKEY, []), b = e.target.closest('button'); if (!b) return;
  const r = all[+(b.dataset.rp || b.dataset.ln || b.dataset.dl)]; if (!r) return;
  if (b.dataset.rp != null) { $('#rpIn').value = JSON.stringify(r.sig ? { ...r.receipt, _sig: r.sig } : r.receipt); replay(); }
  else if (b.dataset.ln != null) { const link = location.origin + location.pathname + '#r=' + await pack(canon(r.sig ? { ...r.receipt, _sig: r.sig } : r.receipt)); try { await navigator.clipboard.writeText(link); toast('Replay link copied'); } catch (er) { prompt('Copy the replay link', link); } }
  else dl(`anima-receipt-${r.hash.slice(0, 10)}.json`, JSON.stringify({ hash: r.hash, sig: r.sig, receipt: r.receipt }, null, 2));
});
const dl = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };

// the anatomy panel: her real last receipt when there is one, otherwise the field list
function paintJson(obj) {
  const lines = JSON.stringify(obj, null, 2).split('\n').map(l => esc(l)
    .replace(/^(\s*)(&quot;[^&]+&quot;)(:)/, '$1<span class="k">$2</span>$3')
    .replace(/: (&quot;.*&quot;)(,?)$/, ': <span class="s">$1</span>$2')
    .replace(/: (-?\d[\d.e+-]*|true|false|null)(,?)$/, ': <span class="n">$1</span>$2'));
  $('#anJson').innerHTML = lines.map((l, i) => `<span class="ln" style="animation-delay:${RM ? 0 : Math.min(i * 18, 1400)}ms">${l || ' '}</span>`).join('');
}
function pushAnatomy() { if (!ST.receipt) return; const r = JSON.parse(JSON.stringify(ST.receipt)); r.input.brief = r.input.brief.split('\n'); paintJson({ hash: ST.hash, receipt: r }); $('#anSrc').textContent = 'her last decision, live'; }
paintJson({ hash: 'SHA-256 of the receipt, keys sorted, no spaces', receipt: { v: 1, agent: 'ANIMA', soul: 'SHA-256 of her soul document', model: { file: C.model.file, sha256: C.model.sha256, rev: C.model.rev.slice(0, 7) }, runtime: C.runtime, sampling: S.doc.sampling, input: { mint: 'the coin', symbol: '', at: 'ISO time she read it', slot: 'Solana slot at that moment', brief: ['the exact text she read, line by line'] }, output: { text: 'exactly what she wrote', mode: 'schema: held to a JSON grammar' }, rules: { limits: 'the 12 limits in force', results: 'pass or fail for each' }, final: 'BUY or SKIP', trade: 'route, amounts and impact, when she trades' } });

// ---------------------------------------------------------------- quote + sign + seal
let tradeSize = 0;
async function prepTrade(size, R) {
  tradeSize = +size.toFixed(4); const vt = $('#vTrade'), q = $('#vQuote'); vt.hidden = false; q.innerHTML = 'Getting a Jupiter route…';
  try {
    const qq = await A.quote(A.SOL_MINT, ST.token.id, Math.round(tradeSize * 1e9), R.slippageBps);
    const impact = +qq.priceImpactPct * 100, dec = ST.token.decimals != null ? ST.token.decimals : 6, outUi = +qq.outAmount / Math.pow(10, dec);
    const imp = ST.rulesRes.find(x => x.id === 'impact'); imp.ok = impact <= R.maxPriceImpactPct; imp.have = impact.toFixed(2) + '%';
    const li = $$('#vRules li')[ST.rulesRes.indexOf(imp)]; if (li) { li.className = imp.ok ? 'ok' : 'no'; li.querySelector('i').textContent = imp.ok ? '✓' : '✕'; li.querySelector('code').innerHTML = `${esc(imp.have)} <small>${esc(imp.need)}</small>`; }
    if (!imp.ok) { ST.final = 'SKIP'; $('#vFinal').textContent = 'final: SKIP, price impact too high'; $('#vFinal').className = 'skip'; q.innerHTML = `Price impact would be <b>${impact.toFixed(2)}%</b>, over the ${R.maxPriceImpactPct}% limit. No trade.`; $('#tradeBtn').hidden = true; await sealReceipt(); pushAnatomy(); return; }
    ST.quote = qq; await sealReceipt(); pushAnatomy();
    q.innerHTML = `<b>${tradeSize} SOL</b> → about <b>${num(outUi, 2)} ${esc(ST.token.symbol)}</b> via ${esc(A.routeLabel(qq))}. Price impact <b>${impact.toFixed(2)}%</b>, slippage cap ${(R.slippageBps / 100).toFixed(2)}%, quoted in ${qq._ms} ms. The memo will read <code>anima:1:${ST.hash.slice(0, 12)}…</code>`;
    $('#tradeBtn').hidden = false; $('#tHint').textContent = WAL.acct ? 'Your wallet will show you the transaction first.' : 'Connect a wallet to sign.';
  } catch (e) { q.textContent = 'No route right now: ' + e.message; $('#tradeBtn').hidden = true; }
}
addEventListener('anima:wallet', () => { const h = $('#tHint'); if (h) h.textContent = WAL.acct ? 'Your wallet will show you the transaction first.' : 'Connect a wallet to sign.'; });
$('#tradeBtn').addEventListener('click', async () => {
  if (!WAL.acct) { A.pickWallet(); return; }
  if (!ST.quote || ST.final !== 'BUY') return;
  const btn = $('#tradeBtn'), hint = $('#tHint'); btn.disabled = true;
  try {
    const R = rulesNow(), W = window.solanaWeb3; if (!W) throw new Error('Signing library still loading');
    const bal = await rpc('getBalance', [WAL.acct.address]); if ((bal && bal.value) < Math.round(tradeSize * 1e9) + 1e7) throw new Error('Not enough SOL in this wallet for the trade plus fees');
    hint.textContent = 'Refreshing the route…';
    ST.quote = await A.quote(A.SOL_MINT, ST.token.id, Math.round(tradeSize * 1e9), R.slippageBps); await sealReceipt();
    const memo = 'anima:1:' + ST.hash;
    let bytes = await buildSwap(ST.quote, memo);
    if (bytes.length > 1232) { ST.quote = await A.quote(A.SOL_MINT, ST.token.id, Math.round(tradeSize * 1e9), R.slippageBps, 26); await sealReceipt(); bytes = await buildSwap(ST.quote, 'anima:1:' + ST.hash); }
    if (bytes.length > 1232) throw new Error('This route is too large to carry her memo. Try again in a moment.');
    hint.textContent = 'Check it in your wallet…';
    const sig = await A.signAndSend(bytes);
    hint.innerHTML = `Sent. Waiting for Solana… <a class="lnk" href="${A.solscan(sig)}" target="_blank" rel="noopener">Solscan</a>`;
    const ok = await A.confirmSig(sig);
    const trades = load(TKEY, []); trades.push({ t: Date.now(), sol: tradeSize, sig }); save(TKEY, trades.slice(-200));
    keep({ hash: ST.hash, receipt: ST.receipt, sig }); pushAnatomy();
    hint.innerHTML = `${ok ? 'Confirmed and sealed.' : 'Sent. Not confirmed yet.'} <a class="lnk" href="${A.solscan(sig)}" target="_blank" rel="noopener">See the memo on Solscan</a>`;
    toast(ok ? 'Trade sealed on Solana' : 'Sent, still confirming');
  } catch (e) { hint.textContent = /reject|cancel|denied/i.test(e.message) ? 'You declined in your wallet. Nothing was sent.' : e.message; }
  btn.disabled = false;
});
async function buildSwap(q, memo) { // q: any Jupiter quote; memo: anima:1:<receipt hash>
  const W = window.solanaWeb3, si = await A.swapInstructions(q, WAL.acct.address);
  const toIx = ix => new W.TransactionInstruction({ programId: new W.PublicKey(ix.programId), keys: ix.accounts.map(k => ({ pubkey: new W.PublicKey(k.pubkey), isSigner: k.isSigner, isWritable: k.isWritable })), data: A.b64ToBytes(ix.data) });
  const me = new W.PublicKey(WAL.acct.address);
  const ixs = [...(si.computeBudgetInstructions || []), ...(si.setupInstructions || []), si.swapInstruction, ...(si.cleanupInstruction ? [si.cleanupInstruction] : []), ...(si.otherInstructions || [])].map(toIx);
  ixs.push(new W.TransactionInstruction({ programId: new W.PublicKey(A.MEMO), keys: [{ pubkey: me, isSigner: true, isWritable: false }], data: new TextEncoder().encode(memo) }));
  if (C.tag) ixs.push(W.SystemProgram.transfer({ fromPubkey: me, toPubkey: new W.PublicKey(C.tag), lamports: 0 }));
  const alts = await Promise.all((si.addressLookupTableAddresses || []).map(async a => { const r = await rpc('getAccountInfo', [a, { encoding: 'base64' }]); return new W.AddressLookupTableAccount({ key: new W.PublicKey(a), state: W.AddressLookupTableAccount.deserialize(A.b64ToBytes(r.value.data[0])) }); }));
  const bh = await rpc('getLatestBlockhash', [{ commitment: 'confirmed' }]);
  const msg = new W.TransactionMessage({ payerKey: me, recentBlockhash: bh.value.blockhash, instructions: ixs }).compileToV0Message(alts);
  return new W.VersionedTransaction(msg).serialize();
}

// ---------------------------------------------------------------- positions: coins she bought for this wallet, read from the wallet, priced live
const priceIn = brief => { const m = /PRICE: \$([\d.,]+)/.exec(brief || ''); return m ? +m[1].replace(/,/g, '') : null; };
async function positions() {
  const L = $('#posList');
  if (!WAL.acct) { L.innerHTML = '<div class="empty">Connect a wallet to see her positions.</div>'; return; }
  const bought = load(RKEY, []).filter(r => r.sig && r.receipt.final === 'BUY' && r.receipt.kind !== 'exit');
  if (!bought.length) { L.innerHTML = '<div class="empty">She has not bought anything for this browser yet.</div>'; return; }
  L.innerHTML = '<div class="empty">Reading your wallet on Solana…</div>';
  try {
    const owner = WAL.acct.address, mints = [...new Set(bought.map(r => r.receipt.input.mint))];
    const res = await Promise.all([A.TOKEN, A.TOKEN22].map(p => rpc('getTokenAccountsByOwner', [owner, { programId: p }, { encoding: 'jsonParsed' }]).catch(() => ({ value: [] }))));
    const bal = {}; res.forEach(r => (r.value || []).forEach(a => { const i = a.account.data.parsed.info; if (mints.includes(i.mint)) { const t = i.tokenAmount; bal[i.mint] = { raw: (BigInt((bal[i.mint] || {}).raw || 0) + BigInt(t.amount)).toString(), ui: ((bal[i.mint] || {}).ui || 0) + (+t.uiAmountString || 0), dec: t.decimals }; } }));
    let px = {}; try { px = await A.priceOf(mints); } catch (e) { }
    L.innerHTML = mints.map(m => {
      const rs = bought.filter(r => r.receipt.input.mint === m), first = rs[rs.length - 1], sym = first.receipt.input.symbol || short(m), b = bal[m], now = px[m] && px[m].usdPrice, entry = priceIn(first.receipt.input.brief);
      const val = b && now ? b.ui * now : null, ch = now && entry ? (now / entry - 1) * 100 : null;
      return `<div class="pos"><i class="ti">${esc(sym[0])}</i><div><b>${esc(sym)}</b><small>${b ? num(b.ui, 2) + ' in wallet' : 'none in wallet'} · ${rs.length} buy${rs.length > 1 ? 's' : ''} sealed</small></div><div class="pv"><b>${usd(val, 2)}</b><small class="${ch >= 0 ? 'up' : 'dn'}">${ch == null ? '—' : pct(ch, 1) + ' since her first buy'}</small></div>${b && BigInt(b.raw) > 0n ? `<button class="btn ghost" type="button" data-exit="${esc(m)}">Sell to SOL</button>` : '<span></span>'}</div>`;
    }).join('');
    L.dataset.bal = JSON.stringify(bal);
  } catch (e) { L.innerHTML = `<div class="empty">${esc(e.message)}</div>`; }
}
$('#posRefresh').addEventListener('click', positions);
addEventListener('anima:wallet', () => { if (!$('.pane[data-p="pos"]').hidden) positions(); });
$$('.ctabs>button').forEach(b => b.addEventListener('click', () => { if (b.dataset.t === 'pos') positions(); }));
$('#posList').addEventListener('click', async e => {
  const b = e.target.closest('[data-exit]'); if (!b) return; const m = b.dataset.exit, bal = JSON.parse($('#posList').dataset.bal || '{}')[m]; if (!bal) return;
  b.disabled = true; const old = b.textContent; b.textContent = 'Quoting…';
  try {
    const R = rulesNow(), buys = load(RKEY, []).filter(r => r.sig && r.receipt.input.mint === m && r.receipt.final === 'BUY');
    const seal = async q => { const rec = { v: 1, agent: 'ANIMA', kind: 'exit', soul: await soulHash(), input: { mint: m, symbol: (buys[0] && buys[0].receipt.input.symbol) || '', at: new Date().toISOString(), amountRaw: bal.raw }, of: buys.map(r => r.hash), final: 'SELL',
      trade: { in: m, out: A.SOL_MINT, inRaw: q.inAmount, outLamports: q.outAmount, minOut: q.otherAmountThreshold, impactPct: +q.priceImpactPct * 100, slippageBps: q.slippageBps, route: A.routeLabel(q) } };
      const hash = await sha256hex(canon(rec)); return { rec, hash, bytes: await buildSwap(q, 'anima:1:' + hash) }; };
    let x = await seal(await A.quote(m, A.SOL_MINT, bal.raw, R.slippageBps));
    if (x.bytes.length > 1232) x = await seal(await A.quote(m, A.SOL_MINT, bal.raw, R.slippageBps, 26));
    if (x.bytes.length > 1232) throw new Error('This route is too large to carry the memo. Try again in a moment.');
    b.textContent = 'Check your wallet…';
    const sig = await A.signAndSend(x.bytes); b.textContent = 'Confirming…'; const ok = await A.confirmSig(sig);
    keep({ hash: x.hash, receipt: x.rec, sig });
    toast(ok ? 'Sold and sealed' : 'Sent, still confirming'); positions();
  } catch (er) { toast(/reject|cancel|denied/i.test(er.message) ? 'You declined in your wallet' : er.message); b.disabled = false; b.textContent = old; }
});

// ---------------------------------------------------------------- replay
const rstep = (k, cls, txt) => { const li = $(`#rpSteps li[data-k="${k}"]`); if (!li) return; li.className = cls || ''; li.querySelector('em').textContent = txt; };
async function replay() {
  ['hash', 'chain', 'soul', 'run', 'cmp'].forEach(k => rstep(k, '', '—'));
  let raw = $('#rpIn').value.trim(); if (!raw) { toast('Paste a receipt, a link or a signature'); return; }
  let rec = null, sig = null, claimed = null;
  try {
    const m = raw.match(/#r=([A-Za-z0-9_-]+)/); if (m) raw = await unpack(m[1]);
    if (isSig(raw)) { sig = raw; rec = null; }
    else { let j = JSON.parse(raw); if (j.receipt) { claimed = j.hash || null; sig = j.sig || null; j = j.receipt; } if (j._sig) { sig = j._sig; delete j._sig; } rec = j; }
  } catch (e) { rstep('hash', 'no', 'not a receipt'); return; }
  if (!rec && sig) {
    rstep('chain', 'run', 'reading the transaction…');
    try { const t = await A.memosOf(sig); const h = t && t.memos.map(x => (x.match(/anima:1:([0-9a-f]{64})/) || [])[1]).find(Boolean);
      if (!h) { rstep('chain', 'no', 'no anima memo in it'); return; }
      const mine = load(RKEY, []).find(x => x.hash === h);
      if (!mine) { rstep('chain', 'ok', 'memo found: ' + h.slice(0, 10) + '…'); rstep('hash', 'no', 'paste the receipt for this hash'); return; }
      rec = mine.receipt; claimed = h;
    } catch (e) { rstep('chain', 'no', e.message); return; }
  }
  const h = await sha256hex(canon(rec));
  rstep('hash', claimed && claimed !== h ? 'no' : 'ok', claimed && claimed !== h ? 'edited: hash differs' : h.slice(0, 16) + '…');
  if (claimed && claimed !== h) return;
  if (sig) {
    rstep('chain', 'run', 'reading Solana…');
    try { const t = await A.memosOf(sig); const found = t && t.memos.some(x => x.includes('anima:1:' + h)); rstep('chain', found ? 'ok' : 'no', found ? `in slot ${t.slot.toLocaleString('en-US')}` : 'memo hash does not match'); }
    catch (e) { rstep('chain', 'no', e.message); }
  } else rstep('chain', '', 'no transaction: a SKIP or an unsealed receipt');
  if (rec.kind === 'exit') { ['soul', 'run', 'cmp'].forEach(k => rstep(k, '', 'an exit by the owner: nothing for her to re-run')); return; }
  const sh = await soulHash(); const sameSoul = rec.soul === sh;
  rstep('soul', sameSoul ? 'ok' : 'no', sameSoul ? sh.slice(0, 12) + '…' : 'a different soul: ' + String(rec.soul).slice(0, 10) + '…');
  if (!sameSoul) return;
  if (mind.state !== 'awake') { rstep('run', 'run', 'waking her first…'); try { $('#wakeBtn').click(); await waitAwake(); } catch (e) { rstep('run', 'no', 'she could not wake: ' + e.message); return; } }
  rstep('run', 'run', 'thinking…');
  try {
    const res = await decide(rec.input.brief, () => { }, undefined, rec.output.mode || 'schema');
    rstep('run', 'ok', (res.ms / 1000).toFixed(1) + ' s');
    const same = res.text === rec.output.text;
    rstep('cmp', same ? 'ok' : 'no', same ? 'identical, ' + res.text.length + ' characters' : 'differs at character ' + firstDiff(res.text, rec.output.text));
  } catch (e) { rstep('run', 'no', e.message); }
}
const firstDiff = (a, b) => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return i; };
const waitAwake = () => new Promise((res, rej) => { const t0 = Date.now(); const iv = setInterval(() => { if (mind.state === 'awake') { clearInterval(iv); res(); } else if (mind.state === 'failed' || Date.now() - t0 > 600000) { clearInterval(iv); rej(new Error(mind.error || 'timeout')); } }, 400); });
$('#rpForm').addEventListener('submit', e => { e.preventDefault(); replay(); });
if (/#r=/.test(location.hash)) { $('#rpIn').value = location.href; setTimeout(() => { go('#receipts'); replay(); }, 1200); }

// ---------------------------------------------------------------- ask her
const chat = $('#chat');
function say(who, text) { const d = document.createElement('div'); d.className = 'msg ' + who; d.textContent = text; chat.append(d); chat.scrollTop = chat.scrollHeight; return d; }
$('#askForm').addEventListener('submit', async e => {
  e.preventDefault(); const q = $('#askQ').value.trim(); if (!q) return;
  if (mind.state !== 'awake') { toast('Wake her first'); go('#mindBox'); return; }
  if (mind.busy) { toast('She is still thinking'); return; }
  $('#askQ').value = ''; say('me', q); ST.chat.push({ role: 'user', content: q });
  const d = say('her', '…');
  try { const r = await ask(ST.chat, t => { d.textContent = t; chat.scrollTop = chat.scrollHeight; }); ST.chat.push({ role: 'assistant', content: r.text }); const s = document.createElement('small'); s.textContent = (r.ms / 1000).toFixed(1) + ' s on this device'; d.append(s); }
  catch (er) { d.className = 'msg sys'; d.textContent = /UTF-8/i.test(er.message) ? 'She lost her words halfway. Ask again.' : er.message; ST.chat.pop(); }
});

// ---------------------------------------------------------------- 03: soul
(async () => {
  const bytes = new TextEncoder().encode(ST.soulCanon).length, h = await soulHash();
  const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); A.scramble($('#soulHash'), h, 1100); A.scramble($('#modelHash'), C.model.sha256, 1300); carve(); } }, { threshold: .2 });
  io.observe($('#soul'));
  $('#soulBytes').textContent = bytes.toLocaleString('en-US') + ' bytes';
  $('#fpSoul').textContent = (h + ' ').repeat(3); $('#fpMind').textContent = (C.model.sha256 + ' ').repeat(3);
  const n = Math.ceil(bytes / 760);
  $('#soulTxNeed').textContent = `${n} memo transaction${n > 1 ? 's' : ''} to inscribe, about ${(n * 0.000005).toFixed(6)} SOL in fees`;
  const st = $('#inscState'), wh = $('#inscWhere');
  if (!C.soulTxs || !C.soulTxs.length) { st.textContent = 'not inscribed yet'; st.className = 'no'; wh.textContent = 'The soul goes on chain at launch. The transactions will be listed here, and this page will verify them itself.'; }
  else {
    try {
      const parts = []; let meta = null;
      for (const sig of C.soulTxs) { const t = await A.memosOf(sig); if (!t) throw new Error('transaction not found'); meta = meta || t; for (const m of t.memos) { const k = m.match(/^anima:soul:1:(\d+)\/(\d+):([\s\S]*)$/); if (k) parts[+k[1] - 1] = k[3]; } }
      const joined = parts.join(''), ok = joined === ST.soulCanon;
      st.textContent = ok ? 'inscribed · matches this site' : 'inscribed · does NOT match this site'; st.className = ok ? 'ok' : 'bad';
      wh.innerHTML = C.soulTxs.map((s, i) => `<a href="${A.solscan(s)}" target="_blank" rel="noopener">part ${i + 1}: ${short(s)}</a>`).join(' · ') + (meta ? ` · signed by ${esc(short(meta.signer))}${meta.time ? ' · ' + new Date(meta.time * 1000).toLocaleDateString() : ''}` : '');
    } catch (e) { st.textContent = 'could not read Solana right now'; st.className = 'no'; wh.textContent = e.message; }
  }
})();
function carve() {
  const el = $('#carve'), text = S.prompt; if (RM) { el.textContent = text; return; }
  let i = 0; const cur = document.createElement('span'); cur.className = 'cur'; el.textContent = ''; const tn = document.createTextNode(''); el.append(tn, cur);
  const step = () => { i = Math.min(text.length, i + 3 + (Math.random() * 3 | 0)); tn.textContent = text.slice(0, i); if (i < text.length) setTimeout(step, 16); else setTimeout(() => cur.remove(), 1800); };
  step();
}
$('#soulDl').addEventListener('click', () => dl('anima-soul-v1.json', ST.soulCanon));

// ---------------------------------------------------------------- 05: rules
const RULES = [
  ['maxSolPerTrade', 'Most per trade', 'The biggest single trade she can propose. If she asks for more, she gets this.', v => v + ' SOL', [0.005, 0.05, 0.005]],
  ['maxSolPerDay', 'Most per day', 'All her trades in the last 24 hours, added up, in this browser.', v => v + ' SOL', [0.01, 0.25, 0.01]],
  ['slippageBps', 'Slippage cap', 'How far the price may move between quote and fill before the swap fails instead.', v => (v / 100).toFixed(2) + '%', [10, 100, 10]],
  ['maxPriceImpactPct', 'Price impact', 'How much her own trade may move the price. Checked on the live quote.', v => v + '%', [0.25, 2, 0.25]],
  ['minLiquidityUsd', 'Minimum liquidity', 'Thin pools are easy to push and hard to leave.', v => big(v), [50000, 1000000, 50000]],
  ['minOrganicScore', 'Organic score', 'Jupiter\'s 0 to 100 measure of real, non-bot activity.', v => '≥ ' + v, [30, 90, 5]],
  ['maxTop10Pct', 'Top 10 holders', 'If ten wallets hold most of it, ten wallets decide the price.', v => '≤ ' + v + '%', [20, 50, 5]],
  ['minPoolAgeHours', 'Pool age', 'Brand new pools are where most rugs happen.', v => v < 48 ? v + ' h' : Math.round(v / 24) + ' d', [24, 720, 24]],
  ['cooldownMinutes', 'Cooldown', 'Time between two trades, so one bad hour can\'t compound.', v => v + ' min', [10, 120, 5]],
  ['requireMintAuthorityOff', 'Mint authority off', 'Nobody may be able to print more of the coin.', () => 'always', null],
  ['requireFreezeAuthorityOff', 'Freeze authority off', 'Nobody may be able to freeze her tokens in your wallet.', () => 'always', null],
  ['refuseToken2022Traps', 'No Token-2022 traps', 'No permanent delegate, transfer fee, transfer hook, default freeze, pause switch or non-transferable flag.', () => 'always', null],
];
function paintRules() {
  const R = rulesNow();
  $('#rgrid').innerHTML = RULES.map(([k, name, why, fmt, rng], i) => `<div class="rule rv" style="transition-delay:${RM ? 0 : (i % 3) * 70}ms"><div class="rh"><span>${String(i + 1).padStart(2, '0')}</span><b data-v="${k}">${esc(fmt(R[k]))}</b></div><h4>${esc(name)}</h4><p>${esc(why)}</p>${rng ? `<input type="range" min="${rng[0]}" max="${rng[1]}" step="${rng[2]}" value="${R[k]}" data-k="${k}" aria-label="${esc(name)}">` : '<span class="lock">locked in her soul</span>'}</div>`).join('');
  A.reveal($('#rgrid'));
}
paintRules();
$('#rgrid').addEventListener('input', e => {
  const k = e.target.dataset.k; if (!k) return; const mine = load(LKEY, {}); mine[k] = +e.target.value; save(LKEY, mine);
  const R = rulesNow(), row = RULES.find(x => x[0] === k); $(`[data-v="${k}"]`).textContent = row[3](R[k]);
  if (ST.token) { ST.brief = makeBrief(ST.token, ST.chain, R); $('#bText').textContent = ST.brief; }
});

// ---------------------------------------------------------------- 07: her ledger
let lgSeen = new Set(), lgT = null, lgOn = false;
const ago = t => { const s = Math.max(1, Math.round(Date.now() / 1000 - t)); return s < 60 ? s + ' s ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' d ago'; };
async function ledger() {
  if (!C.tag) return; $('#tagAddr').textContent = C.tag;
  try {
    const rows = await rpc('getSignaturesForAddress', [C.tag, { limit: 100, commitment: 'confirmed' }]);
    const list = (rows || []).map(r => ({ sig: r.signature, slot: r.slot, t: r.blockTime, err: !!r.err, h: ((r.memo || '').match(/anima:1:([0-9a-f]{64})/) || [])[1] || null })).filter(r => r.h);
    const ok = list.filter(r => !r.err), first = list[list.length - 1], last = list[0];
    A.countTo($('#lgN'), ok.length, x => Math.round(x).toLocaleString('en-US') + (rows && rows.length === 100 ? '+' : ''));
    $('#lgNote').textContent = list.length ? 'read from Solana just now' : 'none yet';
    $('#lgLast').textContent = last && last.t ? ago(last.t) : '—'; $('#lgLastSlot').textContent = last ? 'slot ' + last.slot.toLocaleString('en-US') : '—';
    $('#lgFirst').textContent = first && first.t ? new Date(first.t * 1000).toLocaleDateString() : '—'; $('#lgFirstSlot').textContent = first ? 'slot ' + first.slot.toLocaleString('en-US') : '—';
    $('#lgErr').textContent = (list.length - ok.length).toLocaleString('en-US');
    const ul = $('#lgList');
    if (!list.length) { ul.innerHTML = '<li class="empty">No sealed trades yet. The first one appears here the moment it lands on Solana.</li>'; }
    else ul.innerHTML = list.slice(0, 40).map((r, i) => `<li class="${lgSeen.size && !lgSeen.has(r.sig) ? 'new' : ''}" style="animation-delay:${RM ? 0 : Math.min(i, 12) * 45}ms"><time>${r.t ? ago(r.t) : '—'}</time><a class="lnk" href="${A.solscan(r.sig)}" target="_blank" rel="noopener">${short(r.sig)}</a><code class="${r.err ? 'bad' : ''}">${r.err ? 'failed · ' : ''}anima:1:${r.h}</code><button class="lnk" type="button" data-lg="${esc(r.sig)}">Replay</button></li>`).join('');
    list.forEach(r => lgSeen.add(r.sig));
  } catch (e) { $('#lgList').innerHTML = `<li class="empty">Solana could not be read right now (${esc(e.message)}).</li>`; }
  clearTimeout(lgT); if (lgOn) lgT = setTimeout(ledger, 30000);
}
$('#lgList').addEventListener('click', e => { const b = e.target.closest('[data-lg]'); if (!b) return; $('#rpIn').value = b.dataset.lg; go('#receipts'); replay(); });
new IntersectionObserver(es => { const on = es.some(x => x.isIntersecting); if (on && !lgOn) { lgOn = true; ledger(); } else if (!on) { lgOn = false; clearTimeout(lgT); } }, { rootMargin: '300px' }).observe($('#ledger'));

// ---------------------------------------------------------------- 08: what writing to Solana costs
let solUsd = null, cBytes = 0;
const PRESET = { soul: () => new TextEncoder().encode(ST.soulCanon).length, receipt: () => ('anima:1:' + '0'.repeat(64)).length, weights: () => C.model.bytes };
function calc() {
  const b = Math.max(0, Math.floor(cBytes)), rent = (b + 128) * 6960 / 1e9, tx = Math.max(1, Math.ceil(b / 800)), memo = tx * 5000 / 1e9;
  const f = x => x >= 100 ? x.toLocaleString('en-US', { maximumFractionDigits: 0 }) + ' SOL' : x >= 1 ? x.toFixed(2) + ' SOL' : x.toFixed(6) + ' SOL';
  $('#cRent').textContent = f(rent); $('#cMemo').textContent = f(memo); $('#cTx').textContent = tx.toLocaleString('en-US');
  $('#cRentUsd').textContent = solUsd ? '≈ ' + usd(rent * solUsd, rent * solUsd < 1 ? 4 : 0) : 'SOL price unavailable'; $('#cMemoUsd').textContent = solUsd ? '≈ ' + usd(memo * solUsd, memo * solUsd < 1 ? 4 : 2) : 'SOL price unavailable';
}
$$('.cin>button').forEach(b => b.addEventListener('click', () => { $$('.cin>button').forEach(x => x.classList.toggle('on', x === b)); cBytes = PRESET[b.dataset.b](); $('#cBytes').value = cBytes.toLocaleString('en-US'); calc(); }));
$('#cBytes').addEventListener('input', e => { cBytes = +String(e.target.value).replace(/[^\d]/g, '') || 0; $$('.cin>button').forEach(x => x.classList.remove('on')); calc(); });
cBytes = PRESET.soul(); $('#cBytes').value = cBytes.toLocaleString('en-US'); calc();

// ---------------------------------------------------------------- 09: live Solana, only polled while someone is looking
let liveOn = false, liveT = null;
let tapeT = null, lastS = null; const TS = [];
async function tape() {
  if (!liveOn || document.hidden) return;
  try {
    const t = performance.now(), sl = await rpc('getSlot', [{ commitment: 'confirmed' }]);
    A.countTo($('#lSlot'), sl, x => Math.round(x).toLocaleString('en-US'), 1200);
    if (!TS.length || sl > TS[TS.length - 1].s) { TS.push({ s: sl, t }); if (TS.length > 13) TS.shift(); }
    // averaged over the last half minute of polls, so one slow answer doesn't skew it
    if (TS.length > 2) { const a = TS[0], z = TS[TS.length - 1], n = z.s - a.s, dt = z.t - a.t; if (n > 0) $('#slotMs').textContent = `${n.toLocaleString('en-US')} slots in ${(dt / 1000).toFixed(1)} s · about ${Math.round(dt / n)} ms each, measured from here`; }
    if (!lastS || sl !== lastS.s) { const box = $('#tapeIn'), d = document.createElement('div'); d.className = 'sl'; d.innerHTML = `${sl.toLocaleString('en-US')}<small>${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</small>`; box.append(d); while (box.children.length > 9) box.firstChild.remove(); }
    lastS = { s: sl, t };
  } catch (e) { }
  clearTimeout(tapeT); tapeT = setTimeout(tape, 2500);
}
async function livePoll() {
  if (!liveOn || document.hidden) return;
  const tasks = [
    rpc('getRecentPerformanceSamples', [1]).then(r => { const s = r && r[0]; if (!s) return; A.countTo($('#lTps'), s.numTransactions / s.samplePeriodSecs, x => Math.round(x).toLocaleString('en-US')); spark(s.numTransactions / s.samplePeriodSecs, s.slot); $('#lTpsNv').textContent = s.numNonVoteTransactions != null ? Math.round(s.numNonVoteTransactions / s.samplePeriodSecs).toLocaleString('en-US') + ' / s are not votes' : 'last 60 s sample'; }).catch(() => { }),
    rpc('getEpochInfo', []).then(e => { $('#lEpoch').textContent = e.epoch.toLocaleString('en-US'); $('#lEpochP').textContent = (e.slotIndex / e.slotsInEpoch * 100).toFixed(1) + '% through'; }).catch(() => { }),
    solPrice(),
  ];
  await Promise.all(tasks);
  clearTimeout(liveT); liveT = setTimeout(livePoll, 8000);
}
const TPS = [];
function spark(v, slot) {
  if (TPS.length && TPS[TPS.length - 1].slot === slot) return; TPS.push({ v, slot }); if (TPS.length > 40) TPS.shift();
  const pl = $('#lSpk polyline'); if (!pl || TPS.length < 2) return; const vs = TPS.map(x => x.v), mn = Math.min(...vs), mx = Math.max(...vs), rg = (mx - mn) || 1;
  pl.setAttribute('points', TPS.map((x, i) => `${(i / (TPS.length - 1) * 200).toFixed(1)},${(32 - (x.v - mn) / rg * 28).toFixed(1)}`).join(' '));
}
async function solPrice() { try { const p = await A.priceOf([A.SOL_MINT]); const v = p && p[A.SOL_MINT] && p[A.SOL_MINT].usdPrice; if (v) { solUsd = v; A.countTo($('#lSol'), v, x => usd(x, 2)); $('#cSol').textContent = usd(v, 2); calc(); } } catch (e) { } }
new IntersectionObserver(es => { const on = es.some(x => x.isIntersecting); if (on && !liveOn) { liveOn = true; livePoll(); tape(); } else if (!on) { liveOn = false; clearTimeout(liveT); clearTimeout(tapeT); } }, { rootMargin: '200px' }).observe($('#live'));
document.addEventListener('visibilitychange', () => { if (!document.hidden && liveOn) { livePoll(); tape(); } });
solPrice();
async function marquee() {
  try {
    const arr = (await A.trending('toptrending', '1h', 24)).filter(t => t.id !== A.SOL_MINT && t.id !== A.USDC_MINT);
    if (!arr.length) throw new Error('empty');
    arr.forEach(t => { TOK[t.id] = t; });
    const one = arr.map(t => { const ch = t.stats1h && t.stats1h.priceChange; return `<button type="button" class="mq" data-m="${esc(t.id)}">${icon(t)}<b>${esc(t.symbol)}</b><small>${usd(t.usdPrice)}</small><small class="${ch >= 0 ? 'up' : 'dn'}">${pct(ch, 1)}</small></button>`; }).join('');
    $('#mqIn').innerHTML = one + one;
  } catch (e) { $('#mqIn').innerHTML = '<span class="empty">Jupiter is not answering right now.</span>'; }
}
$('#mqIn').addEventListener('click', e => { const b = e.target.closest('.mq'); if (!b) return; go('#mindBox'); pickCoin(b.dataset.m); });

// ---------------------------------------------------------------- 10: her own coin
async function tokenStats() {
  if (!C.ca || !isAddr(C.ca)) return;
  $('#tCa').textContent = C.ca;
  try {
    const p = await A.dex(C.ca); if (!p) throw new Error('no pairs yet');
    A.countTo($('#tPrice'), +p.priceUsd, x => usd(x)); const c = p.priceChange && p.priceChange.h24; const tc = $('#tCh'); tc.textContent = pct(c) + ' 24h'; tc.className = c >= 0 ? 'up' : 'dn';
    A.countTo($('#tMcap'), p.marketCap || p.fdv, big); A.countTo($('#tLiq'), p.liquidity && p.liquidity.usd, big); $('#tDex').textContent = p.dexId || '—';
    A.countTo($('#tVol'), p.volume && p.volume.h24, big); const tx = p.txns && p.txns.h24; $('#tTx').textContent = tx ? `${num(tx.buys)} buys · ${num(tx.sells)} sells` : '—';
  } catch (e) { $('#tDex').textContent = e.message; }
}
$('#tCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(C.ca); toast('Address copied'); } catch (e) { prompt('Copy the address', C.ca); } });
$('#tShow').addEventListener('click', () => { go('#mindBox'); pickCoin(C.ca); });

// ---------------------------------------------------------------- start
paintMine(); paintJournal(); refreshDecideBtn();
const lazy = (sel, fn) => { const el = $(sel); if (!el) return; const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: '600px' }); io.observe(el); };
lazy('#wake', () => loadList('toptrending'));
lazy('#live', marquee);
lazy('#token', tokenStats);
window.ANIMA_APP = { ST, pickCoin, checkRules, makeBrief, rulesNow, replay };
