# Installation Guide

## Prerequisites

| Tool | Version used in this project |
|---|---|
| Python | 3.12 |
| Node.js | 18.x (LTS) |
| Redis | any recent 6.x/7.x |
| npm | 9.x |

> Note: this project pins `react-router-dom@6` and dev-only tooling to versions compatible with Node 18. If you use Node 20+, you can freely upgrade those packages.

## 1. Redis

Redis backs the Channels layer (WebSockets) and the Django cache.

```bash
# Debian/Ubuntu
sudo apt-get install redis-server
redis-server &          # or: sudo systemctl start redis
redis-cli ping          # should reply PONG
```

## 2. Backend (Django)

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env             # then edit values if needed, see ENVIRONMENT_VARIABLES.md

python manage.py migrate
python manage.py createsuperuser
```

Run the server with **Daphne** (ASGI — required for WebSockets; `runserver` alone will not serve `/ws/...`):

```bash
daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

The API is now at `http://127.0.0.1:8000/api/`, the admin at `http://127.0.0.1:8000/admin/`, and the WebSocket endpoint at `ws://127.0.0.1:8000/ws/chat/`.

## 3. Frontend (React + Vite)

```bash
cd frontend
npm install
cp .env.example .env              # adjust API/WS URLs if your backend runs elsewhere
npm run dev
```

Open `http://localhost:5173`.

## 4. First run checklist

1. Redis running (`redis-cli ping` → `PONG`)
2. Backend migrated and serving via Daphne on port 8000
3. Frontend dev server on port 5173
4. Register a user from the UI, or via `POST /api/auth/register/`
5. The **first account created on a fresh database becomes the workspace owner**
6. Open `/admin` after signing in as owner/admin/staff to manage roles, suspension, login activity and audit logs
7. Open a second browser/incognito window, register a second user, and start a chat between them to see real-time delivery

## Project report

The complete printable project report is bundled at `docs/ConnectXGEN_Project_Report.pdf`. It can also be downloaded from the admin console.

## Flutter mobile app

```bash
cd mobile
flutter pub get
flutter build apk --debug
adb install -r build/app/outputs/flutter-apk/app-debug.apk
```

The Android emulator uses `10.0.2.2:8000` to reach the host backend. Use `scripts/run-mobile.sh` for a one-command build/install/launch.

## Production notes

- Set `DEBUG=False`, a strong `SECRET_KEY`, and real `ALLOWED_HOSTS` / `CORS_ALLOWED_ORIGINS` in `backend/.env`.
- Serve the backend behind an ASGI-capable server (Daphne/Uvicorn) with Nginx in front for TLS and static/media file serving.
- Point `BACKEND_BASE_URL` at your public backend origin so WebSocket-broadcast media URLs resolve correctly.
- Build the frontend for production with `npm run build` (outputs to `frontend/dist`) and serve the static files from Nginx or any static host, with `VITE_API_BASE_URL` / `VITE_WS_BASE_URL` pointed at your production backend.
