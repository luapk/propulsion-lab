# PROPULSION LAB

A playable 3D street playground for Rio Novak (working title Karen Dio until 22 Dec 2026), built with three.js. It runs as a static site: open `index.html` through any web server.

## Controls

- WASD to move, Shift to run, drag to look
- J roundhouse, K high kick, L sweep
- E to pick up, C to hide the controls bar
- M mutes voices, N toggles music, H toggles rain, G toggles golden hour

## Characters

- **Rio Novak**: the player. Code and file names still use `kar`/Karen as internal names.
- **The Head**: a giant chrome skull that asks riddles when kicked. Three right answers destroy it.
- **The Stranger**: Rio calls him Captain Crack Sparrow. He mutters, dances, and fights back if kicked.
- **The robot cat**: sardonic. Sweep it and you see the world as the cat for 20 seconds.
- **Sammy**: tells jokes outside the Found Sound record shop.
- **The Cyan Wraith**: haunts the plaza once Rio has taken the Stranger's trip.
- **The shop dog**: a chihuahua on the Found Sound counter that snarls when Rio comes close.
- **The bouncer**: a 7 ft robot on the rooftop lift's street door. He won't let Rio up: two tries earn a rebuke each, the third a punch that knocks her out. Kick him and you get the same punch. He can't be beaten.
- **The S.C. barrel**: kick it to open the Captain's shooting gallery: ten skull targets in a black mirrored void, shot with a laser pistola.

## Files

- `index.html`: the whole game: scene, logic and UI.
- `*-model.txt`: base64-encoded GLB models.
- `audio/`: voices, sound effects and music. The loose MP3s are the masters; the game reads clips from `audio/packs/`, rebuilt with `node tools/packaudio.mjs` after any change.
- `tex/`, `img/`: textures, billboards and posters.
- `video/`: the Head's defeat cinematic.
- `assets/models/`: source models kept for later use (not deployed; see `.vercelignore`). Includes the Nebula Sentinel spaceship.

## Running locally

```
npx serve .
```
