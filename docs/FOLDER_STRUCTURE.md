# Folder Structure

## Backend (`backend/`)

```
backend/
├── config/                # Project-level settings, URLs, ASGI/WSGI
│   ├── settings.py
│   ├── urls.py
│   ├── asgi.py             # Routes HTTP → Django, WebSocket → Channels (JWT auth middleware)
│   └── wsgi.py
├── common/                 # Shared infrastructure used by every app
│   ├── models.py           # BaseModel (UUID pk + timestamps)
│   ├── pagination.py        # StandardResultsPagination, MessageCursorPagination
│   ├── exceptions.py        # ServiceException + DRF exception handler
│   ├── permissions.py       # IsOwner, IsParticipant, ReadOnlyOrIsAdmin, IsAdminRole
│   ├── authentication.py    # Tracked JWT auth (suspension + last-active tracking)
│   ├── utils.py             # Client IP / user-agent helpers
│   ├── middleware.py        # Request logging
│   └── validators.py        # File size/type validation for uploads
├── users/                  # Custom User model, RBAC, login/audit tracking, admin APIs
│   ├── models.py            # User (role, suspension, last login IP), LoginActivity, AuditLog
│   ├── admin_views.py       # Overview, user role management, login/audit APIs, PDF report
│   ├── admin_serializers.py
│   ├── admin_urls.py
│   ├── serializers.py / services.py / views.py / urls.py
├── authentication/          # Register / login / refresh / logout
│   ├── serializers.py / services.py / views.py / urls.py
├── chat/                   # Core messaging engine (used by both direct & group chats)
│   ├── models.py             # Conversation, Participant, Message, MessageStatus,
│   │                         # MessageReaction, PinnedMessage, StarredMessage, MessageDeleteFor
│   ├── serializers.py / services.py / views.py / urls.py
│   │                         # includes pin/archive/mute/disappearing prefs, view-once,
│   │                         # mark-unread, clear chat, forward, search, starred
│   ├── consumers.py          # ChatConsumer: presence, typing, message events (WebSocket)
│   ├── ws_auth.py            # JWT auth middleware for Channels
│   ├── ws_utils.py           # Plain-dict message serialization for WS broadcasts
│   └── routing.py            # websocket_urlpatterns
├── groups/                 # Group metadata layered on chat.Conversation
│   ├── models.py             # Group (OneToOne → Conversation)
│   ├── serializers.py / services.py / views.py / urls.py
├── contacts/                # Contacts, favorites, block/unblock
│   ├── models.py             # Contact, BlockedUser
│   ├── serializers.py / services.py / views.py / urls.py
├── notifications/           # Real-time + persisted notifications
│   ├── models.py             # Notification
│   ├── services.py           # Creates notification rows AND pushes over the channel layer
│   └── serializers.py / views.py / urls.py
├── media/                   # Uploaded files (avatars, message attachments) — gitignored
├── requirements.txt
└── manage.py
```

Every app follows the same shape: `models.py` → `serializers.py` → `services.py` (business logic) → `views.py` (thin, request/response only) → `urls.py`. Views never contain business logic directly; they call a `*Service` class.

## Frontend (`frontend/src/`)

```
src/
├── api/               # One Axios call per backend endpoint, grouped by domain
│   ├── axios.js         # Shared instance: auth header injection, 401 refresh+retry queue
│   ├── auth.js / users.js / chat.js / messages.js / groups.js / contacts.js / notifications.js
├── components/
│   ├── common/          # UserAvatar, LoadingSpinner, EmptyState
│   ├── layout/           # NavRail (icon sidebar)
│   ├── chat/             # ChatListPanel, ChatListItem, ChatWindow, MessageBubble,
│   │                     # MessageInput, TypingIndicator, DateSeparator, DeliveryTicks, NewChatDialog
│   ├── groups/            # UserMultiSelect (member picker)
│   ├── contacts/          # ContactListItem, AddContactDialog
│   └── notifications/     # NotificationItem
├── pages/               # One file per route/screen (Splash, Login, Register, Chats,
│                        # CreateGroup, GroupInfo, Contacts, ContactInfo, Blocked,
│                        # Notifications, Profile, EditProfile, Settings, ChangePassword,
│                        # MediaGallery, NotFound)
├── layouts/             # AuthLayout (centered card), AppLayout (nav rail + outlet)
├── routes/              # ProtectedRoute, GuestRoute
├── redux/
│   ├── store.js
│   └── slices/           # authSlice, chatSlice, groupsSlice, contactsSlice,
│                         # notificationsSlice, uiSlice
├── contexts/             # ThemeModeContext (light/dark), ChatSocketContext (WS singleton)
├── hooks/                # useAuth, useChatSocket, useDebounce
├── services/             # (reserved for cross-cutting client-side logic)
├── theme/                # MUI light/dark theme definitions
├── utils/                # formatters.js, tokenStorage.js
├── constants/            # API/WS base URLs, enums, brand colors
├── assets/images/        # ConnectXGEN logo (SVG)
├── App.jsx               # Route tree
└── main.jsx              # Provider/Router/Theme bootstrap
```

## Why `chat` and `groups` are separate apps

`chat.Conversation` is a generic messaging container (`conversation_type`: `direct` or `group`) with `chat.Participant` as membership — this is where all messages, reactions, receipts, pins and stars live, shared by both 1:1 and group chats. `groups.Group` is a thin, group-only metadata layer (name, description, avatar) with a one-to-one link to a `Conversation`. Group-specific actions (add/remove member, promote admin, leave, delete group) live in `groups/services.py` and operate on the underlying `chat.Participant` rows. This avoids duplicating messaging logic between "direct chat" and "group chat" code paths.


## Documentation (`docs/`)

- `INSTALLATION.md`, `RUN_INSTRUCTIONS.md`, `ENVIRONMENT_VARIABLES.md`, `FOLDER_STRUCTURE.md`
- `PROJECT_REPORT.html` — printable whole-project source
- `ConnectXGEN_Project_Report.pdf` — bundled PDF report (also downloadable from the admin console)


## Mobile (`mobile/`)

```
mobile/
├── lib/
│   ├── core/              # app config, API client (JWT refresh), WebSocket client
│   ├── models/            # user, conversation, message, contact, status, call, admin models
│   ├── providers/         # auth, chat, admin and theme state
│   ├── screens/           # splash, login, register, home, chats, chat, status, calls,
│   │                      # contacts, profile, admin
│   └── widgets/           # brand mark, avatar, empty state
├── android/ ios/ web/
├── test/
└── pubspec.yaml
```

Run with `./scripts/run-mobile.sh` from the project root.
