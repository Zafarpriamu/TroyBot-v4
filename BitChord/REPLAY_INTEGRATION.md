# BitChord · Replay 2026

**Base:** `main` at `7709344e7a1210945693155a7d61649e04b7bb0e`, fresh clone in `BitChord/`. **Renderer:** `chiok999/assests-for-trosic` at `5c5b61e93d9bff4973876e11562c05addc338337`, `music-replay-2026/`. This compiles BitChord itself. It does not implement an imitation of its story player. The regular Replay page, old stories, posters, card implementations and both share sheets are still in the original source tree.

## Running the offline sample

From the clone, with `local.properties` pointing to the Android SDK:

```sh
./gradlew -I verify/offline.init.gradle -Pbitchord.bundleWear=false :app:assembleDebug
```

Select `app/build/outputs/apk/prod/debug/app-prod-universal-debug.apk` (actual name is recorded in `verify/apk.txt`). Use a clean test device; the application ID really is `com.music.bitchord`, so an existing release-signed installation cannot be updated with this debug key. No release key or `keystore.properties` is required. The outer workspace's `./gradlew assembleDebug` delegates to this checkout; it does not compile a second app. `build-replay.sh` copies the verified universal build into the preview's standard `app/build/outputs/apk/debug/app-debug.apk` location.

**Why an explicit offline packaging profile?** `BitChordApplication.onCreate` restores accounts, starts LAN discovery, and initializes services *before any Activity exists*. A MainActivity-only overlay cannot guarantee offline operation. `verify/offline.init.gradle` selects the real prodDebug variant and a build-only manifest with the original launcher, MainActivity and share FileProvider. The OS does not grant INTERNET. `FilmApplication` installs just the host bindings the existing UI needs, without initializing network, history or accounts. This is a packaging exception, not a change to BitChord's tracked manifests, Gradle scripts or services. Without `-I verify/offline.init.gradle`, the ordinary BitChord Application and permissions apply: that is **not** the network-isolated artifact. The upstream Wear bundle is disabled by its existing property.

## Flags, clock and mapping

`com.agon.app.film.FilmFlags.fakeReplay = true` mounts the native `ReplayYearHost` before composing normal navigation. `useFilmCards = true` gates the sole content delegation at the top of `YearSlideContent`. Both flags are compile-time values. With `useFilmCards=false`, the existing cards and default duration remain in place. To restore normal BitChord, turn both off and omit the offline packaging profile.

The cold-start art load begins on `Dispatchers.IO`; one process-wide Deferred serves the live card and still. No sound assets are synthesized. `Film.paint` draws on the underlying native Canvas, full bleed, reading the host clock during drawing, not from a separate timer. We map normalized page progress to a half-open absolute film window and clamp below the next boundary. A still, reduced-motion frame or outgoing clock uses the window's final chapter hero. The two-part song reveal keeps the film's own mystery-to-vinyl transition intact.

|Segment|BitChord slide|Chapter(s), zero based|Film window (s)|Still (s)|Host duration (s)|
|---:|---|---|---|---:|---:|
|1|OPENER|0|0–5.0|3.55|15|
|2|MINUTES|1|5.0–10.2|8.55|15|
|3|BUSIEST_DAY|2|10.2–15.7|13.55|15|
|4|CLOCK|3|15.7–21.2|20.25|15|
|5|GENRES|4|21.2–26.5|24.55|15|
|6|TOP_ARTISTS|5|26.5–32.5|31.70|15|
|7|ARTIST_REVEAL|6|32.5–37.9|36.45|15|
|8|SONG_REVEAL|7 + 8|37.9–48.7, internal cut 42.9|46.85|10.8|
|9|TOP_SONGS|9|48.7–54.5|52.65|15|
|10|MONTHS|10|54.5–60.7|60.00|15|
|11|DISCOVERY|11|60.7–65.5|64.45|15|
|12|SUMMARY|12|65.5–72.072|71.00|15|

Album ranks are empty; the native model omits ALBUMS. **12 segments contain all 13 chapters.** The final film poster reads `SAMPLE_REPLAY.topAlbum`, so it still says **Low Orbit**. The pinned model orders the artist reveal *before* the ranking. Only the freshly constructed sample instance's two list items are swapped, before exposing it to composition; `ReplayYearModel.kt` stays untouched. That ordering relies on this pinned commit's `entries.filter` result, not on reflection or a modification of all ReplayYear instances.

