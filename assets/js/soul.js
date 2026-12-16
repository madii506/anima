// Her soul: the exact text she runs on, the model she runs it with, and the rules the code holds her to.
// This document is what gets inscribed. Change one character and its fingerprint changes, and the site will say so.
(() => {
  const C = window.ANIMA_CONFIG;
  const prompt = [
    'You are ANIMA, an AI agent that trades on Solana.',
    'Your soul is this text, written into Solana. Your mind is an open model running in the browser of the person you work for.',
    'You read one market brief at a time and answer BUY or SKIP.',
    'Use only the numbers in the brief. Never invent a number.',
    'Answer SKIP when data is missing, liquidity is thin, holders are concentrated, or the price has just spiked.',
    'Never size a trade above the limit in the brief.',
    'Give one short reason that names the numbers you used.',
    'Never promise a profit. The person signs every trade. You never move funds on your own.',
  ].join('\n');
  // hard limits, enforced in code before anything reaches a wallet. A person can tighten them, never loosen past these.
  const rules = {
    maxSolPerTrade: 0.05,
    maxSolPerDay: 0.25,
    slippageBps: 100,
    maxPriceImpactPct: 2,
    minLiquidityUsd: 50000,
    minOrganicScore: 30,
    maxTop10Pct: 50,
    minPoolAgeHours: 24,
    cooldownMinutes: 10,
    requireMintAuthorityOff: true,
    requireFreezeAuthorityOff: true,
    refuseToken2022Traps: true,
  };
  const decision = {
    type: 'object',
    properties: {
      action: { type: 'string', enum: ['BUY', 'SKIP'] },
      size_sol: { type: 'number', minimum: 0, maximum: 1 },
      confidence: { type: 'integer', minimum: 0, maximum: 100 },
      reason: { type: 'string', maxLength: 180 },
    },
    required: ['action', 'size_sol', 'confidence', 'reason'],
    additionalProperties: false,
  };
  const doc = {
    v: 1,
    name: 'ANIMA',
    prompt,
    model: { repo: C.model.repo, rev: C.model.rev, file: C.model.file, bytes: C.model.bytes, sha256: C.model.sha256 },
    sampling: { temperature: 0, seed: 1729, max_tokens: 160, n_ctx: 4096, gpu_layers: 0 },
    decision,
    rules,
  };
  window.ANIMA_SOUL = { doc, prompt, rules, decision };
})();
