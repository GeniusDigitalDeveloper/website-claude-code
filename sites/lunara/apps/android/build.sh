#!/usr/bin/env bash
# Builds LUNARA-MUSIC.apk without Gradle, using the Android SDK build-tools directly.
#   SDK_BT=<build-tools dir>  ANDROID_JAR=<platforms/android-34/android.jar>
#   KEYSTORE=<release keystore>  KS_PASS=<password>  ./build.sh
# The keystore is NOT in git: keep it safe, every update must be signed with the same one.
set -euo pipefail
cd "$(dirname "$0")"
OUT=build; rm -rf "$OUT"; mkdir -p "$OUT/res" "$OUT/gen" "$OUT/classes"
"$SDK_BT/aapt2" compile --dir res -o "$OUT/res/compiled.zip"
"$SDK_BT/aapt2" link -o "$OUT/base.apk" -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A assets \
  --java "$OUT/gen" --min-sdk-version 21 --target-sdk-version 34 --version-code 3 --version-name 1.2 \
  "$OUT/res/compiled.zip" --auto-add-overlay
javac --release 8 -g -nowarn -encoding UTF-8 -classpath "$ANDROID_JAR" -d "$OUT/classes" \
  $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v "warning: \[options\]" || true
jar cf "$OUT/classes.jar" -C "$OUT/classes" .
"$SDK_BT/d8" --release --min-api 21 --lib "$ANDROID_JAR" --output "$OUT" "$OUT/classes.jar"
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT" && zip -q -j unsigned.apk classes.dex)
"$SDK_BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"
"$SDK_BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --out "$OUT/LUNARA-MUSIC.apk" "$OUT/aligned.apk"
"$SDK_BT/apksigner" verify "$OUT/LUNARA-MUSIC.apk" && echo "OK: $OUT/LUNARA-MUSIC.apk"
