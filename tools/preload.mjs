// Sizes of the files the start screen's Play button waits for (the audio packs are sized from audio/packs/index.json at run time).
// Re-run after changing any of these models: node tools/preload.mjs
import fs from 'fs';
const files = ['karen-model.txt', 'oni-model.txt', 'skull-model.txt', 'tree_pine-model.txt', 'tree_maple-model.txt', 'cat-model.txt'];
const out = { note: 'Built by tools/preload.mjs. Do not edit by hand.', files: Object.fromEntries(files.map(f => [f, fs.statSync(f).size])) };
fs.writeFileSync('preload.json', JSON.stringify(out, null, 1)); console.log(out);
