# BitChord — Replay 2026

An interactive 72.072-second HTML animation. This is the standalone project for the `bitchord-replay-animation-redesign` directory, not the rest of TroyBot-v4. To integrate, replace that directory rather than merging the old scene modules with the new ones. The 13 chapter in-points and listening data are retained. Images and the new 120 BPM soundtrack are local.

## Run and export

Use `npm ci` and `npm run dev` from this directory. `npm run lint` checks sources. `npm run build` produces the site and the editable project ZIP in `dist`. Use `npm run preview` to check the production player, including HTML and ZIP downloads. Publish the contents of `dist` together.

The chevron beside **Save card** opens the export menu. **Download animation** embeds artwork, local WOFF2 fonts, the score, drawing code and styles into one HTML file. Double-click it to play without a server. **Save card** captures the selected chapter at its best frame as a 1080 × 1920 PNG. The menu also captures the exact visible frame or the final poster.

Click the film or press Space to play/pause. Drag to scrub. Arrow keys seek 5 seconds, Shift + arrows change scenes, R restarts, M mutes, F switches fullscreen, S saves a card. A keyboard-focused slider also accepts the arrow keys.

## Editing the film

- `src/engine/data.ts`: chapter starts, saved frames and rankings.
- `src/engine/scenes/opening.ts`: the title and 2026 sleeve mosaic use the same year constant. Mosaic coordinates are y-down in screen space. Rows are neither inverted inside the digits nor swapped between digit pairs. At 3.55 s, check **20** over **26** in portrait and **2026** in landscape.
- `src/engine/scenes/time.ts`, `music.ts`, `finale.ts`: each scene is a function of the current frame and its local time. `film.ts` orchestrates the camera, transitions, the traveling glint and texture. `engine.ts` controls the audio clock and handles interaction and export.
- `src/assets/spectrum.bin`: unsigned bytes, 24 logarithmic frequency bands per frame, at 30 Hz. This is the envelope of the included soundtrack, not generated at play time. Replacing the song requires rebaking for accurate beat response.

For frame rendering, use `?render` in a 1080 × 1920 viewport. Wait for `window.VIDEO`, then call `window.seek(seconds)`. `?clean=1` instead fits the film to the viewport without player controls. `window.buildAudio(context)` adds the score to an offline audio context. Playback deliberately holds on the completed poster rather than looping over it.

## Motion skills and credits

Authoring references: `Barty-Bart/motion-graphics` (high-energy/engaging choreography, seeded seek contract, springs and recorded effects) and `bangtutorial/bang-motion` (single timebase, camera rig, linked scenes, shot checks). The skills are authoring tools, not required by the player. To install them in a new authoring environment, use `npx skills add Barty-Bart/motion-graphics` and `npx skills add bangtutorial/bang-motion`.

The original project linked to media absent from its `public` folder. Replacement original imagery and a bespoke score are included here. Credits for the licensed effects, fonts and libraries are in `src/assets/credits.txt`.
