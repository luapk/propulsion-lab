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
| `video/skull_kick.mp4` | Plays when the Head is defeated. |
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
- **Films** (all `cutPlay`, street and shop music duck to 15% under any film). Paul's clips are graded to match the game: richer, deeper colour and sharper, with shadow detail kept. The ffmpeg filter is in `tools/film_grade.txt`; grade any new clip from its original with it. The Head film (`video/skull_kick.mp4`) and the storm-clear film (`audio/storm_clear.mp4`) have it too (CRF 24 and 27 to keep them near their old sizes; the ungraded versions are in git history before 22 Dec). The ship schematic feed is left as it was.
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
- **Gun run aim on the pad (26 Dec):** direct stick, no lock-on (Paul's call; lock-on was built and removed, see a7ba982). The trouble was lag from mirroring the Mac to the TV: a simulated player with .12 s total delay hits 34 from 47 shots, with .35 s it hits 1 from 24. Camera sway with the aim is .3 on the pad. `galPick` is the single hit test for LOCK and the shot (whole disc, no gaps), mouse included.
- **First sight, the lift (26 Dec, late):** after the opening film and title, Rio faces the lift and two strangers in evening dress go up in it as dark shapes (`LIFTV`, `liftFolk`, `liftShow`, `liftShowTick`, `liftShowCamera`; `liftman-model.glb`, `liftwoman-model.glb`, 23 KB each, made by `tools/silhouette.mjs` from Paul's Meshy picks, CC0). About 6 s, controls held, HUD hidden, then she turns to the street (yaw 0, the old start view) and play begins. No line and no prompt, on purpose (Paul: a remark would send players to the lift). The panel behind them is a mesh, no light added. The cab comes back down empty.
- **Lift glass (26 Dec, late):** the shaft's street reflection was captured on the first frame, before the plaza loaded, so it reflected nothing. It is taken again behind the title card (`liftShaftReflect(false, true)`, 512 px, 4.2 m up in front of the shaft). Shaft and cab glass have `fog: false` (fog over the glass turned it milky), ior 2, street envMapIntensity 4. Cab ring 2.6 to 1.5. Judge the look only from a real Play start: without it the city reflections are never captured. Not yet seen: the player's own ride up close with the new glass (too heavy for the headless renderer).
- **Eva and Andy moved (26 Dec, late):** now at (2.9, 6.2) in the plaza, facing the spot where Rio comes round, so they are the first people she sees after the lift (`ULTRA.x/z/ry`; were at (-14, 20.12) by the sake wall). Talk range 3.1 m, so walking straight ahead brings the prompt up. They still leave for good once she has been in Found Sound.
- **Pond wall (26 Dec, late):** brass seigaiha waves over black stone, `pondwall.js` (Paul's pick of three; lotus and Meshy dragons, task `01a2b494`, are in git history with `tools/ringwrap.mjs` still here). The old wall was inside out: its lathe profile ran the wrong way. The foot glow is worked out in the material (`lit`), no scene light. Eva and Andy's first exchange always has Andy's clear Found Sound line.
- **Pyromonk faces Rio when they talk** (Paul, 27 Dec): `updatePyro` turns him to her while `TALK.who` is `pyr`, and back to the hand (`PYRO.at.ry`) once she is 4 m away.
- **27 Dec changes (Paul):** ship: on `rise` the shafts draw up into the hull (0.4 to 2.4 s), then she lifts from 3.1 s. Storm film: `storm_vo.sh` puts "We needed a lightning rod" at 15.5 s, "She was always here" over the wireframe at 22 s, "Miss Novak" at 27.3 s; bump `FILM_V` when a film is replaced. Singer: `singGone()` removes her (and her solid) the next time she is off screen after her robot lines. Stranger: no respawn once his bag is taken (`npc.done`), nor while it still lies there. Salaryman: `bizRoam` gets him off the bench 5 s after the shades scene; clips `walk`, `rant`, `stand` retargeted from Pete (`tools/oneclip.mjs` then `tools/retarget.mjs`); he only takes straight walks clear of `solids`. Philomel: `H.shot = 'side'` is a square profile for the 6-7 line, her eyes on Rio.
- **Eva's idles (Paul, 27 Dec):** clips `look` (Meshy Idle 4) and `sway` (Happy Sway Standing) in `eva-model.glb`, played turn about with a 1 s blend in `loadUltra`; made with `tools/evaidle.mjs`. The old baked loop dropped her head to 62 degrees below level. She stands .022 up so her soles meet the paving.
- **Wireframe over the recital film (Paul, 27 Dec):** `rectrack.js` draws on a canvas over `keep_recital_v3.mp4` from the film's own frame clock (`cutPlay` option `on`), data `rectrack.json`: points tracked on Keekeeoke by optical flow plus hand-placed outline and joints (`tools/recital/track.py`, then `pack.py`). 0 to 1.9 s the mesh is scanned off him; 2.9 to 5.5 s joints and outline lock as he sits. If that film is ever re-cut, track it again.
- **Movement hints (Paul, 27 Dec):** arrow keycaps first, "or WASD" small beside them (`ARROWS`, `.arw`, `.alt`), in the controls bar, swimming, SICK RIDE and the Captain's run. `kbd.padk` is hidden and only shows, relabelled, with a controller.
- **Pagoda, first sight (Paul's option B, 27 Dec):** `pagSee()` queues `pagodasee_1` once a session when she crosses into the avenue (z > LIM + 1.2). ElevenLabs flow `tiAW4laNLfoW3cuIoDlm`, eleven_v4, take 3.
- **Payphone receiver (Paul, 27 Dec):** `phoneCaps()` adds drilled caps with real holes, a ribbed collar and a security screw to both ends; they follow the receiver in `phoneLiftTick` (`RCV.caps`).
- **6-7 film, new opening (in progress, Paul approved the beats 27 Dec):** one continuous video, never cutting to the game. Stills are composited from the film's own plates (keypad moved to the right of the toys, as in the wides).
- **Crew roll call moved (Paul, 27 Dec):** `crewRoll()` now opens the Captain's run after chapter 2 (`gal.roll` set by `vend67`): the four cards come up one by one while the compound draws itself (`gal.introT` stretches to `crewSecs()`), then clear, then the pilot's orders (`galFeed`). Space or Esc skips it. Stepping into the ship's light goes straight to `ship_turned_away.mp4`. The Captain's new, clearer line for that film is with Paul (he is masked, so only the sound changes; `tools/boards/turn_audio.sh`).

## 27 Dec, late morning: two films recut
- `video/vend_rio67.mp4` (25.4 s) has a new opening: she keys 6 then 7, her arm turns to wireframe, it takes the rest of her, she is pulled through the glass and builds as the boxed toy. One film, no cut back to the game. Frames come from `tools/v67/opening.py` (with lib, s2, s3), joined and mixed by `tools/v67/join.sh`; it runs into the first cut from its frame 89. The first cut is in git history before this commit.
- `video/ship_turned_away.mp4` (19.5 s) has the Captain's line A (`tools/boards/storm_vo/cap_dna.mp3`), cut by `tools/boards/turn2.sh`. The crew roll call is no longer in it; it opens his gun run.
- `sfx_vkey_2.mp3` is silent (measured -91 dB).
- `FILM_V` is `27d1125`.
- **Wireframe switch sound (Paul, 27 Dec):** `sfx_wireswitch.mp3` was a byte copy of `sfx_holo_3.mp3`, a goblin laugh. It is now his audition pick E: `energy_3` into the `shiphum` pulse. `wireSwitchSnd()` is called by the Cat's Eye (V) and on going into and out of the cat's view, once each, with no `wireSnd` surge on top. The world's own flickers keep the plain surge (`wireSnd`). The `sfx_holo_*` laughs belong to the gun run's targets only: never use them for wireframe.
- The 6-7 film's sound is his pick "Film 2" (hum builds, `energy_4` on the glass); recipe in `tools/v67/join.sh`.
- **6-7 film, whole machine to wireframe (Paul, 27 Dec):** for about a second as she goes through the glass; `machine()` in `tools/v67/opening.py`.
- **Microdots (Paul, 27 Dec):** blue, black and gold/light brown only, modelled on his macro photo: stubby sliced plugs with a pitted waxy skin (`DOT_COL`, `dotTex`, `rockGeos`, `rockMats` in `storm.js`). The photo is stock, used as reference only.
- **Flight ending is live, no film:** `playCine` runs `cineFrame` (the escape) in the same scene as the flight, so it always matches; `audio/storm_clear.mp4` is gone. After it, `homeBegin`/`homeTick` play the bridge: wide, Gravity, Psysquatch, Gorlin, Atticus, then out through the canopy. Lines are Paul's picks, voice only: `storm_h1` Gravity, `h2` Psysquatch, `h3` Gorlin (still `eleven_multilingual_v2`, to match his other lines), `h4` Atticus; the rest are `eleven_v4`. `LEAD` and `TAIL` hold the beats round each line.

## 27 Dec, afternoon: the spray can (`spray.js`)
- Paul's idea: a can by the boombox (`SPRAY.prop`), picked up with E (`sprayTake`), then E at the bare marble behind the frozen dancer (`sprayNear`: x under -16.7, z -3.3 to 2) opens the painting view (`padCtx` is `'spray'`). Paint is a 2040 x 1100 canvas on one unlit sheet (`SPRAY.wall`); it lasts until the page is closed or refreshed and is never saved or sent. No lights added; Rio and the dancer are taken off the camera's layers (`hide`) while she paints, because the camera stands where the dancer is.
- Controls: hold click / Space (R2 or X) to spray, 1 to 5 (L1 R1) colour, arrows (D-pad) stencil, F (triangle) size, Z (square) undo up to eight, X (SHARE) wipe, Esc (circle) out. On a pad the line is smoothed more (`__padOn`).
- Stencils cut from the game's own models (`tools/spray/v.html` renders, `cut.py`, `web.py`): S.C. unlocks within 2.2 m of the barrel, the ship once `TEASE.said` (seen through the Cat's Eye), Keekeeoke once she has had his keyring. Locked ones show as ? ? ?.
- Rio's lines, once a session, after the first spray of each: `spraysc`, `sprayship`, `spraykeek`; and `sprayscget` once StormCunt has been boarded (`STORM.mod`) and S.C. is on the wall, when she passes within 4.5 m or sprays it again. All `eleven_v4`, Paul's picks.
- `tex/wall_tags.webp`: two tags by other lost people ("Does the lift go down?", "The skull cheats"; Paul cut the rest as overkill), on the same wall, seen only through the Cat's Eye; her own paint dims to 22% behind them. Marker fonts are open licence (Permanent Marker, Rock Salt).
- `sfx_can_shake`, `sfx_can_spray` (a clean loop), ElevenLabs sound effects with a 2.4 kHz whine notched out.

## 27 Dec, afternoon: how people play (`track.js`)
- Vercel Web Analytics (Pro plan, about $0.03 per 1,000 events, no cookies). Paul has to press Enable in Vercel, project propulsion-lab, Analytics (the connector gets a 403); the `/_vercel/insights` routes only appear on the **next deployment after that**, so push something once he has.
- Events: numbered steps `01 Finished loading` to `21 Won the flight` (the main road in order), `Side: ...`, `Still playing` at 1, 3, 5, 10... minutes with the furthest step, `Left` (best effort, on closing), `Frame rate` once, `Error` (three at most). Each once per visit, with minutes played. New milestones go in `TRACK.milestones([...])` near `window.__k`.
- Paul's plays: `?me` marks a browser as not counted, `?me=off` undoes it, and every test cheat marks it too (`pl-me` in localStorage). Nothing is sent from localhost.
- Read it with the Vercel connector: `aggregate_events` with `by: ["eventName"]`, project `prj_I8ZVQy4X1rO8Ross2rIa8Hni4CfZ`.

## 27 Dec, late afternoon: Paul's play-through list
- **Pete** paces the counter between the two big speakers (`PACE.stops`), not the back wall. **Craig and Pete** can only be heard with Rio inside the shop: they don't start a line otherwise, and `shopHush` fades one that is running as she leaves.
- **"Crack Sparrow" twice:** `mutter_1` was the same joke as `strfirst_1` and could follow it; retired in `KAR_GATE`.
- **Arcade boss:** `pain_boss` (2 s) only on the knockout. Short grunts are being auditioned.
- **Cat:** kicking him plays `hitFx` like the Stranger; a yelp is being auditioned. In the chase the swipe is live 0.35 s after the ball (`CHASE.gotAt`), and fades Rio's ball line if it is still going.
- **Sammy's shades:** `shades.js` `polish()` gives the red lenses a smooth curve and drawn neon reflections, the frame gloss.
- **"Is that a giant mask?"** (`headsee`) and the first skull line wait for `headInSight()`: 90% of it in frame, a tenth of the screen high, not behind Rio, held half a second.
- **The Stranger's last kick** (`strLastKick`): two heavy low hits under the usual one; his `ko` line waits up to 3 s for a gap instead of being lost (`strKoLine`). An oof and a groan for the dizzy spell are being auditioned.
- **The salaryman on the move:** silent unless she walks into him (`BIZ_BUMP`, one line a bump, she has to step away first). `bizarms.js` hangs his arms at his sides for the walk and stand clips, with a small swing; the sit, shout and rant clips keep their own arms.
- **Vending machine's Merry Christmas** (`vvoice`): played at 8.5, as the file is about 20 dB under the other voices.
- **Inventory names:** Japanese on top (DotGothic16), English under it (Orbitron), in both the card and the side panel. Japanese comes only from `JP_ITEM`; `it.name` is English only. A new item needs a line in `JP_ITEM`.
- **Paul's sound picks, in the game (27 Dec):** loading done and Play = Glass (`audio/ui_ready.mp3`, `ui_play.mp3`, fetched on their own by `uiSfx`); Rio's `strfirst` = take 2, starting 0.2 s into the film; the Stranger = Oof 4 then Groan 1 (`sfx_str_oof`, `sfx_str_groan`); the cat = Robot cat 3 (`sfx_cat_yelp`); the arcade boss = Oof 1 and Snarl 3 turn about (`sickride/snd_boss.js`).

## 27 Dec, 15:40: the cat wants a present (Paul's story change)
- **Kicking the cat no longer gets her in.** Any kick: thud, yelp, then "Violence. How original. Most people bring a gift." (`cat_violence`, every 25 s at most) and Rio's "Bro looks like he needs a little catnip in his life." (`catlow_1`, once a session; also when she first nears him carrying the bag).
- **The Stranger's bag does.** Picking it up still gives the full trip and the Float. With it in her inventory the cat stops for her and E gives it (`giveCatBag`): sniff, sneeze (`cat_sneeze`), `tripBurst(4.2)`, then `enterCat()` and the chihuahua chase as before. The bag leaves the inventory. It keeps the name "The Stranger's bag"; nobody says what is in it.
- So the order is arcade (kicks), Stranger, bag, cat, Cat's Eye, skull. `catdog_in1` is out of use (it blames a kick). The small punk's clues now have a `bag` stage before `cat`: `daybag_1` points to the Stranger, `daycat_1` to the cat.
- Takes, Paul's picks: cat's remark 3, Rio's catnip line 3, sneeze 1, `daybag` 3, `daycat` 1.

## 27 Dec, 16:30: the motion lab (`/lab`)
- `lab/index.html`, `lab/lab.js`, `lab/solve.js`. Paul records himself on the webcam; MediaPipe Pose (`@mediapipe/pose@0.5.1675469404` from jsDelivr, light model live, heavy model on a second reading of the recording at a third of the speed) gives 33 body points; `makeSolver` turns them into Mixamo bone rotations, so any of our characters can play them. Hidden limbs hang at rest (visibility under .35 to .65). `tracker.reset()` before a new source, or it stays locked on the last one.
- Nothing is uploaded: takes live in IndexedDB (`wm-motion-lab`) in that browser. Get files gives `<name>-<character>.json` (bones at 30 fps for that character, plus the raw points so it can be re-solved for anyone) and the video.
- To use one in the game: put the JSON in `motions/`, build an AnimationClip from `bones` (names without the `mixamorig:` prefix, quaternions x y z w) and crossfade it like Craig's `record` clip. `whole: false` leaves hips and legs to the idle. Not wired yet: waiting for Paul's first take (Craig sorting records).
- Finer alternative if a take isn't good enough: Meshy `video_to_motion` from the MP4, 5 credits a second plus 3 to apply (ask Paul first: it sends his video to Meshy and needs a public link).
- **Second version, same evening (Paul: hands and wrists, weak head):** the tracker is now `@mediapipe/holistic@0.5.1675471629` (body, 468 face points, 21 points a hand; its metres come out as `za`). Head turn comes from the face mesh, wrists and finger bends from the hands; a frame is 173 numbers (layout at the top of `lab/solve.js`). A hand in view places the arm even if the elbow is out of shot; short losses are bridged (`bridge`).
- **`fingers.js` `rigFingers(THREE, model)`** gives characters finger bones on load (15 a hand), found from the mesh itself. Works on Craig, the salaryman, Rio, Sammy, the Stranger, the singer, the barman and Keekeeoke. Pete's fused fingers tear, so he is skipped; Eva, Andy, the punk, Pyromonk, the Captain and the door robot can't be split and keep wrists only. The game doesn't call it yet: it will need to for any take with `fingers` in it.


## 27 Dec, evening: the Head's subtitles

- `HEAD_LINES` + `headSub`: everything the Head says between the riddles (greeting, the three-riddle stakes, yelps, right and wrong replies, "Two?!") now shows on the shared `#talk` panel, Japanese over English, with the score (0 / 3) in the corner. English is the script the takes were rendered from. The spoken riddles have no subtitle: they are written on the answers panel. With voices muted the words stay up long enough to read. His reply waits 0.8 s for the answers panel to close.
- `subSplitN` breaks Japanese at its own punctuation when there are enough phrases, so words are no longer cut in two (every character's subtitles).
- Teaser: 9:16 first edit parked; edit script in scratch `teaser/`.

## 27 Dec, late evening

- The little skater is **Hand Grenade** (Paul). Subtitle and prompt say so; code still calls him `DAYS`.
- **Bouncer:** after "Lift's open" he walks clear of the door (`bncStandAside` moves `BNC_POST` for good: left of the lift, or right if she is standing there), then turns and watches her in (`aside`, `see`).
- **Pool:** swimming along the top used to count as underwater (she hung 14 cm too low), so the muffled bed played. She now rises to the surface, and going under and coming up have a gap between them.
- **Pyromonk's axe:** `grip.js`. His gloves have joined fingers, so the four bend as one over three added bones, thumb over two; the haft lies in the closed fist, wrist cocked, head tilted forward. All numbers in `GRIP`.
- **Salaryman:** `bizAway` takes him out of the square from the storm film until the ship has gone (only once he is up and roaming).
- **Ship's light:** when she steps in, half a second of blue, a flicker, then her shaft goes red (`red` uniform); the nose shaft stays blue, both as in the film that follows. Still red as the ship lifts away.
- **Fuse:** `FUSE`, `audio/fuse_catch.mp3` and `fuse_loop.mp3` (own files, fetched once she has the matches): follows the spark until the film, dips under her line.
- Act three's synthetic wind is off; Paul is sending ambience and a new track for that stretch.
- `body.rollon` HUD hiding now lives in the main stylesheet (it was only injected with the crew panel, so boarding showed the controls).
- **Ship reveal sound:** `tools/boards/storm_ship.sh` rebuilds the storm film's whole soundtrack from its parts (picture copied) and replaces `storm_vo.sh` as the last step. Paul's two braaams are in `tools/boards/ship_sfx`: `braaam_before` peaks on the badge's white flash (21.6 s), `braaam_ship` lands on the full ship (26.0 s) after a breath of near silence.
- **Fuse picks:** Paul chose Burn 1 (`fuse_burn1`) and Catch 2 (`fuse_catch2`). New names so no browser keeps the old ones.
- **Pool:** going under is Paul's pick, Duck 2 (`sfx_pool_dive`). He is supplying his own surface splashes and lapping: they go in `sfx_pool_splash` and `pool_swim_loop`.
- **Pool sounds, final:** Paul's own surfacing, lap and swim files plus his picks (Duck 2, Under 2), cut by `tools/boards/pool/cut.py`. `poolArms` plays one stroke each time her arms pull (`PULL`, phases of Swim_Forward).
- **Captain's closing lines simplified** (`cap_thanks`, `cap_bless`, `cap_rail`; `cap_go` is gone). Take 1 of each is in for now.
- **Ship reveal, second pass:** no sound stops at a cut; the ducking under the Captain only touches his own range; the braaam plays on into the square (`fuse_shiptail`, `shipTail`).
- **Piano film data sounds:** `sfx_keepdata`, cut from Paul's three data files by `tools/recital/data_sounds/keep_data.py` with every event timed by rectrack.js's own maths (version 2: with the pips). `keepData` starts it on the film's first frame.
- **Hand Grenade's skateboard:** `sfx_skate_roll`, `sfx_skate_stop`, `sfx_skate_leave` (Paul's files), `skTick`/`skHit`, heard from the board.
- **Ship flash:** `tools/boards/ship_flash.py` adds the shudder, light burst and white flash on the 26.0 s cut (one flash only). Order: ship_flash.py on the picture from `git show 6f7efa5:video/storm_full.mp4`, then `PIC=that.mp4 tools/boards/storm_ship.sh out.mp4`. The braaam is its own file now (`fuse_braaam`, `shipBraaam`), replacing `fuse_shiptail`.
- **Bolt from the hand:** also in `ship_flash.py` (`bolt`, frames 525 to 568): off the top right, gold like the rooftop strike, cooling to blue at the ship.
- **Captain's lines, final round (Paul approved, 27 Dec):** no "my dear" anywhere. `ship_turned_away.mp4` is the third cut (`tools/boards/turn3.sh`): "Nobody survives their first crossing in a body. Keekeeoke did his on a keyring. So did I. Your turn." **Lore: only the first crossing has to be made as DNA; Keekeeoke and the Captain have done theirs. Rio should be seen woken up again on StormCunt.** The stool line is dubbed into `arashi_meeting_v2.mp4` by `tools/boards/meeting_dub.py`.
- **Snow test (Paul, 27 Dec):** `?snow` on the address only. `snow.js` adds a snow layer to every lit material (`onBeforeCompile` wrapper), a height picture from above so it settles only where open to the sky, a painted light map for lantern and sign colour, footprints (`stamp`, Rio only so far) and flakes. `LOOK.snow` is its lighting. Shards are hidden under it. Rain and its sound are off. Not checked: frame rate on Paul's TV or iMac. Still to do if he wants it: where it falls in the story, music, wind and snow footsteps, other characters' prints, roof, breath, snow on characters.
- **The snow in the story (Paul, 27 Dec, option 1):** taking the Stranger's bag brings the snow, the cat's biohack takes it away. `snowLoad()` runs when the bag appears (compiles every snowy shader on stand-ins via `SNOW.m.prep()`), `snowArm()` at the pickup, `snowIn()` 5 s into the trip once the picture is warped, ramping over 13 s. `snowOut()` at the start of `enterCat()`, and as a safety net in `act3Start` and `sunLit`. It never starts if she already has the Cat's Eye. The cat is moved behind the warp to a tucked-away spot 13 to 30 m of walking from where he was (`SNOW.m.trail`, shortest path over open ground), stays there silent (`cat.hide`), and `layPaws` draws prints along the path. **Keep it subtle: no markers.** Rio's lines: `snowfall` (two lines picked at random, Paul's and "It's snowing. Course it is.", about 5 s after the trip), `snowcat` (40 s in, skipped if she's found him), `snowpaws` (only after 190 s and only standing at the prints). Plaza track low-passed to 900 Hz outdoors (`snowMuffle`, through `mediaOut`, the one web-audio tap per media element); snow footsteps `sfx_snstep_1..7` cut from `tools/snow/`. `?snow` now starts as if she'd just come round from the bag, bag in inventory, cat hidden.

## Surfaces and light (28 Dec, live: Paul approved it at 09:56)
Paul's list of realism techniques applied to the bar, the plaza at night and Rio. Everything is in `look.js`, wired from index.html (`SURF`, `lookTick`, `keyTick`, `KEYS`) and roof.js (`R.bottles`, `R.air`, `R.mirror`). **No real light was added, removed or toggled.**
- **Rio:** `tools/look/dump.mjs`, `ao.c`, `rio_maps.py` make `tex/rio_c/n/o.webp` (colour; pores, hair, twill, cotton folds; crease shadow, roughness and a skin mask in one file). `rioLook()` swaps them in and adds skin scattering, cloth edge light and one soft lamp worked out in her shader (`KEY`): the bar's ring upstairs, the nearest street lamp on the plaza. `folkLook()` gives everyone else with a plain textured material the same lamp and skin; characters with their own shaders are left alone.
- **Contact shadows:** `contactShadows()` draws everything within half a metre of the floor once from below, blurs it and lays it down (plaza about 6 s in, bar 0.6 s after she steps out). Movable props and people get a soft patch that follows them (`footShadows`).
- **Bar floor:** `roomMirror()` photographs the bar once from its own floor, one cube face a frame, and reflects it in the marble, counter and chrome, corrected to the room's walls. It is a still: people are not in it.
- **Also:** `bottles()`, `lightShafts()` (street lamps with rain, crown ring, statues), `wetStone()` on the planters, `leafLook()` on leaves and trees, caustics in `waterMat`.
- **Testing trap:** harnesses that stub `renderer.render` make the bakes come out black. Switch drawing on first, then clear `SURF.plaza`, `SURF.bar` and `SURF.barN`.
- **Cost, headless:** about 12 more shaders and 9 more textures than main on the plaza; same light count. Frame rate on a real GPU not measured.
- Will conflict lightly with `globe` in index.html and HANDOFF.md.
- **Second pass (Paul, 28 Dec, 09:39):** lamp haze down by about four fifths and no painted streaks; the same rain now falls through the cones, lit by the lamp (child of `rain`). Bar haze and statue rays more than halved. Deck: softer, dimmer reflection (`deckMat` clearcoat .5 / .17, envMapIntensity .6); counter and chrome unchanged because he likes the furniture. Swimsuit Rio: `tools/look/swim_maps.py` makes `swim_c/o.webp`, `rioLook(m, { set: 'swim', cool })` takes the cyan out of her skin and holds back the pool lamps, which stood a metre from her and burnt her out.

## The shake (28 Dec, BRANCH `shake`, Paul's option A)
- **Second round (Paul, 28 Dec, 13:32), this branch now also holds everything from `tiles`:** three kicks (`NEED`) or 35 s (`MAX`). Rio slides downhill about 6 m a tip, leaning back against it, and is thrown side to side in the giant's shake (`H.sl`, `H.tip`). Small talk (pri under 2) is off during it and for 25 s after (`GLOBE.quiet`).
- **Brace (`brace.js`, 28 Dec):** while she slides and isn't walking or kicking she drops low, feet wide along the slide, arms out. Worked out on her bones each frame. It must undo itself before bending again: the mixer skips bones whose value hasn't changed.
- **The white hang:** `cityOff` was hiding groups with three street lights in them, so every material in the plaza rebuilt twice behind the white. `cityList` now takes such groups apart and never hides a light. `prime()` compiles and draws the giant, the dome and the globe once, off screen, during loading (`compileInto`: same render target type and tone mapping as the real thing). NEVER hide a light.
- **Fingerprints** are near black with ridges. **The globe** (`globe.js`, `paint`): one painted room, out of focus, is the backdrop, lights the desk, is reflected in glass and brass, and shows upside down through the water. Magnifying water, dark refracted rim, dispersion, front and back glass reflections with smears, air bubble, plaster snow bed, varnished timber, engraved plate, contact shadow, caustic, lens discs.
- **What:** Paul dropped the souvenir shop and the uphill level (kept on branch `globe` only). In its place, once, about a minute, while she's in the snow looking for the cat: tremor, the square tips one way and then the other (`AMP`, `HOLD`), ten kicks (`NEED`) or 70 s (`MAX`) end it, the giant leans in, "Nobody move.", he shakes it and puts it down, "What was that? This place is really strange." (`whatwas_1`, take 2 of 2). `shake.js`, wired from `GLOBE`, `shakeLoad`, `shakeMay`, `shakeTick` in index.html.
- **When:** 58 s of play after the snow has arrived, or sooner (16 s) if she gets within 6.5 m of the cat. Never over a line, a film, or indoors; the cat can't be given the bag while it runs. If it hasn't finished loading it waits.
- **Loading:** starts when the bag appears, after the snow's own shaders; the list of what to hide for the giant (`cityList`) is measured twelve objects at a time.
- **Test:** `/?shake` starts in the snow with the bag; the tremor comes a few seconds later. Barrels are left on their sides afterwards (`b.lay`), R stands them up.
- Still an idea: the same snow globe on Psysquatch's console aboard the ship.
- **Fixed on main too:** the lamp cones wrote bad pixels at their rim (black specks on snow).
- **The glass and the pull-back (28 Dec, 10:23, `globe.js`):** Paul couldn't tell it was a snow globe. (1) `dome`: the giant is on layer 8, drawn into his own picture (`drawOut`), and the dome shows it bent and colour-split like thick glass, with smears, window reflections, his breath (`breath`, `M`) and five fingers pressed on it (`grip`, `press`). (2) `view`: after the shake the camera leaves the square through the glass and it is a small globe being set down on a table in a scene of its own; the real plaza is drawn live inside (`drawIn`), with Rio in the open facing us. She holds nothing. Path is `KEY` (seconds, metres from her, lens, height, swing), landing `LAND`, length `END`. It never shows who puts it down. The ship payoff ("Is that...?" "Souvenir.") is still to come.
## Tile creatures (28 Dec, BRANCH `tiles`)
- Ten original mosaics on the plaza walls, 20 cm wide, 2.1 to 2.3 m up (`tiles.js`: `CREATURES` grids, `WHERE`). Two instanced meshes, no pictures. Paul's reference photo is Invader's work, so none of it is copied: any new ones must be ours too.
- One line each from Rio, once a session, when she is at the wall and facing it for 0.4 s (`tileTick`, `kar_tile<name>_1`, first takes).

## 28 Dec, branch `tiles`: chrome WM and the spray nozzles
- `chrome.js`: a joined-up, angular cursive WM in show-car chrome, 3.7 m wide, sticking straight out of the wall above the robot (`?wmflat` puts it flat on the wall instead). One mesh, no lights, three star glints. It reflects its own painted sky (`CHROME.shoot`, at Play). Outline written with a virtual broad nib: `tools/chrome/letters.py`, then paste letters.json into `LET`.
- `spray.js` aim: no arm weight, no camera lean, no clamping at the edges (the paint canvas runs 15 cm past the view); every pointer event, coalesced ones included, is queued and painted along exactly. The can hangs on the eye-to-spot line; a ring sight shows the true width. Measured with real mouse strokes: within about 0.6 cm everywhere.
- Five nozzles (`CAPS`), named as on Paul's chart. These are real brands (Montana, Rust-Oleum, Fadebomb): revisit before going public. F / triangle cycles them; stencils keep Large/Small (`S.small`). Controller: L2 is a steady hand, thin nozzles move slower, no glide after the stick is let go.
- The snail tile moved to z 9.95, clear of the paint wall.
- **Pool ledge (28 Dec):** she walks on the ledge (`wade`) and stands with her palms on the water (`Ledge`), both built in `ledgeClips()`. The old `wade` clip was for a model the other way up, so she did it lying down. Swimming starts only past the ledge.
- **Eva and Andy (28 Dec):** against the east wall by the fishbowl tile (`ULTRA` 20.42, 7.7). Andy leans, one foot up, hands in pockets: posed in `tools/ur/lean.html`, baked by `lean.mjs` + `bakeclip.mjs`; his zero is the wall. Meshes at 51k triangles from the full-size originals, pictures from `tools/look/folk_maps.py` through `rioLook`.

## 28 Dec, afternoon (branch `shake`)
- **Record bin close-up is `bin.js`** (`makeBin`): ply crate, card sleeves, grooved vinyl (anisotropic, `anisotropyMap` runs outwards), neighbours, counter, depth of field in one pass (`kit.draw`). index.html keeps the logic (`FLIP`), the covers (`flCoverC`, 1024 px, drawn in 512 units) and the label (`flDiscDraw`). Sleeves are printed one a frame (`flDress`). Textures baked by `tools/bin/ply.py` and `tools/bin/sleeve.py <shop still>`. NOW PLAYING records press in their own colour (`al.vinyl`).
- **Freeze after the lift, act 3:** `act3Light` was switched visible as she stepped out, so 43 shader programs were rebuilt. It's gone; lightning now borrows the sun (`ACT3.fv`, applied where the camera sets the light levels). 0 rebuilt.
- **Arcade:** no push into the old cabinet. `openArcade` blinks to black (`#recfade`), then straight into `arccab.js`, which does its own walk up.
- **Bag:** `bagGet()` only adds the item. Float unlocks 7 s after the snow globe.
- **Cat:** `catGo()` when the Cat's Eye is picked up: he flickers into wire and is gone (`cat.ready` false, parked at y -60).
- **Gun run score:** `galReact` / `galScore`, limits in `GSC` (.35 s = 100, 3.5 s = 0, missed or knocked back = 0). 70% reaction, 30% course time against flat out. Best kept in `wm-gunrun`.
- **eleven_v4 can say a line twice** when it opens with a long [direction]. Its own word timings hide it. Check by uploading the mp3 as a new file and transcribing that.
- **Microdot tally:** `tally` [gold, blue, black] in `storm.js`. `dotsDraw` renders the real dots over the finished frame in their own scene (never add them to the flight scene: it would rebuild its shaders). Very small, top centre, both while flying and on the bridge.
- **Schematic:** off the gun run, onto the bridge. After the crew's lines the last shot holds (`HOME.rest`) with the tally, VIEW SCHEMATIC (S / triangle) and BACK TO THE STREET (Space / X); it leaves by itself after 60 s.
- **The skull's defeat film** is `video/skull_kick.mp4` (Paul's, 28 Dec; original in scratch `skull_kick_ORIGINAL.mp4`), graded darker with a flash on the burst by `tools/skull/finish.py`. The one in the game is `tight from=48`: it opens on the splash, 2 s in, and the mask bursts as the boot lands (Paul picked it).

## The surf (28 Dec, branch `surf`)
Billboard on the end wall opposite Found Sound (`HAWAII` in index.html). By day Rio comments (`hawaii_1..3`). In the Cat's Eye wireframe a lever shows beneath it; E runs `hawaiiPull` then `surfOpen`, which lays `surf.html?in` over the game in an iframe. `window.__surfOn` pauses the loop and the pad; ESC or circle posts `{surf:'out'}` back.
- `surfwave.js` the wave as a standing form in the frame that moves with the break. `WAVE.P` is how fast it peels.
- `surf.js` water, spray, sky, cameras for looking round. `surfshore.js` coast, falls, clouds, palms.
- `surfride.js` board physics (gravity, water drawn up the face, drag, rail grip), Rio's poses (`POSE`, from Paul's clips and photos), track, spray, chase cameras, `auto` (rides itself).
- `surflight.js` the hour: dawn by default, `?day` for high sun. `surfunder.js` the view from below, once a ride when she is deep (film or chase camera).
- Take-off: `spot(q)` in surfride.js. Near the peak it is late (arms up, board leaves the face), out on the shoulder it is early. Steering while paddling moves her along.
- Spray: `throwIt`. The fan leaves the raised rail in the plane of the board, at a speed set by the sideways load the physics gives (`st.side`).
- `surf.html` on its own: she rides by herself until a key is pressed. `?still` stops the loop for tests.
- Board outline measured off Paul's photo; the signature is replaced with RIO NOVAK in our own hand, because the original is a maker's logo.
- `surfsound.js` the live mix. Ten beds, nine kinds of hit (`audio/surf`, made with ElevenLabs sound effects, levelled by `tools/surf/sound.sh`; this folder is not packed). `tick(dt, T)` reads the ride and sets every level; the same code runs offline for tests. Lip slams follow `bump`.
- Line-up: `lineTick()` (surfride.js) tells it in the wave's frame: she comes at the wave at C and slides along it at P. `sea.tq` = where she will meet it (metres ahead of the peak); 3 to 10.8 can be caught. Three sizes through `swell.value`, which is also the shader's `swK`. `?still` skips it; `?still&line` keeps it.
- Music: surfmusic.js, audio/surf/mayhem.mp3 (Paul's All That Mayhem, first 156 s). The hit at 43.32 s lands as her feet do. Switch and volume share the plaza's `sickride-music` setting.
- Rio's surf lines: `SAY` in surf.html, files audio/surf/rio_{wait,end,fall}_N.mp3 (voice `PhMfR7GeFidQPO3z2YAq`, eleven_v4, finished as `karproc.sh`). `talkTick` picks the moment; each set is shuffled and runs through before repeating. The music dips while she speaks.
- Controls card `#ctl`: same look as the pool's `swimHelp`. H shows it again.
- Coast: `hills`, `back`, `cliffs` in surfshore.js, after Paul's valley photo.
- Nothing in the sound may throw inside a frame (`SND.tick` is in a try): late frames once did, and stopped the picture.
- Wipeouts: `danger()` fills `st.risk` past 82 degrees (or head in the roof of the tube), `tumble()` starts it, `fallTick()` runs it (body shapes in `SHAPE`, from Paul's photos; board separate, sucked up and over). Self-ride peaks at 83 degrees and never falls. Test with `PLAY=1` (26 rides, random keys).
- Pose springs (`sprung`) take steps of 8.5 ms whatever the frame rate. In one long step they blow up below about 20 fps and the figure flickers between poses. Test with `JIT=1` (uneven and slow clocks), not only at a steady 60.
- `govern` in surf.html lowers the drawing size a step at a time (to half) when frames run under 50 a second. F shows the rate.
- `sit()` lifts and levels the board so nose, tail and rails are only as deep as they should be on a curved face.
- Lip: `section().top` thins it to an edge over 1.7 m; `aB.w` = metres from the tip, which drives the fingers (vertex) and the feathers (fragment).
- Underwater: `capture()` takes one cube picture of the wave from inside, which every facet of the skin mirrors.
- Turn sound in layers: rail (hiss), then `heft` (lower, thicker), then `sheet` (water in the air). Underwater: `rush` + `pass`; the sound is NOT slowed with the picture.
- Top turn plume: the climb lost against the lip in `phys` becomes `st.snap` (34% is swung into the new line, so she keeps speed), and `throwIt` turns it into `st.snapL`, an equivalent rail load, which drives the fan, the spray and the slash sound.
- `surflens.js` water on the lens. `onLens` fires only if the fan's flight passes within 2.6 m of the camera, then a coin toss and a 13 s rest. A sheet runs off once after the underwater shot.
- `bump` in surfwave.js: the wave's irregularities, fixed to the reef, same sums in JS and GLSL so the board feels them.
- `chatter`, `cur.sus`, `cur.arm`, `cur.knee` in surfride.js: ripples move the board, her body hangs on it.
- `/tmp/vt/filmride.mjs` films a ride with its real mix (OfflineAudioContext), about 1.5 s a frame here.
- To do: his music, wipeouts, scoring, what it means in the story.

### Surf, evening of 28 Dec (after 718ab37)
- **Half-under camera** (`surfhalf.js`): while she sits waiting the picture is split at the real waterline. The above half is rendered with the camera lifted clear of the surface, the under half with it lowered, then `mix` joins them. `O.half` 0..1 turns it on (the pass is off at 0, so it costs nothing in the ride). `J.sea.lift` 0..1 raises the lens to the tracking view after about 1.1 s of paddling.
- **Groundswell** `swellH` in the shaders, `swellAt` in surfride.js and `seaY` in surfhalf.js are the same sum. Change one, change all three. It fades by the take-off (`U.roll`).
- **Water direction**: the texture now travels off the flats, out to sea, up the face and over. Still water moves at -C in x and +P in z in our frame.
- **Waist**: skinning pinched her waist in the seated and prone poses. `aWst`/`uWst` push it back out, per pose.
- **Rio's lines**: 3 waiting, 3 falling. None for the end of a good ride (Paul chose none).
- **The simulation ending** (`SIM` in surf.html): after 2 or 3 waves (random), as one runs out, `X.wire(on)` flickers the bay into the plaza's cyan lines with `X.glitch`, she says the line, and the page posts `{surf:'out', sim:true}` to the game. On the page alone it goes back to the line-up. Test with `__sim.at = 1`.

- **First sight of the lever**: `lever_1` / `lever_2` (KAR_LINES), one at random, once per player, when the Cat's Eye is on and the billboard is in view within 11 m (`leverNew`). It takes the place of `wireon` that time.
- **Lens flare into the surf** (`flare.js`): starts at the lever's place on screen as it is pulled (`surfFlash`), covers the screen, the surf page loads behind it, `{surf:'in'}` after six drawn frames lets it go. A 9 s limit stops anyone being left in the light. Opened by itself, surf.html starts inside the same light.
- **Words over the flare**: `SIMTEXT` in flare.js. The counter runs with the loading, reaches 100 when the sea is drawn, says HAWAII ENABLED, then the light lets go. It must not say simulation: Rio works that out at the end.
- **End of a good ride**: `end` in `SAY`, three lines at random. Only after more than 6 s up with a top turn, .8 s of tube, or 11 s. On the last wave the simulation line takes its place.
- `hawaii_1` is now the wet car park line (Paul's pick, 28 Dec), in place of the shoulders one.
- **Reef fish** (`surffish.js`, `fish_{tang,idol,raccoon}-model.glb`, Meshy, 90 credits): one of each swims past the lens once, in the first six seconds of the first wait. `SHOW` holds the routes. The swimming is in the vertex shader. A shallow-focus version was tried and dropped (commit 1221bc3): Paul prefers the water sharp.
- **Paddling**: down (towards the beach, and us) paddles for the wave, up lets it pass and she paddles out over it (`inp.take`, `inp.leave`, `sea.out`). Down still held at take-off does nothing on the wave until it is let go (`heldDn`).
- **At the poster** (`boardQuiet`): plaza voices don't start within 5.2 m of it or while Rio has a poster or lever line to say; Sammy fades out if he is mid-line.
- **The loading light** is a dawn (rose, coral, gold) with white type. Colours are in `full` in flare.js.
- **Coming back from the surf**: `surfClose(hard)`. The Cat's Eye is switched off and the plaza runs seven frames behind the surf page before it goes, so it is never the wireframe you land in. After the simulation ending it is a hard cut (`sim: true`); on ESC it fades. In that ending the sea and the wireframe flicker, faster and faster (`SIM.off`), with blinks of sea while she talks (`SIM.blink`).

## 28 Dec, late (22:00 to 22:40)
- **Kicks**: J and K each have a kiai of their own (`kiai_1`, `kiai_2`); J, K, L each have a quiet swoosh (`swoosh_j/k/l`). Picking things up no longer fires a fight shout (the check tested `m.pick`, which no move has; it is `m.picking`).
- **Data chips**: "That's mine.", "I'll take that.", "Finders keepers." in turn (`GRABS`). The old `chip` thoughts are out; `allchips` stays. The bag keeps its own lines.
- **Dizzy stars**: `stars.js`, liquid chrome (Paul's pick; `prism`, `gold`, `neon` are still in there). `DAZE.npc` for the Stranger, `DAZE.sam` for Sammy.
- **Bouncer**: `armourLook` in look.js: black lacquer plates, matt webbing, white stencils kept, a painted street (`street()`) for the plates to reflect plus the plaza's own cube picture (`cityEnv`).
- **Skull**: after two right answers: "Kick me one more time... I dare you!" Voice: Higgsfield preset "Desmond" (`563f728c-e249-5a85-97ab-8461e8c09da6`), then Rubber Band pitch .749 with formants shifted, plus a layer at .375 under 900 Hz at .35, plus a 2.8 s noise reverb at .5, limiter .89. Rio's `headsee` line now needs half of him in view (was nine tenths).
- **Float** unlocks when the bag's trip ends (`FLOATQ`), not after the globe.
- **Footsteps** fall 28% from camera distance 3 to 12.
- **Lines**: `hawaiifirst` (first sight of the poster by eye, once a game), `lever` now once a game and from anywhere the lever is in the picture, `samspecs` (after Sammy's second joke, until she has his glasses), `pyrosee` (first sight of Pyromonk after the Captain sends her; the hand line is off from then). `spotted(at, y, x)` = is it well inside the picture.
- **Ship**: `ship_deny` as the light flickers to red.
- **Sick Ride**: a happy tune (`SFX.win`) after the kick lands in the boss film.
- **Surf, 23:00**: going for a wave always catches it if down is pressed before the wave has been under her for about a second (`LATE`), whatever her position (the run in stretches to fit). Down paddles in at 2.6 m/s with a faster stroke, up paddles out at 3 m/s and takes her over the top. A key held over from the last wave is ignored until let go (`sea.arm`). J asked too early is kept (`st.next`); from the face it drops in first (`dive`) and then turns, laid over to 56 degrees. With no input at the top she rolls back down. The simulation ends on wave 3.
- **Bouncer, 23:00**: whatever he reflects is held down (`armourLook`: radiance is compressed), so bright walls or a pale sky can't turn him to glass.
- **Lei** (`lei.js`, `LEI_ITEM`): given 1.5 s after the simulation ends the surf (not if she leaves with Esc), card opens, `kar_lei_1`. No use yet; Paul thinks the bar.
- **Bouncer's lines**: Paul's second treatment (28 Dec, 23:10), sliced from one line every 5 s; played raw.
- **Orrery Hand** (`orrery.js`, `tex/hand_na.bin`): Paul's pick B, onyx and gold (28 Dec, 23:48); the plinth is the same stone (`O.stone()`). Seven worlds (`WORLDS`), engraved tracks with a wake of light, gold lattice core. All shader-painted, no lights added. `sunLit` sets `O.fire`, `U.uF`, `U.uE`. Meshes with `userData.wire` go to wireframe although they are ShaderMaterials. Other hands: `chrome`, `jade`.

### Akwafunk record (29 Dec 2026)
Fourth record in the shop's NOW PLAYING crate: "That's the One", light blue vinyl (`AKWA_AL`, `audio/music_akwafunk.mp3`, `tex/label_akwafunk.jpg`). Rio's line is take 3 (`kar_rec_akwafunk.mp3`, key `recakwafunk_1`), fired when she flips to it.

**Base glow (29 Dec 2026)**: the two neon rings on the plinth are thinner and kept under the bloom, foot light 1.6 to 0.5, at Paul's request. The new hand is approved and live.

**Turntable crate (29 Dec 2026)**: `recHush()` in `nowFlip`: each flick fades her out in 70 ms and drops any waiting `rec*` line. A line cut under 70% through can play again on that record.

## Saved games (29 Dec 2026, approved and live)
- `save.js` (storage, timing, the SAVED tag) + the block above `window.__k` in index.html: `saveSnap` (everything as plain data), `saveSig` (what counts as a step), `saveCalm` (never mid-film, talk, riddle, trip, fuse, run or flight), `saveApply` (puts it all back with no film, line or sound), `saveResume` (chapter title over it). localStorage `wm-save`, the wall's paint in `wm-wall`, the save a new game replaces in `wm-save-prev`.
- It saves at each step and quietly every 20 s and on leaving the page, if calm. She comes back at `SAFE.p`, the last place she stood in the open (roof, shop, lift and pagoda wall bring her back to the way in). A save in chapter 2 (`VEND.rio`, flight not won) starts at the Captain's run.
- **Any new story state must go in `saveSnap` and `saveApply`**, and in `saveSig` if it is a step. If it changes the format so old saves can't be read, raise `V` in save.js.
- New game leaves the old save alone until it reaches a step of its own. Pad: X continues, triangle is New game.
- Analytics: `TRACK.hold` ticks off finished steps unsent while a save is put back; `02b Carried on from a save` is sent instead.

**Moving gig poster (29 Dec 2026)**: `video/gig_flyer.mp4` (540x964, silent, loops frames 5 to 337 of Paul's film) on the framed poster in the shop, `gigFilm`. Fetched only when Rio is near, paused when she leaves; `tex/frame_poster.jpg` stays as the still until it plays.

## Nazare (29 Dec, on branch `surf`, preview only until Paul approves)
- `nazare.html` (page, four views, keys 1 to 4 or L1/R1, ?in when opened from the game, Esc or circle to leave), `nazare.js` (water, white water, spray, sky, picture), `nazwave.js` (shape, stands in for surfwave.js through the import map), `nazlight.js` (overcast), `nazland.js` (headland, lighthouse, crowd). `surfride.js` is shared with Hawaii: three small hooks (`WAVE.K`, `WAVE.drag`, `WAVE.at`), all absent on Hawaii's wave.
- `tex/surf_vein.webp` from `tools/surf/veins.py`: the foam veins on the face. `jetski-model.glb`: Meshy, tasks 01a2c3cd-4f53 (shape) and 01a2c3cf-cbe8 (colour), 30 credits.
- Rio's wetsuit is a recolour of her swim model in the shader (nazare.html), her tow board the Hawaii board narrowed and pointed, with straps.
- The billboard: `HAWAII.show('portugal'|'hawaii')`, Portugal while `CAP.gave && !SUN.lit`; the lever then opens nazare.html. Rio has no Portugal lines yet, and her Hawaii lines are held back while it is up.
- The tow, from Paul's notes: build speed outside the peak; a wide 180 arc down the face slings her in; she lets go on the upper third; the driver carries on round (270) over the back; he shadows the ride and picks her up.
- **Second pass (22:05 to 22:40):** A-frame (`tall`), `qS` is where the far side of the peak is breaking, `age()` and `thr` throw the lip. Ground, stone: `tools/surf/nazland.py` + `nazfort.json` (traced from Paul's satellite picture, 6.7 px to the metre), `nazstone.py`. Spray sets come from `make()` in nazare.js: shore, jet, air, foot. `sunp()` is where the sun lands: never on the wall in front of her. Jet ski: heading is his speed through the water (WAVE.C in, WAVE.P along); `look` turns his head in the shader. Vane points into the offshore wind (east).
- **Next:** the ride. Tow on the rope behind the ski, the arc, X to let go (early: wave rolls under; late: lip takes her; right: drop), cut to the lighthouse, then riding. People on the fort are placeholders: Paul has been asked about six Meshy spectators, about 180 credits, no answer yet.
- **Third pass (22:35 to 22:55):** crowd = `nazcrowd-1..6.glb` (Meshy, 180 credits, refine tasks 01a2c3f4-174b / -202a / -2ab0 / -3302 / -3daa / -47f2), instanced in nazland.js with coat tints and sway. The sea's drift past us is `WAVE.gO`/`WAVE.xO` (added up in `step`, from `DR`), nearly still from the lighthouse; never use P*t or C*t at Nazare. `line(T)` is the demo ride: drop, bottom turn, shoulder. Board: 2.6" thick, quad fins, straps over the instep (`strap()`). Braced stances are written over `POSE` in nazare.html (Paul's sheet: tow, drop, bottom turn, tuck; tow and tuck still to do).
- **Open:** Rio needs a real wetsuit model (hers is the bikini model recoloured; ties and tattoo relief show close up). Offered: a picture to approve, then model and rig, about 47 Meshy credits.
- **Stances (22:50):** `J.footF/footB/LEG` (surfride.js) set stance width, knee and toe direction and how far she may lean off the board; nazare.html overrides them and `POSE` for Nazare. Torso yaw stays near 42 to 50: any more and the front arm crosses her chest. `/tmp/vt/pose.mjs` photographs each stance. The set: `SET` in nazare.html (vn: 0 clean, 1 veined).

### Nazaré: lighthouse frames being auditioned (29 Dec, nothing chosen yet)
Positions are relative to the headland group: [vertical fov, camera, look at].
A 7.6, (235,108,40), (-40,46.2,-36.5). B 11, (190,84,34), (-40,43,-32). C 21, (27,44.5,17), (-60,27,-30). D 27, (13.5,41.6,-4.5), (-60,20,-38). E 34, (7.5,40.3,-3.2), (-40,28,-40).
Rendered with `tools/surf/lighthouse_stills.mjs` (reads /tmp/nz/cams.json). The raincoat hood is repainted in the crowd shader (figure 1 only, own program key).

### Rio's likeness: the one reference (Paul, 29 Dec)
Always use the opening shot of the intro film (`video/opening.mp4` at 1.05 s) for her face and style. It is saved upright as `tools/ref/rio_open.jpg`. Later shots in that film and elsewhere drift; do not use them.

### Nazaré: the tow-in (29 Dec, on the `surf` preview, view 5 or `?v=4`)
`naztow.js` is the ski, the rope and her on the end of it; `nazare.html` (`playStep`, `letGo`, `begin`) runs the sequence. 0 to 10 s: they hold station while `WAVE.grow` / uniform `uG` brings the wave up from 13% (sea, spray, height sums and her footing all share it). At 10 s he turns (`turn`): 90 degrees by 1.7 s, 180 by 2.9, 270 by 4.6, over the back. X (✕) lets go: before `ok0` too soon, `ok0` to `ok1` (1.0 to 2.0 s into the turn, played at 55% speed) away, after that he takes her over the top. She joins `line()` at the height she let go at, carrying his speed (`off.qv`); left and right then move her up and down the face. 2.6 to 6 s after release it cuts to one of Paul's land shots, then back.
Rope 12.5 m (forty foot). Not done yet: the pick-up afterwards, wipeout, sound, the driver's own model, Rio's lines.
**Land shots** (`SHOT`, `CUT`): Paul's frames B, C and D, a new order each wave.
**Rio is never re-generated** (Paul, 29 Dec): her head is the one in the model. The wetsuit, vest and boots go on her own body.
**One bad pixel**: slivers in the cliff had no normal and blacked out the whole picture through the bloom. Guarded in `nazland.js`.
- **Touch** (30 Dec, for the iPad): slide a finger to steer, tap to let go. `/t` goes to the tow-in. `set(view)` now runs last, because opening on `?v=4` failed when it ran before `off` existed.
- **Film** (30 Dec): `nazare.html?film` plays the tow and the ride by itself, cut like a film (`REEL`, `auto`), and loops. `__n.cuts({tow, ride})` takes any other edit. The water itself is what costs the time in a frame, about half of it.

### Nazaré, Paul's second round (30 Dec)
- **Rope** 36.5 m (he read forty yards), a finger thick. **Let-go** is earlier: the turn starts at 7 s with the swell at about half height, the window is 0.45 to 1.9 s into it, and the wave finishes standing up at 10.6 s under her (`TOW.stands`, `TOW.breaks`).
- **Coast** `nazcoast.js`: beach to the north, cliff and town to the south, off his aerial photo. Child of the headland group, never closer than a few hundred metres.
- **Crowd**: `FACE` in nazland.js is which way each figure really faces (the photographer was 57 degrees out). Shader sway, turning to follow her (`turn`), hopping (`thrill`). Hands to heads and pointing need new rigged figures (Meshy, not bought yet).
- **Sound** `nazsound.js`, files in `audio/naz` (ElevenLabs, flow h9KG...). Everything placed: dulls and arrives late with distance, long echo off the cliff. Driver: voice Mike Silva `c7y45Q0Rjg0z9ZdaeIuH`, seven shouts, on audition. M mutes. `/tmp/nz/rec.js` renders the soundtrack offline (OfflineAudioContext, stepped); ffmpeg's log spectrogram draws a false band at 1.4 kHz.

## Nazare, 30 Dec (late morning): lip, steering, opening
- `nazwave.js` `throwA`/`thrown`/`THROW`: where and how hard the lip throws. Fixed to the ground, so it comes to her. Same sums in JS (under the board) and the shader. The falling sheet, landing spray and torn drops are in `nazare.js`.
- `nazare.html`: `begin(0)` the first time plays the opening (`intro`, headland wide + `com_1`, cut to the rope at `OPEN` 10.35 s on "Not this one"). X skips. Retries go straight to the rope.
- The ride is `RD` + `rideStep`: down the face is speed, up spends it; caught if q < 3.5, over the top if f > .965, made it at 22 s. `pushNow` maps the stick to the screen and latches it. `playCam` is one unbroken camera: behind, round in front and low, crane up and away, home.
- Commentator options B and C are `audio/naz/com_2`, `com_3`: change the name in `introStep` and in `nazsound.js`, and `OPEN` to suit.
- `WAVE.lip` / `uL` (set by `lipNow` in `nazare.html`): no thrown lip in any view from the headland, only the crumbling wave (Paul, 30 Dec: two effects on top of each other up there). During the ride it fades out as the crane rises (9.2 to 10.9 s) and back in as it returns (18.8 to 20.6 s).
- Commentator A is approved.

## Nazare wipeout, 30 Dec (evening)
- `nazwipe.js` `createWipe`: thrown, swallowed, held under, up. Uses Pipeline's `J.tumble` with `fall.free` on (then this file places her and the board). `wipeStep` in `nazare.html` runs it; camera is shot 6. X skips after 1.2 s; left alone it goes back to the rope after about 7 s on the surface.
- Under water everything else in the scene is hidden and put back after (`hide`). `SND.lid(true)` shuts the sound out. Sounds: `engulf`, `under`, `upsplash`, `rio_gasp` in `audio/naz`.
- `hard(q)` in `nazwave.js` is what the ride's difficulty goes by. `throwA` is the same times `WAVE.lip`, for the picture only: do not mix them up.
- Not done: the ski coming to fetch her, and anything for her to say when she comes up.

## Surf spots, and J-Bay (31 Dec, branch `surf`)
- **`spots.html`, served at `/surf`** (rewrite in vercel.json): freeze frames of each wave (`img/spots/*.webp`), arrows / stick / tap to choose. Opens the wave in a same-origin iframe with `?in`, keeps the freeze frame over it until `{surf:'in'}`, comes back on `{surf:'out'}`. Wrong Midnight itself is untouched. `&spot=` on surf.html (`ALONE`) switches off the simulation ending and the billboard line.
- **J-Bay is Pipeline's engine told to be somewhere else.** `jbay.js` sets `window.SPOT` before the modules load (`surf.html?spot=jbay`): wave size and pace, evenness, light, water colour, sets of waves behind, foam, hills. surfwave.js, surflight.js and surf.js read it; without it they are Hawaii exactly as before.
- **It is a right.** The wave is still built as a left and the canvas is mirrored (CSS `scaleX(-1)`), which also makes goofy Rio regular, facing it. `FLIP` turns round the steering, the drag, the stereo and the board (so its lettering reads). Anything written into the 3D scene must be mirrored to read.
- **`jbayshore.js`**: rock ledge, beach, scrub dune, aloes (built in code after Aloe africana), town. The wave stays still and the land slides by at `WAVE.P`, repeating every 1440 m. `LOOK` is the lookout; `userData.stand(z)` brings it level with the wave. `U.land.x` holds the shore off while she waits out the back.
- `DUNE` in surf.html is the opening shot from the lookout. `wetsuit.js` is the Nazare suit as a module.
- Tests: jstill.mjs (stills by time and camera), jsteer.mjs (left and right on both waves), spots.mjs (in and out of all three).

### J-Bay, evening of 31 Dec
- **Cutback** replaces slash at J-Bay (`SPOT.cutback`): a full roundhouse back to the curl, plume by `gust()`, lines her up for the tube.
- **Her figure**: hips follow the chest (`legs.hip`), elbows never lock (`legs.arm` .935), neck turns 64 degrees at most (`legs.neck`), hands lie flat while she pushes up, suit all black (`wetsuit(J, true)`). These are J-Bay only except the flat hands. `tools/surf/pose_sheet.mjs` + `.py` draw 15 labelled poses and print how far each joint is turned. Paul reviews by number.
- **Dolphins** (`jbaydolphin.js`, `dolphin-model.glb` from Meshy, 30 credits): six far off, then a mother and calf and one more close by. Rings, foam and flukeprints go through `RIPPLE` in surf.js. Sounds are keyed off `POD.ev` in surfsound.js (breath, roll, leap, faint whistles and clicks).
- **Picker** (`spots.html`): each spot is a 6 s loop filmed from the shore with no Rio (`tools/surf/picker_films.mjs`, `picker_encode.sh`). Data sits in the subtitle glass. Swell, wind and water are what each place works best on, not live; face is the height of the wave in the game; the clock is real local time.
- **Second pass from Paul's photos (31 Dec, 20:40)**: pop-up keeps her seat tucked (shared with Pipeline). `easy` pose: stood right up in the tube, arms down, back heel up; tubes alternate between that and a hand in the wall. `stall` and `touch` put her hand on the real wave face (`st.wallW`, `st.wallP`, `st.handOn`) and it throws drops. Cutback spray leaves in `knots`, spread along the wave, and is whiter. Floater is a stopgap: he is sending reference.
- **J-Bay is its own wave now (31 Dec, 21:25, from Paul's spec sheet).** `jbay.js`: C 6.6, P 9.0 (peel angle atan(C/P): 36 degrees, Pipeline 47), U 4.6 (tube 1 : 1.1, Pipeline 1 : 1.27), `wall: 92` (how far ahead the face already stands up; Pipeline 34), swells 15 s apart. `sections` runs Boneyards, Supertubes, Impossibles, Tubes, The Point over 880 m: `WAVE.runAlong` in surfwave.js changes the peel (`WAVE.now`), the ground gained (`gx`, added to every `P * t`) and the shape (`WAVE.sec`). The Point has no tube. The ride ends at `reach`. Names show in glass through `J.onSection`. The self-rider does the lot, about 104 s.

## Teahupo'o (31 Dec, 21:45, started)
- `teahupoo.js` (`surf.html?spot=teahupoo`, not in the picker yet). A left, no mirror. `SPOT.slab` switches surfwave.js to `slab()`: lip top 3.9 m above the sea, trough 3.5 m below it, lip 2.3 m thick, tube 1 : 1.5. Only the shape has been looked at; riding it has not been tuned.
- Paul wants: boats in the channel in the foreground with surfers and photographers whooping as she goes; a tow-in, but far shorter than Nazaré's (rope gone almost at once). He is sending images. Backdrop is still Hawaii's.


## Teahupo'o, second pass (31 Dec, on `surf`)
- `tepass.js`: boats, crews, surfers sat on boards, jet ski and rope, crowd voices (Nazaré's gasps and cheers: the drop, the tube, coming out, a fall). BOATS holds two places for each boat: the ride and the opening shot. In the ride three lie on the unbroken shoulder and three just wide of her, so from the pit she looks up at them. Paul had the reef heads taken out: no rocks.
- `WAVE.tow` replaces paddling (2.4 s on the rope). `slab()` in surfwave.js is the cross-section; `slab.trough` is how far below the sea it goes, `slab.shoulder` how high the swell stands under the boats.
- `U.still` (surf.js, 0 in the game, 1 in the picker films) quietens the water near the beach so it only runs out as it nears the wave.
- J-Bay `sets`: a bigger second number is further back up the point. The front wave must have peeled furthest.
- Boats: `FLOAT` is how high each hull's middle sits over the water (metres); they must sit deep, propellers always under. `lie()` may not bob more than the drawn sea does. An unseen lid at each rail (renderOrder -3, after boats at -4, before the water) keeps the sea out of the hulls.
- Colour and size are from Paul's four storm-green photographs (31 Dec): black at the foot, bottle green wall, emerald at the top. `slab.stand` is how many metres of wall are already stood up ahead of her; H + trough is the face, about 11 m.
- Teahupo'o stances (`pose` in teahupoo.js) are from Paul's photographs: low, flat-backed, feet wide, never upright. A cutback or floater before 118 m throws her 93 times in 100 (`danger` in surfride.js); after that, in the channel, it holds. Riding herself she does one turn, at the end.

## Shared furniture, the spit, cutaways and the menu (31 Dec, late)
- `surfspit.js`: the tube blowing out. Always from the deepest point behind her, past her and out of the mouth. `blow()` in surf.html decides when: every tube at Pipeline and Teahupo'o, about one in four and softer at J-Bay, never at Nazaré.
- `surfscore.js`: the counter (top right) and Back (top left), used by surf.html and nazare.html. Tube time is per wave; cutbacks and floaters are for the session, and only ones she rode away from. Bests are kept in the browser. Nazaré counts seconds on the wave, top speed and waves made.
- Cutaways, once a wave, about two seconds, slowed, and she cannot fall in them: Pipeline from under water (`dv`), J-Bay through the aloes and Teahupo'o from the boats (`CV` in surf.html), Nazaré from behind the lighthouse (`cuts.ride` in nazare.html, shot 0).
- Paddling: no edge out there now. Past the catchable stretch the sea slides by (`WAVE.gx`) and the peak comes with her. She turns first, then goes.
- `spots.html` rebuilt: gradient per spot, four panes, all films running.
- Waiting on Paul: a music track for each spot.

## Surf spots, 1 Jan 2027
- **Choosing a spot** (`spots.html`): the spot's film goes full screen and keeps running with a glass panel of how to ride it (`HOW`), while the game loads in an iframe opened with `&hold`. The game posts `{surf:'in'}` when warm, the button lights, and `{surf:'go'}` starts it. With `hold`, J-Bay's opening view from the aloes and Nazaré's "press to start" are skipped.
- **Prompts** (`#cue`, `cueTick` in surf.html): big glass pill with key or pad glyphs, yellow when it is time. Every wave out the back; on the face for the first three rides, only from the spots list. `s.tube` is depth 0 to 1, not seconds.
- **Contest** (`surfcontest.js`): Pipeline and J-Bay from the spots list only. Five judges, top and bottom dropped, best two waves out of 20, 8 minute heat. J-Bay is marked harder because its waves are three times as long.
- **`pipeline.js`**: only for `?spot=pipeline`, gives the wave an end (190 m). The story's Pipeline is still endless.
- **Teahupo'o**: paddle in, no ski, 92 m. Nothing but a cutback can throw her in the last 42 m.
- **Wipeouts**: `nazwipe.js` does both Nazaré and Teahupo'o (`slab`), white water is `surfboil.js`.
- **Paddling**: slow strokes until 2.7 s before the wave, sprint by 1 s.
- **Photo mode** (`surfphoto.js`, 1 Jan): Nazaré and Teahupo'o from the spots list. `rec(dt, riding)` is called after each step and tapes the ride at 20 frames a second (every object, bone and uniform, plus changed attributes: big ones as differences, small ones packed to 16 bits), about 26 MB a Teahupo'o ride, 62 MB a Nazaré run. `open()` holds the live state, `to(n)` puts any frame back, `close()` hands the live state back. `places` in each page say where the camera stands. P or the pad's Create button opens it. The photographer character is not in yet.
- **Commentators** (agreed 1 Jan): Buck = Nathaniel, Tez = Terri `3F0Z2rlB8b72i7fhQVJ1`. Script in Claude Docs "Wrong Midnight: surf commentary script", awaiting Paul's edits. Designs `commentators_and_photographer.jpg`, awaiting his pick.

## Commentators and photographer (1 Jan, evening)
Done and wired. `surfcom.js`: Buck and Tez, own small renderer; `say(moment, {p, who, chance, wait, late, then})`, `open()` full screen, then the corner. Only from the spots list (`?spot=`), never in the story. What triggers what: `comTick` in surf.html and nazare.html. Lines: `surflines.js` and `audio/com/`, cut by `tools/surf/cutvoices.py`. Characters built by `tools/surf/commentator.py`. V or a click turns them off.
Photographer: `surfsnap.js`, posed by `tools/surf/photographer.py`; lower roof at Nazare, first boat at Teahupo'o. `who` in createPhoto gives him a two second close-up the first time photo mode opens.
Blender runs here as a Python module (`pip install bpy`). Nazare's own view number is 4, not 5: the menu once said 5 and nobody could ride.

## Snakes, cutting cameras, impact, pull-out (1 Jan, afternoon)
- **Snakes** (Marcel `Kbmk5ZFvBwyoQIcE8k3j`; say "[thick Afrikaans accent]" on anything he says or he loses it on lists). Body Meshy `01a2d1d3-393f-7331-aa9e-221317e5c4bf`, rig `01a2d1d4-2963-70e8-8a87-3ed975c42267`, made from `tools/surf/ref/m_snakes.jpg` with no hair on purpose; 248 dreads grown in `commentator.py snakes`, swung in the shader. Lapel mic, nothing in his hands (Paul). Only at Pipeline and J-Bay. `COM.beach()`, `COM.result(total, kind)`, `COM.scoreOn()`.
- **Commentary camera**: `goTo('two'|0|1|'s')`, `direct()` decides. Tez has her own clips; Buck the original ones.
- **surfhit.js**: the moment she hits the water, all four spots. `slow()` multiplies the clock.
- **Pull-out**: `kick()` in surfride.js, from Paul's four photographs. Every wave that is ridden out ends with it, at Pipeline, J-Bay and Teahupo'o. The leash exists only then.
- Teahupo'o is 142 m now (was 92), boats moved along to match. She lands on the drawn-down water there, not at sea level.
- surf.html ignores `__still`: to photograph an instant, step and copy the canvas inside one evaluate (see notes in the chat's test scripts).

- **Music by place** (`SONGS` in surfmusic.js): J-Bay has Paul's It Has To Have Meaning (premix, file dated 27 Oct 2026), 140 BPM, two drops 64 bars each (`meaning_1`, `meaning_2`), alternate waves. Pipeline (and the story's surf) has his Mayhem cover, two drops. Teahupo'o has Photon Reaper. `PLACE` says which. All That Mayhem is no longer played. To swap a mix: same length means just replace the two files; otherwise re-measure `drop`.

## 1 Jan 2027, evening (surf preview)
- The surf game is called AZIMUTH (menu title). Wrong Midnight, on main, is untouched.
- Teahupo'o: bigger slab with a thick lip (surfwave `slab()`), new boats (tools/surf/boats.py, boat_maps.py). Buck's voice is ElevenLabs "John". Banter, Snakes' 37 lines and replay lines are cut by tools/surf/cutvoices.py.
- surfreplay.js: replays in the commentary window. surfveil.js: boom and spray from waves she lets go.
- surfplace.js + surfplants.js: the beach the commentary tent stands in, one per spot; pictures from tools/surf/place_maps.py. surfbooth.js builds a different tent for each.
- Menu films: tools/surf/picker_films.mjs, then for J-Bay tools/surf/godrays.py (strength .55), then picker_encode.sh. J-Bay's film has its own dawn light, which the ride does not use.

## Small hours of 2 Jan (trailer and waterline sound)
- Waterline sound (`surfsound.js`, `dipK`): while she waits with the lens half in and half out (Pipeline), the lens height over the real surface (`X.half.seaY`) shuts the air, opens the deep, fades `lap` and fires `glug` / `drip`. New files `lap_1,2`, `glug_1,2`, `drip_1,2`.
- Trailer: `tools/trailer/cut2/` (edit.py picture, sound.py mix, reel2.mjs films shots, f_*.json the shots). Ending filmed by `tools/surf/picker_films.mjs` with `PAN` and `SLOW`. Logo: `tools/logo/build.py` (white), `sheen.py` (PASS=gold, the passing light; PASS=refl, the beach mirrored).
- Approved and filmed at 1080 x 1920 (J-Bay turn). `job.sh` / `run.sh` film every shot to /tmp/hd (about an hour, two at a time), `hd/*.json` are the shots, `RD=/tmp/hd edit_final.py 1080 1920 out.mp4` cuts it, `sound_final.py final` mixes it. The opening (`fish2.json`, `reel_hd_f.mjs`) sets the sea's clock so the swell always falls the same way.
- Still to do: Buck to re-record Nazaré's opening (`com_1` is still the old British voice).

## Morning of 2 Jan (trailer titles, and the wake in the game)
- **Wake** (`surfride.js`, `trail` / `wake`): it used to fade in by TIME (0.1 s), which at tube speed left two metres of bare water behind the board. It is now white from the fins: a live record (`tip`) sits at the tail every frame, `s.z` in the shader is metres behind the tail, the first three metres are torn foam over aerated turquoise, then the old lace takes over.
- **Trailer titles** are real 3D sea glass: `tools/logo/titles3d.py` (`PASS=white` for shape and mask, `PASS=glass` with `RGH=0.20 COAT=1 TCOL=[0.66,0.97,0.90]`, refracting plates made by `edit_final.py ... PLATE`), put in by `tools/trailer/cut2/edit_final.py` with `LIFT=[0.80,1,0.95,0.30]`. The logo and the four spot names keep the gold light.
- Her dive in the trailer opens sooner than in the game (`reel_hd_d.mjs`, `OPEN=.30,.60`). Not in the game yet: offered to Paul.

## Snakes' commentary (2 Jan, midday)
- **Paul's rule:** a funny line about himself first, then something specific about the wave she has just had. He comes up after every second wave, and for the scores at the end.
- `surf.html` `verdict(w, counts)` reads the contest's own record of the wave and picks: `wearly` `wfall` `wtubefall` (went down in the tube) `wtube` `wdeep` `wturn` `wfloat` `whigh` `wmid` `wlow`, plus a tail for her heat: `cbest` `cout` `cone`. `COM.wave(spot, verdict, tail, short)` says it. The next set is held back to about 21 s for it; Rio and the other two keep quiet while he is on; only her catching a wave cuts him off. Odd waves are left for Buck and Tez's banter.
- 67 new lines, cut with `tools/surf/cutvoices.py STATUS.json --add` (now numbers on from what is there, and copes with takes that come without word times). He has pasties on his shorts and no hat.
- Next, as Paul asked: more banter between Buck and Tez.

## Banter, handovers, rail grab, duck dive (2 Jan, afternoon)
- **Buck and Tez:** exchanges `xk` to `xy` (fifteen new): she is cutting and clever, he hears a compliment. `surfcom.js` finds them from `surflines.js` by itself (`EXCH`). **Handovers** `ha` to `he`: Buck, Tez hands over, Snakes answers, then his verdict on the wave; used on about half of his turns, each once a session (`COM.wave(..., hand)`). `sea.T` never reads more than 12 s, so how long there is goes by `sea.x`.
- **Highlights film** (9:16, 80 s): `tools/trailer/highlights/` (plan.py timeline, film.mjs frames, edit_hl.py cut and sound).
- **Rail grab** (`POSE.grab`, Paul's two Pipeline photos): after 4 s in the tube at J-Bay, 3 s at Pipeline, or when very deep. Not at Teahupo'o.
- **Duck dive** (`DUCK`, `duckAt`, `st.dk` in surfride.js; camera mode `duck`; `X.under.puff` bubbles; `U.uFz` brings the white water over her): near the peak (`tq` under 7.5) and not going, at Pipeline and J-Bay. Further out she still goes over the top, now also when she was only sitting there. Arms lock and sink the nose, foot on the tail drives the back under and scoops the nose up, then she is stretched out flat with the board at a slant below her. Half speed through the middle. `tools/surf/duck.mjs` takes stills by distance from the wave, `tools/surf/heat.mjs` plays a whole heat and writes down who says what.
- Arms raised in a really big tube does not exist yet, anywhere (Paul asked, 2 Jan): offered for Teahupo'o.

## 2 Jan 2027, evening (surf preview)
- **Rio is a new file of the same Rio**: `rio-surf-model.glb` + `rio-hair.bin`, baked from `karen-swim-model.glb` by `tools/surf/rio_bake.py` (nothing redrawn; finer mesh round the mouth; `_BAKE` = occlusion, thinness, hair, how free it is; `_FACE` = jaw, top lip). Look at her alone with `tools/surf/rio2.html`. `karen-swim-model.glb` is still used elsewhere.
- **`rio.js`** `dressRio()` (skin, hair, neoprene, face, breath, her own shadow) and `dressBoard()` (wax, glass, dents, a ding, water). It wraps `J.tick`. `J.rio.gasp(k)`; `J.wetNow()` says under / treading. Eyes, brows and mouth are drawn in the shader from rest position. `wetsuit.js` is no longer used by surf.html or nazare.html.
- **Off the lip** (`st.sm`, `SMASH`, poses `smash` / `pivot`, camera `smash`, `ring` in `throwIt`): a hard down-turn on the arrows within 1.9 m of the top, still climbing, on a steep bit. At Teahupo'o only once it has run into the channel.
- **Tube poses**: `crouch` everywhere, `behind` at J-Bay and Teahupo'o, `up` at Teahupo'o (with the `barrel` camera, `HU` in surf.html), `grab` at Pipeline and J-Bay; they take turns. `J.api0.show = 'up'` forces one for looking at.
- **Turns**: yaw rate and roll are second order now (`st.rv`, `st.rlv`), the board's attitude is smoothed (`st.qs`), and letting go of a key eases back to trim. `st.cat` is the lump of water when a rail catches.
- **Coming up at Nazare / Teahupo'o**: `nazwipe.js` phase `up`; `fall.head`, `bendUp`, `beat`.
- **Judging**: off the lip is its own thing in `surfcontest.js` (`r.lips`), first one worth 2.0 x power (climb speed, nearness to the curl) against 1.4 for a cutback; it counts as another kind for variety; lost if she falls within .8 s. Also its own row on the counter.
