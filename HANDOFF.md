# PROPULSION LAB · handoff

> **Live site only since 26 Dec 2026.** Push to main; do not update the artifact (see the end of this file).

> **The lead is now Rio Novak** (リオ・ノヴァク), chosen by Paul on 22 Dec 2026. "Karen Dio" was the working title. On screen she is Rio everywhere (start credit, health bar, subtitle tag RIO · リオ, inventory). Code, comments and file names keep `kar`/Karen as internal names; don't rename those. Her home year is 2026.


*Written at the end of the 20 December 2026 session. Start a new chat with: "Clone github.com/luapk/propulsion-lab and read HANDOFF.md first."*

PROPULSION LAB is the 3D street playground for **SICK RIDE**, Paul's retro beat-em-up starring his own character, **Karen Dio**. It runs on three.js, has no build step, and every asset is in this repo.

## Where things live

| What | Where |
|---|---|
| Source of truth | GitHub `luapk/propulsion-lab`, branch `main`. Everything the game loads is here. |
| Playable build | https://propulsion-lab-six.vercel.app/ (redeploys on every push to `main`) |
| Claude artifact | https://claude.ai/artifact/PcctwBK9gApfUcEtkZwBdg (private, slug `b722342c-99d6-46e7-b4cf-bc73b742bc47`) |
| Helper scripts | `tools/` (model packing, audio packing, voice processing, test harnesses) |

**Artifact file limit.** One artifact version holds at most 512 files. The clips are now packed into six files (see Audio packs below), which took the artifact from 510 files to about 90. Vercel stays the main playable link and GitHub the master copy.

**Working rule from Paul:** push every change to GitHub, and update the artifact too while there is room. Paul has given blanket permission for downloads and generations. Tell him something was "updated", not "published".

## Files

| File | What it holds |
|---|---|
| `index.html` | The whole plaza game in one ES module (about 3,800 lines). Plaza, Karen, NPCs, record shop, inventory, quests and the main loop. |
| `storm.js` | Stage 2: the StormCunt bridge, then the asteroid flight. Loaded on demand with `import()`. |
| `puzzle.js` | Stage 3: building the Manko Arashi. Built, but currently **parked**: winning the asteroid run returns Karen to the plaza. |
| `roof.js` | The rooftop bar and the glass elevator. Imported statically, and everything is placed in world space. |
| `*-model.txt` | Base64 GLB models, loaded with `loadB64(file)` then `loader.parse(...)`. |
| `audio/` | Voice lines and sound effects. The loose MP3s are the master copies; the game reads them from `audio/packs/`. |
| `audio/packs/` | The clips packed byte for byte into six files, plus `index.json`. Built by `tools/packaudio.mjs`; never edit by hand. |
| `video/head_cinematic_v2.mp4` | Plays when the Head is defeated. |
| `tex/`, `img/` | Textures. |
| `sickride/` | The arcade game shown inside the in-world cabinet. |

### Main loop

The loop is `renderer.setAnimationLoop` near the end of `index.html`. It checks these in order, and the first one that is active takes the frame:

