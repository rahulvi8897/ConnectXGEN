# ConnectXGEN Mobile (Flutter)

Native Flutter client for the ConnectXGEN backend. It mirrors the green brand, animated 3D splash and core WhatsApp-style flows:

- Splash with 3D logo
- Login / register
- Chats list with search and filters
- Real-time chat (REST + WebSocket) with typing indicator, read receipts, image picker and reactions
- Status feed + text status composer/viewer
- Calls history
- Contacts + add contact + favorites
- Profile, role badge, dark mode and login activity
- Admin console for owner/admin/staff (users, roles, suspension, logins, audit)

## Run on the Android emulator

The Android emulator reaches the host machine at `10.0.2.2`, so the app defaults to:

- API: `http://10.0.2.2:8000/api`
- WebSocket: `ws://10.0.2.2:8000/ws`

Start the backend first (from the project root):

```bash
./scripts/start-dev.sh
```

Then install and launch the mobile app:

```bash
./scripts/run-mobile.sh
```

Or manually:

```bash
cd mobile
flutter pub get
flutter build apk --debug
~/Android/Sdk/platform-tools/adb install -r build/app/outputs/flutter-apk/app-debug.apk
~/Android/Sdk/platform-tools/adb shell monkey -p com.connectxgen.connectxgen_mobile -c android.intent.category.LAUNCHER 1
```

## Real device

Use your computer's LAN IP and make sure the backend allows it:

```bash
cd mobile
flutter run --dart-define=API_BASE_URL=http://192.168.1.50:8000/api \
            --dart-define=WS_BASE_URL=ws://192.168.1.50:8000/ws
```

Add the same IP to `ALLOWED_HOSTS` in `backend/.env`, then restart the backend.

## Verification

```bash
cd mobile
flutter analyze
flutter test
flutter build apk --debug
```
