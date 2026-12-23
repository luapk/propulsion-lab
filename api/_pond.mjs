// Shared bits for the pond reflection's two functions: which pages may call them, a rough per-visitor limit, and signed lines.
import crypto from 'node:crypto';

export const RIO_VOICE = 'PhMfR7GeFidQPO3z2YAq'; // Jackie, Rio's voice
export const keys = () => ({ anthropic: !!process.env.ANTHROPIC_API_KEY, elevenlabs: !!process.env.ELEVENLABS_API_KEY });

/* only the game's own pages, the Claude artifact and local testing may call these */
const ALLOW = [/^https:\/\/propulsion-lab[a-z0-9-]*\.vercel\.app$/, /^https:\/\/[a-z0-9-]+\.claudeusercontent\.com$/, /^https:\/\/claude\.ai$/, /^http:\/\/localhost(:\d+)?$/];
export const cors = (req, res) => {
  const o = req.headers.origin || '';
  const ok = !o || ALLOW.some(r => r.test(o));
  if (o && ok) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); }
  if (req.method === 'OPTIONS') { res.status(ok ? 204 : 403).end(); return false; }
  if (!ok) { res.status(403).json({ error: 'origin' }); return false; }
  return true;
};

/* a rough limit per visitor (each warm instance keeps its own count): 6 a minute, 30 an hour */
const HITS = new Map();
export const limited = (req, perMin = 6, perHour = 30) => {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  const now = Date.now(), a = (HITS.get(ip) || []).filter(t => now - t < 3600e3);
  if (a.filter(t => now - t < 60e3).length >= perMin || a.length >= perHour) return true;
  a.push(now); HITS.set(ip, a); if (HITS.size > 5000) HITS.clear(); return false;
};

/* a line can only be voiced if /api/roast wrote it: the signature uses a secret derived from the server's own keys, never sent anywhere */
const secret = () => crypto.createHash('sha256').update('pond-v1:' + (process.env.ELEVENLABS_API_KEY || '') + ':' + (process.env.ANTHROPIC_API_KEY || '')).digest();
export const sign = (text, exp) => crypto.createHmac('sha256', secret()).update(exp + '|' + text).digest('base64url');
export const verify = (text, exp, tok) => {
  if (typeof text !== 'string' || typeof tok !== 'string' || !(+exp > Date.now())) return false;
  const a = Buffer.from(sign(text, exp)), b = Buffer.from(tok);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
