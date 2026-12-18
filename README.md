# PROPULSION LAB

A playable 3D street playground for Karen Dio, built with three.js. It runs as a static site: open `index.html` through any web server.

## Controls

- WASD to move, Shift to run, drag to look
- J roundhouse, K high kick, L sweep
- E to pick up, C to hide the controls bar
- M mutes voices, N toggles music, H toggles rain, G toggles golden hour

## Characters

- **Karen Dio**: the player.
- **The Head**: a giant chrome skull that asks riddles when kicked. Three right answers destroy it.
- **The Stranger**: mutters, and fights back if kicked.
- **The robot cat**: sardonic. Sweep it and you see the world as the cat for 20 seconds.
- **Sammy**: tells jokes outside the Found Sound record shop.
- **The Cyan Wraith**: haunts the plaza.

## Files

- `index.html`: the whole game: scene, logic and UI.
- `*-model.txt`: base64-encoded GLB models.
- `audio/`: voices, sound effects and music.
- `tex/`, `img/`: textures, billboards and posters.
- `video/`: the Head's defeat cinematic.

## Running locally

```
npx serve .
```
