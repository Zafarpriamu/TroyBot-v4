#!/bin/sh
# Workspace entrypoint: compile the fresh BitChord checkout, never the template.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$root/BitChord"
mkdir -p verify "$root/app/build/outputs/apk/debug"
./gradlew --console=plain --max-workers=1 -Dorg.gradle.jvmargs='-Xmx2550m -XX:+UseSerialGC -Dfile.encoding=UTF-8' -Pkotlin.compiler.execution.strategy=in-process -Pbitchord.bundleWear=false -I verify/offline.init.gradle :app:assembleDebug "$@" >verify/assembleDebug.log 2>&1 || { tail -100 verify/assembleDebug.log; exit 1; }
tail -8 verify/assembleDebug.log
apk=$(find app/build/outputs/apk/prod/debug -name '*universal*debug.apk' -print -quit)
test -s "$apk"
cp "$apk" "$root/app/build/outputs/apk/debug/app-debug.apk"
printf 'BitChord prodDebug: %s\n' "$apk"
