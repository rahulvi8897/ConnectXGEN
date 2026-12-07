# ConnectXGEN

A production-oriented, WhatsApp-style real-time communication platform with a green brand experience, 3D animated splash screen, RBAC, account tracking and a complete project PDF.

- **Backend:** Django 6, Django REST Framework, Django Channels, Redis, Simple JWT, SQLite
- **Frontend:** React 18 (Vite), Redux Toolkit, React Router, Axios, Material UI 9
- **Mobile:** Flutter 3.x client (Android/iOS/web) with REST + WebSocket support
- **Brand:** Deep green + mint theme, Manrope typography, custom animated SVG logo

## Highlights

### UI / brand
- Green design system with light and dark themes
- 3D rotating logo splash screen with orbital rings, glow and particles
- Redesigned split-screen auth experience
- Rounded navigation, gradient active states, chat wallpaper and tapered message bubbles

### WhatsApp-style features
- Real-time one-to-one and group messaging over WebSockets
- Text, images, video, audio, voice notes and documents
- Reply, forward, edit, delete for me/everyone, reactions, pin, star and search
- Delivery/read receipts, typing indicators, online presence and last seen
- Chat pin, mute, archive, clear chat and chat info
- Disappearing messages (24 hours, 7 days, 90 days)
- View-once media
- 24-hour text/image status updates with viewers
- Audio/video calls, group mesh calls (up to 4 participants) and call logs
- Contacts, favorites, blocking and blocked-user management
- Groups with admins, member management, avatars and descriptions
- Real-time notifications with unread badges
- Starred messages page and global chat search API

### RBAC, accounts and tracking
- Roles: **owner**, **admin**, **moderator**, **member**
- First account on a fresh install becomes owner
- Suspension enforcement at login and on subsequent JWT requests
- Login/logout activity with IP address and user agent
- `last_login_ip` and `last_active_at` account tracking
- Administrative audit log
- Role-protected admin console:
  - workspace metrics
  - user role and suspension management
  - login activity
  - audit trail
  - project PDF download

## Project layout

```
ConnectXGEN/
├── backend/    # Django + Channels API
├── frontend/   # React + Vite web SPA
├── mobile/     # Flutter mobile client
├── docs/       # setup, runbook and PDF report
├── scripts/    # dev stack and mobile install scripts
├── user_credentials.csv
└── README.md
```

## Quick start

### One command (recommended)

```bash
# from the project root
./scripts/start-dev.sh
```

This starts Redis (if needed), installs dependencies, applies migrations, starts Daphne on port 8000 and Vite on port 5173.

```bash
# stop backend/frontend
./scripts/stop-dev.sh
```

### Flutter mobile app

The Flutter client lives in `mobile/`. With the backend running and an Android emulator/device connected:

```bash
./scripts/run-mobile.sh
```

This builds the debug APK, installs it and launches it on the connected device. The emulator uses `http://10.0.2.2:8000/api` automatically. See [mobile/README.md](mobile/README.md) for real-device and `--dart-define` options.

### Manual start

Three processes are required: Redis, the Django/Channels backend, and the Vite frontend.

### 1. Redis

```bash
redis-server
redis-cli ping        # expected: PONG
```

### 2. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser  # optional
daphne -b 127.0.0.1 -p 8000 config.asgi:application
```

Use **Daphne**, not `manage.py runserver`, so the `/ws/chat/` WebSocket endpoint works.

- API: `http://127.0.0.1:8000/api/`
- Django admin: `http://127.0.0.1:8000/admin/`
- WebSocket: `ws://127.0.0.1:8000/ws/chat/`

### 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:5173`.

## Admin console

Log in with an account that is **owner**, **admin**, **staff** or **superuser**, then open `/admin`.
It includes user roles, suspension, login activity, audit logs and a downloadable project PDF.

> On a fresh database the first registered account becomes the workspace owner. Existing installations can promote an account in the Django admin or with a shell command.

## Project report PDF

The full project document lives at:

- `docs/ConnectXGEN_Project_Report.pdf`
- Source: `docs/PROJECT_REPORT.html`

It is also downloadable from the admin console (`GET /api/admin/reports/project.pdf`).

To regenerate it after edits:

```bash
google-chrome --headless=new --disable-gpu --no-sandbox --no-pdf-header-footer \
  --print-to-pdf=docs/ConnectXGEN_Project_Report.pdf \
  file://$PWD/docs/PROJECT_REPORT.html
```

## Verification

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

## Documentation

- [Installation Guide](docs/INSTALLATION.md)
- [Run Instructions](docs/RUN_INSTRUCTIONS.md)
- [Folder Structure](docs/FOLDER_STRUCTURE.md)
- [Environment Variables](docs/ENVIRONMENT_VARIABLES.md)
- [Complete Project Report (PDF)](docs/ConnectXGEN_Project_Report.pdf)
- [Complete Project Report (HTML source)](docs/PROJECT_REPORT.html)

## Architecture notes

- **Clean separation:** Django is split into single-responsibility apps (`common`, `users`, `authentication`, `chat`, `groups`, `contacts`, `notifications`, `statuses`, `calls`). Views handle request/response; business logic lives in each app's `services.py`.
- **Chat/groups relationship:** `chat.Conversation` is the generic messaging container (direct or group) with `chat.Participant` as membership. `groups.Group` layers group-specific metadata on top of a conversation, so messaging, reactions and receipts are implemented once.
- **Real-time transport:** a single per-user WebSocket (`/ws/chat/`) multiplexes presence, typing, messages and call signalling using Channels groups.
- **Frontend data flow:** Redux Toolkit slices hold server state; `useChatSocket` owns the single WebSocket connection; one Axios instance handles auth injection and transparent refresh/retry.
- **RBAC/tracking:** role checks are enforced server-side; `LoginActivity` and `AuditLog` provide account and administrative traceability.

## Production notes

- Set `DEBUG=False`, a strong `SECRET_KEY`, and real `ALLOWED_HOSTS` / `CORS_ALLOWED_ORIGINS`.
- Serve the backend behind Daphne or Uvicorn with Nginx for TLS and static/media files.
- Point `BACKEND_BASE_URL` at the public backend origin.
- Build the frontend with `npm run build` and serve `frontend/dist` statically.
- Rotate the demo credentials in `user_credentials.csv` and remove the file from production artifacts.
