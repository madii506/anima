// GET /api/art?n=&v=&s=&m=&c= : a small fixed set of brand images (horse photos for the next project), made by FLUX
// through Vercel's AI Gateway with this deployment's own OIDC token, then cached by Vercel's CDN for a year.
// Fixed prompts only: nothing arbitrary can be generated here, and every allowed URL is billed at most once.
const PROMPTS = [
  // 0: wide, two horses in profile running right, like a movie poster
  'Ultra-wide cinematic photograph for a 3:1 banner. Two black Friesian horses galloping at full speed to the right. On the right third, a huge close-up of a black stallion\'s head and neck in profile, sharp glossy eye, flared nostril, long wavy mane streaming back in the wind across the top of the frame. On the far left, a second black horse\'s head and neck in profile, also running right. Strong horizontal motion blur in the background and a blurred herd behind them. Black-and-white photograph, deep blacks, bright highlights on the wet glossy coat and the mane, very high contrast, fine film grain. The middle of the frame is calmer and darker. No text, no letters, no logos, no riders, no saddles, no bridles, no people.',
  // 1: wide, a packed herd stampeding right
  'Ultra-wide cinematic photograph for a 3:1 banner of a tightly packed herd of black horses stampeding to the right, heads and wind-blown manes in the foreground, legs and background smeared by heavy motion blur, low camera angle, dust in the air. Black-and-white photograph, deep blacks, glossy highlights, very high contrast, fine film grain. No text, no letters, no logos, no riders, no saddles, no bridles, no people.',
  // 2: square, a horse's head in profile for the profile picture
  'Studio portrait photograph of a black Friesian stallion\'s head and upper neck in profile facing right, sharp glossy eye, flared nostril, long wavy mane flowing back as if in wind, dramatic rim light outlining the face, plain pure black background, the head centred with space around it. Black-and-white photograph, very high contrast, glossy highlights, fine film grain. No bridle, no halter, no text, no letters, no logos, no people.',
  // 3: wide, one horse filling the frame, head on the right
  'Ultra-wide cinematic close-up photograph for a 3:1 banner of one black horse galloping to the right: the head in profile on the right third, the arched neck and a long mane flying back across the frame, the background a smear of motion blur. Black-and-white photograph, deep blacks, bright glossy highlights, very high contrast, fine film grain. No text, no letters, no logos, no riders, no saddles, no bridles, no people.',
];
const SIZES = { wide: [2048, 688], sq: [1024, 1024] };
const MODELS = { f2: 'bfl/flux-2-pro', f31: 'bfl/flux-3.1-image', ultra: 'bfl/flux-pro-1.1-ultra' };
const KEYS = new Set(['n', 'v', 's', 'm', 'c']);

const fail = (res, code, msg) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify({ ok: false, error: String(msg).slice(0, 600) })); };

module.exports = async (req, res) => {
  const u = new URL(req.url, 'http://local');
  if ([...u.searchParams.keys()].some(k => !KEYS.has(k))) return fail(res, 400, 'unknown parameter');
  const n = Number(u.searchParams.get('n')), v = Number(u.searchParams.get('v') || 0), s = u.searchParams.get('s') || 'wide', m = u.searchParams.get('m') || 'f2', c = Number(u.searchParams.get('c') || 0);
  if (!Number.isInteger(n) || !PROMPTS[n] || !Number.isInteger(v) || v < 0 || v > 5 || !SIZES[s] || !MODELS[m] || ![0, 1, 2].includes(c)) return fail(res, 400, 'not one of the fixed images');
  const token = req.headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) return fail(res, 500, 'no AI Gateway token on this deployment');
  const [w, h] = SIZES[s];
  const bfl = { outputFormat: 'jpeg', safetyTolerance: 2, seed: 4100 + v };
  // three request shapes, in case a model wants its size said differently
  if (c === 1) Object.assign(bfl, { width: w, height: h });
  if (c === 2) Object.assign(bfl, { aspectRatio: s === 'wide' ? '21:9' : '1:1' });
  const body = { model: MODELS[m], prompt: PROMPTS[n], n: 1, response_format: 'b64_json', providerOptions: { blackForestLabs: bfl } };
  if (c === 0) body.size = `${w}x${h}`;
  try {
    const r = await fetch('https://ai-gateway.vercel.sh/v1/images/generations', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token }, body: JSON.stringify(body), signal: AbortSignal.timeout(57000) });
    const j = await r.json().catch(() => null);
    const d = j && j.data && j.data[0];
    if (!r.ok || !d || !d.b64_json) return fail(res, 502, (j && j.error && (j.error.message || JSON.stringify(j.error))) || ('gateway answered ' + r.status));
    res.statusCode = 200;
    res.setHeader('content-type', 'image/jpeg');
    res.setHeader('cache-control', 'public, max-age=31536000, s-maxage=31536000, immutable');
    res.setHeader('access-control-allow-origin', '*');
    res.end(Buffer.from(d.b64_json, 'base64'));
  } catch (e) { return fail(res, 504, e.name === 'TimeoutError' ? 'the image took too long' : e.message); }
};
module.exports.config = { maxDuration: 60 };
