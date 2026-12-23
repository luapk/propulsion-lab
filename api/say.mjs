// Rio speaks a roast that /api/roast wrote (and signed), through ElevenLabs v4 in her own voice. Any other text is refused.
// POST /api/say {text, tok, exp} -> audio/mpeg
import { cors, limited, keys, verify, RIO_VOICE } from './_pond.mjs';

export default async function handler(req, res) {
  if (!cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!keys().elevenlabs) return res.status(503).json({ error: 'no_elevenlabs' });
  if (limited(req, 8, 40)) return res.status(429).json({ error: 'slow_down' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (!verify(b.text, b.exp, b.tok) || b.text.length > 300) return res.status(403).json({ error: 'unsigned' });
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${RIO_VOICE}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'xi-api-key': process.env.ELEVENLABS_API_KEY, accept: 'audio/mpeg' },
      body: JSON.stringify({ text: b.text, model_id: process.env.ROAST_TTS_MODEL || 'eleven_v4' }), /* v4 with the voice's own settings, like every other Rio line */
      signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) { console.error('elevenlabs', r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ error: 'upstream', status: r.status }); }
    const buf = Buffer.from(await r.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Content-Length', buf.length); return res.end(buf);
  } catch (err) { console.error('say', err && err.message); return res.status(502).json({ error: 'failed' }); }
}
