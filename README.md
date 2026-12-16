# ANIMA

The first inscribed LLM agent that trades on Solana. Static site + one Vercel function (`api/rpc.js`).

## What is real

- **Her mind**: LFM2.5-350M by Liquid AI (open weights, LFM Open License v1.0), file `LFM2.5-350M-Q4_K_M.gguf`,
  229,312,224 bytes, SHA-256 `7e6f72643caafc9a68256686638c4d7916f2cec76d1df478d4c3ddcd95a6aed4`, pinned to Hugging Face
  revision `657e078c94084481950a2d555a941481f715536b`. "Wake her" streams the file from Hugging Face, hashes every byte,
  refuses anything with another fingerprint, caches it in the browser (Cache API) and runs it with wllama 4.1.0
  (llama.cpp compiled to WebAssembly, vendored in `assets/vendor/wllama`). CPU only (`n_gpu_layers: 0`) so replays match.
- **Decisions**: the brief is built from Jupiter's token API + the mint account read on Solana (Token-2022 traps).
  The model answers with temperature 0, seed 1729, held to a JSON schema (grammar). If a browser's runtime can't build
  the grammar, she falls back to asking for the same JSON in words; the receipt records which mode was used.
- **Rules**: 12 hard limits in code (`assets/js/soul.js`), checked after she answers. Any fail = SKIP.
  Visitors can tighten them in their browser, never loosen past the soul.
- **Trades**: Jupiter `swap/v1/quote` + `swap-instructions`, assembled into one v0 transaction with a Memo instruction
  `anima:1:<sha256 of the receipt>` and a 0-lamport transfer to the tag address (`tag` in `config.js`, a public key whose
  secret was never kept). The visitor signs in Phantom, Solflare, Backpack (Wallet Standard). No keys anywhere.
- **Her ledger**: `getSignaturesForAddress(tag)` lists every sealed trade from every browser, with the memo, straight from
  Solana. Anyone can write to the tag, so each row has Replay.
- **Positions**: the connected wallet's token accounts (Token + Token-2022) for the coins she bought in this browser, priced
  by Jupiter. "Sell to SOL" is sealed the same way, as an exit receipt (`kind: "exit"`) with its hash in the memo.
- **Speed**: after waking, one fixed prompt is timed on the visitor's device (llama.cpp timings: tokens/s read and written).
- **Receipts & replay**: every decision makes a receipt (brief, fingerprints, sampling, output, rule results, trade).
  Replay re-hashes it, finds the hash in the trade's memo on Solana, re-runs her on the same brief, compares the text.
- **Her soul on chain**: `/inscribe` writes the soul document (canonical JSON, 1,558 bytes) as 3 memo transactions
  (`anima:soul:1:<part>/<count>:<text>`, about 0.000015 SOL). Soul fingerprint today:
  `25625b09c86f6700332b7e99e892fbfb98dbe68ff84df785783e7a0b99ccb5f0`.

## Before launch

1. Deploy (below). Then open `https://<your-domain>/inscribe`, connect the dev wallet, press Inscribe, sign 3 times.
2. Copy the `soulTxs: [...]` line it shows into `assets/js/config.js`. Push. The Soul section turns to
   "inscribed · matches this site" by reading Solana itself.
3. At launch set `ca` (and `x`) in `assets/js/config.js`. Buy, Chart and the $ANIMA section appear only then.
   Buy defaults to `https://pump.fun/coin/<ca>`; set `buy` to point elsewhere.
4. `og:image` / `twitter:image` in `index.html` point to `https://anima-livid-psi.vercel.app/og.jpg`. Change them if the domain changes.

Do not edit `assets/js/soul.js` after inscribing: one changed character changes the fingerprint and the site will say
the inscription does not match.

## Deploy

GitHub web upload (root files, then `api/`, then each folder under `assets/`), import the repo in Vercel, Deploy.
No environment variables needed. Optional: `RPC_URL` = a private Solana RPC (e.g. a free Helius key) for steadier reads.

## Files

- `index.html` · `inscribe.html` · `404.html` · `vercel.json` (CSP allows Jupiter, DEX Screener, Hugging Face; wasm + blob worker)
- `assets/js/config.js` (the values you set) · `soul.js` (her soul) · `core.js` (data, wallets, hashing) · `mind.js` (the model)
  · `app.js` (the page) · `fx.js` (motion) · `inscribe.js`
- `assets/vendor/` wllama 4.1.0 (MIT), web3.js, a SHA-256 build of @noble/hashes (MIT)
- `api/rpc.js` read-only Solana RPC proxy (allow-listed methods, falls back across public nodes)
