# Capacitor 9 evaluation — WSS Observatory ALPHA.13.2-cap9

Source: f26e994a2834476d7a01af4bfdc50fda0b403df7. Candidate only; existing Capacitor 8 stays intact.
Core/Android/CLI 9.1.1, App 9.0.1, Geolocation 9.0.0, Node 24, JDK 21, API 37 (minimum 26). Generate a fresh native project using the pinned CLI template (AGP/Gradle supplied by Capacitor); avoid applying partial v8-to-v9 patches to the old workspace. No changes to application ID, origin, shared UI, engine, catalogue or stored data. Candidate versionCode 5. Separate local workspace-cap9.

## Verification in existing authorized free build environment
- Check current free Codespaces/GitHub Actions quota and hard zero spending settings first. Do not start paid runners, enable billing or trigger automatic builds.
- Use Node 24 LTS and JDK 21, install SDK platform 37 and the build tools required by the generated AGP template; accept SDK licenses only with authorized consent.
- Run npm ci, npm run observatory:check, npm run observatory:android:codespace (or npm run observatory:android:apk with SDK ready).
- Verify resolved native dependencies, generated SDK values, Gradle/AGP versions, build, and APK manifest, versionCode and min/targetSdk using SDK tools.
- Keep the original Android debug keystore in the same Codespace. Do not commit keys, passwords or keystores. Compare signing certificate fingerprint of the original APK and candidate using apksigner verify --print-certs. If they differ, do not claim this is an in-place update or uninstall the current app. A new CI-generated debug key will normally differ. Permanent release signing requires a separately agreed secure procedure.
- APK path tools/observatory-native/workspace-cap9/android/app/build/outputs/apk/debug/app-debug.apk.
- Test upgrade on Pixel 8, offline startup, WebGL2, GPS (denied/coarse/granted), background/resume, status/navigation bars and orientation, clock, search, optical tiles and 2MASS IR. Confirm Android 8–17 across representative devices/WebViews; no claim of universal compatibility. Review Android 17 location policy before public Play release.
- Only after successful build, signature comparison and device checks merge the reviewed native-only changes into active application branch. No portal changes or Cloudflare deployment required.

GitHub Actions automation is not enabled here because free allowance and hard cost cap have not been independently verified and existing signing key is not available in this chat. Native dependency lock is generated locally by npm install on first build; capture and review the resolved lock for reproducible CI before release.

Sources: https://capacitorjs.com/docs/updating/9-0 ; https://github.com/ionic-team/capacitor/releases/tag/9.1.1 ; https://www.npmjs.com/package/@capacitor/geolocation .
