"""List every integration delta against the pinned clone, including ignored SDK config."""
from pathlib import Path
import subprocess
v=Path(__file__).resolve().parent;b=v.parent
tracked=subprocess.check_output(['git','diff','--name-only','HEAD'],cwd=b,text=True).splitlines()
new=subprocess.check_output(['git','ls-files','--others','--exclude-standard'],cwd=b,text=True).splitlines()
paths=sorted(set(tracked+new+['local.properties','verify/FILES.md']+[str(f.relative_to(b)) for f in v.rglob('*') if f.is_file()]))
def reason(p):
 n=Path(p).name
 if p=='local.properties': return 'Ignored machine-local Android SDK path; no credentials.'
 if n=='MainActivity.kt':return 'Isolated fake-Replay launch; warm cached art, use native host, close Activity.'
 if n=='ReplayYearSlides.kt':return 'Only the gated delegation at YearSlideContent entry.'
 if n=='ReplayYearStories.kt':return 'Only song-reveal page duration applied to clock, progress and haptics.'
 if '/replay/engine/' in p:return 'Verbatim upstream Canvas engine source.'
 if n=='ReplayData.kt':return 'Verbatim upstream film authority; no projection or mutations.'
 if n=='FilmFlags.kt':return 'Two compile-time integration switches.'
 if n=='SampleYear.kt':return 'Hand-built fake host dataset, invariants and sample-only ordering.'
 if n=='FilmChapterMap.kt':return 'Eligible slide to absolute film window, hero and duration.'
 if n=='FilmSlideContent.kt':return 'Process-scoped background art load, host-clock drawing, stills, transition logging.'
 if n=='FilmApplication.kt':return 'Minimal host bindings for the no-network sample APK.'
 if n=='ResourceBridge.kt':return 'Resolve engine resource namespace without modifying engine files.'
 if '/drawable-nodpi/' in p:return 'Bundled 1024×1024 replacement '+('portrait.' if n.startswith(('listener','artist')) else 'album sleeve.')
 if '/res/font/' in p:return 'Bundled Google Font used by the film renderer.'
 if '/font-licenses/' in p:return 'Upstream font-family OFL license.'
 if p.endswith('REPLAY_INTEGRATION.md'):return 'Integration instructions, flags, map, conflicts and limitations.'
 if n=='offline.init.gradle':return 'Explicit network-isolated prodDebug packaging; no upstream build edits.'
 if n=='ReplayManifest.xml':return 'Offline packaging input: omit normal startup and deny INTERNET.'
 if n=='EmptyDebugManifest.xml':return 'Omit unrelated debug download-test receiver in the offline artifact.'
 if n=='tests.init.gradle':return 'Include verification-only instrumentation; not an APK runtime component.'
 if n=='FilmDeviceTest.kt':return 'On-device sample contract and deterministic integration PixelCopy captures.'
 if n=='HostInteractions.kt':return 'Exercise the real native host with injected touches and actual screenshots.'
 if n=='prepare-reference.py':return 'Reconstruct an independent reference test APK with the same assets.'
 if n=='compare-heroes.py':return 'Exact pixel comparison of the two sets of hero captures.'
 if n=='run-device.py':return 'Reproduce install, runtime tests and evidence collection on one AVD.'
 if n=='check-source.py':return 'Check pinned file scope, byte identity, resource dimensions/weights and missing audio.'
 if n=='file-report.py':return 'Generate this exhaustive file inventory.'
 if n=='FILES.md':return 'Complete file-by-file inventory.'
 if n=='RESULTS.md':return 'Measured outcomes; known failures and unverified checks distinguished.'
 if n=='apk.txt':return 'Actual packaged ID, label, permissions, ABIs, SHA-256 and debug signature verification.'
 if n=='source-audit.json':return 'Executed source/asset audit output.'
 if n=='merged-manifest.xml':return 'Manifest merger evidence from the compiled prodDebug APK.'
 if n=='launcher.sha256':return 'Original launcher resource hashes.'
 if n=='pixel-diff.json':return 'Per-chapter measured image differences with the independent reference.'
 if '/film/' in p and n.endswith('.png'):return 'Actual integrated FilmSlideContent chrome-free hero capture.'
 if '/reference/' in p and n.endswith('.png'):return 'Actual independently built reference FilmCanvas hero capture.'
 if n.endswith('.png'):return 'Device screenshot or derived visual evidence (see RESULTS.md).'
 if p.startswith('verify/device/'):return 'Actual emulator session/test evidence; not authored scene timings.'
 if n.endswith('.log'):return 'Actual build or test command output.'
 return 'Verification supporting evidence (see RESULTS.md).'
text=['# File-by-file integration inventory','','Only three previously tracked application files changed. Names below are relative to the pinned BitChord clone. Build intermediates, APKs, the `.git` database, the local Gradle cache and downloaded SDK/NDK tools are not source-file edits.','','|Status|Path|Reason|','|---|---|---|']
for p in paths:text.append(f'|{"Edited" if p in tracked else "Added"}|`{p}`|{reason(p)}|')
text+=['','## Outer preview workspace (not part of the BitChord clone)','', '`gradlew`: routes the preview build into the actual BitChord checkout. `build-replay.sh`: applies the offline profile, runs the pinned module build and copies its universal APK. The scaffold is never linked into that APK. The required preview-label/icon setup touched `app/src/main/res/values/strings.xml`, `app/src/main/AndroidManifest.xml` and `app/src/main/res/mipmap-{mdpi,hdpi,xhdpi,xxhdpi,xxxhdpi}/ic_launcher.png` in the *unused scaffold only*. No corresponding original BitChord icon, string, locale or manifest was modified.','', '`artwork_work/artists.png` and `artwork_work/covers.png` are image-generation work sheets; they are not app resources. The generated crops, static font instances and the unchanged source files are already in the clone. Reference and AVD work directories were external to both source trees.','']
(v/'FILES.md').write_text('\n'.join(text))
