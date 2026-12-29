set -euo pipefail
mkdir -p out/res/drawable-nodpi out/classes out/dex dist
cp docs/cctc-512.png out/res/drawable-nodpi/icon.png
sdk="$ANDROID_HOME/platforms/android-35/android.jar"
export PATH="$ANDROID_HOME/build-tools/35.0.0:$PATH"
aapt2 compile --dir out/res -o out/res.zip
cp manual/CCTC-Guide.pdf docs/CCTC-Illustrated-Guide.pdf
mkdir -p out/site
cp docs/*.* out/site/
aapt2 link -I "$sdk" --manifest native/AndroidManifest.xml -A out/site -o out/app.apk out/res.zip
javac -source 8 -target 8 -classpath "$sdk" -d out/classes native/MainActivity.java
d8 --lib "$sdk" --min-api 26 --output out/dex out/classes/org/cctc/study/*.class
zip -j out/app.apk out/dex/classes.dex
zipalign -f 4 out/app.apk out/aligned.apk
key="$RUNNER_TEMP/sign.p12"
trap 'rm -f "$key"' EXIT
printf %s "$STORE" | base64 -d > "$key"
apksigner sign --ks "$key" --ks-type PKCS12 --ks-pass env:PASS --key-pass env:PASS --out dist/CCTC-Android.apk out/aligned.apk
apksigner verify --verbose --print-certs dist/CCTC-Android.apk
unzip -tq dist/CCTC-Android.apk
unzip -p dist/CCTC-Android.apk assets/cloud.bundle.js | cmp - docs/cloud.bundle.js

unzip -p dist/CCTC-Android.apk assets/CCTC-Illustrated-Guide.pdf | cmp - manual/CCTC-Guide.pdf
