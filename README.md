<div align="center">

# GitForge

**A full-stack GitHub-inspired code hosting, issue tracking, and custom version-control CLI platform.**

[![Live App](https://img.shields.io/badge/Live%20App-gitforge--chi.vercel.app-2ea043?style=for-the-badge&logo=vercel&logoColor=white)](https://gitforge-chi.vercel.app)
[![Backend API](https://img.shields.io/badge/API-Railway-0B0D0E?style=for-the-badge&logo=railway&logoColor=white)](https://gitforge-api-production-4bbab30d.up.railway.app/health)
[![CI](https://img.shields.io/github/actions/workflow/status/divyansh-collab/GITHUB/ci.yml?branch=main&style=for-the-badge&label=CI)](https://github.com/divyansh-collab/GITHUB/actions)

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D20-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Mongoose%208-47A248?style=flat-square&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](backend-main/package.json)

</div>

---

## Live Links

| Service | URL | Host |
| --- | --- | --- |
| **Web Application** | https://gitforge-chi.vercel.app | Vercel |
| **Backend REST API** | https://gitforge-api-production-4bbab30d.up.railway.app | Railway |
| **API Health Check** | https://gitforge-api-production-4bbab30d.up.railway.app/health | Railway |
| **Source Code** | https://github.com/divyansh-collab/GITHUB | GitHub |

---

## Try It in 60 Seconds

1. Open **[gitforge-chi.vercel.app](https://gitforge-chi.vercel.app)** and click **Create an account**.
2. From the dashboard, click **New Repo** to create a **Public** or **Private** repository with a description, primary language, and starter README.
3. Click **Star**, edit the README or append tracked entries, and toggle visibility between **Public** and **Private**.
4. Switch to the **Issues** tab to open issues, filter by `All` / `Open` / `Closed`, edit, close/reopen, or delete them via a native confirmation modal.
5. Visit your **Profile** to edit your bio, browse starred repositories, and inspect your **live 365-day contribution heatmap** and recent activity feed.
6. Create a second account (or open an incognito window) to test **private repository isolation** and **Follow / Unfollow**.

> **Note:** On free-tier hosting, the very first API request after idle time may take a few seconds while the service wakes up.

---

## Key Features

### Authentication & Security
- JWT authentication (`bcryptjs` password hashing, Bearer token interceptor on the frontend, automatic `401` logout handling).
- Server-enforced authorization middleware: users can only edit/delete their own profile, modify/toggle/delete their own repositories, and edit/delete issues they authored (or own the parent repo for).
- Safe field projections (`password` excluded by default with `select: false`; emails visible only to the account owner).
- Strict CORS origin allow-listing (`FRONTEND_URL`), security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`), `ObjectId` & email validation, and JSON payload limits (`1mb`).

### Repository Management
- Create **public** or **private** repositories with compound per-owner uniqueness (`{ owner, name }`) so different users can reuse the same repo name.
- Edit description, primary language, and README inline; append tracked file/snapshot entries.
- Toggle visibility, search repositories, **atomic star / unstar** (safe against rapid double-clicks), and cascade-delete repositories with their issues, stars, and activity logs.

### Issue Tracking
- Full CRUD per repository with `open` / `closed` status filtering, live open-issue counters, author attribution, and activity recording on create, close, and reopen.

### Profiles, Social Feed & Real Contribution Graph
- Edit bio, email, or password; follow/unfollow other developers with real follower/following counts.
- **Real 365-day CSS Grid contribution heatmap** backed by MongoDB `Activity` records (no mock/random data), respecting private-repo visibility so other users cannot see private activity counts.
- Live Dashboard **Recent activity** feed combining your actions and activity from developers you follow.

### Custom Git-like CLI (`.apnaGit/`)
- Built from scratch in Node.js (`yargs`): `init`, `add`, `commit`, `revert`, plus optional **AWS S3 v3** remote sync (`push`, `pull`).
- Preserves nested directory paths, links commits via `parent` pointers in `commit.json`, automatically resets the staging area after each commit, excludes metadata from working-tree restores on `revert`, tracks pushed commits incrementally, handles paginated S3 listings, and blocks path-traversal keys.

### Responsive, Accessible UI
- Adaptive light/dark design tokens (`color-scheme` + `light-dark()` with `prefers-color-scheme` fallbacks).
- Semantic `<form>` auth flows with autofill support, password show/hide toggles, `:user-invalid` validation feedback, and inline error banners.
- Native `<dialog>` confirmation modals for destructive actions (`Esc` dismissal and safe-action autofocus).
- Mobile-friendly navigation menu and responsive layouts across desktop, tablet, and mobile.

---

## Architecture

```mermaid
flowchart LR
    USER["Browser\n(Desktop / Mobile)"] --> WEB["Vercel\nReact 18 + Vite 6 SPA\n(frontend-main)"]
    WEB -->|"HTTPS + Bearer JWT\n(VITE_API_URL)"| API["Railway\nExpress 4 + Socket.IO 4\n(backend-main)"]
    API --> DB[("MongoDB Atlas\nMongoose 8\n(User, Repository, Issue, Activity)")]
    CLI["Custom CLI\nnode index.js <cmd>"] --> LOCAL[".apnaGit/\nstaging/ & commits/"]
    CLI -. "Optional sync\n(@aws-sdk/client-s3 v3)" .-> S3["AWS S3 Bucket"]
```

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, React Router 6, Axios, Primer Octicons, Custom CSS design tokens |
| **Backend** | Node.js (>=20), Express 4, Mongoose 8, Socket.IO 4, JWT, `bcryptjs`, `yargs` |
| **Database** | MongoDB Atlas |
| **Cloud Storage (Optional CLI)** | AWS S3 (`@aws-sdk/client-s3` v3) |
| **Testing & CI** | Node test runner (`node:test`), Vitest 3, React Testing Library, ESLint, GitHub Actions |
| **Hosting** | Vercel (frontend), Railway (backend API) |

---

## API Reference

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | Server & MongoDB connection health check |
| `POST` | `/signup` | Public | Register user (`username`, `email`, `password`) |
| `POST` | `/login` | Public | Authenticate user and return JWT |
| `GET` | `/me` | Required | Current authenticated user profile |
| `GET` | `/allUsers` | Optional | List public user profiles |
| `GET` | `/userProfile/:id` | Optional | User profile (includes `email` only for self) |
| `GET` | `/userProfile/:id/contributions` | Optional | Real 365-day heatmap data & recent activity |
| `PUT` | `/updateProfile/:id` | Owner | Update `bio`, `email`, or `password` |
| `DELETE` | `/deleteProfile/:id` | Owner | Delete account with full cascade cleanup |
| `POST` | `/users/:id/follow` | Required | Toggle follow / unfollow |
| `GET` | `/users/:id/starred` | Optional | List visible starred repositories |
| `GET` | `/activity/feed` | Required | Recent activity for you & followed users |
| `POST` | `/repo/create` | Required | Create a public or private repository |
| `GET` | `/repo/all` | Optional | Browse/search visible repos (`?q=`) |
| `GET` | `/repo/user/:userID` | Optional | List a user's visible repos (`200 []` if empty) |
| `GET` | `/repo/:id` | Optional | Repository details (populated owner & issues) |
| `GET` | `/repo/name/:name` | Optional | Fetch repository by name |
| `PUT` | `/repo/update/:id` | Owner | Update description, language, README, or content |
| `PATCH` | `/repo/toggle/:id` | Owner | Toggle public / private visibility |
| `POST` | `/repo/:id/star` | Required | Atomic toggle star / unstar |
| `DELETE` | `/repo/delete/:id` | Owner | Delete repository & cascade issues/stars/activity |
| `POST` | `/issue/create/:id` | Required | Open an issue on a visible repository |
| `GET` | `/issue/all/:id` | Optional | List repository issues (`?status=open\|closed`) |
| `GET` | `/issue/:id` | Optional | Fetch a single issue |
| `PUT` | `/issue/update/:id` | Author / Owner | Edit title, description, or open/closed status |
| `DELETE` | `/issue/delete/:id` | Author / Owner | Delete issue and pull ref from repository |

---

## Custom CLI Usage

Run from any local directory where you want to track file snapshots:

```bash
# Point to backend-main/index.js
node /path/to/backend-main/index.js init
node /path/to/backend-main/index.js add src/app.js
node /path/to/backend-main/index.js commit "Initial snapshot"
node /path/to/backend-main/index.js revert <commit-id>

# Optional S3 remote sync (requires S3_BUCKET + AWS credentials in env/.env)
node /path/to/backend-main/index.js push
node /path/to/backend-main/index.js pull
```

---

## Project Structure

```text
.
├── .github/workflows/ci.yml      # GitHub Actions CI (tests, lint, build)
├── render.yaml                   # Optional Render backend blueprint
├── backend-main/
│   ├── app.js                    # Express app factory (CORS, headers, /health, error handling)
│   ├── index.js                  # Server bootstrap & yargs CLI entrypoint
│   ├── config/aws-config.js      # Lazy optional AWS S3 v3 client
│   ├── models/                   # User, Repository, Issue, Activity schemas
│   ├── middleware/               # JWT auth, ownership authorization, error handlers
│   ├── controllers/              # REST API controllers + 6 CLI commands
│   ├── routes/                   # main, user, repo, issue routers
│   ├── utils/                    # Validators, sanitizers, path-safety, calendar builder
│   └── tests/                    # 15 node:test unit, schema, HTTP & CLI tests
└── frontend-main/
    ├── vercel.json               # SPA rewrites & security headers
    ├── vite.config.js            # Vite + Vitest (jsdom) configuration
    └── src/
        ├── api/client.js         # Centralized Axios client (VITE_API_URL + JWT)
        ├── authContext.jsx       # Session state & /me verification
        ├── Routes.jsx            # Protected & public React Router routes
        ├── components/           # Auth, Dashboard, Repo CRUD & Issues, Profile, HeatMap, Dialog
        └── test/                 # 6 Vitest + React Testing Library tests
```

---

## Local Development

### Prerequisites
- **Node.js `>= 20.0.0`**
- **MongoDB** (local instance or free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) M0 cluster)

### 1. Backend (`http://localhost:3002`)

```bash
cd backend-main
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
# Fill MONGODB_URI (include DB name, e.g. /githubclone) and JWT_SECRET_KEY
npm install
npm run dev
```

Generate a strong JWT secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Frontend (`http://localhost:5173`)

```bash
cd frontend-main
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. Both `.env` files are gitignored.

---

## Environment Variables

### Backend (`backend-main/.env`)
| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `3002` | Server port (injected automatically by hosts) |
| `NODE_ENV` | No | `development` | Set to `production` in deployment |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string (include `/githubclone`) |
| `JWT_SECRET_KEY` | **Yes** | — | Secret key used to sign/verify JWTs |
| `JWT_EXPIRES_IN` | No | `7d` | Token expiry duration |
| `FRONTEND_URL` | Prod | `http://localhost:5173` | Comma-separated allowed CORS origins |
| `AWS_REGION` | No | `ap-south-1` | Optional S3 region for CLI sync |
| `S3_BUCKET` | No | — | Optional S3 bucket for CLI `push` / `pull` |
| `AWS_ACCESS_KEY_ID` | No | — | Optional AWS access key |
| `AWS_SECRET_ACCESS_KEY` | No | — | Optional AWS secret key |

### Frontend (`frontend-main/.env`)
| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | Prod | `http://localhost:3002` | Deployed backend URL (no trailing slash) |

---

## Testing & Verification

```bash
# Backend: 15 tests (validators, schemas, auth/authz, HTTP/CORS, CLI + mock S3)
cd backend-main && npm test

# Frontend: ESLint (0 warnings), 6 Vitest/RTL tests, production build
cd frontend-main && npm run lint && npm test && npm run build
```

Every push and pull request runs all of these checks automatically via [GitHub Actions CI](.github/workflows/ci.yml).

---

## Deployment

- **Backend (Railway):** Root directory `backend-main`, build `npm ci`, start `npm start`, health check `/health`, with `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET_KEY`, and `FRONTEND_URL` set. *(A `render.yaml` blueprint is also included if deploying on Render.)*
- **Frontend (Vercel):** Root directory `frontend-main`, framework `Vite`, output `dist`, with `VITE_API_URL` set to your backend URL. `frontend-main/vercel.json` handles SPA fallback rewrites and security headers.

---

## Engineering Highlights

- **Single unified database layer:** Replaced mixed raw `MongoClient` + Mongoose usage with Mongoose 8 across all models and controllers, preventing split-brain databases.
- **Full cascade integrity:** Deleting a user removes their repos, authored issues (including pulling refs from other users' repos), activity logs, follower/following links, and decrements star counts on repos they starred.
- **Lean frontend bundle:** Removed unused/heavy UI dependencies and dead boilerplate, shrinking the production JS bundle from `646.72 kB` to **`297.56 kB` (`95.21 kB` gzipped)** — a **54% reduction**.
- **CLI decoupled from DB startup:** Offline commands (`init`, `add`, `commit`, `revert`) run cleanly without requiring `MONGODB_URI` or AWS credentials.

---

## Author

**Divyansh Mishra** — [@divyansh-collab](https://github.com/divyansh-collab)

## License

This project is licensed under the [ISC License](backend-main/package.json).
