# Verification results

**Build: passed. Installation: passed for the x86_64 variant. Normal Replay launch: observed. Full visual/interaction acceptance: incomplete. Vercel deployment: not performed.**

## Artifact

- The native `:app:assembleDebug` task succeeded inside BitChord at `7709344`, using its original version declarations, with the explicitly documented offline sample packaging profile. The instrumentation APK compiled too (`build-and-tests.log`). The repository's compileSdk is 37 and Kotlin is 2.4.21; no upstream build script was downgraded to the outer scaffold toolchain.
- Universal debug APK: `../app/build/outputs/apk/debug/app-debug.apk` relative to the clone root, or `app/build/outputs/apk/prod/debug/app-prod-universal-debug.apk` inside the clone. SHA-256: `8eed6c5023b80191f65573e32eab7da033ce225a1b79b246f2d9f1b33b0c8a77`.
- `apksigner verify`: valid Android Debug signature. `aapt dump badging`: `com.music.bitchord`, label **BitChord**, target 36. Original launcher resources are unchanged. There is no INTERNET permission and only the sample launcher Activity and share FileProvider are registered. See `apk.txt` and `merged-manifest.xml`.
- The `npm run build` request first failed because the native clone has no package.json (`npm-build.log`). A private outer-workspace build alias now invokes the native Gradle build. The command succeeded (`npm-workspace-build.log`). No web application was created. No `deploy_to_vercel` tool, Vercel CLI or Vercel deployment credential was available; there is **no hosted deployment URL**.

## Executed source and data checks

- `check-source.py` passed: only MainActivity, the slide-content delegation, and the narrow page-duration exception differ among pre-existing tracked application files. The validation compares bytes against the actual reference checkout, **not** a misleading empty Git diff for an untracked new file. All eight engine files and ReplayData.kt match. Twelve 1024×1024 art files, seven fonts with the expected weights, absent audio/spectrum, absent release keystore properties. Output: `source-audit.json`.
- `sampleContract` ran in Android instrumentation: **OK (1 test)**, `device/sample-contract.txt`. It exercised the *actual* constructed ReplayYear, segment order and eligibility, 13-chapter coverage, 54 positive day buckets and exact total, August highlight, song plays/ms, peak hour, album absence, song/album totals, twelve month tops and the film's Low Orbit album value. The unavoidable busiest-day arithmetic conflict is explained in the integration guide.

## Actual emulator evidence

- AOSP Android 11/API 30, x86_64, physical display **1080×2400 at 420 dpi**. No KVM device was available. The AVD used software CPU emulation and SwiftShader; cold boot took about 409 seconds. See `device/device.txt`, `device/emulator-session.log`.
- The prodDebug x86_64 APK **installed successfully** along with the instrumentation APK (`device/install.txt`). The universal APK was signature-checked, not separately installed. The x86_64 and universal builds have identical uncompressed lengths and CRCs for all 36 dex files, 12 x86_64 libraries, packaged resources and resource table (`abi-equivalence.json`).
- **`device/normal-launch.png` is an actual 1080×2400 emulator screenshot** from the normal launcher, not an image reconstructed from the Canvas engine. It shows the yellow Replay 2026 title sleeve and listener cutout inside the black story surround, BitChord/Replay 26 chrome, controls, segments and share affordance. `am start -W` exceeded its timing wait on this very slow emulator, but the process subsequently reached OPENER and the screenshot records the rendered app. `device/system-ui-anr.png` and `device/after-timeout-home.png` document test-environment failures; they are not app screenshots.
- The opener screenshot also shows the oversized listener artwork extending slightly beyond the yellow lower edge. The layout is 9:16; complete clipping of out-of-bounds native drawing is **not** claimed.
- Real logcat entries observed during launch are recorded in `device/observed-entries.txt`. The live component logs monotonic uptime, slide ID, chapter range and duration. No synthetic timestamps or fabricated full traversal were substituted for missing evidence.

## Not passed or not verified

- `HostInteractions.storyControls` and the integrated hero-capture test both hit the test runner's **45-second synchronous Activity launch/idle timeout**. The first entered OPENER in logcat but did not complete its UI assertions. Details: `device/host-interactions.txt`, `device/film-capture.txt`.
- The rebuilt reference app and its test APK compiled and installed, but its instrumentation did not start: **AndroidJUnitRunner class not found in the reference test APK**. `device/reference-capture.txt`, `device/crashes.log`. This crash is in the separate `com.agon.app` reference instrumentation, not evidence of a BitChord Activity crash.
- Consequently **the 26 matched hero screenshots and pixel-difference comparison were not obtained**. All 13 renderers are included and mapped, including both halves of the mystery-to-record handoff; this is source/data evidence, not a verified visual match for all chapters. Only the opening sleeve was confirmed visually. No claim that other hero frames were reproduced identically.
- Tap zones, pause on hold, swipe threshold, mute persistence, close/reopen, accurate 12-segment progression over a complete run, transition effects and measured timings, card-seven sharing, foreground resume within 100ms, and landscape/tablet centering **were not verified end to end**. The original host implements those behaviors; that is not a passing gesture/timing test.
- The untouched share sheet captures **405×720 dp** with label but hidden controls/segments. At 420 dpi the expected capture is 1063×1890 px, not the requested fixed 1080×1920. No shared PNG was produced by the incomplete test. Native destination-ordinal transition order also differs from the requested phase. See `../REPLAY_INTEGRATION.md`.

## Build environment notes

An early full build exceeded the tool's five-minute command window. Another dex build was terminated by memory pressure while the emulator was booting simultaneously. Building with one Gradle worker before starting the AVD resolved this (`build-second.log` is the failed attempt, **not** the final result). The SDK manager supplied API 37 as `android-37.0`; an SDK-local integer-level alias of the same platform files was used for the pinned AGP's `android-37` lookup. No app source or engine algorithm was changed for this. The requested native debug build and the subsequent workspace npm build both completed successfully.
