# Run Instructions

Three processes are required, in this order: **Redis**, **backend (Daphne)**, **frontend (Vite)**.

## One-command start (recommended)

From the project root:

```bash
./scripts/start-dev.sh
```

This checks/starts Redis, creates the backend virtual environment if needed, installs dependencies, applies migrations, starts Daphne on `127.0.0.1:8000`, installs frontend dependencies if needed, and starts Vite on `127.0.0.1:5173`.

Stop it with:

```bash
./scripts/stop-dev.sh
```

## 1. Redis

```bash
redis-server
redis-cli ping        # expected: PONG
```

Redis backs the Channels layer (WebSockets) and the Django cache.

## 2. Backend (Daphne, not `runserver`)

`manage.py runserver` only speaks WSGI/HTTP — it will not serve the `/ws/chat/` WebSocket endpoint. Use Daphne (already in `requirements.txt`):

```bash
cd backend
source venv/bin/activate
daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

If this is a fresh checkout:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser   # optional
daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

Useful one-offs:

```bash
python manage.py migrate                 # apply migrations
python manage.py createsuperuser         # create an admin login
python manage.py makemigrations <app>    # after changing models
```

- API base: `http://127.0.0.1:8000/api/`
- Django admin: `http://127.0.0.1:8000/admin/`
- WebSocket: `ws://127.0.0.1:8000/ws/chat/`

## 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Vite serves on `http://localhost:5173`.

## Flutter mobile app

With the backend running and an Android emulator/device connected:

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

- Android emulator host: `10.0.2.2` (already allowed in `ALLOWED_HOSTS`)
- API: `http://10.0.2.2:8000/api`
- WebSocket: `ws://10.0.2.2:8000/ws`
- Real device: run with `--dart-define=API_BASE_URL=http://YOUR_LAN_IP:8000/api --dart-define=WS_BASE_URL=ws://YOUR_LAN_IP:8000/ws` and add `YOUR_LAN_IP` to `ALLOWED_HOSTS`.

## First login, roles and admin console

- On a **fresh database**, the first account registered through the UI becomes the workspace **owner**.
- Existing installations may need an account promoted. In Django admin (`/admin/`) set the user's **role** to `owner` or `admin`, or use:

```bash
cd backend
source venv/bin/activate
python manage.py shell -c "from users.models import User; User.objects.filter(username='YOUR_USER').update(role='owner')"
```

- Log in as owner/admin/staff/superuser, then open `http://localhost:5173/admin`.
- The admin console provides workspace metrics, user role changes, suspension, login activity and the audit trail.
- A suspended account is blocked at login and on subsequent API requests.

## Project PDF

The complete project report is at `docs/ConnectXGEN_Project_Report.pdf` and is also downloadable from the admin console. Regenerate it with:

```bash
google-chrome --headless=new --disable-gpu --no-sandbox --no-pdf-header-footer \
  --print-to-pdf=docs/ConnectXGEN_Project_Report.pdf \
  file://$PWD/docs/PROJECT_REPORT.html
```

## Testing the real-time features

1. Register two users (use two browser profiles or incognito windows).
2. From user A, start a chat with user B (New chat) and send a message.
3. It should appear instantly in user B's chat list and open thread — no refresh needed.
4. Typing shows a "typing…" indicator to the other user.
5. Closing/reopening a tab reconnects the socket and updates presence.
6. Test chat management from the `…` menu: pin, mute, archive, disappearing messages and clear chat.
7. Test status, calls, group creation, contacts and notifications.
8. Test view-once by enabling the view-once toggle beside the attach button before sending a file.

## Verify the build

```bash
# Backend
cd backend && source venv/bin/activate
python manage.py check
python manage.py migrate

# Frontend
cd frontend
npm run lint
npm run build
```

## Building for production

```bash
# Backend: run behind Daphne/Uvicorn + Nginx, with DEBUG=False and real secrets
cd backend && python manage.py collectstatic

# Frontend: static build
cd frontend && npm run build   # outputs to frontend/dist
```

## Stopping everything

```bash
# Backend
pkill -f "daphne -b 127.0.0.1 -p 8000"

# Frontend
pkill -f "vite --port 5173"

# Redis (if you started it manually, not via systemd)
redis-cli shutdown
```
