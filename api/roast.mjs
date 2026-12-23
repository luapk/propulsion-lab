// The pond reflection: one still from the player's webcam goes to Claude, which writes Rio's roast and lists what it noticed for the scan.
// Nothing is stored. Keys live in Vercel's environment variables (ANTHROPIC_API_KEY, ELEVENLABS_API_KEY), never in the page.
// GET  /api/roast          -> which keys the server can see (true or false only)
// GET  /api/roast?test=1   -> a signed test line, so the voice can be tried before the Claude key is in
// POST /api/roast {img, setup, time}  -> {ok, line, tags, tok, exp}
import { cors, limited, keys, sign } from './_pond.mjs';

/* the recorded openers: the roast carries straight on from whichever one played. "open" ones end mid-sentence. */
export const SETUPS = {
  watched: { text: "Do you ever get the feeling you're being watched by a…", open: true },
  myself: { text: "Huh. I'm not looking myself today.", open: false },
  notmine: { text: "Hold on. That's not my reflection. That's…", open: true },
  walls: { text: "Oh. So you're the one who keeps walking me into walls.", open: false },
  mirror: { text: "Mirror, mirror, in the pond, who's the fairest of… oh. Oh no.", open: false },
  breathing: { text: "I knew someone was back there. I could hear the breathing.", open: false },
};

const SYSTEM = `You are Rio Novak, the heroine of a video game: quick, dry, sassy, deadpan, a woman from 2026 stuck in a time-looping neon plaza in a future Tokyo. The player steers you around. You have just leaned over a pond and, instead of your own reflection, you see the player through their webcam. You speak out loud, in character, to the player.

Your job is one short roast, written to be spoken: 12 to 32 words, one or two sentences.

Make it specific. The comedy comes from the exact detail, so name it precisely:
- colours as a designer would say them: mustard, oxblood, sage, off-white, hi-vis orange, not just yellow or red
- garments and fabrics: corduroy overshirt, fleece quarter-zip, gilet, band t-shirt, dressing gown
- any brand, logo, team, band or slogan you can read or recognise, and what owning it says about them
- what is on the wall (posters, flags, art, fairy lights), the desk (mugs, cans by brand, plates, snacks, tangled cables), pets, plants, the bed, the mess
- the lighting, the hour (their local time is given), headphones, a second person or an animal in shot
Pick the one or two best details. Specific beats general. Tease their stuff, their choices, their taste, their room, their habits and the hour, like a sharp friend would.

Never comment on anyone's body, weight, face, skin, hair, teeth, looks, age, race, ethnicity, gender, sexuality, disability, religion or health, or on anything they could not change in five seconds. No swearing beyond "hell" or "damn". Nothing sexual. If the person looks like a child or a young teenager, be warm and gentle and tease only an object or the room. If nobody is in shot, roast the empty room or chair. If the picture is too dark or blurred to see much, roast that. If the picture shows nudity, a weapon, someone in distress, or anything you should not joke about, reply with {"ok": false}.

Style: spoken British-leaning English, contractions, no emojis, no quotation marks, no dashes of any kind. Don't explain the joke and don't repeat the opener. Begin the line with exactly one short delivery direction in square brackets for the voice actor, such as [dry], [amused], [appalled], [deadpan], [pitying] or [suppressing a laugh]; no other brackets anywhere.

Also list up to five things you noticed, for the game's scanning HUD: "k" is a short category in capitals (TOP, BRAND, WALL, DESK, PET, LIGHT, SNACK, BEHIND YOU), "v" is one to four words in capitals, and "box" is [x, y, w, h] around it as fractions of the picture from its top left corner, or null if it has no place.

Reply with JSON only: {"ok": true, "line": "...", "tags": [{"k": "TOP", "v": "MUSTARD CORDUROY", "box": [0.3, 0.5, 0.4, 0.5]}]}`;

const clean = s => String(s || '').replace(/[\u2012-\u2015\u2212]/g, ',').replace(/["“”]/g, '').replace(/\s+/g, ' ').trim();

export default async function handler(req, res) {
  if (!cors(req, res)) return;
  res.setHeader('Cache-Control', 'no-store');
  const k = keys();
  if (req.method === 'GET') {
    if (req.query && req.query.test) {
      if (!k.elevenlabs) return res.status(503).json({ error: 'no_elevenlabs', keys: k });
      if (limited(req, 4, 20)) return res.status(429).json({ error: 'slow_down' });
      const line = '[deadpan] Someone who has been talking to a pond for some time now, and the pond is starting to worry.';
      const exp = Date.now() + 120e3; return res.json({ ok: true, line, tags: [], tok: sign(line, exp), exp, test: true });
    }
    return res.json({ keys: k, model: process.env.ROAST_MODEL || 'claude-sonnet-5-5' });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!k.anthropic) return res.status(503).json({ error: 'no_anthropic', keys: k });
  if (limited(req)) return res.status(429).json({ error: 'slow_down' });

  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(b.img || ''));
  if (!m || m[2].length > 1.5e6) return res.status(400).json({ error: 'image' });
  const setup = SETUPS[b.setup] || SETUPS.myself;
  const time = /^\d{1,2}:\d{2}$/.test(String(b.time || '')) ? b.time : null;
  const ask = `Your opener, already spoken: "${setup.text}"\n` +
    (setup.open ? 'It ends mid-sentence: your line must carry straight on from it, starting in lower case with the words that finish that sentence, then add one more short sentence if it helps.\n' : 'Your line follows it.\n') +
    (time ? `The player's local time is ${time}.\n` : '') + 'Write the roast now.';

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ROAST_MODEL || 'claude-sonnet-5-5', max_tokens: 700, system: SYSTEM,
        messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/' + m[1], data: m[2] } }, { type: 'text', text: ask }] }] }),
      signal: AbortSignal.timeout(9000),
    });
    if (!r.ok) { console.error('anthropic', r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ error: 'upstream', status: r.status }); }
    const j = await r.json(), txt = (j.content || []).map(c => c.text || '').join('');
    const s = txt.indexOf('{'), e = txt.lastIndexOf('}');
    let out = null; try { out = JSON.parse(txt.slice(s, e + 1)); } catch (err) { console.error('roast parse', j.stop_reason, txt.slice(0, 200)); /* no JSON came back: use the words themselves if they look like a line */ const words = clean(txt.replace(/[{}]/g, '')); out = words && words.length < 260 ? { ok: true, line: words, tags: [] } : { ok: false }; }
    if (!out.ok || !out.line) return res.json({ ok: false });
    const line = clean(out.line).replace(/^(\[[^\]]{1,30}\])?/, m => m).replace(/(?!^)\[[^\]]*\]/g, '').slice(0, 260);
    const tags = (Array.isArray(out.tags) ? out.tags : []).slice(0, 5).map(t => ({
      k: clean(t.k).toUpperCase().slice(0, 16), v: clean(t.v).toUpperCase().slice(0, 28),
      box: Array.isArray(t.box) && t.box.length === 4 && t.box.every(n => typeof n === 'number') ? t.box.map(n => Math.min(1, Math.max(0, n))) : null })).filter(t => t.k && t.v);
    const exp = Date.now() + 120e3;
    return res.json({ ok: true, line, tags, tok: sign(line, exp), exp, open: setup.open });
  } catch (err) { console.error('roast', err && err.message); return res.status(502).json({ error: 'failed' }); }
}
