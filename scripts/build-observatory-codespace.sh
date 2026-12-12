#!/usr/bin/env bash
# Explicit developer action: installs Android build tools, asks for SDK license acceptance, builds debug APK.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "$(uname -s)" != Linux || "$(uname -m)" != x86_64 ]]; then
  echo "This bootstrap is for x86_64 Linux Codespaces. Use Android Studio on other platforms." >&2; exit 1
fi
node -e 'if(Number(process.versions.node.split(".")[0])<24){console.error("Use Node.js 24 LTS (e.g. nvm install 24 && nvm use 24) before running this bootstrap");process.exit(1)}'
if ! command -v javac >/dev/null || ! javac -version 2>&1 | grep -q '^javac 21\.'; then
  echo "Installing JDK 21, curl and unzip in this Codespace..."
  sudo apt-get update
  sudo apt-get install -y openjdk-21-jdk-headless curl unzip
  jdk="$(find /usr/lib/jvm -maxdepth 3 -type f -path '*/bin/javac' | grep '/java-21-' | head -n 1)"
  export JAVA_HOME="$(dirname "$(dirname "$jdk")")"
else
  export JAVA_HOME="$(dirname "$(dirname "$(readlink -f "$(command -v javac)")")")"
fi
export PATH="$JAVA_HOME/bin:$PATH"
export ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/android-sdk}}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
mkdir -p "$ANDROID_HOME/cmdline-tools"
if [[ ! -x "$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager" ]]; then
  tmp="$(mktemp -d)"
  trap 'rm -rf "$tmp"' EXIT
  curl -fL --retry 3 'https://dl.google.com/android/repository/commandlinetools-linux-15859902_latest.zip' -o "$tmp/tools.zip"
  echo "4e4c464f145a7512b57d088ac6c278c03c9eea610886b35a5e0804e74eedf583  $tmp/tools.zip" | sha256sum -c -
  unzip -q "$tmp/tools.zip" -d "$tmp"
  if [[ -e "$ANDROID_HOME/cmdline-tools/latest" ]]; then echo "Existing incomplete SDK tools directory; inspect it first." >&2; exit 1; fi
  mv "$tmp/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
fi
sdk="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"
echo "Read and accept the Android SDK licenses if you agree."
"$sdk" --sdk_root="$ANDROID_HOME" --licenses
"$sdk" --sdk_root="$ANDROID_HOME" "platform-tools" "platforms;android-37.0" \
  "build-tools;36.0.0" "build-tools;37.0.0"
java -version
npm run observatory:android:apk
echo "APK is ready at tools/observatory-native/workspace-cap9/android/app/build/outputs/apk/debug/app-debug.apk"
