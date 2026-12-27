#!/usr/bin/env node
// Packs the loose MP3s in audio/ into a few files, byte for byte, so the artifact stays under its file limit.
//
//   node tools/packaudio.mjs            (run from the repo root after adding or changing any clip)
//
// Nothing is re-encoded. Each pack is its clips' original files joined end to end, and
// audio/packs/index.json records where each clip starts and ends. getAudio() in index.html
// fetches a pack once and hands out the exact bytes of each clip. A clip that isn't packed yet
// is fetched as its own file, so a new take works before this script has been run again.
//
// The originals in audio/ are the master copies and are never touched. Pack names carry a hash
// of their contents, so a browser can never pair a stale cached pack with a new index.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'audio');
const OUT = path.join(SRC, 'packs');

// First match wins. Each pack follows a batch the game already loads together, so nothing loads earlier than before.
const RULES = [
  ['loose', /^fuse_/],                                                     // the fuse: fetched once she has the matches
  ['loose', /^(ui_(ready|play))$/],                                       // the start screen's own two sounds: fetched by themselves, first
  ['loose', /^(music_.*|priest_song)$/],                                   // streamed by <audio> elements: stay as their own files
  ['loose', /^(sam_joke_(1|2|3|4|5|6|8|9|11|13|14|15|16|18|19|20)|sam_hi_(3|5)|sam_bye_(2|3))$/], // retired lines (Paul, 23 Dec): never played, kept out of the packs
  ['gal', /^(sfx_holo_\d+|sfx_shiphum|game_music|pilot_radio\d*)$/],       // the Captain's hologram shooter, on opening
  ['storm', /^(storm_.*|sfx_(cannon|boom|blast|pass|turn)\d+|sfx_swell)$/], // stage 2, on boarding
  ['rec', /^(kar_(rec|fanclub)_\d+|phone_.*)$/],                                    // Karen's record reviews and the fan club slip line, on opening the crate
  ['kar', /^kar_/],                                                        // Karen's thoughts, on the first click
  ['arashi', /^(talk_|crew_|bird_|phil_|mind_)/],                                                   // the Arashi bar: Atticus, Pyromonk and Karen's side of it, on the first conversation
  ['sam', /^(sam_|craig_|pete_|ultra_)/],                                             // Sammy, and Craig in the shop beside him,                                                        // Sammy, when she first comes near
  ['boot', /.*/],                                                          // the Head, the Stranger, the salaryman, plaza sound effects: start screen
];

const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const names = fs.readdirSync(SRC).filter(f => f.endsWith('.mp3')).sort();
const groups = {};
const loose = [];
for (const f of names) {
  const key = f.slice(0, -4);
  const g = RULES.find(([, re]) => re.test(key))[0];
  if (g === 'loose') loose.push(f); else (groups[g] ||= []).push(f);
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/\.(mp3|json)$/.test(f)) fs.unlinkSync(path.join(OUT, f)); // clear the previous build

const index = { note: 'Built by tools/packaudio.mjs. Do not edit by hand.', packs: {}, clips: {} };
const report = [];
for (const [g, files] of Object.entries(groups)) {
  const bufs = files.map(f => fs.readFileSync(path.join(SRC, f)));
  const pack = Buffer.concat(bufs);
  const file = `${g}.${sha(pack).slice(0, 10)}.mp3`;
  fs.writeFileSync(path.join(OUT, file), pack);
  index.packs[g] = { file, bytes: pack.length, clips: files.length };
  let off = 0;
  files.forEach((f, i) => { index.clips[`audio/${f}`] = [g, off, bufs[i].length]; off += bufs[i].length; });
  report.push([g, files.length, pack.length, file]);
}
fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(index));

// Proof: read every pack back from disk and check each slice against its original, hash for hash.
let checked = 0;
const packBytes = {};
for (const [url, [g, off, len]] of Object.entries(index.clips)) {
  packBytes[g] ||= fs.readFileSync(path.join(OUT, index.packs[g].file));
  const slice = packBytes[g].subarray(off, off + len);
  const orig = fs.readFileSync(path.join(ROOT, url));
  if (slice.length !== orig.length || sha(slice) !== sha(orig)) { console.error('MISMATCH', url); process.exit(1); }
  checked++;
}

for (const [g, n, b, file] of report) console.log(`${g.padEnd(6)} ${String(n).padStart(4)} clips  ${(b / 1e6).toFixed(2).padStart(6)} MB  audio/packs/${file}`);
console.log(`loose  ${String(loose.length).padStart(4)} files  (${loose.join(', ')})`);
console.log(`checked ${checked} of ${names.length - loose.length} packed clips: every slice is identical to its original.`);