1. `ARC.on` (the arcade cabinet)
2. `INVV.on` (the inventory viewer; it still runs Karen's thought queue through `karQTick()`)
3. `FLIP.on` (the record-crate flip view)
4. `STORM.mod.on` (stage 2)
5. `PUZ.mod.on` (stage 3)
6. `gal.on` (the hologram shooter)
7. Otherwise the plaza: `update(dt)` plus `karenUpdate(dt)`

### Test hooks

`window.__k` exposes most game state to tests. `window.__camOverride = [px,py,pz, tx,ty,tz, topDown?]` pins the camera.

## Conventions

- **Writing style:** UK English, no em dashes, no hype or adspeak.
- **Karen's thoughts:**
  - Lines live in `KAR_LINES` as `moment_N`.
  - Trigger one with `karenThink(moment, { pri, once, delay, wait })`.
  - Audio file: `audio/kar_<moment_N>.mp3`.
  - Process raw takes with `tools/karproc.sh rawv/<key>.mp3`.
- **Sound effects:**
  - Add the name to the `SFX` array, then call `playSfx(name, pos, rate, vol)`.
  - `storm.js` has its own sample bank, `sfx(name, vol, rate, max)`.
- **Voice quality:** the connector's downloads are 44.1 kHz mono MP3 at about 192 kbps, the best it offers (no WAV). `tools/hqvoice.py` keeps that quality: it trims silence and applies one fixed gain to -18 LUFS (peak capped at -1 dBTP), with no EQ and no compression, and encodes once at 192 kbps. Use it for new voices whose character should come through as rendered. The older chain (`tools/karproc.sh`, used for Karen and the crew) re-encodes at 72 kbps and cuts below 90 Hz and above 9.5 kHz; those lines could be re-finished from fresh takes if they ever sound dull.
- **Audio packs:**
  - Every clip the game decodes is loaded through `getAudio(url)` (in `index.html`; `storm.js` and `puzzle.js` reach it as `globalThis.plAudio`). Use it for any new loader instead of `fetch`.
  - After adding or changing any MP3, run `node tools/packaudio.mjs`. It rebuilds the packs, checks every slice against its original by hash, and fails if one differs. Nothing is re-encoded.
  - Until then a new clip still plays on Vercel, because `getAudio` falls back to the loose file. The artifact holds only the packs, so it hears new clips only after a repack.
  - Pack rules are at the top of the script: each pack follows a batch the game already loads together (start-up, Karen's thoughts, record reviews, Sammy, the hologram shooter, stage 2). The four music tracks stream through `<audio>` and stay loose.
  - Pack names carry a content hash, so Vercel's one-day cache can't pair an old pack with a new index. When updating the artifact, remove the old pack files.
  - Test with `python3 tools/test_audiopacks.py SITE_DIR`, serving a copy without the packed originals so any loose request shows up as a 404.
- **Inventory:** `INV.add(item)` plays the `ui_unlock` chime. `invModel(item)` builds the spinning model shown in the viewer.
- **Kickable props:** objects in the `bodies` array. An optional `shelf: {x0,x1,z0,z1,y}` lets a prop rest on a surface, such as the briefcase and whisky bottle on the salaryman's bench.
- **Performance:**
  - Never toggle the visibility of anything that contains a light. It changes the light count, which rebuilds every shader.
  - Keep point lights to a minimum.
  - The rooftop's lights only switch on while Karen is up there or riding the lift: `ROOF.setLit`.
- **Models:**
  - Pack them with `tools/packgen.mjs in.glb out.glb <ratio> <error> <textureRes>`, then `base64 -w0 out.glb > name-model.txt`.
  - Aim for about 20k triangles and 1k textures.
  - Merge several models into one file (as `tools/mergefurn.mjs` does) to save file slots.
- **Animations:** Meshy rig and animation clips are merged in with `tools/appendanim.mjs base out clip=file.glb`.
- **Testing:**
  - Playwright with Chrome on SwiftShader. Start from `tools/test_template.py`, which redirects jsdelivr requests to local `node_modules/three`.
  - The game clock runs very slowly under SwiftShader, so tests jump state forward (for example `LIFTS.t = 7.45`) instead of waiting.

## Characters, voices and services

| Character | Role and look | Voice (ElevenLabs ID) | Model | Notes |
|---|---|---|---|---|
| Karen | Lead | `PhMfR7GeFidQPO3z2YAq` | `eleven_v4` | |
| Gorlin | Comms officer, Scottish, gas mask; on the CRT feed | `TLS15X9bCEDl1vGoUK57` | `eleven_multilingual_v2` | |
| Gravity | Pilot, red hair, Russian | Natasha `rl5Q2u6U81iTG1BKztyX` | `eleven_v4` | Every prompt must start with `[strong Russian accent]`, or the accent drifts. |
| Psysquatch | Gunner, antlers | Wendell troll `m2FyY53BxwLLDu7VNDFb` | `eleven_v4` | Pitched down about 2.5 semitones: `asetrate=44100*0.87,aresample=44100,atempo=1.149`. |
| The bouncer | 7 ft robot on the lift door | The Curator `gJ4a5qWqzRc6NDQT0dIz` | `eleven_v4` | Pitched down 5 semitones with Rubber Band, robot rig in code (see Characters). |
| The cat | Chrome robot cat in the plaza | Robot Cat Steve `zRqapYw7lB45dhfzbO0T` (Paul's Voice Design voice) | `eleven_v4` | Voice settings left at the voice's own, no audio tags, finished with `tools/hqvoice.py`. `QUIPS[i]` is `sfx_cat_<i+1>`, `POV_QUIPS[i]` is `sfx_catpov_<i+1>`. |
| Craig | Old Scottish punk browsing in Found Sound | Scottish Paisley `YIn3yKpQSeXNJMF5CIuj` | `eleven_v4` | Short direction tags in brackets, finished with `tools/hqvoice.py`. Files `audio/craig_<kind>_N.mp3`, packed with Sammy's. |

- **The bouncer** (`BNC`, `bouncer-model.txt`): Paul's Meshy "Iron Sentinel", a 7 ft (2.13 m) robot beside the lift's street door. Karen is 1.7 m.
  - He guards (the first frame of Stand_Talking_Angry, held), patrols a short beat with Walk_Turn_Left/Right, and does Alert_Quick_Turn_Right when Karen approaches on his right. At the door he steps in front of it.
  - Pressing E at the door counts as a try: the first gets Finger_Wag_No and a `no` line, the second Shouting_Angrily and a `warn` line. Karen answers each (`bncno`, `bncwarn`). The third try gets a punch (Punch_Combo_5, cut after its first hit) that knocks her out instantly. He forgets the count once she has kept away for 20 s.
  - Kick him and the same one punch comes straight back (with a `fight` line); he runs her down within 9 m of his post. He can't be beaten. After a knockout he says "Next." and Karen's next getting-up line is `bncko`.
  - **The rooftop is unreachable while he's there.** No sleep or nap for now (Paul's call). `BNC_GATE = false` stops him blocking the lift, for testing.
  - Voice: ElevenLabs "The Curator" (`gJ4a5qWqzRc6NDQT0dIz`, `eleven_v4`), pitched down 5 semitones offline with Rubber Band (`rubberband=pitch=0.7492:pitchq=quality:transients=crisp`, then Karen's trim and loudnorm chain). The robot sound is built live in `bncRig`: a second copy 12 ms late and detuned -18 cents, ring modulation by a 62 Hz sine, light tanh grit and a 1.4 kHz grille resonance, all dry. Tune `BNC_FX`. Lines are `BNC_LINES`, files `audio/bnc_<kind>_N.mp3`, HRTF-placed at his head.
  - Sounds: Paul's robot footsteps (`sfx_bnc_step_1..3`, plus `sfx_bnc_step_big` when running) and metal impacts (`sfx_bnc_hit_1..2`, when Karen kicks him and when his punch lands).
  - His turn clips move his whole body, so `bncPlay` bakes that motion into his position and heading. Meshy action not used for now: sleep.
- **Craig** (`CRAIG`, `craig-model.txt`): Paul's old punk, 60, grey hair, all black, denim jacket, Docs. Scottish. Built on Meshy from Paul's pick of two Nano 3 auditions (T2.5 smart topology + N1, rigged), with one generated motion: flicking through a record bin, looped. He stands at the left bin of the front row, on the window side, facing it (`CRAIG_AT`), with a small collider.
  - **First meeting** (`hello`): the first time Karen comes within 3.2 m in the shop he says hello and points her at the back bins, where the Prince record and the fan club slip are. Nothing else he says plays before it.
  - **Bump** (`bump_1..3`, in order) when she walks into him; **facts** (`fact_1..7`, in rotation, all checked) when she stands within 2 m for 3 s; **mutters** (`mutter_1..2`) as she passes through the shop, every 35 to 55 s.
  - **Kicks** land (a flinch and a spark) but he won't fight: `kick_1..4` in order. Nothing hurts him and he never leaves the bin.
  - While he talks he half-turns towards her, then back to the records. Subtitles use the salaryman's stamp (`bizSubTex`) beside his head, Japanese over English, with Craig's own header text (`CRAIG_HDR`).
- **Other characters:** Keekeeoke (the chimp, kept on the keyring), Atticus (the Captain, `corsair-model.txt`), the Head (the floating skull), the salaryman (`BIZ`, on the south bench), the priestess and the Stranger.
- **Ship names:** the ship is StormCunt. Its pink rebuild is the Manko Arashi, which leads to the Manga Pinko dimension.
- **CRT video feeds:** `audio/pilot_feed.mp4`, `gravity_feed.mp4`, `psy_feed.mp4` and `keekee_feed.mp4`. These were made on Higgsfield with seedance from Paul's stills.
- **Higgsfield** is used for videos and images. Pass Paul's existing Higgsfield images as job IDs (find them with `find_assets_by_id`) instead of uploading them again.
- **Meshy** is used for models.
- **ElevenLabs:** download every take yourself. Call `creative_get_flow_run_status` with `_save_result_to_file`, then curl the download URL. The in-chat audio widget does not reliably reach Paul.

**Stage 2 crew voices** (from the earlier chat): Gorlin (comms) `TLS15X9bCEDl1vGoUK57` on `eleven_multilingual_v2`, no direction tags. Gravity is Natasha `rl5Q2u6U81iTG1BKztyX` on `eleven_v4`, every prompt starting `[strong Russian accent]`. Psysquatch is Wendell `m2FyY53BxwLLDu7VNDFb` on `eleven_v4`, pitched down with `asetrate=44100*0.87,aresample=44100,atempo=1.149`. Levels sit around -19 (Gorlin), -22 (Psysquatch) and -21.5 LUFS (Gravity).

**Test cheat:** Option/Alt + Shift + P (or `?pass` in the address, applied on the first click) gives Karen the slip with the password learned, stands the bouncer down and puts her at the lift's street door (`cheatPass`).

## Map notes (world units are metres)

- The plaza is bounded at ±19 (`LIM`). The record shop's front is at z = 21, x from 16.8 to 25.6.
- The Head floats at (-5, 2.35, -6). It now **stays destroyed** once beaten.
- **The two south buildings:**
  - **West tower:** x -20 to -8, 74 m tall.
  - **East building:** x -5 to 17, now **25.8 m tall**. The rooftop bar sits on it.
  - **The alley** between them (x -8 to -5) holds the glass elevator shaft at (-6.5, z -22.2).
- **Rooftop:**
  - Deck at `FY = 26`, spanning x -4.7 to 16.7 and z -29.5 to -21.25.
  - Walkable areas are listed in `WALK`. The pool overhangs the plaza at x 4 to 12.6, z -22.6 to -17.3, with a walkway down each side.
  - Elevator: E at the street door would ride up, but the bouncer blocks it (see Characters); `BNC_GATE = false` lets Karen through, and E at the roof door (which faces east onto the deck) rides down. The state machine is `LIFTS` / `liftTick`, with a cinematic camera in `liftCamera`.
- **Stages:**
  - The SC barrel (5.6, 9.4) tips and rolls when kicked, then opens the hologram shooter.
  - Clearing the shooter offers "Board StormCunt" (stage 2).
  - Winning stage 2 returns Karen to the plaza.

## What is done (this session, briefly)

- **Stage 2:**
  - Flight: mouse aiming and firing, arrow keys steer (up is up), springy banking with whooshes, a slow difficulty ramp, and markers only on rocks that are actually on course to hit the ship.
  - Rocks shatter properly, and almost all of them break with one shot.
  - The bridge screens show spinning RGB DNA helixes, the crew links are particle streams, and Paul's sound effects are wired in.
  - **The psychedelic continuum:** the asteroids are now **microdots**: six turned tablet profiles (flat, tall, domed, chipped), each its own colour, speckled and faintly lit (`DOT_COL`, `rockGeos`, `rockMats`; the variable names still say rock). The sky, the tunnel walls, the clouds, the haze, the speed streaks, the data fields, the blasts and the lightning all cycle through colour. HUD copy: "CONTINUUM EXIT IN", "MICRODOTS · 撃破"; the title, distance and kill count cycle colour and the speed arc and optimum bar hue-rotate. Three lines re-recorded for it (`storm_g0`, `storm_p1`, `storm_c1`) in the crew's usual voices. The crew video feeds are silent loops, so new lines never need the video touched.
  - **Set course:** after the bridge sweep the camera pushes in over the Captain's shoulder onto a nav screen (`NAV`, `navDraw`). ← → or the mouse choose, click or Enter engages. Destinations are `DEST`: Clear Sky, The Old Moon, and Manga Pinko (locked, "needs the Manko Arashi"). Launch waits for the choice. The choice only renames the HUD title for now; every course flies the same storm.
  - **The ship:** the big blue engine halos, blue engine light and blue hull glow are gone (small near-white glints now). White contrails come off the wingtips (`TR`, `trailTick`), sampled at a fixed 60 a second so their length doesn't depend on frame rate.
  - **Barrel roll:** a full 360 along her length on hard turns: snapping across from moving fast one way, or holding a turn to full lateral speed. Plays `sfx_turn1`; ordinary turns play `sfx_turn2`. Both were cut from Paul's long airy swoosh (`sfx_swell`) rise and fall. The old `sfx_bank` measured -47 LUFS, nearly silent, and is deleted.
- **Stage 3:** one-axis rotation, a slot indicator showing where each piece goes, a magnet pull, a lock animation and the inventory chime. All parked for now.
- **Cat:** in the normal world the cat alone flashes into wireframe for a moment every 16 to 24 s. Kick it and you see through its eyes: the whole world is steady wireframe (Karen left standing where she kicked) until the 20 s are up, and the view leaps through a standing neon 10. The switches use the hologram energy-field pops.
- **Head:** stays dead and plays the new cinematic when beaten.
- **Wraith:** switched off (`WRAITH_ON = false`). The rewind effect only ever came from him.
- **Rooftop bar:**
  - **Deeper punter area:** the deck now runs 4 m further back (`DECK.z0` -33.5). The back row of sofas, armchairs and tables, the vents, palms, wall lights, billboard and the tower facades behind all moved back with it, the canopy reaches over it, and the building below (`buildings`, the 25.8 m block) was deepened to carry it.
  - **Pool:** it now starts at the line of black canopy legs (`POOL.z0` -21), not inside it; ladders moved clear of the legs. The whole plaza end is clear glass: the carbon shell is now a thin floor under the basin, with a water body (light under the surface, deep teal at the floor, light rippling through) behind the glass.
  - **Raijin and Fūjin:** Paul's gold gods of thunder and wind (Nano 3 stills after Sōtatsu's screens, then Meshy T3 + N1, 40 credits), 2.9 m tall on black plinths with a warm trim line in the punter area behind the bar: thunder at (-0.7, -31) on the left, wind at (5.9, -31) on the right, each turned a little towards the deck. Re-materialled as polished gold in code (`R.loadStatue`). `statue-raijin-model.txt` and `statue-fujin-model.txt` load the first time Karen goes up, not at start-up.
  - **Karen vanishing when she left:** `roofClear`, which hides the old setback block on the roof, ran on every lift ride and hid anything standing up there, Karen included. It now runs once and never touches her.
  - The elevator.
  - The bar column with its bottles and menu screens, and the glass canopy.
  - The infinity pool with loungers and ladders.
  - Paul's Meshy furniture at real sizes.
  - Palms, steam vents, and dark glass facades on the towers around the deck.
- **Props and decoration:**
  - The briefcase and whisky bottle on the bench.
  - The Mr. Bungle flyposter.
  - The Found Sound shirts by the arcade cabinet.
  - The toy machine, centred and 10% bigger.
  - The Stranger's bag model (5 cm tall).
- **Pickups** play 1.8 times faster.
- **Audio packs:** the clips are packed into six files (see Audio packs), taking the artifact from 510 files to 92.
- **The bouncer** guards the lift's street door, with his voice, Karen's comebacks and Paul's robot sounds (see Characters).
- **The cat's voice** is now Robot Cat Steve, all 25 lines re-recorded and finished with `tools/hqvoice.py`.
- **Karen and the Stranger:** her grunge lines about him are gone. She now calls him Captain Crack Sparrow (`mutter`, `strreply`, `strfight`) and has a new `strdance` moment when he dances, backflips or does a handstand. She only says Stranger lines when he's within 4.5 m (`STR_NEAR`, checked at the top of `karenThink`), and the first one she ever says to him is `strfirst`: the Captain Crack Sparrow line in mock panic.
- **Gun run, framing and intro:** the follow camera sits lower and closer (`camT`: 2.1 m up, 3.4 m back), so the Captain fills about 30% more of the frame at his usual 1.85 m, matching the crew. The ship is 20% bigger (16.8 m across, flying at 6.1 m). The aerial opening is gone: the intro is now a scan-lined screen (`galUiShow`, `galUiDraw`, `#galui`) on which the compound builds itself bond by bond from the start, labels type in, each sector fills with its floor colour in sequence, the route traces to the ship, and the screen fades into the run (4.7 s).
- **Gun run, Turrell fields:** once Atticus runs onto the compound (the LSD molecule floor map), the black void turns into deep, slowly pulsing colour fields: a huge soft sphere of light with a glowing aperture ahead, the fog, background and mirror floor taking the same colour so the horizon dissolves (`gal.turrell`). It deepens as more of the molecule lights, each new atom sends a slow swell through it, and the colours drift through deep magenta, ultramarine, crimson and violet. **Sectors:** every bond and atom is also a sector of floor (`gal.secMat`, one subdivided additive sheet over the course). When Atticus steps into one (within 60% of its reach) or lights its bond, the ground there becomes a soft gradient pool of its own colour (hues spaced by the golden ratio), brightest at the centre, slowly pulsing on its own rhythm, fading in over about 2 s. No swirls or ripples (Paul's call). Running straight down the middle crosses sectors at the start, around D (z -38), C11/C16 (-99 to -119), C15 and N1; the rest wait for him to stray.
- **Record shop:**
  - The cabinets stand 15 cm higher on dark plinths (`BL`).
  - Internet Girl's black-and-white "YES" poster (`tex/poster_yes.jpg`) hangs right of the gig poster. The crate character poster (`tex/poster_crate.jpg`, square) replaced the Found Sound poster on the glass.
  - **Prince, The Black Album** is record 29 of 31 (plain black sleeve). Karen's line (`kar_rec_29`) is about it being pulled before release; the old 29 and 30 moved up to 30 and 31.
  - **The fan club slip:** when that record comes up, Paul's pick of the Nano 3 auditions (option B, the photocopied coupon, `tex/slip_b.jpg`) slides up beside it. E or a click takes it into the inventory (`fanclub`, icon `slip`) and Karen says "Whoah, that was a long time ago. I wonder if the number still works?" (`kar_fanclub_1`, one "Whoah" only). The number on the slip is (612) 555-0187.
- **The payphone** (`PHONE`): Paul's pick of three Nano 3 auditions, the weathered green card-and-coin phone, made on Meshy (T3 smart topology + N1 texture, from a logo-free reference) as `payphone-model.txt`. It stands on a post with a shelf and plastic hood at (12.2, 19.72) by the north wall. E picks up and the camera closes on the front panel. The 12 keys are 3D buttons laid over the model's keypad: click or type; # dials, * clears, ESC or E hangs up. Real DTMF and Japanese line tones. The cracked LCD shows the number. Any other number is "not in service".
- **The hotline and the password** (`PHONE_LINE`, `phoneAnswer`, `phoneCallTick`): the fan club number rings twice and a far too enthusiastic 80s DJ answers (ElevenLabs "Johnny Dynamite" `CeNX9CMwmxDxUF5Q2Inm`, `eleven_v4`, filtered offline to a phone line: `audio/phone_fanline.mp3`, in the rec pack). Subtitles run in the phone panel. At "Ken. Sent. Me." (14.7 s) the slip's back gets the password and the item viewer pops up with the slip, which shows its front, then flips to the back and holds (`invView(it, true)`). The back is `tex/slip_b_blank.jpg` until then, `tex/slip_b_back.jpg` after ("Ken sent me" in blue biro, made on Nano 3 to match option B). When the line hangs up Karen says `fanline_1` ("A secret signing. On a roof. Off a hotline from 1987. Totally normal. Fine. I'll give it a go.").
- **Getting past the bouncer:** nothing prompts it. With the password learned, clicking the slip in the inventory within 5 m of the bouncer (`invUse`, `bncCanHear`, `bncPassword`) makes Karen say "Ken sent me. Apparently." (`pwsay_1`), and he answers "Ken. Of course it was Ken. Lift's open." (`bnc_pass_1`, through his robot rig), then goes back to his post. `BNC.passed` stops him blocking from then on. Clicking the slip anywhere else just opens the viewer as normal.
- **Dance chips:**
  - Dances 1 to 5 are now **fragments** of one chip, which assembles itself in the item viewer.
  - Dance 6 (the Float) gives no fragment, but the bag is still an inventory item.

## Open items and ideas

1. **Wraith comeback** (reminder set for 21 Dec): bring him back once, as a character who normally talks backwards, so that reversing him finally lets you hear what he says. Before re-enabling the rewind, check the bug that lingered after it finished.
2. **The complete chip** (reminder set for 21 Dec): design the character who has forgotten how to dance, and the moment Karen gives them the chip.
3. **Stage 3** is ready to switch back on: in `boardStorm`'s `onEnd`, call `startPuzzle()` again.
4. **The signing on the roof:** the hotline promises a signing at the rooftop bar. Nothing is up there yet to pay it off.
5. **Rooftop:**
  - Karen has no lines on the roof yet. The `roof` moment needs new `KAR_LINES` and recorded audio.
  - Patrons and bartenders could be added (concept art: robot bartenders).
  - Music could change when she's up there.
6. **Artifact file limit:** done for audio (packs). If it fills up again, the textures (33 files) can be packed the same way, loaded as blob URLs.
7. **Performance:** frame rate now sets the render scale (`PERF`, `perfTick`): it steps down towards half the screen's pixel ratio when frames run long and back up with headroom. The plaza's mirror pass is skipped while Karen is on the roof, and the Stranger's bag no longer uses transmission (that forces a whole extra scene render). Still worth a real-machine check. The SwiftShader test rig can't measure it. If it's still slow, look at the start-up loads (about 40 base64 models at 1 to 6 MB each, all decoded on load). Possible fixes:
  - lazy-load anything that isn't on screen at the start
  - convert the models to binary `.glb` files served directly instead of base64
  - Meshopt-compress the large ones
8. **Stage 2 courses:** the destinations only rename the HUD. They could change the route, the colours or the ending.
9. **Older questions still open:** whether "LOCK · 捕捉" in the Captain's sight should go too; the barrier 15 m further on; photos of the bandmates Eva and Andy.

10. **Sammy's red sunglasses:** built 21 Dec (see "Paul's notes of 21 Dec, evening"). Sammy drops them, they turn the salaryman normal, and he gives Karen the Oblivious Transfer translator.

## Starting the next chat

1. Ask Claude to attach `luapk/propulsion-lab` and clone it.
2. Run `npm i three@0.170.0 @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp playwright` for tools and tests. Fonts can be skipped.
3. To keep updating the same artifact, give the new chat its slug. Mind the file limit.

## Lore wiki

The SC:3K world (StormCunt, the crew, the Overvoid, Manga Pinko) has its own wiki on the orphan **`wiki`** branch of this repo: Markdown pages in `pages/`, rendered Wikipedia-style by `index.html`, with Vercel previewing the branch at propulsion-lab-git-wiki-pauls-projects-522f6b11.vercel.app. Every fact carries a source tag (A = Anwot, canon; P = Paul; G = this game, not canon). Check it before writing crew lines.

## Pyromonk (on the roof)

The crew's shaman (`PYRO`, `pyromonk-model.txt`). He stands at the roof's front rail at (0.5, -21.75), turned a touch (ry 0.12), looking out over the plaza, playing Long Breathe and Look Around at 0.8 speed. He loads with the statues the first time the roof lights (`loadPyro`), and only animates while it is lit (`updatePyro`). A small roof collider keeps Karen out of him.
- Built on Meshy (multi-image front and back, Meshy 7.5, 150k faces, Mixamo skeleton), packed to 30k triangles with 1024 textures (2.9 MB). Meshy tasks: model `01a29966-ca5b-7184-83ea-dbb3f2f63e99`, rig `01a29969-58b8-7450-bdb9-1cded9320c67`. Other actions made for him, not used yet: Formal Bow, Sit Cross-legged, Mage Spell Cast, and two generated axe swings (chop, sweep).
- **Eyes:** two additive red glow sprites and tiny red lights on the goggle lenses, parented to the head bone at (+/-0.052, 0.127, 0.206), pulsing slowly.
- **Axe:** built in code (`pyroAxe`): a translucent blue hologram (fresnel rim, rolling scanlines, flicker, edge lines, a faint blue light), parented to `mixamorigRightHand` at rotation (-2.7797, 0.1154, -0.2181) so it stands upright like a staff in the idle.
- He has no voice or lines yet.

## Rooftop at night, and the lift music

- **Night on the roof:** once the camera is above 12 m, `roofMix` pulls the hemisphere light down 82%, the sun 90%, the rim light 85%, the environment 50% and exposure 10%. The roof's colour washes are down to 5 and 4 (from 20 and 16) and the bar light to 5. The deck uses its own dark stone material, without the plaza's puddle shader (its reflections were showing the plaza up there).
- **Up-lights:** each statue plinth has a puck with a glowing lens in its front edge and two warm spots (`0xffb04a`, 55) raking up the gold. The pool is the other up-light: three lamps under the water (22, 11, 11). All of them switch with `ROOF.setLit`.
- **Lift music** (`LIFTM`): an 8-bar loop from Paul's "Singaporean Lounge" (46.13 to 60.70 s, cut on the kick, about 132 BPM), in `audio/lift_loop.mp3` with 0.3 s of the track either side; it plays from `loopStart` 0.3 s to `loopEnd` 14.8653 s. It fades in when a ride starts (both directions) and out when Karen steps off, and the other music ducks 85% under it. It respects the music toggle.
- **No rain on the roof:** rain and its sound switch off while the camera is above 12 m, and come back on the plaza.
- **White marble deck:** `tex/marble_w_c/n/r.jpg`, generated (a periodic veined block, cut into 16 slabs of 1.2 m per 4.8 m tile, each slab a different rotation and part of the block, with fine seams), on a clear-coated physical material with world-space UVs so the pattern runs across every slab of deck. The maps load the first time the roof lights (`R.loadMarble`).
- **Rooftop music:** Paul's "Dusky Tokyo Night" (`audio/music_rooftop.mp3`, a 60 s loop, streamed by an `<audio>` element like the shop's). It cross-fades in over about 2.4 s once Karen is above 5 m and takes over from the plaza and shop tracks; the music panel shows "Dusky Tokyo Night · Rooftop". The lift loop ducks it during the ride.

## Arashi (the rooftop bar), plants, Karen on the roof
- The bar is named **Arashi** (嵐, storm). Renamed on the screens, tower billboard, ground lift portal sign, lift prompts ('Up to Arashi 嵐へ') and in the fan club hotline: `audio/phone_fanline.mp3` was re-recorded with "up on the roof at Arashi" spliced in (the pauses after it moved +0.4 s; `PHONE_LINE.pw` is 15.1 and the subs were shifted to match). The original take is kept outside the repo.
- Bar: physical black marble (`R.barBodyMat`, `R.barTopMat`, tex/marble_c/n/r), thin subtle cyan rim tube (r .006), zebra-print stools (`R.stoolMat`, tex/zebra.jpg). All three textures load in `R.loadMarble`.
- Logo A (gold Art Deco roundel). The generated 嵐 had a malformed inner 風, so it was replaced with Noto Serif CJK JP Bold, gold-leafed. Files: `tex/arashi_mark.png` (gold on alpha, used in game) and `tex/arashi_logo.jpg` (on black, unused yet; meant for the matchbook / plaques). `R.loadLogos` in roof.js places it in four spots: gilded across the glass leaves of both lift doors (each leaf carries half, so it splits as the doors open), a gold inlay in the marble where Karen steps out of the lift (`R.logoFloor`), and on the pool floor (`R.logoPool`, renderOrder -1 so the water tints it). The pool water is now more see-through in the middle.
- Plants: three game-weight Meshy models, `plant-{strelitzia,monstera,maple}-model.txt`, placed by `R.plants` / `R.loadPlant`, loaded with the statues.
- Karen's roof lines (11, flow ytar7JYoYPIoXuaxd4Mo): `roof` on arrival (lift), then `updateRoofTalk` in index.html fires by location: `roofbar` (2), `roofpool`, `roofview` (2, at the front rail), `godsfirst` then `gods` (3 facts: Raijin's drums and the belly-button warning, Fūjin's wind bag, Sōtatsu's screens) at the statues, and `roofdry` after 26 s on the roof. No characters named, on purpose. Plaza thoughts (hand, billboards, cars, water) no longer fire from the roof.

## The route into the StormCunt world (built 21 Dec)
- **Keekeeoke is out of Found Sound.** The dancing chimp is no longer loaded (`loadChimp` not called, his shop lines and triggers gone). The real Keekeeoke is the genome in the keyring. The chimp model is still used by the bridge crew.
- **Captain Atticus at the Arashi bar** (`CAP`, corsair-model.txt): on the stool nearest the lift (`ROOF.stools`, picked in `loadCap`), facing the counter, looping `sitidle` with a `drink` every 9 to 16 s; position and scale tracks are stripped so the stool holds him (`CAP_DY` tunes his height). Loads with the statues.
- **The conversation** (`capTalk`): E near him seats Karen on the next stool (`karSit`, his `sitidle` retargeted onto her rig as `actions.ksit`, rotations only) and plays a two-shot (`talkCamera`). Panel `#talk` shows speaker and line; choices on 1 to 4 or click; Space/Enter/E skips a line. Lines are `TALK_LINES`, audio `audio/talk_<id>.mp3` in the new `arashi` pack. Flow: `cap_sit`, `kar_know`; no keyring: `cap_empty` (he greets her again next time); else `cap_q` (one question: did you tap the code into the machine, Yes/No, No gets `cap_no`), `cap_ask` (genome stored in the keyring in Osaka for safekeeping, time to bring him home), then Give / Not yet. Give: `kar_heavy`, keyring removed, `CAP.gave`, `cap_bless` (go to my friend at the rail). Not yet: `cap_wait`; next time `cap_again`. After: `cap_rail`.
- **Atticus's voice:** Paul's designed ElevenLabs voice "Atticus v2" `NFysbR1iplZjRJZ3obWN` on `eleven_v4`, used raw (no pitch shift), directed kind: `[warmly]`, `[kindly]`, `[chuckles]`, `[tenderly]`, with rage saved for one or two lines (`cap_rail`). Processed with a 60 Hz high-pass and loudnorm -18. In game he gets a dub echo (`talkChain`: 360 ms filtered delay, feedback .34, wet .2) because the ship link "sounds like dub".
- **Pyromonk** (`pyroTalk`): before the keyring is handed over, `pyr_first`; after, `pyr_give` (storm matches), the camera looks down at the hand for `pyr_look`, Karen says `kar_matches`, and the matchbook film plays (`matchPlay`). Then `pyr_read`. **His lines have no voice yet** (subtitles only): he needs a voice audition.
- **The matchbook:** inventory item `matches` (`MATCH_ITEM`). Clicking it replays `video/matchbook_open.mp4` (Higgsfield: closed still `cff449c7`, open still `2d70f6ca`, Seedance 2.6 between them as start and end frames). The 3D viewer model (`MATCH_TEX`) is the fallback.
- **The sun in the hand** (`SUN`, built lazily on the sculpture's turning root): a brass hatch on the plinth face (flame stamp). Kick it without the matches: `hatchjam`. With them: it swings open (`hatchopen`) and E lights the fuse (`sunIgnite`, `fuselight`). The fuse is a tube along `SUN.curve` (plinth, steps, three turns up the arm, into the core) with a burn shader and a spark; 6.5 s to the top. Then the core becomes a fire shader (`SUN.fireMat`), corona and a big warm light, the worlds catch one by one, rings go orange (`sunlit`). After 4.2 s the three ring frames stand up into a gate with a swirling disc, the rain comes on, two white flashes, and `openGallery()` runs. `sunCamera` films it from the plaza. The SC barrel still opens the gallery too (Paul's shortcut, to be switched off).
- **The bartender** (`BARK`, bartender-model.txt): Paul's lanky robot with amber eyes. Higgsfield T-pose `2722df1b` (from Paul's two references, uploads `41c3d5e5` and `415a7b5e`), Meshy T2.5 + N1 (`01a29a41`), rigged (`01a29a42-893e`), text-to-motion polishing a glass (`01a29a43-10e3`), animated (`01a29a43-b47c`). Stands inside the counter at (0.72, -25.75) facing the Captain. No shadow pass.
- **Atticus is dry now:** Paul dropped the dub echo (`talkChain`).
- **The meeting cutscene:** the first time Karen sits with Atticus, `cutPlay('video/arashi_meeting.mp4')` replaces `cap_sit` and `kar_know` (dialogue to be baked into the film), then the conversation carries on in gameplay from `cap_q`. If the film is missing or fails, the voiced lines play instead. **The file does not exist yet:** Seedance 2.5 and 2.0 std renders failed six times on 21 Dec with Higgsfield's generic "Something went wrong"; the 480p Seedance 2.0 fast test (`27b510a1`) did render.
- **Cinematics (in progress):** Paul wants live-action cutscenes. First stills for Karen meeting Atticus at the bar: Higgsfield `693386a4` (wide from behind the bar), `7b359bbf` (profile, Raijin behind), `d07eff1d` (over the shoulder, lightning). References: Karen `53b9896c`, Atticus `e4797a18` (photoreal full length), logo `871b4abd`. The Head roundhouse cinematic is to be redone in this style.

