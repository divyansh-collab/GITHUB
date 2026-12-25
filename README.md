# GitForge

A full-stack GitHub-inspired code hosting, issue tracking, and custom version-control CLI platform built with **React**, **Vite**, **Node.js**, **Express**, **MongoDB (Mongoose)**, and optional **AWS S3 (SDK v3)**.

## Features

- **Authentication & Authorization**: JWT signup/login (`bcryptjs` password hashing), server-enforced Bearer token middleware, ownership checks on repository/profile/issue mutations, and safe field projections (`password` excluded by default).
- **Repositories**: Create public or private repositories, edit README/description/language, append tracked entries, toggle visibility, star/unstar, search, and delete with confirmation modal and cascade cleanup.
- **Issue Tracking**: Open, filter (`all` / `open` / `closed`), edit, close/reopen, and delete issues per repository with author/owner permissions.
- **Profiles & Real Contribution Graph**: Edit profile bio/email/password, follow/unfollow other users, browse starred repositories, and view a live 365-day activity heatmap backed by MongoDB.
- **Custom Git-like CLI**: Local `.apnaGit/` workflow (`init`, `add`, `commit`, `revert`) with nested directory preservation, parent commit metadata, automatic staging reset, path-traversal protection, and optional incremental AWS S3 v3 sync (`push`, `pull`).
- **Accessible Responsive UI**: Adaptive light/dark design tokens (`color-scheme` + `light-dark()`), semantic forms with autofill and password visibility toggles, native `<dialog>` confirmations, and mobile-responsive layouts.

## Architecture

```mermaid
flowchart LR
    UI["frontend-main\nReact 18 + Vite 6"] -->|HTTPS + Bearer JWT| API["backend-main\nExpress 4 + Socket.IO 4"]
    API --> DB[("MongoDB\nMongoose 8")]
    CLI["Custom CLI\nnode index.js <cmd>"] --> LOCAL[".apnaGit/\nStaging & Commits"]
    CLI -. "Optional sync" .-> S3["AWS S3\n@aws-sdk/client-s3 v3"]
```

## Project Structure

```text
.
├── .github/workflows/ci.yml   # Automated CI: backend tests + frontend lint, test, build
├── render.yaml                # Render deployment blueprint for backend API
├── backend-main/
│   ├── app.js                 # Express app factory (CORS, /health, routes, error handlers)
│   ├── index.js               # Server startup & yargs CLI entrypoint
│   ├── config/aws-config.js   # Optional AWS S3 v3 client configuration
│   ├── models/                # User, Repository, Issue, Activity Mongoose schemas
│   ├── middleware/            # JWT auth, ownership authorization, error handling
│   ├── controllers/           # REST controllers + CLI commands (init/add/commit/push/pull/revert)
│   ├── routes/                # user, repo, issue, main routers
│   ├── utils/                 # Validators, sanitizers, path-safety, contribution calendar
│   └── tests/                 # Node test runner suite (unit, schema, HTTP, CLI + mock S3)
└── frontend-main/
    ├── vercel.json            # Vercel SPA rewrite & security headers
    ├── vite.config.js         # Vite + Vitest jsdom config
    └── src/
        ├── api/client.js      # Centralized Axios client (VITE_API_URL + JWT interceptor)
        ├── authContext.jsx    # Auth session state & /me validation
        ├── Routes.jsx         # Protected & public React Router routes
        ├── components/        # Auth, Dashboard, Repo (Create/List/Detail), Profile, HeatMap
        └── test/              # Vitest + React Testing Library tests
```

## Local Development

### Prerequisites
- Node.js `>= 18`
- MongoDB (local or MongoDB Atlas)

### 1. Backend
```bash
cd backend-main
cp .env.example .env
# Edit .env with MONGODB_URI and a strong JWT_SECRET_KEY
npm install
npm run dev
```
The API runs on `http://localhost:3002` with health check at `GET /health`.

### 2. Frontend
```bash
cd frontend-main
cp .env.example .env
npm install
npm run dev
```
Open `http://localhost:5173`.

### 3. Custom CLI Usage
Run from any project folder where you want to track snapshots:
```bash
node /path/to/backend-main/index.js init
node /path/to/backend-main/index.js add src/app.js
node /path/to/backend-main/index.js commit "Initial commit"
node /path/to/backend-main/index.js revert <commit-id>

# Optional (requires S3_BUCKET + AWS credentials in env)
node /path/to/backend-main/index.js push
node /path/to/backend-main/index.js pull
```

## Testing & Verification

```bash
# Backend unit, schema, HTTP, and CLI tests
cd backend-main && npm test

# Frontend lint, tests, and production build
cd frontend-main && npm run lint && npm test && npm run build
```

## Deployment Guide (Render / Railway + Vercel)

### 1. Database (MongoDB Atlas)
Create a free M0 cluster on MongoDB Atlas, allow network access, and copy your connection string **including the database name** (e.g. `.../githubclone?retryWrites=true&w=majority`).

### 2. Backend (Render or Railway)
- **Root Directory**: `backend-main`
- **Build Command**: `npm ci`
- **Start Command**: `npm start`
- **Health Check Path**: `/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGODB_URI=<your atlas connection string>`
  - `JWT_SECRET_KEY=<long random secret>`
  - `JWT_EXPIRES_IN=7d`
  - `FRONTEND_URL=https://<your-frontend>.vercel.app`
  - *(Optional for CLI S3 sync)*: `AWS_REGION`, `S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`

A ready-to-use `render.yaml` blueprint is included at the repository root.

### 3. Frontend (Vercel)
- **Root Directory**: `frontend-main`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_URL=https://<your-backend-service-url>` (no trailing slash)

`frontend-main/vercel.json` already configures SPA fallback rewrites and security headers so refreshing nested routes like `/repo/:id` or `/profile` works cleanly.

## License

ISC
