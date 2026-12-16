// Writes ANIMA's soul into memo transactions: anima:soul:1:<part>/<count>:<text>. Read back and verified by the home page.
(async () => {
  'use strict';
  const A = window.ANIMA, { $, esc, toast } = A;
  const text = A.canon(window.ANIMA_SOUL.doc), CH = 760;
  const parts = []; for (let i = 0; i < text.length; i += CH) parts.push(text.slice(i, i + CH));
  const memos = parts.map((p, i) => `anima:soul:1:${i + 1}/${parts.length}:${p}`);
  $('#iDoc').textContent = text; $('#iBytes').textContent = new TextEncoder().encode(text).length.toLocaleString('en-US') + ' bytes';
  $('#iHash').textContent = await A.sha256hex(text);
  $('#iParts').textContent = `${parts.length} transaction${parts.length > 1 ? 's' : ''} · about ${(parts.length * 0.000005).toFixed(6)} SOL in fees`;
  A.reveal();
  // the background lines from the home page, without the rest of the page's motion
  const cv = $('#bg'), ctx = cv.getContext('2d'); const draw = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    for (let y = 13; y < innerHeight; y += 26) { let x = -Math.random() * 100; while (x < innerWidth) { const w = 14 + Math.random() * 90; ctx.fillStyle = `rgba(242,237,227,${(.012 + Math.random() * .02).toFixed(3)})`; ctx.fillRect(x, y, w, 1); x += w + 10 + Math.random() * 70; } } };
  draw(); addEventListener('resize', draw);
  const log = (t, cls) => { const li = document.createElement('li'); li.className = cls || ''; li.innerHTML = t; $('#iLog').append(li); };
  const sigs = [];
  $('#iGo').addEventListener('click', async () => {
    if (!A.WAL.acct) { A.pickWallet(); return; }
    const b = $('#iGo'); b.disabled = true;
    try {
      for (let i = sigs.length; i < memos.length; i++) {
        log(`part ${i + 1}/${memos.length}: waiting for your signature…`);
        const bytes = await A.memoTx(memos[i]);
        const sig = await A.signAndSend(bytes);
        log(`part ${i + 1}/${memos.length}: sent <a class="lnk" href="${A.solscan(sig)}" target="_blank" rel="noopener">${esc(A.short(sig))}</a>`);
        const ok = await A.confirmSig(sig);
        log(`part ${i + 1}/${memos.length}: ${ok ? 'confirmed' : 'sent, not confirmed yet'}`, ok ? 'ok' : '');
        sigs.push(sig);
      }
      $('#iOut').hidden = false; $('#iCfg').textContent = `soulTxs: [${sigs.map(s => `'${s}'`).join(', ')}],`;
      toast('Her soul is on Solana');
    } catch (e) { log(/reject|cancel|denied/i.test(e.message) ? 'Declined in the wallet. Nothing more was sent.' : esc(e.message), 'no'); }
    b.disabled = false; b.textContent = sigs.length < memos.length ? 'Continue' : 'Done';
  });
  $('#iCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#iCfg').textContent); toast('Copied'); } catch (e) { prompt('Copy this', $('#iCfg').textContent); } });
})();
