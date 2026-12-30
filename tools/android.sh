#!/bin/bash
# Makes an APK from www/. Used by the GitHub workflows.
# Run: tools/android.sh VERSION_NAME VERSION_CODE KEYSTORE OUTPUT.apk
set -euo pipefail
NAME=$1 CODE=$2 KEY=$(realpath "$3") OUT=$4
rm -rf android; npx cap add android
cp -r native/res/. android/app/src/main/res/
cp -r native/java/. android/app/src/main/java/
if [ "${EDITION:-}" = share ]; then # its own app id, so it can sit beside Ali's own app
  sed -i 's/applicationId "com.ali.quran"/applicationId "com.ali.quran.share"/' android/app/build.gradle; grep -q 'com.ali.quran.share' android/app/build.gradle
fi
sed -i "s/versionCode 1$/versionCode $CODE/; s/versionName \"1.0\"/versionName \"$NAME\"/" android/app/build.gradle
grep -q "versionCode $CODE$" android/app/build.gradle && grep -q "versionName \"$NAME\"" android/app/build.gradle
if [ -n "${TEST_BUILD:-}" ]; then # the test reads its updates from a local http server and looks inside the page
  sed -i 's/<application/<application android:usesCleartextTraffic="true"/' android/app/src/main/AndroidManifest.xml
  sed -i 's/"allowMixedContent": *false/"allowMixedContent": true, "webContentsDebuggingEnabled": true/' android/app/src/main/assets/capacitor.config.json
fi
cat >> android/app/build.gradle <<EOF

android {
    signingConfigs { fixed { storeFile file('$KEY'); storePassword 'android'; keyAlias 'androiddebugkey'; keyPassword 'android' } }
    buildTypes { release { signingConfig signingConfigs.fixed; minifyEnabled false; shrinkResources false } }
}
EOF
for attempt in 1 2 3; do
  (cd android && ./gradlew assembleRelease --no-daemon -q) && break
  [ $attempt = 3 ] && exit 1
  echo "Build attempt $attempt failed (often a temporary download limit), trying again in 60 s"; sleep 60
done
cp android/app/build/outputs/apk/release/app-release.apk "$OUT"
