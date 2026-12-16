// ANIMA: the few values you set by hand. Everything else on the site is read live.
window.ANIMA_CONFIG = {
  // $ANIMA mint address. Leave empty until launch: the token section, Buy and Chart stay hidden until it is set.
  ca: '',
  // Your X profile, e.g. 'https://x.com/yourhandle'. Hidden while empty.
  x: '',
  // Optional: where Buy points. Empty = https://pump.fun/coin/<ca>
  buy: '',
  // A public address that belongs to nobody. Every sealed trade sends it 0 SOL, so Solana lists them all under it.
  tag: 'EQcmpQD8t9kYcmb1qxuH6yXkPo83WL8jfCs87ZPphUdL',
  // The signatures of the memo transactions that hold her soul, in order (see /inscribe). Empty = "not inscribed yet".
  soulTxs: [],
  // Her mind: an open model, pinned to one exact file. The site refuses to load anything with another fingerprint.
  model: {
    name: 'LFM2.5-350M',
    maker: 'Liquid AI',
    repo: 'LiquidAI/LFM2.5-350M-GGUF',
    rev: '657e078c94084481950a2d555a941481f715536b',
    file: 'LFM2.5-350M-Q4_K_M.gguf',
    bytes: 229312224,
    sha256: '7e6f72643caafc9a68256686638c4d7916f2cec76d1df478d4c3ddcd95a6aed4',
    params: 354483968,
    quant: 'Q4_K_M',
    arch: 'lfm2 (hybrid)',
    ctxTrain: 128000,
    license: 'LFM Open License v1.0',
  },
  runtime: 'wllama 4.1.0 (llama.cpp, WebAssembly)',
};
