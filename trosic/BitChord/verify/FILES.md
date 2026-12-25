# File-by-file integration inventory

Only three previously tracked application files changed. Names below are relative to the pinned BitChord clone. Build intermediates, APKs, the `.git` database, the local Gradle cache and downloaded SDK/NDK tools are not source-file edits.

|Status|Path|Reason|
|---|---|---|
|Added|`REPLAY_INTEGRATION.md`|Integration instructions, flags, map, conflicts and limitations.|
|Added|`app/src/main/java/com/agon/app/ResourceBridge.kt`|Resolve engine resource namespace without modifying engine files.|
|Added|`app/src/main/java/com/agon/app/film/FilmApplication.kt`|Minimal host bindings for the no-network sample APK.|
|Added|`app/src/main/java/com/agon/app/film/FilmChapterMap.kt`|Eligible slide to absolute film window, hero and duration.|
|Added|`app/src/main/java/com/agon/app/film/FilmFlags.kt`|Two compile-time integration switches.|
|Added|`app/src/main/java/com/agon/app/film/FilmSlideContent.kt`|Process-scoped background art load, host-clock drawing, stills, transition logging.|
|Added|`app/src/main/java/com/agon/app/film/SampleYear.kt`|Hand-built fake host dataset, invariants and sample-only ordering.|
|Added|`app/src/main/java/com/agon/app/replay/data/ReplayData.kt`|Verbatim upstream film authority; no projection or mutations.|
|Added|`app/src/main/java/com/agon/app/replay/engine/Art.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/Film.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/FinaleScenes.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/Frame.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/Maths.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/MusicScenes.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/Opening.kt`|Verbatim upstream Canvas engine source.|
|Added|`app/src/main/java/com/agon/app/replay/engine/TimeScenes.kt`|Verbatim upstream Canvas engine source.|
|Edited|`app/src/main/java/com/music/bitchord/MainActivity.kt`|Isolated fake-Replay launch; warm cached art, use native host, close Activity.|
|Edited|`app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearSlides.kt`|Only the gated delegation at YearSlideContent entry.|
|Edited|`app/src/main/java/com/music/bitchord/ui/replay/year/ReplayYearStories.kt`|Only song-reveal page duration applied to clock, progress and haptics.|
|Added|`app/src/main/res/drawable-nodpi/artist_aya.webp`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/drawable-nodpi/artist_ferries.webp`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/drawable-nodpi/artist_juno.webp`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/drawable-nodpi/artist_kofi.webp`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/drawable-nodpi/artist_mara.webp`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/drawable-nodpi/cover_ember.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/cover_glass.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/cover_monsoon.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/cover_neon.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/cover_orbit.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/cover_velvet.webp`|Bundled 1024×1024 replacement album sleeve.|
|Added|`app/src/main/res/drawable-nodpi/listener.png`|Bundled 1024×1024 replacement portrait.|
|Added|`app/src/main/res/font/archivo_black.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/dm_sans_extrabold.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/dm_sans_semibold.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/instrument_serif_italic.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/inter_tight_black.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/inter_tight_extrabold.ttf`|Bundled Google Font used by the film renderer.|
|Added|`app/src/main/res/font/space_mono_bold.ttf`|Bundled Google Font used by the film renderer.|
|Added|`local.properties`|Ignored machine-local Android SDK path; no credentials.|
|Added|`verify/EmptyDebugManifest.xml`|Omit unrelated debug download-test receiver in the offline artifact.|
|Added|`verify/FILES.md`|Complete file-by-file inventory.|
|Added|`verify/RESULTS.md`|Measured outcomes; known failures and unverified checks distinguished.|
|Added|`verify/ReplayManifest.xml`|Offline packaging input: omit normal startup and deny INTERNET.|
|Added|`verify/abi-equivalence.json`|Verification supporting evidence (see RESULTS.md).|
|Added|`verify/apk.txt`|Actual packaged ID, label, permissions, ABIs, SHA-256 and debug signature verification.|
|Added|`verify/assembleDebug.log`|Actual build or test command output.|
|Added|`verify/build-and-tests.log`|Actual build or test command output.|
|Added|`verify/build-second.log`|Actual build or test command output.|
|Added|`verify/check-source.py`|Check pinned file scope, byte identity, resource dimensions/weights and missing audio.|
|Added|`verify/compare-heroes.py`|Exact pixel comparison of the two sets of hero captures.|
|Added|`verify/device/activity-launch.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/after-timeout-home.png`|Device screenshot or derived visual evidence (see RESULTS.md).|
|Added|`verify/device/airplane-mode.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/crashes.log`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/device.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/emulator-session.log`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/emulator.log`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/film-capture.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/host-interactions.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/install.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/normal-launch.png`|Device screenshot or derived visual evidence (see RESULTS.md).|
|Added|`verify/device/observed-entries.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/reference-capture.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/runner.log`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/sample-contract.txt`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/device/system-ui-anr.png`|Device screenshot or derived visual evidence (see RESULTS.md).|
|Added|`verify/device/transitions.log`|Actual emulator session/test evidence; not authored scene timings.|
|Added|`verify/file-report.py`|Generate this exhaustive file inventory.|
|Added|`verify/font-licenses/archivoblack-OFL.txt`|Upstream font-family OFL license.|
|Added|`verify/font-licenses/dmsans-OFL.txt`|Upstream font-family OFL license.|
|Added|`verify/font-licenses/instrumentserif-OFL.txt`|Upstream font-family OFL license.|
|Added|`verify/font-licenses/intertight-OFL.txt`|Upstream font-family OFL license.|
|Added|`verify/font-licenses/spacemono-OFL.txt`|Upstream font-family OFL license.|
|Added|`verify/launcher.sha256`|Original launcher resource hashes.|
|Added|`verify/merged-manifest.xml`|Manifest merger evidence from the compiled prodDebug APK.|
|Added|`verify/npm-build.log`|Actual build or test command output.|
|Added|`verify/npm-workspace-build.log`|Actual build or test command output.|
|Added|`verify/offline.init.gradle`|Explicit network-isolated prodDebug packaging; no upstream build edits.|
|Added|`verify/prepare-reference.py`|Reconstruct an independent reference test APK with the same assets.|
|Added|`verify/reference-build.log`|Actual build or test command output.|
|Added|`verify/run-device.py`|Reproduce install, runtime tests and evidence collection on one AVD.|
|Added|`verify/source-audit.json`|Executed source/asset audit output.|
|Added|`verify/tests.init.gradle`|Include verification-only instrumentation; not an APK runtime component.|
|Added|`verify/tests/com/agon/app/film/FilmDeviceTest.kt`|On-device sample contract and deterministic integration PixelCopy captures.|
|Added|`verify/tests/com/agon/app/film/HostInteractions.kt`|Exercise the real native host with injected touches and actual screenshots.|

## Outer preview workspace (not part of the BitChord clone)

`gradlew`: routes the preview build into the actual BitChord checkout. `build-replay.sh`: applies the offline profile, runs the pinned module build and copies its universal APK. The scaffold is never linked into that APK. The required preview-label/icon setup touched `app/src/main/res/values/strings.xml`, `app/src/main/AndroidManifest.xml` and `app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png` in the *unused scaffold only*. No corresponding original BitChord icon, string, locale or manifest was modified.

`artwork_work/artists.png` and `artwork_work/covers.png` are image-generation work sheets; they are not app resources. The generated crops, static font instances and the unchanged source files are already in the clone. Reference and AVD work directories were external to both source trees.

Outer workspace `package.json` adds only the requested `npm run build` alias. `REPLAY_INTEGRATION.md` and `verify` at workspace root are convenience symlinks to the corresponding clone deliverables.