## Paul's notes of 21 Dec, evening (17 items, plus the roof pass)

- **Sitting at the bar:** both have their own Meshy text-to-motion bar-stool sit now (`barsit`): upright, forearms forward, feet on the footrest. Karen's was animated on her own rig (`01a284c2-7bc8`). The Captain's was animated on Craig's rig and retargeted to the corsair's Mixamo skeleton with `tools/retarget.mjs` (world-space turn from rest, per bone; hips translation dropped); it includes one slow sip, so the old sip timer is off. Hips are seated in code: hips tracks are stripped, so the hips stay at rest height, and the model is raised or lowered so they sit `SEAT_TOP + .09/.1` above the deck (`KSIT.hips`, measured at load). Meshy tasks: motions `01a29a64-ca41` (Karen), `01a29a64-d010` (Captain), `01a29a64-d64c` (Craig's record); animations `01a29a65-6bd4`, `-712a`, `-752c`. Old model files are kept in scratch (`orig_models`).
- **Craig:** now and then pulls a record and holds it up (`record` clip, `craigRecTick`): a real sleeve (one of the crate's covers) sits between his hands from 3.6 to 6.7 s of the clip. Kicking him plays the Stranger's impact sound (`hitFx`). The stamp subtitles (`bizSubTex`, shared with the salaryman and the cat) now wrap to two lines per language at a readable size instead of shrinking, and Craig's card is full size.
- **Records:** 16 now, two per genre where there are two, LTJ Bukem gone (`FLIP_KEEP`). Each record keeps its original number (`al.n`), so `kar_rec_N.mp3` and its cover still match.
- **New items pop up turning:** `INV.add` queues the viewer (`INV.pend`, `invPendTick`) for every new item, once nothing full screen is open; `INV.add(it, true)` stays quiet. The viewer sits above the record crate now (z-index 47).
- **Payphone:** rebuilt on Meshy 7.5 + Meshy-7 texture at 40k triangles, packed with a 2048 texture (task `01a29a6f-2d62`, from `ref_nologo`).
- **Lift:** Karen stands on the cab floor (it's 16 cm thick: `CABF`). Paul's sounds: `sfx_lift_open` (doors opening), `sfx_lift_close` (closing), `sfx_lift_hyd` (the ride, both ways).
- **Walking speed on the roof:** the frame-step cap is 1/12 s on the roof (1/20 elsewhere), so a slow frame rate up there no longer slows Karen down.
- **Raijin** now stands at the far end of the terrace against the east balustrade (15.75, -26.3), facing back across the deck to the lift door; the white bird of paradise moved down the rail. **Pyromonk** stands beside him at (14.35, -28.1).
- **Pyromonk speaks Japanese** (voice: Taro, `ytNLoGZJqcxJdw5TwXea`, `eleven_v4`). Lines: `pyr_b1-3` (cryptic brush-offs before the Captain has his chimp, no hint at the Captain), `pyr_give`, `pyr_look` ("In this country, it feels as if the sun rises in the palm of your hand"), `pyr_read`. Without the translator the panel shows his Japanese and Karen says `kar_notrans`; he won't hand over the matches until she can understand him. With it, the panel shows English and the header says 翻訳.
- **Matchbook:** real 3D from Meshy, closed (`01a29a69-a2a9`) and open (`01a29a69-b06b`), from two Nano 3 product shots (`5a90b73c`, `f6c940fc`): `matchbook-closed-model.txt`, `matchbook-open-model.txt`. The viewer shows it closed, then open on the clue, and back. It pops up the moment Pyromonk mentions it; Pyromonk holds the closed one. The matchbook film is gone (a copy is in scratch).
- **Talk panel:** two lines at most; long speeches page through in chunks timed to the voice (`talkChunks`). Cinematics play without subtitles (`CUT_SUBS = false`).
- **The edge:** at the plaza rail the camera rises behind Karen and tips down over it (`EDGE`, `edgeTick`), and her "life's work" line plays (`roofedge_1`, moved from `roofview_2`).
- **Idle:** about a minute standing still (not talking): "As a good friend once said to the DJ: pitch it up, you jazzy cunt." (`jazzy_1`).
- **The fuse:** invisible until it burns; then fire writes itself up the hand and cools to a gold seam.
- **They Live:** knocking Sammy out drops red-lens sunglasses (`SHADES_ITEM`, "THEY LIVE" etched on the arm). Using them from the inventory puts them on or off (`shadesWear`): a red wash over the screen, and the salaryman's face turns normal (`tex/biz_normal.jpg`, his texture with the blue skin recoloured) and he stops shouting. E near him then plays `biz_sorry` (voice Hiro, `GEu8gO3mtnzo1WzOahBv`) and he gives her the **Oblivious Transfer translator** (`TRANS_ITEM`: teal slab, OT mark from Paul's logo in `tex/ot_logo.png`). Karen says `transmet_1` if she's already met Pyromonk, otherwise `transnot_1`.
- **Roof speed and look:** on the roof the plaza's point and spot lights, the sun's shadow pass and the air traffic are switched off (`roofLook`), and the pool loungers are gone. The roof uses its own night environment (`roofEnv`: magenta, pool cyan, amber, a soft ring), the marble is glossier, and the roof keeps more environment and sky light. A deck mirror was tried and dropped: it cost far too much.
- **Vent steam:** one faint noise-drawn column per vent (domain-warped fbm in a shader, `STEAM_FS`) instead of sprite puffs; it thins out when the camera or Karen is in it, so it never fogs the screen.
- **The new cat (21 Dec, late):** Paul's Meshy cybernetic sphynx cat (rigged, unanimated; original kept in scratch `orig_models/sphinx_cat_ORIGINAL.glb`) replaces the old robot cat in `cat-model.txt`. Its rig uses generic `Bone_NNN` names, sits in its rest pose and faces -x, so the old cat's four clips (walk, idle, sniff, cute) were carried over with `tools/retarget_aim.mjs`: each mapped bone is aimed along the matching old bone in world space, frame by frame, and the hips ride at the old height scaled by leg length (bone map and tuning in `tools/cat_retarget_map.json`: the pelvis turns with the spine, `flat` takes the arch out of the spine, `vert` stands the hind legs straighter, and `ground` plants the lowest foot on the floor every frame; Paul, 21 Dec: back too arched, hind legs too low). `onCat` turns it to face +z and sizes it from its idle pose. The old cat file is in scratch `orig_models`.
- **Velvet:** the bar's back wall (x -4.9 to 4.8, floor to 3.6 m) is deep red diamond-tufted velvet with a brass cap rail and black skirting (`R.velvetMat`, sheen plus a faint red glow; generated textures `tex/velvet_c/n/r.jpg`, one tile per 0.85 m).
- **Roof steam:** the roof's three vents use the same noise-drawn column as the plaza (the shader now lives in roof.js as `STEAM_GEO/VS/FS`).
- **Stranger backflip:** Paul's cloth whoosh (`sfx_strflip`) plays 0.95 s into the backflip, at the fastest part of the spin.
- **Cat, final (21 Dec, late):** Paul preferred the old robot cat's body and animation, so `cat-model.txt` is the old cat again, wearing the new sphynx cat's skin. The two cats' UV layouts don't match, so the skin was baked across (`tools/bake/bake.html` + `bake.py`, three-mesh-bvh): both cats posed at idle frame 0 and fitted box to box, then every texel of the old cat's map takes the colour from the nearest point on the new cat's surface. The old map's panel lines and rivets are kept as relief under the new colours, the red eyes stay red, and the material is chrome (metalness .85, roughness .32; `tools/swaptex.mjs`). The baked map is kept in scratch `orig_models/cat_newskin_baked.jpg`. The sphynx retarget (`tools/retarget_aim.mjs`, `tools/cat_retarget_map.json`) stays in the repo in case it's wanted later.

## Paul's notes of 21–22 Dec, late (17 items, plus the barman, three films, the piano and the loader)
- **Start screen**: pink pulsing radial gradients behind the card, as in the shooter intro; the right-hand text rows are gone. The bar follows real bytes: each file the start screen waits for adds its Content-Length when its download begins (`grab()`), and the bar never goes backwards. The status text is screen-reader only, and shows again on a load failure.
- **Films** (all `cutPlay`, street and shop music duck to 15% under any film). Paul's clips are graded to match the game: richer, deeper colour and sharper, with shadow detail kept. The ffmpeg filter is in `tools/film_grade.txt`; grade any new clip from its original with it. The Head film (`video/head_cinematic_v2.mp4`) and the storm-clear film (`audio/storm_clear.mp4`) have it too (CRF 24 and 27 to keep them near their old sizes; the ungraded versions are in git history before 22 Dec). The ship schematic feed is left as it was.
  - `video/priest_meet.mp4`: the first time Karen comes within 4 m of the singer, once a session (`priestMeetTick`).
  - `video/str_meet.mp4`: the first time Karen comes within 4.5 m of the Stranger (`strMeetTick`), once a session; her Captain Crack Sparrow line (strfirst) plays over it.
  - `video/bnc_meet.mp4`: the first time she walks up to the robot guard (within 4.2 m, or at the door), once a session (`BNC.met`); after it Karen says the tin can line (bncafter).
  - `video/biz_shades.mp4`: Paul's They Live reveal. "Look at him through Sammy's shades" plays it, then the salaryman's apology in the bar, then the translator pops up. It only plays if the file is there (HEAD check), else the in-world version runs.
- **Barman** (`barTalk`, speaker 'bar', voice Sigma Centauri bAq8AI9QURijOtmeFFqT on eleven_v3): Karen asks after the Prince signing; he is four decades late with the news, wants the guard downstairs decommissioned, offers a Typhoon; she has very important things to do, she thinks. Later visits: bar_again. Reach is 2.5 m across the counter; where the Captain is also in reach, the nearer one wins.
- **Sunglasses**: Sammy drops them when he goes down; Karen picks them up (shadesget line). Meshy model in `shades-model.txt` with the arm print for the player to spot. The item text no longer names the film; shadeshint plays once near the salaryman.
- **Arcade**: kicks are locked until one level is cleared (kickforgot lines, arcadepre near the cabinet). Clear a level, the cabinet closes after the boss film and arcadeback plays. The camera pushes into the 3D cabinet and the game iframe sits on its screen; the HUD hides while she plays (`body.arcon`). Keys are forwarded to the iframe. "Karen Dio" is gone from the game (title, win text, name plate) and painted out of the cabinet art. Alt+Shift+K unlocks kicks. arcadepre now runs from `kickTick` (it used to sit inside nearThing, where an earlier prompt could skip it); if she goes 55 s without trying a kick she says kickforgot anyway; beating the boss unlocks the kicks even if she steps away before the clear screen. Karen lines whose take hasn't decoded yet now wait in the queue instead of being dropped. Note the rooftop cheat (Alt+Shift+P) unlocks the kicks silently.
- **Piano**: Paul's white grand (now `grand-model.txt`, see 24 Dec) by the east rail left of Pyromonk, keyboard to the north, with a white bench; the side sofa went and the strelitzia moved to the velvet wall. Keekeeoke's model now has a `piano` clip (Meshy text-to-motion on his rig), not yet played: seat him on the bench at (15.45, 26, -29.15) facing -z when he comes up.
- **Quick fixes**: stools are solid; prompt tags sit just above each head (`headTop`); the camera can be dragged during conversations (`talkOrbit`); the lift-top pan runs once and lets go; subtitles sit clear of the controls; the matchbook opens from the inventory; the jazzy line is bar-only and re-recorded bored; Atticus has cap_still / cap_busy on return and the new Keekeeoke question.
- **Fuse status**: hidden until lit. Kick the plinth hatch with the matches in the inventory, "Light the fuse", fire runs up the hand (6.5 s) and cools to gold, the sun ignites, the gallery opens.

## 22 Dec, after midnight
- **Pyromonk** now lurks on the plaza behind the Orrery Hand, on the side away from the street (18.25, 0, -15.9), hidden by the plinth from the start. His dialogue is unchanged (translator, brush-offs, matches). The 'palm of your hand' line cuts to a low shot beside him looking up the arm to the sphere. He loads with the other plaza characters. The Captain's directions now point there: cap_bless ("he does love a little sleight of hand. Look behind the biggest hand in the square") and cap_rail ("Behind the hand! Sleight of hand, my dear"), re-recorded in Atticus v2. The talk panel label reads PLAZA or ARASHI by where she is.
- **Keekeeoke at the piano** (`KEEP`, `keepStart`): after the keyring conversation ends he pops onto the piano bench playing (the `piano` clip), a 5 s shot shows him, and Karen says the Nero line (nero_1). His song is Paul's "Contained Fury" (`audio/music_keekee_piano.mp3`, a streamed music file, loudness -16 LUFS), looped from the piano while she's on the roof, the bar's own track stops while he plays (lift and plaza music carry on).
- **Fixes**: the sleeping Head can no longer be kicked (it sits out of sight at y -80 until woken, and a kick near its spot used to start invisible riddles). The singer's film now plays the first time Karen asks directions, with the song starting on the first frame (film sound at 20%), and Karen's reaction as before. Karen's queued lines never play over a conversation or a film unless written for that film (`film: true`: the Stranger's and the singer's), and ordinary thoughts wait 7 s after one ends. Pri 3 lines (Ken sent me) are treated as story lines. Using the fan club slip near the guard folds the inventory away, Karen says "Ken sent me", then he answers. Talk lines wait up to 3 s for their take to decode, so the first line of a conversation is voiced, not subtitles only; the talk audio loads with Pyromonk and with the roof.
- **The recital, reworked** (Paul, 22 Dec): when the keyring talk ends, Karen and the Captain are placed standing by the piano (`KEEP_K`), Paul's film `video/keep_recital.mp4` plays (graded, silent; the piano song plays over it from the game) with Karen's first soft line (keepwow) over it; then a cut to the game close-up on the chimp's hands for the Captain's thanks (cap_thanks, trimmed of a repeated opening), and his face for the Nero line. Prompts and HUD hide meanwhile (`body.keepon`), and no other Karen lines play. Afterwards the Captain stands by the piano (`CAP.atPiano`, "Talk to the Captain", cap_rail). Two more soft lines (keepwow2, keepwow3) play if she stays near the piano, 28 s apart; walking off gives keepbye ("That was something else. But the mission calls. Encore later, maestro", trimmed of a repeated "Well"). Idle and decor lines are dropped near the playing piano.
- **Piano** pulled in off the east rail to (14.0, -30.9); its solid comes from the model's real box and the bench is drawn up to the keys; the chimp sits at the keyboard edge + .34.
- **Karen's stool pose**: she faces the counter square on (`barFace`: the bar is a rounded rectangle, so a stool on a long side faces straight in), and her hips are measured and set on the cushion instead of a guessed height.
- The pickup prompt for Sammy's shades says so (it said data chip).

## 22 Dec, morning: the Cat's Eye chain (story: the plaza is a cul-de-sac of time; she wants to get home)
- **Cat's Eye** (`CATEYE`, `makeCatEye`, `dropCatEye`, `catEyeTick`): after kicking the cat and coming back from its world (`endPov`), a glitching lens lies on the floor near her (cateyesee line within 4.5 m). E picks it up: item `catseye` (猫の目, eye icon), the cateyeget line, and a new **V · Cat's Eye** key flashes into the controls (`catEyeKey`). V or using it from the inventory calls `catEyeToggle`, which puts the whole world into wireframe (`wireTick` ORs in `CATEYE.on && !aloft()`); you can play in it. wireon plays on first use, wireon2 on the third.
- **The skull** only shows through the Cat's Eye while asleep, in pink wire (`HEAD_WIRE`). First sight within 18 m: headsee ("Whoa, what's that?"), then the skull's existing greet take. Kicking it there wakes it: flash, big shake, the Cat's Eye switches off, the skull is there for real, headreal plays. Riddles and chips follow as before. Kicks on the sleeping skull in the normal world do nothing.
- **StormCunt tease** (`TEASE`, `teaseBuild`, `teaseTick`): through the Cat's Eye, a FREE YOUR MIND wall stands at (5, 0, LIM+.36) and the ship hovers behind it at (6, 10.5, LIM+18), broadside, in amber outlines (EdgesGeometry, threshold 40) over a faint skin. Look at it within 40 m and she says ridehome.
- **Barrel**: `kickSCBarrel` no longer opens StormCunt; the ship comes at the end, through the sun in the hand.
- **Singer**: the song fades at 35.6 s (a dip in the phrase), then sing_thanks (Bernadette voice 2otYROpSb1JJz46llGht, eleven_v4); then sing_robot, the plea for her frozen friend, only when `ROBOT_LIVE` is true and `ROBOT.freed` is not.
- **Yen coin** (built, off): `YEN_ITEM`, `giveYen()` (coinknow if the phone has been opened, coinwonder if not). With `PHONE_COIN` true, dialling without the coin shows INSERT COIN and the phonecoin line; using the yen from the inventory at the phone (`phoneCoinIn`) plays coinslot.
- **Still to come from Paul**: the frozen dancer (yellow skull b-boy; audition stills done), his 80s electro track, the chip-slotting film, the opening wake-up film and her new name. Then: place him frozen mid-dance in a plaza corner, clicking the chip near him plays the film, he dances, `giveYen()`, set `ROBOT_LIVE` and `PHONE_COIN` true and `ROBOT.freed`.
- **Bar seat (22 Dec, midday)**: Karen's stool is a solid box for walking, and the roof collision pass was pushing her 58 cm off the cushion every frame while seated. Collision now skips while `KSIT.on`. She sits on one stool only (`CAP.kseat`, the one to the Captain's right). During their conversation the Captain swivels about 70% of the way round to face her (`CAP.yaw0`, in `updateCap`) and turns back to the counter afterwards.

## 22 Dec, afternoon: one subtitle panel, the frozen dancer
- **Subtitles (Paul chose style 1, "Stamp", on the glass of style 5)**: every character now speaks through `#talk`, rebuilt as the tactical stamp (corner brackets, header and footer codes, Japanese over English, uppercase Orbitron) on the frosted glass. It opens with a quick unfold (clip-path plus scale) and folds away the same way; each line lands with a quarter-second glitch. One line at a time, timed to the pauses in the take: `subPauses` finds silences in the decoded AudioBuffer, `subLines` breaks text at punctuation to fit the width, `subTimes` places each line on the nearest pause. Conversations (`talkSay0`): SPACE, E, Enter or a tap goes to the next line, the voice jumping with it; ESC skips the rest of the conversation up to the next choice (`TALK.ff`). Choices appear inside the panel (`.picking`). Barks (`subBark`) use the same panel and close themselves: the cat, Craig, the salaryman (shout and apology), and the voice-off fallbacks for Karen, Sammy and the bouncer. The old 3D stamp meshes are no longer built. Audition page kept as a separate artifact.
- **Frozen dancer** (`ROBOT`, Paul's yellow skull b-boy): Meshy 7.5 image-to-3D from a T-pose sheet, rigged (Mixamo skeleton), textures shrunk to 1024 (`bboy-model.txt`, 2 MB; originals in scratch `orig_models/bboy_*`). Clips: Breakdance_1990, Hip_Hop_Dance, _2, _3. He stands frozen at (-16.7, 11.0), between the torii and the west wall, on Breakdance_1990 at 0.35 s (one hand down, legs scissored), pivoted on the planted hand and leaned 0.16 rad; frost and a cyan glitch band are added to his material in the shader (`robotFrost`, uFrost), with an ice patch, hanging dust and a cold spotlight. Karen's bboysee line plays at 6.5 m.
- **Freeing him**: use the complete data chip (5 of 5) within 3.4 m (`robotChip`; incomplete gives bboynochip). Paul's film `video/bboy_chip.mp4` (graded; his audio to 9.284 s, then "Pop a Rivet" laid in so its first kick lands exactly at 9.284 s). The track file `audio/music_bboy_hellcat.mp3` starts at 40.16 s of the song (first kick 2.0 s in) and runs 60 s; after the film the game resumes it from where the film stopped (`CUT.lastT`), so it is continuous. He dances (`ROBOT_SEQ`, changes on bar lines at 120 bpm), Karen says bboyfree, and about 9 s later he hands over the 100 yen coin (`giveYen`). Without the film, the in-game version runs: bboychip line, a bar of shivering, the frost shatters on the first kick (shards, light burst, shake). Street music ducks under his track (`ROBOT.mix`).
- **Switched on**: `ROBOT_LIVE` (the singer now asks for help after her thanks, while he is frozen) and `PHONE_COIN` (the payphone now needs the coin). The singer's closing lines wait for Karen to finish and hold her lines while they play.

## 22 Dec, late afternoon: pool, Allen key, storm, opening, start screen, the day punk

- **Pool (roof.js + index.html swim module).** Shallow tiled strip (z -21.0 to -19.4) and a 3 m glass trench (to -17.3) with glass on three sides and a glass floor. E at the pool edge strips her to karen-swim-model.txt (clothes-model.txt left on the deck). Wade in the shallows, surface swim in the trench, Q dives, Space rises. Water surface is a Reflector with the `WSURF_SH` shader (ripples in `uRip[6]`); underwater fog and the `#uwfx` overlay in `swimCam`.
- **Allen key.** Lies on the trench floor; `swimTake` puts it in the inventory (keyget line). The hatch on the Orrery Hand plinth now needs it: `kickHatch` only plays hatchbolts / hatchjam; `hatchKey()` opens it. Prompt "Undo the hatch with the Allen key 六角レンチ" within reach; `hatchNearTick` plays hatchsee when she walks up with the key.
- **Rug.** tex/rug_raijin.webp in front of the piano (`R.loadPiano`).
- **Act 3 storm (`ACT3`).** Starts once `KEEP.done` and Karen is back on the plaza: slanted heavy rain (`uWind`, `uHeavy`), gusts, jagged lightning bolts with distance-delayed thunder, fog closing in.
- **Opening (`OPEN`).** Extreme close-up of Karen face-down (ko clip held on its last frame), her wake line at 1.7 s, then she rises and the camera blends to follow. SPACE, E, Enter or ESC skips. `OPEN.line` picks the line: wake1, wake2 or wake3 (wake3 is the default until Paul chooses).
- **Start screen.** Pink glow sits inside the glass panel; tactical 出撃 PLAY button with barcode and status line; loader % is real bytes (`GOT[url]` against preload.json + the boot packs). `node tools/preload.mjs` rebuilds preload.json after a gate model changes.
- **The day punk (`DAYS`).** punk-model.txt (1.22 m; clips Idle_02, Stand_Talking_Angry, Talk_with_Left_Hand_Raised), loaded lazily. `DAYS_STAGES` lists the chain; the current stage is the first step not done. On each new stage he rolls `DAYS_CHANCE` (0.3); if he wins, 25 to 55 s later he appears on the plaza 10 to 20 m from Karen, clear of all solids, facing her. Within 1.6 m he shouts one day (audio/day_mon … day_sun, split from one Wendell take, voice m2FyY53BxwLLDu7VNDFb), Karen says that stage's hint (kar_day<stage>_1), and he glitches out. If she doesn't find him in 80 s he reappears elsewhere. Muttering: drop audio/day_mutter_1..N.mp3 in and set `DAYS_MUTTER = N`. For testing, `__k.DAYS.force = true; __k.DAYS.stage = -3` forces a spawn.
- Test note: the SwiftShader test browser logged a VALIDATE_STATUS shader warning (MeshStandard/MeshPhysical, empty log) after Karen moved around the plaza in t31; nothing failed to render. Worth a look on a real GPU if anything turns up black.

## 22 Dec, evening: Sammy's tip, the dancer's new spot and look, skull stutter

- **Sammy.** The barrel tip is gone (the barrel is switched off). His second and every fourth joke is now "Pssst... madam. Ever biohacked a cat? It's something else." (`sam_catbio`), until Karen has been the cat once (`pov.ever`). As she walks away from a chat (past 7.5 m) he sometimes (60%, at most every 25 s) gives a posh send-off from `SAM_BYE`: Toodle-pip!, See you anon, madam. It's been emotional., Ta-ta for now! Do mind the puddles. (`sam_bye_1..3`, voice wiF43F1vngB3iRFsbWhJ, finished with tools/hqvoice.py).
- **Frozen dancer moved** to (-16.25, -1.1), against the dark marble west wall beside the pine planter, where Paul's screenshot had Karen.
- **No ice.** The ice disc, hanging dust and ice shards on release are gone. `robotFrost` is now a paused-frame look: partly desaturated and cool, crisp world-space scanlines (40 per metre, antialiased with fwidth), a thin scan bar that climbs him every 3.4 s (`ROBOT.scan`), and short quantised tear bursts (`robotGlitch`: `ROBOT.gl`, `ROBOT.seed`) where thin slices jump sideways in screen space and split towards magenta or cyan. In the lead-in bar before he dances the bursts come faster; on the downbeat one hard burst and a cold flash, then the effect fades out over about 0.6 s. His spotlight is down from 26 to 11.
- **Skull stutter.** Kicking the wireframe skull awake showed its real materials for the first time, so their shaders compiled and textures uploaded on that frame. `warmUp(obj)` now compiles and uploads them when the skull loads; the day punk gets the same.

## 22 Dec, late: opening film, shop, wireframe drone, pool, lift performance

- **Opening:** Play now runs `openFilm`: `video/opening.mp4` (Paul's wake-up film, re-encoded to 2.5 MB) through `cutPlay`, with Karen's `OPEN.line` over it at 2.4 s; she starts standing. If the film fails, the old in-engine `openStart` runs. The Stranger starts at (16.5, -16.5), on the plaza edge.
- **Found Sound:** NOW PLAYING crate on the floor in front of the pink deck (`NOWBIN`): E opens the flip view with `NOWPLAY` (Faces by Heavy Hangs the Head, cover `tex/label_faces.jpg`, then five shop records). The flip view now builds its crate for the open list (`FL`, `FLIP.mkCrate`); a record with no voice take types Karen's line silently. Merch: E at the rail takes `MERCH_ITEM` (card shows front and back prints, turning); Karen `merch_1`.
- **Wireframe world:** `wireMusic` (`audio/music_wire_drone.mp3`, Paul's drone looped with a 4 s crossfade) replaces the plaza and shop music while `WIRE.on`; `sfx_wireswitch` (hologram crackle) on each switch.
- **Robots:** bouncer steps quieter and gone past 16 m; `VERB` smart reverb send (plaza room with building slaps, shop room) on the tin cat's and bouncer's voices. Street sounds (`playSfx` below 12 m, bouncer voice, fountain bed) are silent while Karen is on the roof.
- **Pool:** Paul's recordings: `sfx_pool_dive` (going under), `sfx_pool_splash` (in, out, surfacing), beds `pool_swim_loop` and `pool_under_loop` following movement (`poolBedTick`). Stronger buoyancy, an always-on SPACE/Q pill, and the Allen key grab measured from her hips (1.6 m; touching it at 0.8 m takes it).
- **Lift performance:** profiled a first ride: the stalls were program first use (link check and uniform lookup), new programs in the reflection pass, and `loadB64` decoding with `Uint8Array.from` + callback. Now: `loadB64` uses `Uint8Array.fromBase64` or a plain loop; `roofPrewarm` (when Karen nears the lift) compiles both lighting states, then finishes each program's first use two per frame (`roofFirstUseTick`), fetches the roof track and the lift loop, and loads the swim models 6 s later. The lift no longer ducks other music unless its own track is actually playing.
- **Voices still to fetch from ElevenLabs** (queued, the service stalled on 22 Dec): sam_catbio, sam_bye_1..3, bboy_thanks, talk_pyr_give (old take parked in scratch), kar_arcadedone_1, kar_merch_1, kar_rec_faces; transcript of kar_keepbye_1 for the doubled "Encore later".

## Voices still to record (ElevenLabs connector can't start recordings since ~16:35, 22 Dec)
- Recorded by Paul on the ElevenLabs site and sliced in at 19:31: Karen's 12 new lines (Jackie voice), Sammy's cat tip and three send-offs (Nathaniel), the dancer's thanks (ELon th Robot, HDPSMesFDOrNjz2vGZQO).
- talk_pyr_give recorded by Paul (Taro), 19:34.
- Still to record: kar_lowhp_2, now "Concentrate, Rio." (the old take said Karen, so it was pulled).
- Still to fix: the doubled "Encore later" in kar_keepbye_1 (needs a transcript to find the repeat).

## 22 Dec, night: the storm film
- `video/storm_strike.mp4` (13.4 s, graded with tools/film_grade.txt): Paul's storm film with the Pyromonk close-up cut out (source 8.96 to 10.58 s; that Pyromonk didn't match the character).
- It plays when the fuse fire reaches the orb: `updateSun` goes from phase `fuse` to `film`, plays the film, then turns the rain on and calls `sunStart()` (the sun lighting up, Rio's `sunlit` line, then the rings swing open into the gate as before).
- To play it at the moment the match lights instead, move the `cutPlay` call into `sunIgnite`.
- `video/arashi_meeting_v2.mp4` (29 s, Seedance 2.6 at 720p from the B stills, Paul's prompt and the game's own voice takes): the Arashi meeting film. It plays the first time Rio sits on the stool to the Captain's right (`capTalk`, `CAP.seenCine`). Shots 2 to 6 of the render were mirrored so Atticus stays screen left and Rio screen right throughout. The film ends on his Keekeeoke question, so `capTalk` skips the `cap_q` line straight after it (`filmQ`) and goes to the Yes/No choice. If the film can't play, the old voiced lines run as before.
- The meeting film is named `_v2` on purpose. The game had asked for `video/arashi_meeting.mp4` for days while it didn't exist, and vercel.json gives every .mp4 a one-day cache, so browsers had kept the 404. Give any film that replaces a missing or old file a new name for the same reason.
- `video/arashi_handover.mp4` (30 s, Seedance 2.6): part 2 of the meeting, from "Then it is true" to the keyring landing in his glove, closer on Rio. It plays straight after the Yes/No choice and counts as the handover: the keyring leaves her inventory and the recital follows. The Give/Not yet choice only runs if the film can't play.
- The Pyromonk clues (`cap_bless`) no longer come at the handover. After the handover, when Rio comes within 7 m of the roof lift door, the Captain calls them after her (`CAP.blessed`); the lift prompt is held while he speaks (`CAP.blessing`). Or, if she stays within 6 m of the piano for 90 s after the recital, he gives them there (`KEEP.listenT`); whichever comes first, once only. Her recital lines and goodbye are unchanged. The take was trimmed to drop its opening "Bless you" (original kept in scratch/orig_audio); it now starts "Now the ship can hear me again".
- Still to do (Paul, 22 Dec): a "waking" beat between the handover and the recital, so the chimp visibly comes out of the keyring, and a new witty Captain line on him at the piano in place of `cap_thanks`. Lines need recording.

## 23 Dec, morning: the Captain's inventory and the Keekeeoke bridge
- **New trope, the Captain's inventory** (`capinv.js`, `capInvKeekee`): after the handover film, Atticus's own item card opens, obsidian black glass with gold corner marks, headed CAPTAIN'S HOLD // 船長の荷物 and ATTICUS · 船長. The boxed toy turns in wireframe (`box-wire-model.txt`, the keyring model simplified to 2,164 triangles, geometry only), the box dissolves and leaves the keychain (`keychain-wire-model.txt`, a new Meshy smart-topology model, 8,722 triangles, made from a Higgsfield product shot), the card falls away, the wireframe shivers to the rooftop music (an analyser on `roofMusic`; a synthetic pulse if it can't hear it) and swells until his head fills the screen, face turned to screen right. Space or ESC skips to the end.
- At the end it calls `keepStart`, and fades out once the recital film is playing underneath (or after 6 s).
- **`video/keep_recital_v2.mp4`** (14.5 s, silent): the new Seedance bridge clip (opens on Keekeeoke's face close-up, made from Paul's high-res still; he sits at the piano), its last second lifted back from a fade, graded, then four frames of blend into the original recital from its 9th frame. `keepShow` plays it instead of `keep_recital.mp4`. The piano song now starts at 6.7 s and Rio's "He's actually good" line at 7.7 s, when his hands reach the keys.
- **Opening line** (Paul, 23 Dec): `OPEN.line` is now `wake4`, Rio's take on Macbeth with "pace" turned to "space": "Tomorrow, and tomorrow, and tomorrow, creeps in this petty space, to the last syllable of recorded time. Or until I find the exit. Whichever comes first." ElevenLabs (Jackie voice, eleven_v4), take 3 of 3 (Paul picked it); takes 1 and 2 are in scratch/wake4. It starts 2.4 s into the opening film and runs about 12 s.
- **Recital, new Captain lines over the bridge clip** (Paul, 23 Dec; Atticus v2 voice, eleven_v4): `cap_welcome` at 0.8 s, "Welcome back, old friend! How was the... Oh. Yes. I forgot. He likes to do that." (take 1) as Keekeeoke ignores them and sits to play, then the whispered aside `cap_jazz` at 8.6 s, "He used to be the feared leader of the Jazzkuza." (take 2). Rio's "He's actually good" moves to 12.6 s. They play voice only through `capVoice` (no panel, which sits behind films).

## Style reference: how Captain Atticus talks (Paul, 23 Dec)
Write new Atticus lines in the spirit of Dickens's **Wellerisms** and similar macabre Victorian wit, reworked into this world rather than quoted:
- The Wellerism (Sam Weller, *The Pickwick Papers*, about 35 of them): a cheerful saying pinned on someone in a grisly situation. "There; now we look compact and comfortable, as the father said ven he cut his little boy's head off, to cure him o' squintin'." "It's over, and can't be helped, and that's one consolation, as they always says in Turkey, ven they cuts the wrong man's head off." "Business first, pleasure arterwards, as King Richard the Third said ven he stabbed the t'other king in the Tower, afore he smothered the babbies."
- Also in the vein: Jingle's breathless disasters in *Pickwick* ("mother's head off, sandwich in her hand, no mouth to put it in"); Scrooge to Marley's ghost ("more of gravy than of grave about you"); Saki ("The cook was a good cook, as cooks go; and as cooks go she went"); Wilde ("to lose both looks like carelessness"); Bierce's *Devil's Dictionary* definitions; Gilbert's *Mikado* (Ko-Ko's "little list"); Belloc's *Cautionary Tales*.
- Tone: an old-world gentleman saying terrible things kindly and cheerfully, short enough for barks. Example reworks: "There. Now he looks compact and comfortable, as the vending machine said when it folded a chimpanzee into a keyring." / "It's over, and can't be helped, as they say in this plaza. Every single day."

## Rio's Wellerisms, one per character (Paul, 23 Dec: on hold, not recorded or wired)
Weller shape: a cheerful saying hung on someone in a horrible spot. Paul's call on which go in and when they fire.
- The Stranger: "I'm a lover, not a fighter," as the Stranger said, trying very hard to fight me.
- The Head: "Two heads are better than one," as the skull said, shortly before there were four hundred of him.
- The tin cat: "Make yourself at home," as the cat said, after I'd kicked my way into its head.
- Sammy: "Always leave them wanting more," as Sammy said, and they left, wanting more distance.
- Craig: "Never trust anyone over thirty," as Craig said, who's been in that bin since punk was a fortnight old.
- The salaryman: "Work hard, play hard," as the salaryman said, who's done neither since 1997 and is still on his lunch break.
- The priestess: "Ask and you shall receive," as the priestess said, so I asked for directions and received a power ballad.
- The frozen dancer: "Dance like nobody's watching," as the b-boy said, and for thirty years nobody was, because he was frozen on one hand.
- The day punk: "Live every day like it's your last," as the day punk said, before shouting Thursday at me and evaporating.
- The Pyromonk: "Many hands make light work," as the Pyromonk said, setting fire to the volunteers.
- The bouncer: "Next," as the bouncer said, sweeping up what was left of the last one.
- The barman: "Shaken, not stirred," as the barman said, and the man in the infinity pool hasn't stirred since.
- Captain Atticus: "Always keep a spare," as the Captain said, clipping his last friend to his keys.
- Keekeeoke: "Everyone's a critic," as Keekeeoke said, lowering the drummer into the harbour.
- Raijin: "Trust your gut," as Raijin said, holding up the boy's belly button.
- Gravity: "What goes up must come down," as Gravity said, and she always brought the ship down. Usually on something.
- Psysquatch: "Shoot first, ask questions later," as Psysquatch said, and there was nobody left to ask.
- Gorlin: "It's good to talk," as Gorlin said, through a gas mask, so nobody's understood a word since 2091.
- The wraith: "Let's put the past behind us," as the wraith said, backwards, which put it right back in front of us.

## 23 Dec: the pond reflection (live roast, option B)
- **What it is:** at the plaza basin's rim (within `BASIN.r + 1.3`), **E · Look in 覗く** runs `pondStart` → `pondLook` (`pond.js`). A consent card (LOOK IN / NOT NOW, with the plain disclosure that one still goes to Claude and the voice comes from ElevenLabs) comes first, then the browser's camera prompt. The webcam is shown mirrored in a full-screen water shader (ripples, rain rings, drops, glints, caustics, floating maple leaves, the basin's onyx rim and LED ring in the corners), the scan sweeps it, Rio plays a recorded opener, then the live roast. Camera off when it ends. While it runs it counts as a film (`CUT.on`, no skip): game keys, her other thoughts and the music stand back. Once seen (`POND.done`) the prompt is gone; declining or a denied camera keeps it.
- **Server:** `api/roast.mjs` (GET: which keys exist, true/false only; GET `?test=1`: a signed test line; POST: one 640 px JPEG plus the opener id and local time → Claude writes the roast and up to 5 scan tags with boxes) and `api/say.mjs` (voices only lines `/api/roast` signed, HMAC with a secret derived from the server keys, 2 minute expiry; ElevenLabs **eleven_v4**, Rio's voice `PhMfR7GeFidQPO3z2YAq`, the voice's own settings). `api/_pond.mjs`: allowed origins (propulsion-lab*.vercel.app, *.claudeusercontent.com, claude.ai, localhost), a rough per-visitor limit, signing. Env vars, set by Paul in Vercel: `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`; optional `ROAST_MODEL` (default `claude-sonnet-5-5`), `ROAST_TTS_MODEL` (default `eleven_v4`). Nothing is stored.
- **The roast prompt** (in `api/roast.mjs`): Rio's character; be specific (designer colour names, garments and fabrics, readable brands, posters, desk, pets, the hour); stuff and choices only, never body, face, looks, age, identity or health; gentle if the person looks young; `{"ok": false}` for nudity, weapons or distress; one v4 delivery tag at the start of the line ([dry], [amused] …), which the caption hides; no dashes.
- **Openers** (recorded, v4 take 1 of 2, `audio/pond_<id>.mp3`): watched ("…watched by a…", the roast finishes the sentence), myself, notmine ("…That's…", same), walls, mirror, breathing. **Fallbacks** when the server is unreachable, keyless, refuses or is slow (over about 2 to 4 s after the opener): `pond_fb_blur` after an open opener, `pond_fb_late` between midnight and 5 am, else `pond_fb_cloudy`. Takes and audition in scratch `pond/v4`.
- **Timeline:** water up 0.7 to 2.4 s, still taken at 1.5 s, scan from 1.7 s, tags appear as the answer lands (boxes mapped through the mirror and cover fit, `toScreen`), opener at 4.6 s, roast straight after, fade 1.1 s after it ends. ESC or SKIP ends it at any point.
- **Test page:** `pondtest.html` shows which keys the server sees, and runs the look with your camera, the sample player (`img/pond_sample.jpg`, generated), fallback only, or a voice test. Headless test: scratch `pond/camtest.py` with a fake webcam (`cam.y4m`) and `mock.mjs` standing in for the two functions.

## 23 Dec: doubled words in ElevenLabs takes (found and fixed)
- **Cause:** eleven_v4 sometimes says a short opening word twice ("Well. Well. That's…", "Oh oh it's warm", "Ah ah, you again"), or repeats a phrase ("Encore later, encore later, maestro"). It is in the takes themselves: the game plays each line once. A second cause, from my own cutting: v4's word timestamps can run a few hundred ms late, so cutting one line out of a multi-line take at those times clipped the next line's first word ("blur" became "or", "Well" became "ugh").
- **Checked:** all 473 voice files, transcribed with Scribe and compared with their scripts (`tools/voicecheck.py`).
- **Re-recorded (v4, take verified word for word):** kar_sunlit_1, kar_keepbye_1, kar_poolwarm_1, kar_down_1, kar_cateyeget_1 (it also had "Is it purring? Is it purring?"), kar_catbecome_1, talk_cap_still (Atticus v2). Re-cut: pond_fb_blur. Originals in scratch `dup/orig`.
- **Still flagged, not re-done:** head_riddle_14 ("I, I answer every king…"); the skull's voice isn't among Paul's saved voices, so it needs the voice ID. head_death ("no, no… beautiful, beautiful"), head_yelp_3 ("ow, ow") and head_wrong_14 ("an echo, an echo") may be deliberate; Paul to say.
- **From now on:** cut multi-line takes at the real pauses (silencedetect, snapped to the nearest silence to the word-timed boundary), never at word timestamps; and run every new take through `tools/voicecheck.py` before it goes in.

## 23 Dec, afternoon: the list of 23 Dec
- Done: flying-car lines out, Sick Ride prompt hidden after the win, Now Playing card synced, Craig's five rare records (Cramps, Hawkwind, Sick on the Bus, Southern Death Cult, Bert Jansch), flip-view crash fixed, arcade PRESS SPACE and curved CRT, Cat's Eye wireframe pendant, cat/skull/eliminated sounds, skull voice up, controls panel pop and pulse, frozen breakdancer look and twitch, chip progress near the robot, plasma chip beams, singer line, E to insert chip, breakdancer return visits (Paul's four lines), Paul's processed door robot (`BNC_RAW` bypasses the live rig), balcony camera, bar pass (sconce glow cards, magenta lip, `barMix`, quicker walk aloft), Allen key pops the card, handover music duck and Braaam (`capDuck`, `capSting`, capinv spectrum wireframe), calm `cap_rail`, payphone keys and LCD re-measured for the current model, camera locked, `phonecoin` prompt.
- Day punk skates (`DAYS_SKATE`): Meshy moves Skate_Push / Skate_StepOff / Skate_Hold on his own rig (rig task 01a29e48-1518-7002-8b0b-f54a70218c82), `skateboard-model.txt` (Paul's Meshy board, 56 cm), loop `daysPath`, 30 s stops, `daysRideOff`.
- Riddle mask: skull-model.txt is now Paul's Gilded Oni Guardian (old one in scratch/oni/skull_old.txt).
- Chihuahua chase (`CHASE`): kicking the cat starts it (no timer, no 10 jump). Ball with a 10 at `CHASE.at`, visible only in wireframe; E collects (`BALL_ITEM`, Rio `ballten_1`), then E swipes the dog: `img/emp_0..9.jpg` flash (2.1 s) with `sfx_dogemp` (barks and taiko, gong at 2.2 s), then `endPov` and Rio `dogemp_1/2`. Cat lines `sfx_catdog_in1/2`, hint `sfx_catdog_hint` at 26 s.
- Still to do: swim cinematic stills (31), vending machine film stills (19), chip insert clip (18), asr-scratch branch (Paul to delete; refused from here). Pond: take 1 kept, full-bleed water with two cherry petals, roast parse made robust.

## 24 Dec: Keekeeoke's grand rebuilt
- `grand-model.txt` + `grand.js` replace `piano-model.txt`. The case is Meshy's (multi-image, four matched 4K Nano Banana 3 stills); the melted keys and painted interior were cut out and rebuilt in `tools/grand/` (prep.py, build1.py, simp.mjs, build2.py, pack.mjs, in that order; they read and write a scratch folder). No textures: every material is live, by name (lacquer, brass, gold, board, walnut, steel, copper, red, black, feltw).
- **Keyboard position is fixed**: key tops y .91, natural fronts z 1.108, 1.39 m wide, in the piano's own metres. `R.piano.front` stays z + 1.175. Move the piano, not the keys.
- 88 separate keys (two instanced meshes); `gr.press(x)` / `gr.tick(dt)`. `handsOn()` turns his upper arms after the mixer so his fingertips meet the key tops, and each fall of a hand presses keys under it.
- `gr.capture()` takes one cube render of the bar from the piano, one face a frame, for the lacquer. It pins the cube face because the scene's mirrors restore the target without one, and falls back to the roof environment if it comes back black.
- Balcony storm shot (Captain and Keekeeoke at the strike): style is the opening film, not the recital. Stills approved for prompt; film not rendered.
- **Pete paces** (`petePace`, `PACE`): along the back wall behind the bins and home again, every 25 to 45 s, 'walk' clip (Meshy Thoughtful Walk, 0.55 m/s to match his feet); he stops to talk, waits if she's in his way, and his solid moves with him. **Pete and Craig always finish a line**: each is now blocked by his own voice as well as everyone else's; only a kick cuts Craig off, and never his hello.
- **Keekeeoke's clothes in any film or still**: the one-piece black flight suit, centre zip, studded belt, S.C. patch on his right upper arm (`ref/keek_*.jpg`). Not a biker jacket.

## 24 Dec, afternoon: freezes, towers, subtitles, the Emperor
- **Vercel assets are dead inside Claude**: the artifact blocks that host outright (0 of 55 files), so the test mode is gone. `ASSET_BASE` only comes from `?assets=`.
- **The freezes were lights being switched on.** A new light count makes Three rebuild every material. Never add, remove, show or hide a light during play: create it at the start at intensity 0 (`stayLight`, on the roof it joins `ROOF.lights`) and move only its intensity. The plaza's one spare is `boomFlash` through `spareLight` (robot thaw, plaque glint, skull blast). `head` and `npc` lights live in the scene and follow. Lift ride: 48 rebuilds before, 1 after (`scratch/liftdiff.py`).
- **Roof prewarm**: `warmInto` compiles into the composer's own target (`__warmRT`); without it the prewarm built the wrong variants. `roofFolk` loads the roof's models one at a time while she is still on the plaza.
- **Far towers** are random each load and used to land in the rooftop bar on about 73% of loads (one sliced the piano). They are now pushed out until they clear the deck by 3 m.
- **Subtitles**: size B, 540 x 132 (was 780 x 186); the choices panel is 700 x 176. `subPlan` widths match.
- **The Emperor**: Paul picked test A, `video/emperor_eye.mp4` (`empFilm`), one fall through the eyes. It hands back to Rio at 4.5 s and the gong rings on. `img/emp_*.jpg` are its sources and no longer load in the game.
- **Pete** asks after his dog (`pete_dog_1`, `pete_dog_2`), only while the dog is on the counter.
- **Models are plain `.glb` files now**, not base64 `.txt` (the artifact hit 256 MiB; this freed 33 MB, lossless). Callers still say `loadB64('x-model.txt')`; it fetches `x-model.glb`. A new model: just save the `.glb` as `name-model.glb`. `anim-*.txt` is still base64.
- **Rooftop storm film** `video/rooftop_storm.mp4` (17.2 s, 1080p, not wired in yet, waiting for Paul): 1 low angle at the rail, 2 his S.C. patch tapped twice as the strike lands, 3 wide from behind, 4 the look. Shots 1, 3, 4 are Seedance 2.6 from approved stills; 2 is animated from the still in layers (`tools/rooftop/ecu.py`) because the video service refused it. Cut and sound: `tools/rooftop/g.txt`. From behind, the Captain is on the LEFT and Keekeeoke on the right, or they swap places against the front shots.
- **Rooftop storm film is in**: `video/rooftop_storm_v2.mp4` (14.7 s, ends on Keekeeoke's half smile). Order in `updateSun`: fuse, `storm_strike`, five seconds of the hand on fire (phase `sun`), the rooftop film (phase `roofilm`), then the gate. The thunder in the first cut was `storm_c1`, a Captain line: `storm_*` clips are voices, not weather.
- **The skater's shout** never played: any clip key starting with "m" was filed as muttering, and `mon` is his only word. Mutters are now matched as `m` plus a number.
- **The ball**: Rio's line plays directly on pickup (not queued), and the swipe prompt waits for it. Monkey Dog barks (`dogYap`) as she comes for it.
- **The Black Album**: the slip rides straight up inside the sleeve with `kar_slipout_1`; her review follows it.
- **Riddles**: `riddleOn()` holds the Stranger's film, line and muttering from the first riddle until the skull is beaten or she is 9 m away.
- Option numbers are white on black circles. Sammy's greeting is the grand doorman take of "Good DAY to YOU, madam!".
- **Storm film v2** (`video/storm_strike_v2.mp4`): the opening wide now has the fuse winding up the arm to the orb, with a push-in. Built by `tools/fuse/fuse.py` over Paul's own shot (first 48 frames, upscaled to 4K with Topaz), fizz in `tools/fuse/fizz.wav`. In the game the fuse burns to about 40% (3.7 s, or until Rio's line ends) and the film takes over with a straight cut.

## Film loading (25 Dec)
- The storm and rooftop films stuttered on a friend's connection: `sunIgnite` started two downloads at once while the storm film was trying to stream. In a throttled test at 6 Mbit/s that froze the film 5 times for 20 s.
- `filmQueue([...])` now fetches films whole, one at a time, into memory (`FILMS`), and never while a film is playing. `sunFilms()` calls it as soon as Rio has the matches. `cutPlay` plays from memory, or streams directly if the download isn't finished (it cancels the download first).
- The fuse keeps burning until the storm film is ready (at most to the orb), and the hand stays on fire up to 12 s for the rooftop film.
- `CUT.cover`: the world isn't drawn behind an opaque film. Films can't be skipped in their first 0.9 s or by a held key. A film is only abandoned after 20 s without a new frame.

## In progress (25 Dec): Madame Philomel, the twin pagoda, Eva and Andy
- **Madame Philomel**: headless, birdcage for a head, hangs upside down; the nightingale and her cigarette smoke obey normal gravity. "I've lost my mind." Rio finds it, brings it back, Philomel helps her. Rio reaches her by walking up the pagoda's curved wall; no item needed.
- **Her mind** is `mind.js` (`makeMind(size)`, call `userData.tick(dt)`): a glass marble with weather in it, all in the shader. Not placed yet.
- **Twin pagoda**: one Meshy pagoda used twice (one upside down), the frame and curved lacquer wall built in code. Tested at x 4.5, z 44 on the north avenue. The walking limit `LIM` (19) has to open there first.
- **Eva (5'4") and Andy (6'0")** of ULTRARABBIT: modelled, rigged with fingers, one 10 s idle each. Heights include ears and hat: 1.83 m and 1.87 m.
- Full-size sources are in `/home/claude/scratch/characters` (not in the repo), and on Paul's Meshy account.
- **Story from the lightning on (agreed 25 Dec):** 1 lightning frees the ship and the pagoda is revealed behind where it hung; 2 the Captain can't take Rio yet, the psychedelic fields strip your mind and only what fits on his ring gets through; 3 Rio climbs to Philomel, who lost her mind crossing unprotected; 4 Rio finds the marble in the fountain and returns it; 5 Philomel, herself again, tells Rio to type **67** into the vending machine; 6 film: Rio becomes a boxed keychain, the Captain takes her; 7 his run begins. (Rio travelling inside the marble was dropped.)
- **Marble pickup:** spot it first (storm reflected in clear water, a hum), E only from one spot on the rim with the camera on it, and only after she has met Philomel.
- **67 film stills** (awaiting Paul's OK before rendering), Higgsfield: keypad `0ab8b8d7`, pushed forward `d9d6a286`, glove takes the box `f7175b96` (the box and toy design), Captain looks `b2d43b90`, on his belt `99fcc58a`. Matches `video/vend_keyring.mp4` shot for shot.
- **Nightingale:** `nightingale.js` (`rigNightingale(scene)`, `userData.tick(dt)`): own small skeleton, behaviour in code.
- **Eva and Andy, approved idles:** Eva at 90% (1.65 m with ears), clips `eva_a`, `eva_b`; Andy on `andy_idle2` with folded arms placed by code and a nod. Scenes in scratch: `ur_test_scene.html`, `phil_test_scene.html` (sleeve and ruff weight fixes, cage, cigarette, smoke).
- **67 film, colours (Paul, 25 Dec):** pink is Keekeeoke's, Rio's box is black with cobalt blue. Current stills: keypad `9aefcb85`, pushed forward `e24fdf07`, glove `a9e3e23c`, Captain looks `7b3b8075`, belt `99fcc58a`. Rendered, see below.
- **Ship becomes real (new film, stills only, awaiting Paul):** bolt hits the wireframe `a9a6c0c7`, half real `d1837725`, ready over Rio `748d45c7`. Picks up the bolt that leaves the orb at about 9.6 s in `storm_strike_v2.mp4`.
- **Philomel with her mind back:** same body, a woman's head in place of the cage. Auditions: A silver waves `657b787c`, B gold leaf `0adb74c9`, C cage opened into a headdress `3bbe8ed2`. **Paul chose A.**
- **67, built (25 Dec):** `giveBall67()` gives the blue ball with 67 on it (`makeBall10('67')`) and starts downloading the film; Philomel will call it once she exists. Machine: 67# without the ball shows "no"; with it, `vend67()` plays `video/vend_rio67.mp4` (16.6 s, 1280x720) and opens the Captain's run. After her toy is sold the keypad only comes back when she has the ball. Paul cut the wink close-up: it ends on the wide of the Captain walking.
- **The Captain never mentions or points to Philomel.** His one cryptic line is Paul's pick, `cap_upside`: "You're thinking the right way up. That's the trouble." Recorded, not triggered yet: it goes in the ship boarding scene, after "I won't fit in your pocket." Clues lead there: nightingale song, a woman standing upright only in the wet paving's reflection, Rio's "Who's smoking?" after about 90 s.

### Story from the lightning on, agreed with Paul (25 Dec, replaces the numbered story above)
1. Fuse film, then balcony film (both done). 2. Ship film: the bolt makes the wireframe StormCunt real (three stills, awaiting Paul's yes). 3. In play: the ship hangs over the north end, light under her. Rio: "Oh, my ride's finally ready." 4. Roll call as she steps into the light: Gorlin, Gravity, Psysquatch and Keekeeoke in the side panel (feeds in `audio/*_feed.mp4`), "Ship systems online, Captain." 5. Captain and Rio film: "We can't take you like this, my dear. The crossing would have your mind. Find a way for us to get you aboard." / "Like what?" / "You're thinking the right way up. That's the trouble." 6. **The ship waits.** Pagoda, Philomel, marble, 67 ball ("Sixty-seven... you'll know what to do", wording to pick). 7. Machine: `kar_inreverse_1` as the keypad opens, then `vend_rio67.mp4` (the Captain's "She's a smart one, that Rio. Now we're ready to go." is mixed in at 8.6 s). 8. `chapterCard('CHAPTER 2', 'STORMCUNT', ...)`, then the compound run.
- Until steps 2 to 6 exist, the run still opens straight after the balcony film (`SUN.phase 'gate'`), and `vend67` opens it again.
- With the 67 ball in hand the machine's "hiding something cute" line is off: it is about Keekeeoke.
- The film without the Captain's voice is `/home/claude/scratch/v67/base.mp4`, with its six shots.

- **Titles:** Chapter 1 is FREE YOUR MIND (after the opening film, `openFilm`), Chapter 2 is STORMCUNT (Paul, 25 Dec). **Philomel's line:** "67. I never used mine. You know what to do."
- **Ship film (25 Dec):** `video/ship_real.mp4`, 9.5 s, not wired in yet (plays after the balcony film). Paul found the film posters "low rent": the three boards now carry real woodblock prints (public domain): Kuniyoshi's skeleton, Hiroshige's plum garden, Hiroshige's sudden shower. Swapped in by `tools/boards/swap.py` (tracks each board, keeps lanterns, wires and hull in front), no re-render. Cut before the ship drops. `storm_strike_v2.mp4` still has the old posters.
- **Captain turns Rio away, stills:** wide `61008191`, Captain alone `c98fd32e` (no Keekeeoke: he is aboard, in the side panel), Rio `740f60a5`, goggles with Rio upside down `2750eee1`. **Paul: no clips until he has approved the stills; credits are low.**
- **Philomel, two scenes (Paul, 25 Dec):** first visit, birdcage head: "I've lost my mind. I last had it while I was reflecting." When Rio returns the marble (face A): "Oh, I missed me." then "67. I never used mine. You know what to do." Voice: three ElevenLabs previews, Paul to pick (`KlzFAwMqMZzLr21rv30l`, `FvE0X03ZzrKn0gbrvRr9`, `M5FHxysQHYES3gjbBwFy`).
- **Captain turns Rio away:** `video/ship_turned_away.mp4`, 14.9 s, four approved shots at 720p, voices mixed in (`tools/boards/turn.sh`). Not wired in: it plays when Rio steps into the light under the solid ship.
- **Storm film:** now `storm_strike_v3.mp4`, prints on the towers (`tools/boards/storm.py`). v2 is in scratch `ship/`. **Films carry no subtitles** (removed from the 67 film).
- **Credits:** Higgsfield Seedance at 720p costs 28 for 4 s against 64 at 1080p. The game plays films at 720p, so always render at 720p. Quote before rendering.

### 25 Dec, midday: one film, then the ship for real (built)
- **One unbroken film:** `video/storm_full.mp4` (31 s), built by `tools/boards/storm_full.sh tools/boards/storm_sfx out.mp4` from `storm_strike_v3` + `rooftop_storm_v2` + `ship_real`. Paul's cut (25 Dec): balcony opens on the lightning flash, then the wide, then the badge tap LAST, its flash cutting to the ship; the final close-up of the two of them is out; the thuds are gone and one electrical storm bed runs through. The three parts stay in the repo as sources only; the artifact carries just the joined film. `sunLit()` sets the burning hand and `rideShow()` puts the ship up behind the film.
- **The ship in play (`RIDE`, after `sunCamera`):** textured `ship-model`, 21 m, over the north end at (4.5, 10.2, 15), nose to screen right as in the film. No real lights (shader shafts, glow planes, motes). `RIDE.dim` cuts the environment light 58% while she is here: the glass towers behind her were sheets of white. The film leaves Rio at `RIDE.spot`; line `rideready_1`. The follow camera looks up near the ship (`rideCamera`).
- **Roll call:** stepping into the shaft (`RIDE.beam`, 1.9 m) runs `rideRoll()`: panel `#roll` at the left, Gorlin and Gravity voiced (`audio/crew_*.mp3`, in the arashi pack). **Keekeeoke has no line: he just nods** (`audio/keekee_nod.mp4`, made from his own feed by `tools/keekee_nod.py`). **Psysquatch:** "Weapons tested. Nobody go in the toilet." (Paul's pick); the second half of his caption (`late`) appears when he says it (`at`).
- Then `ship_turned_away.mp4`, the ship rises into the cloud, and the pagoda is there behind it. The 67 ball comes from Madame Philomel.
- The run no longer opens straight after the balcony film; it opens from the machine (67), after the Chapter 2 title.
- **Philomel's voice:** `FvE0X03ZzrKn0gbrvRr9` "Madame Philomel (SC:3K)", eleven_v4. Rio's wall line takes are recorded but not in the game yet.

### 25 Dec, afternoon: the pagoda and the wall walk (`pagoda.js`, `PAG`, flags `PAGF`)
- Opens behind `ship_turned_away.mp4` (`PAG.show()`): the north avenue unlocks (x -2..10.5, to z 50.5) and the twin pagoda stands at (3.7, 0, 44). **Test shortcut: Option+Shift+O** jumps there.
- Rio's place on the strip is `s` (along it), `z` (across), `th` (turn, 0 to -180 degrees). She enters only from its foot; the raised sides are solid. `PAGF.on` exempts her from every height test (`aloft()`, roof mode, rain, fog). `PAG.camera` rolls with her and stays inside the curve and out of the pagodas. `PAG.blocks` = round obstacles on the ceiling.
- Line at the curve: `wallwalk_1`. Glass tower glare is cut on the avenue by `PAGF.dim`.
- **Next: Eva and Andy** go against the sake-bottle wall a little past the vending machine (not Found Sound): talkers like Pete, no narrative role, cryptic hints about the wireframe world. Voices and lines: options to Paul first.

### 25 Dec, afternoon: Madame Philomel is in (`philomel.js`, `PHIL`)
- On the pagoda's ceiling. **First visit: she has no voice, only the nightingale, with subtitles** (Paul): "I've lost my mind." / "I last had it while I was reflecting." Her own voice is first heard once her head is back: "Oh. I missed me." then "67. I never used mine. You know what to do." Then `giveBall67()`.
- The marble (`PHIL.M`) appears in the fountain only after she has been met; E works from one spot on the rim (south side) with the camera on it. Item id `mind`.
- Models: `philomel-model.glb` (body, cage and cigarette baked by a page script from `phil_a.glb`), `philomel-head-model.glb` (portrait A through Meshy, jaw is a morph target driven by her voice's level), `nightingale-model.glb`. The bird, perch and smoke hang under the pagoda's group, so they keep normal gravity.
- Clues: the nightingale's song gets louder up the avenue; a woman stands upright only in the wet paving (`H.ghost`, a planar reflection done in the vertex shader); after 90 s Rio says "Who's smoking?" (`smoking_1`). The Captain never mentions her.
- **Storm film voices** (`tools/boards/storm_vo.sh`, takes in `tools/boards/storm_vo`): Rio "Match. Fuse. Giant metal hand. What could go wrong?"; Captain "She was always here, old friend. Just not in this dimension." / "We needed a lightning rod to draw her through." / "And Miss Novak worked it out." **Lore (Paul): StormCunt always existed, in another dimension; the lightning rod drew her into ours; Rio worked it out.**

## 25 Dec 2026, evening: three fixes from Paul
- Pyromonk's first film (`pyro_meet.mp4`): the translated line uses the standard card. `cutPlay` `opt.sub` calls `subCard`, and `#talk.film` lifts the card above the film. The old `.cutsub` style is gone.
- `ship_turned_away.mp4`: same picture, new sound mix from `tools/boards/turn_audio.sh` (Captain's lines levelled, rain ducks under him).
- Philomel, first visit only: Rio reacts to the reflection clue (`audio/phil_rio.mp3`, shot 'rio' in philomel.js).
- Lifting the mind out of the fountain: its card opens with the marble turning, and Rio says `kar_mindget_1` over it (Paul's wording).
- Next: Paul wants a film for the nightingale's first line (stills to him first). Eva: English with an Italian accent, rolled Rs. Andy: 50s, dry North London. Both invented; lines and voices with Paul.
- **Eva and Andy are in** (`ULTRA`, `loadUltra`, `ultraTick`): between the pots just past the vending machine. Paul decided they don't speak for now; they just stand there, so the drafted lines and Eva's voice options are parked (Andy's voice, if needed: `2BrOFfA1dq7FXUTqqnv8`). Each has one loop of about 18 s baked from the approved idles with `tools/bakeclip.mjs`, then `tools/slimchar.mjs` at .55 and 2K textures.
- **Nightingale film, stills only, awaiting Paul:** inside the cage `2d287239`, upside down from the street's side `a87ce680`, face to face `44df2113`. Nothing rendered.
- **Nightingale film is in:** `video/bird_first.mp4` (4.85 s), first visit only, replaces the in-game "I've lost my mind." shot; the card is the standard one (`K.film`, `BIRD_HDR`). One Seedance shot (`7178e19a`, 28 credits) from still `a87ce680`; the push-in, the 180 degree roll, grade and sound are added by `tools/bird/bird.py`. It downloads when the pagoda appears. If it can't play, the old in-game shot runs instead.
- **The game is called WRONG MIDNIGHT** (Paul, 25 Dec, evening): loader card, top-left badge (now a W) and browser tab. PROPULSION LAB stays as the repo and site address, and on the neon sign in the plaza until Paul says otherwise.
- **Eva and Andy, their role (Paul, 25 Dec, evening):** they send a player who has wandered to that side to Found Sound. Rio says something, Andy answers. Lines are with Paul, not recorded. Already in: `ultraGo()` removes them for good once Rio has been in the shop or the storm has started. The loader card stays the pink one; the five auditions were not used.
- **Eva and Andy talk:** E near them, `ultraTalk()`: one of three Rio lines, then one of three from Andy, never the same twice running (`audio/ultra_rio_*`, `ultra_andy_*`, sam pack). Eva stays silent.
- **Working from Home by Ultrarabbit** is the third NOW PLAYING record (`ULTRA_AL`, `music_ultra.mp3`, sleeve `tex/label_ultra.jpg` from the band's logo, red vinyl). Rio's line `recultra_1` plays as it goes on the deck, if she has met them; if not, `recultratour_1`.
- **Artifact size (25 Dec):** it hit the 256 MiB cap. `tools/packmesh.mjs` packs model geometry losslessly (checked number by number); eleven models done, 7.7 MB saved. The old films rooftop_storm_v2, ship_real and storm_strike_v3 are only in the repo.
- **Voice audit, fuse to vending machine (25 Dec, evening):** all films transcribed; every scripted line is present and on the right shot. `kar_sunlit_1` is recorded but no longer triggered. The keychain is now explained: over the glove shot in `vend_rio67` the Captain says "Her DNA's encoded in the keyring. Nothing out there can scramble it." (6.1 s), then "She's a smart one, that Rio. Now we're ready to go." (from about 10.9 s). **Lore from Paul: DNA encoded in the keyring can't be harmed by a psychedelic journey; this covers Keekeeoke too.** **Final cut 25 Dec, 21:25 (16.6 s):** the belt shot stays and ends the film, using only frames 23 to 89 of clip 5, where her eyes are open (Paul: no wink); her eyes are held still in the glove shot (`tools/v67/stilleyes.py`). Lines at about 6.1, 8.7, 10.6 and 13.9 s, the last over the walk. Build: `tools/v67/cut.sh <clips> base.mp4`, then `tools/v67/voice.py base.mp4 out.mp4`. `vend_rio67` and `bird_first` were raised to about -16 LUFS to match the other films.
- **Nudge lines never talk over story (25 Dec, evening):** the 'keep moving' lines (`NUDGE`: idle, silence, jazzy, kickforgot) and all small talk (pri 0 and 1) used to play over the birdcage, Eva and Andy, the roll call and the payphone call, because those scenes were missing from the 'is someone talking' check. Now `storyOn()` (by `voBusy`) lists them, so every character waits; **any new story scene must be added there.** `storyNow()` adds talks, films, the recital, the pond and the lit fuse. When one starts, `nudgeGuard()` fades out a nudge already playing and drops queued small talk. Nudges need 12 s of quiet after a scene. Halved: they come after 18, 42 and 124 s of standing still (was 9, 21, 62), and at most one every 2 minutes (was one a minute per line).
- **PS4 (asked 25 Dec):** Sony's PS4 browser has no WebGL, so the game can't run on it. Route suggested: computer to TV by HDMI plus a DualShock 4; the game has no controller support yet (no Gamepad API code in index.html or sickride).
- **Rio on the Captain's belt: films only (Paul, 25 Dec, 21:22).** Not to be added to his model in the run.
- **Controller support (25 Dec, 22:00):** `pad.js`, a layer that presses the game's own keys, so keyboard and mouse are untouched. Asleep until a pad is used; the first button or stick turns pad mode on (`body.pad`, `window.__padOn`), every prompt changes to PlayStation symbols (Xbox letters on an Xbox pad), and a real key or a real mouse move turns it off and restores them. Left stick moves (full tilt runs), right stick looks, square roundhouse (J), triangle high kick (K), circle sweep (L), cross E and next, circle back or skip, D-pad and L1/R1 dances, L2 Cat's Eye, OPTIONS inventory, SHARE controls, R2 fires. `padCtx()` in index.html says which screen is up: **a new full-screen view needs a line there**, and new plain-sentence key prompts need a line in `TXT` in pad.js. The browser needs one mouse click at the start screen before it allows sound. Tested with a simulated pad (`navigator.getGamepads` faked) on the plaza, inventory, both keypads, riddles, talks, puzzle, run, ship and Sick Ride; not yet with a real one.
- **Controller smoothing (25 Dec, 23:00, Paul tried it on a real PS4 pad: camera and running jerky):** camera top speed 1.75 rad/s (`PAD.look.yaw`, was 2.9), eased in and out; `padOrbit` turns the camera itself round Rio; running starts at .93 and holds down to .72 so it can't flicker; her heading ignores the stick's few degrees of wobble around the eight key directions. Casting to the TV adds delay of its own.
- **Head and singer (25 Dec, 23:15):** the big clang (`headClang`: mask_clang with headhit_2 under it) is on the first kick, in wireframe, and on the first kick once it is real; `headhit_3` is out of the Head's kicks (nearly all below 200 Hz, silent on TV and laptop speakers). The riddle is written out above the answers with the score under it. `headsee_1` re-recorded: "Whoa. What is that? Is that a giant mask?" The singer: `SING.telling` hides "Ask directions" until she has finished about the robot, and counts as a story scene.
- **Record boxes (25 Dec, 23:20):** the front board of the flip-through crate is `flStamp`: FOUND SOUND (or NOW PLAYING) pressed into the wood with a normal map made from the letters; view lifted a touch and the hints stacked left so the name is clear.
- **23:30 batch (25 Dec):** Payphone: while it rings and during the call the receiver lifts off and hovers (`RCV`, `phoneSplit`, `phoneLiftTick`); the lifted one is the clean mouthpiece half plus its mirror, the cord stretches after it, and the whole original model returns when it is hung up. Pool hint takes its button names from `PAD.name()` and is written only when it changes (it flickered between keyboard and pad). `cap_jazz` at half volume. `ship_turned_away`: the Captain's first line about 2.4 dB louder and clearer (`tools/boards/turn_audio.sh`). **Films carry `?v=FILM_V`: change it whenever a film is replaced under the same name**; vercel.json no longer lets browsers keep films, pictures or models without checking. The marble is now "Madame Philomel's mind".

## 25 Dec, midnight batch
- **6-7 dead end.** The inventory drew only 8 slots; it now draws as many rows as she carries. `has67()` = she has the ball, or Philomel is whole and the 67 film has not played, and it is what the machine, its prompt and its line check. Philomel's scene gives the ball even if something in the scene fails. An error in one frame is logged and the loop goes on (`oneFrame`); `updateNpc` skips non-finite listener values.
- **6-7 lines.** `phil_67`, `phil_rio67`: always spoken and written "6-7", never "67".
- **Inventory text** follows hover, focus and the pad (`INV.point`, `INV.tell`).
- **Settings** `#setp` (cog, key O, R3 on the pad) holds `#music` and `#envp`.
- **Pad cheat:** hold L1 + R1, press OPTIONS: every item (`cheatItems`).
- **Pagoda** 35% bigger (PH 11.6, W 25.8). `PAG.reveal()` shows it from about 6 s after load; `PAG.show()` still opens it. The mesh wall ignores hidden objects (`shownUp`) and stops on the avenue once `RIDE.on`.
- **Pyromonk** is gone from the moment the fuse is lit (`SUN.burning || SUN.lit`).

## 26 Dec, after midnight
- **Vending machine lock (the real cause).** `tryThing`'s 'vend' branch still refused the keypad once `VEND.done`; it now checks `has67()` too. Test this step through the prompt, never by calling `setVend` directly. With 6-7 in hand: 67, 6*7, 76 and a stray digit in front all count, no ENTER needed; the SOLD OUT stamp (`VEND.sold`) comes down.
- **Recital film.** `filmURL` leaves blob: addresses alone (the version tag killed the copy in memory); if that copy fails the film is streamed. `CUT.hide` stops one film's fade-out closing the next.
- **Ship camera.** The low angle goes into the follow target, not onto the camera each frame. `camSnap` = frames for which the camera goes straight to its place. `cutPlay`'s `under` runs at the film's end behind its last picture, which lifts once frames are smooth.
- **Lift rug.** `tex/rug_lift.webp`, drawn by `tools/rug/make.py`, laid in roof.js.

## 26 Dec 2026: record shop shelf, SICK RIDE sound and cabinet
- Shop shelf where the dog sits: two 60 cm speakers built in code (search `Orange Ring`), dog to the left of the left one, gap in the middle for a sculpture (Paul still choosing). `tex/frame_whomp.jpg` hangs over it in a white frame.
- SICK RIDE sound: `SAMPLE_DATA` had been `null`, so every hit was a synth. Paul's picks plus Coin Op Breaker (the only theme, title to boss) are packed in `sickride/snd.js` by `tools/arcade/pack.py <folder>`; bump `snd.js?v=` when it changes. Music and effects have their own level (`musicBus`, `sfxBus`) into a limiter. The game has no blocking, so the "block" clip sits under punches on the bruiser and boss.
- Arcade close-up: `arccab.js` is its own small scene. The game runs unseen in `#arcf`; its canvas is drawn on a curved tube, and the bezel, art and controls sample that picture for their light and reflections. If the canvas can't be read, the old flat view shows. Controls panel `#arckeys`: C or SHARE, open for the first 9 seconds.
- **Shelf, afternoon:** speakers doubled to 1.2 m (`g.scale.setScalar(2)`), frame centred between them, `recordpile-model.glb` (Meshy, from Paul's photo, task `01a2b2ba-2f00-7078-8771-810f7b7862a6`) under it via `loadShelf` (0.58 m wide, bigger than real 12 inch sleeves on purpose). New props: `node tools/packglb.mjs in.glb out.glb 1536`. `fern-model.glb` is Paul's Meshy fern (2 million triangles) cut to 110k by `tools/slimplant.mjs`, colour in the vertices.
- **Live site only (Paul, 26 Dec, 14:48).** Push to main and stop there: the artifact is no longer updated and stays as a snapshot from that afternoon. This replaces every earlier instruction to update it. Why: it is at its 256 MiB cap, and Claude blocks the Vercel host inside artifacts (tested, 0 of 55 files), so it can't borrow files from the site. The turntable's full 2k textures are back.
- **Rio's hair (26 Dec):** fuller, baked into `karen-model.glb` by `tools/rio/hair.mjs` (run it on the version before 26 Dec, never on its own output). `onModel` draws both sides of her mesh so the inside of the hair shows from the front; `shadowSide` stays BackSide to keep her shadows clean. The swim model has solid hair and was left alone.
- **The wandering wall (26 Dec).** The far city's towers were placed at random on every load; about 1 load in 6 one stood across Found Sound (and earlier, the roof piano). The skyline is now locked (`seed` in 'the megacity beyond the plaza') and every tower stays 3 m clear of `KEEP_CLEAR`. Add a box there when a new walkable area opens.
- **Item cards over a conversation (26 Dec):** `INVV.on` is checked before `TALK.on` in the key handler and in `padCtx`; Pyromonk's matches had no way out before. **Rio's running lines:** `run_2` once near the start, `run_1` once later in the rain (`KAR_GATE`, `karSaid`).
- **Gun run aim on the pad (26 Dec):** pad.js `run` passes the right stick to `K.runAim` (`gal.pad`), and `galAssist(dt)` moves `gal.aim`: lock-on that travels with the hologram, flick to switch, slower over a target, camera sway cut to .3. Left alone it only takes a target right beside the crosshair, on purpose. `galPick` is the single hit test for both LOCK and the shot (whole disc; LOCK used to light over mask gaps that the shot passed through), mouse included. Simulated player, 45 s: 3 hits from 56 shots before, 34 from 46 after.