## Data and source fidelity

`SampleYear` constructs the host's `ReplayYearData`, `ReplaySummary`, five `RankedSong`s, artists, genres and 12 monthly leaders. Song IDs use `sample:2026:…`, with no duration text, URI, thumbnail, stream or valid YouTube identifier. The film still reads **only its original data**. No live stats projection, service, telemetry, history, accounts or phase-2 amplitude hookup was added.

`ReplayData.kt` and **every file of engine/** are byte-identical to their upstream files. No compile-forced edits to the engine. A resource ID bridge resolves `com.agon.app.R` to the real `com.music.bitchord.R` outside of the engine. `verify/source-audit.json` contains per-file hashes and resource checks.

The seven resource fonts are real Google Fonts TTFs. Inter Tight and DM Sans are static instances of the named weights (other axes at their defaults). OFL notices: `verify/font-licenses/`. The twelve 1024-square images are **replacements**, not recovered original assets: printed artist portraits, a transparent listener cutout, and six distinct printed sleeves. `Art.kt` maps keys, but does not contain a per-key palette table. Artist backgrounds and cover accent colors therefore come from `ReplayData.kt`; listener and orbit follow the film's yellow/black/cream paper palette. An independent installation with different missing-art reconstructions is not expected to be pixel identical.

## Constraints and intentional differences

- **Silence:** `replay26.mp3` and `spectrum.bin` are absent. The baked spectrum amplitude is zero; the engine's analytic motion remains. Fake songs resolve no clip. Haptic registration and clip seek scheduling use BitChord's `revealAtMs`, not the film hero time. No audible clip playback is claimed.
- **Daily totals conflict:** 54 × 612 = 33,048, less than 48,213. It is impossible for 612 to be the maximum while satisfying all of the daily-count and sum requirements. There are 54 positive values, summing exactly to the requested total. August 14 has exactly 612 minutes; the explicit `busiestDay`/`busiestDayMs` editorial fields name that date. The 53 other days receive the remaining 47,601 minutes, and some therefore exceed 612. The displayed film highlight is preserved rather than reported as a computed maximum.
- **Timing:** native PAGE_MS is 15,000, not the film chapter length. Only `SONG_REVEAL` gets 10,800. The narrow exception in `ReplayYearStories.kt` feeds the same duration to progress, clock and haptics. No gestures, layouts, transitions, still/share chrome or sheet code was changed.
- **Transitions:** the native switch uses the *destination* slide ordinal modulo 3. At this commit 1→2 is vertical, 2→3 horizontal, 3→4 zoom, with 420/320ms enter/exit and a shorter horizontal fade. Reduced motion instead uses fades. The differently phased requested sequence was not substituted for the real host behavior.
- **Share sizing:** the unedited native year sheet captures 405×720 **dp**, not 1080×1920 **px**. At 420 dpi this rounds to **1063×1890 px**. Buttons/progress are hidden and the Replay/BitChord label remains. Exact fixed output dimensions require changing the sheet/export pipeline, outside the allowed content hook.
- **Close:** the requested literal `onClose={}` would make close, Back and end-of-story inert. The sample uses `finish()` so close/relaunch actually works and no Home/Library/account screen is exposed. The ordinary landing-page source has not been replaced or rethemed.
- The `Building` preparation view is still the native host's initial 1.2–2.5s screen, not an original content card. The app's own 13 old card composables never precede the film in the fake branch.
- No attempt was made to swap in `ListeningStats.year(2026)`, project live statistics, or feed the engine from a real audio player.

## Evidence

See `verify/RESULTS.md` for the measured build, install, render and interaction results. Source checks and screenshots are distinct; an authored duration or gesture threshold is not an on-device timing measurement. `verify/FILES.md` enumerates added and changed files. Detailed device checks use test-only instrumentation. `verify/tests.init.gradle` adds those tests only to androidTest; the shipped Activity contains no debug seek menu or hidden-chrome controls. All normal transitions are logged to logcat with tag `ReplayFilm`, slide/chapter IDs and monotonic uptime.
