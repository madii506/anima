// GET /api/art?n=&v=&s=&m=&c= : a small fixed set of brand images (horse photos, then AI-agent photos for the next projects), made by FLUX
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
  // 4: wide, two faceless AI robots face each other in profile, a calm gap in the middle for a wordmark
  'Ultra-wide cinematic photograph for a 3:1 banner. Two sleek humanoid AI robots face each other in profile: one on the left third facing right, one on the right third facing left, each shown from the shoulders up, a calm dark gap in the middle third. Each robot has a smooth seamless glossy white ceramic head with no human features (no eyes, no mouth, no nose), only a thin glowing horizontal light line across a black glass visor where the eyes would be. Fine panel seams on the skull, an exposed mechanical neck of thin cables and pistons. Strong horizontal motion blur streaks behind them. Black-and-white photograph, deep blacks, bright specular highlights on the glossy ceramic, very high contrast, fine film grain. No text, no letters, no logos, no humans.',
  // 5: wide, two porcelain androids with closed eyes face each other in profile
  'Ultra-wide cinematic photograph for a 3:1 banner. Two humanoid AI androids face each other in profile: one on the left third facing right, one larger on the right third facing left, shoulders up, a calm dark gap in the middle third. Each android has a serene sculpted white porcelain face with the eyes closed, visible panel seams across the cheek and skull, no hair, and an exposed mechanical neck of thin cables and pistons. Strong horizontal motion blur streaks behind them. Black-and-white photograph, deep blacks, bright specular highlights on the glossy porcelain, very high contrast, fine film grain. No text, no letters, no logos, no real people.',
  // 6: wide, a packed crowd of faceless robots striding right
  'Ultra-wide cinematic photograph for a 3:1 banner of a tightly packed crowd of identical sleek white humanoid robots striding to the right in profile, heads and shoulders in the foreground, smooth faceless glossy ceramic heads each with a thin glowing light line across a black glass visor, everything behind smeared by heavy horizontal motion blur, low camera angle. Black-and-white photograph, deep blacks, glossy highlights, very high contrast, fine film grain. No text, no letters, no logos, no humans.',
  // 7: wide, one faceless robot head large on the right third facing left
  'Ultra-wide cinematic close-up photograph for a 3:1 banner of one sleek white humanoid AI robot in profile facing left: the head and neck large on the right third, a smooth faceless glossy ceramic head with a thin glowing light line across a black glass visor, fine panel seams, an exposed mechanical neck of cables and pistons, the rest of the frame a dark smear of horizontal motion blur. Black-and-white photograph, deep blacks, bright specular highlights, very high contrast, fine film grain. No text, no letters, no logos, no humans.',
];
const SIZES = { wide: [2048, 688], xl: [3072, 1024], sq: [1024, 1024] };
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
  if (c === 2) Object.assign(bfl, { aspectRatio: s === 'sq' ? '1:1' : '21:9' });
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
