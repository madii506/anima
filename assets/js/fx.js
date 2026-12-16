// ANIMA motion: a living background of inscription lines, scroll-driven reveals, the pipeline rail and her glass block.
(() => {
  'use strict';
  const { $, $$, RM, clamp } = window.ANIMA;
  const root = document.documentElement;
  const markRects = () => [...document.querySelectorAll('#mk rect')];

  // ---------------------------------------------------------------- no intro: the page is ready the moment it loads
  requestAnimationFrame(() => { root.classList.add('ready'); if (!RM) setTimeout(() => { const im = $('.hero-ph img'); if (im) im.classList.add('kb'); }, 2800); });
  // the closing mark draws itself the same way
  const endMk = $('.end-mk');
  if (endMk) { endMk.innerHTML = '<g fill="currentColor">' + markRects().map((r, i) => r.outerHTML.replace('<rect', `<rect style="transition-delay:${i * 60}ms"`)).join('') + '</g>';
    new IntersectionObserver((es, o) => { if (es.some(x => x.isIntersecting)) { $('#end').classList.add('vis'); o.disconnect(); } }, { threshold: .35 }).observe($('#end')); }

  // ---------------------------------------------------------------- her glass block in 3D near the end of the page
  const host3d = $('#end3d');
  if (host3d) {
    const io3 = new IntersectionObserver(es => { if (!es.some(x => x.isIntersecting)) return; io3.disconnect();
      try { const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return; } catch (e) { return; }
      import('./block3d.js').then(m => { if (m.mountBlock(host3d, RM)) { host3d.classList.add('on'); const h = document.createElement('span'); h.className = 'hint'; h.textContent = 'drag to turn her block'; host3d.append(h); } }).catch(() => { });
    }, { rootMargin: '700px' });
    io3.observe(host3d);
  }

  // ---------------------------------------------------------------- headings that inscribe themselves, reveals, counters
  // observe the heading's parent: a clipped element has no visible area, so it would never count as intersecting
  const insIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const h = e.target.classList.contains('ins') ? e.target : $('.ins', e.target); if (h) h.classList.add('vis'); insIO.unobserve(e.target); } }), { threshold: .3 });
  $$('.ins').forEach(h => RM ? h.classList.add('vis') : insIO.observe(h.parentElement));
  window.ANIMA.reveal();
  const rdIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { setTimeout(() => e.target.classList.add('clear'), 450); rdIO.unobserve(e.target); } }), { threshold: .5 });
  $$('.redact').forEach(el => RM ? el.classList.add('clear') : rdIO.observe(el));
  const cntIO = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; cntIO.unobserve(e.target); const n = +e.target.dataset.n; e.target.textContent = '0'; window.ANIMA.countTo(e.target, n, x => Math.round(x).toLocaleString('en-US'), 1600); }), { threshold: .5 });
  $$('.cnt').forEach(el => cntIO.observe(el));

  // ---------------------------------------------------------------- manifesto: words light up as you read down
  const mani = $('#mani'); let words = [];
  if (mani) { mani.innerHTML = mani.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); words = $$('.w', mani); if (RM) words.forEach(w => w.classList.add('lit')); }

  // ---------------------------------------------------------------- pipeline rail
  const stepsEl = $('#steps'), list = stepsEl && $('.steps-list', stepsEl), items = stepsEl ? $$('.st', stepsEl) : [], fill = $('#railFill'), dot = $('#railDot'), rail = stepsEl && $('.rail', stepsEl);

  // ---------------------------------------------------------------- the screen beside the steps: what each step really calls
  const SCR = [
    ['read', ['<span class="k">GET</span> lite-api.jup.ag/tokens/v2/search', '<span class="d">    ?query=</span><span class="v">&lt;mint&gt;</span>', ' ', '<span class="d">→</span> usdPrice · mcap · liquidity', '<span class="d">→</span> holderCount · organicScore', '<span class="d">→</span> stats5m · stats1h · stats24h', '<span class="d">→</span> audit.topHoldersPercentage', '<span class="d">→</span> firstPool.createdAt', ' ', '<span class="d">// fetched the second you ask, copied into the receipt</span>']],
    ['check the chain', ['<span class="k">getAccountInfo</span>(<span class="v">&lt;mint&gt;</span>, { encoding: <span class="v">"jsonParsed"</span> })', ' ', '<span class="d">owner</span>          Token or Token-2022', '<span class="d">mintAuthority</span>  must be <span class="g">null</span>', '<span class="d">freezeAuthority</span> must be <span class="g">null</span>', '<span class="d">extensions</span>     none of:', '  <span class="r">permanentDelegate</span> · <span class="r">transferHook</span>', '  <span class="r">transferFeeConfig</span> · <span class="r">pausableConfig</span>', '  <span class="r">defaultAccountState: frozen</span>', '  <span class="r">nonTransferable</span>']],
    ['think', ['<span class="d">system</span>  her soul, word for word', '<span class="d">user</span>    the brief, word for word', ' ', '<span class="k">temperature</span> <span class="v">0</span>   <span class="k">seed</span> <span class="v">1729</span>   <span class="k">max_tokens</span> <span class="v">160</span>', '<span class="k">response_format</span> json_schema, strict', ' ', '{ <span class="v">"action"</span>:     <span class="g">"BUY"</span> | <span class="r">"SKIP"</span>,', '  <span class="v">"size_sol"</span>:   number,', '  <span class="v">"confidence"</span>: 0 … 100,', '  <span class="v">"reason"</span>:     ≤ 180 characters }']],
    ['rules', ['<span class="g">✓</span> size within the cap', '<span class="g">✓</span> daily total within the cap', '<span class="g">✓</span> cooldown since the last trade', '<span class="g">✓</span> liquidity', '<span class="g">✓</span> organic score', '<span class="g">✓</span> top 10 holders', '<span class="g">✓</span> pool age', '<span class="g">✓</span> mint authority off', '<span class="g">✓</span> freeze authority off', '<span class="g">✓</span> no Token-2022 traps', '<span class="g">✓</span> slippage cap', '<span class="g">✓</span> price impact', '<span class="d">// one ✕ anywhere and the answer is SKIP</span>']],
    ['quote', ['<span class="k">GET</span> lite-api.jup.ag/swap/v1/quote', '<span class="d">  inputMint</span>   So111…1112 (SOL)', '<span class="d">  outputMint</span>  <span class="v">&lt;mint&gt;</span>', '<span class="d">  amount</span>      her size, in lamports', '<span class="d">  slippageBps</span> ≤ 100', '<span class="d">  maxAccounts</span> 40, room for her memo', ' ', '<span class="d">→</span> route · outAmount · priceImpactPct', '<span class="d">→</span> impact over the limit = <span class="r">SKIP</span>']],
    ['you sign', ['<div class="wal"><b>Approve transaction</b><div class="row"><span>Compute budget</span><span>Jupiter</span></div><div class="row"><span>Swap</span><span>SOL → coin</span></div><div class="row"><span>Memo</span><span>anima:1:…</span></div><div class="btns"><span>Reject</span><span>Approve</span></div></div>', ' ', '<span class="d">// your wallet, your keys, your click</span>']],
    ['seal', ['<span class="k">Instruction</span>  Memo Program', '<span class="d">program</span>      MemoSq4g…fcHr', '<span class="d">data</span>', '<span class="v">anima:1:&lt;sha256 of the receipt&gt;</span>', ' ', '<span class="d">receipt</span> = brief + soul + model + sampling', '          + her answer + rule results + route', ' ', '<span class="d">// change one byte of the receipt and the hash in this', '// transaction stops matching it</span>']],
  ];
  const scrB = $('#scrB'), scrT = $('#scrT'); let scrI = -1;
  const showScr = i => { if (!scrB || i === scrI) return; scrI = i; const [t, lines] = SCR[i]; scrT.textContent = (i + 1) + ' · ' + t; scrB.innerHTML = lines.map((l, k) => `<span class="l" style="animation-delay:${RM ? 0 : k * 70}ms">${l}</span>`).join(''); };
  showScr(0);

  // ---------------------------------------------------------------- nav, progress, parallax, active link: one scroll handler
  const fpRows = $$('.fp-row'), fp = $('#fp');
  const nav = $('#nav'), prog = $('#prog'), heroImg = $('.hero-ph'), heroIn = $('.hero-in'), links = $$('.links a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let lastY = scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    const y = scrollY, H = innerHeight, max = document.documentElement.scrollHeight - H;
    if (prog) prog.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (nav) { const menuOpen = !$('#menu').hidden; nav.classList.toggle('up', !menuOpen && y > H * .6 && y > lastY + 4); if (y < lastY - 4 || y < 80) nav.classList.remove('up'); }
    lastY = y;
    if (!RM && heroImg && y < H * 1.2) { heroImg.style.transform = `translate3d(0,${y * .28}px,0) scale(${1 + y / H * .06})`; if (heroIn) heroIn.style.opacity = String(clamp(1 - y / (H * .55), 0, 1)); }
    if (words.length && !RM) { const r = mani.getBoundingClientRect(), p = clamp((H * .82 - r.top) / (r.height + H * .25), 0, 1), n = Math.round(p * words.length); words.forEach((w, i) => w.classList.toggle('lit', i < n)); }
    if (list && rail) {
      const r = list.getBoundingClientRect(), p = clamp((H * .5 - r.top) / r.height, 0, 1);
      const rh = rail.getBoundingClientRect().height; if (fill) fill.style.height = (p * 100).toFixed(2) + '%'; if (dot) dot.style.transform = `translateY(${(p * rh).toFixed(1)}px)`;
      let best = 0, bd = 1e9; items.forEach((it, i) => { const b = it.getBoundingClientRect(), d = Math.abs(b.top + b.height / 2 - H * .5); if (d < bd) { bd = d; best = i; } });
      items.forEach((it, i) => it.classList.toggle('on', RM || i === best)); showScr(best);
    }
    if (fp && fpRows.length && !RM) { const r = fp.getBoundingClientRect(); if (r.bottom > -200 && r.top < H + 200) { const t = (H - r.top) / (H + r.height); fpRows.forEach(row => { const d = +row.dataset.dir, w = row.scrollWidth / 3; row.style.transform = `translate3d(${(d < 0 ? -w * .15 - t * w * .55 : -w * .7 + t * w * .55).toFixed(1)}px,0,0)`; }); } }
    let cur = null; secs.forEach((s, i) => { const b = s.getBoundingClientRect(); if (b.top < H * .4 && b.bottom > H * .4) cur = links[i]; });
    links.forEach(a => a.classList.toggle('on', a === cur));
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll); onScroll();

  // ---------------------------------------------------------------- buttons lean toward the pointer, cards follow it with light
  if (!RM && matchMedia('(hover: hover)').matches) {
    document.addEventListener('pointermove', e => {
      const b = e.target.closest && e.target.closest('.mag');
      $$('.mag.pulled').forEach(x => { if (x !== b) { x.style.transform = ''; x.classList.remove('pulled'); } });
      if (b && !b.disabled) { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 10}px,${((e.clientY - r.top) / r.height - .5) * 8}px)`; b.classList.add('pulled'); }
      const c = e.target.closest && e.target.closest('.rule,.wcard,.lm,.lc,.sf,.oo,.hm');
      if (c) { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
    }, { passive: true });
  }

  // ---------------------------------------------------------------- dust in the window light over the hero photo
  const mc = $('#motes');
  if (mc && !RM) {
    const mx2 = mc.getContext('2d'); let mw = 0, mh = 0, motes = [], mraf = 0, mlast = 0, heroOn = true;
    const msize = () => { const d = Math.min(devicePixelRatio || 1, 1.5); mw = mc.clientWidth; mh = mc.clientHeight; mc.width = mw * d; mc.height = mh * d; mx2.setTransform(d, 0, 0, d, 0, 0);
      const n = mw < 700 ? 46 : 110; motes = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: .6 + Math.random() * 1.7, s: .00003 + Math.random() * .0001, ph: Math.random() * 6.28, a: .4 + Math.random() * .6 })); };
    // the light pool sits right of centre on wide screens, centred on phones
    const pool = () => mw < 720 ? [.56, .5, .46] : [.66, .56, .34];
    const mframe = t => { mraf = requestAnimationFrame(mframe); if (!heroOn || t - mlast < 33) return; const dt = Math.min(64, t - mlast); mlast = t; mx2.clearRect(0, 0, mw, mh); const [px, py, pr] = pool();
      for (const m of motes) { m.y -= m.s * dt; m.x += Math.sin(t / 2400 + m.ph) * .00005 * dt; if (m.y < 0) { m.y = 1; m.x = Math.random(); }
        const dx = (m.x - px) / pr, dy = (m.y - py) / (pr * 1.25), f = Math.min(1, 1.4 * Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy))); if (f <= 0) continue;
        const a = m.a * f * (.55 + .45 * Math.sin(t / 900 + m.ph)); const X = m.x * mw, Y = m.y * mh; mx2.fillStyle = `rgba(214,226,245,${(a * .16).toFixed(3)})`; mx2.beginPath(); mx2.arc(X, Y, m.r * 3.2, 0, 6.283); mx2.fill(); mx2.fillStyle = `rgba(232,240,252,${a.toFixed(3)})`; mx2.beginPath(); mx2.arc(X, Y, m.r, 0, 6.283); mx2.fill(); } };
    msize(); addEventListener('resize', msize); mraf = requestAnimationFrame(mframe);
    new IntersectionObserver(es => { heroOn = es.some(e => e.isIntersecting); }).observe($('#hero'));
  }

  // ---------------------------------------------------------------- background: rows of short inscription lines drifting in the dark,
  // brighter near the pointer like a window light moving across stone
  const cv = $('#bg'); if (!cv) return;
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, rows = [], mx = -1e4, my = -1e4, tmx = -1e4, tmy = -1e4, vel = 0, lastSY = scrollY, raf = 0, last = 0;
  function build() {
    dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    rows = []; const gap = W < 700 ? 30 : 26;
    for (let y = gap / 2; y < H + gap; y += gap) {
      const segs = []; let x = -Math.random() * 120;
      while (x < W + 240) { const w = 14 + Math.random() * 90; segs.push([x, w, .25 + Math.random() * .75]); x += w + 10 + Math.random() * 70; }
      rows.push({ y, segs, sp: (Math.random() * .5 + .15) * (Math.random() < .5 ? -1 : 1), off: 0, h: Math.random() < .12 ? 2 : 1 });
    }
  }
  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return; const dt = Math.min(64, t - last) / 16.7; last = t;
    const sy = scrollY; vel = vel * .9 + Math.abs(sy - lastSY) * .1; lastSY = sy;
    mx += (tmx - mx) * .08; my += (tmy - my) * .08;
    ctx.clearRect(0, 0, W, H);
    const shift = (sy * .12) % 26, boost = Math.min(1, vel / 40);
    for (const r of rows) {
      r.off += r.sp * dt * (1 + boost * 4);
      const y = ((r.y - shift) % (H + 26) + H + 26) % (H + 26) - 13;
      for (const [x0, w, a] of r.segs) {
        let x = (x0 + r.off) % (W + 240); if (x < -240) x += W + 240;
        const dx = x + w / 2 - mx, dy = y - my, near = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 320);
        const al = .022 * a + near * .16 * a + boost * .03 * a;
        if (al < .01) continue;
        ctx.fillStyle = `rgba(242,237,227,${al.toFixed(3)})`; ctx.fillRect(x, y, w, r.h);
      }
    }
  }
  build(); addEventListener('resize', () => { cancelAnimationFrame(raf); build(); raf = requestAnimationFrame(frame); });
  addEventListener('pointermove', e => { tmx = e.clientX; tmy = e.clientY; if (mx < -1e3) { mx = tmx; my = tmy; } }, { passive: true });
  if (RM) { frame(100); cancelAnimationFrame(raf); }
  else { raf = requestAnimationFrame(frame); document.addEventListener('visibilitychange', () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(frame); }); }
})();
