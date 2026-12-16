# Team Tasks

Express + TypeScript API, Vue 3 + TypeScript frontend, PostgreSQL.
Read [CONSTITUTION.md](CONSTITUTION.md) before changing code.

## Layout

- `api/` — backend (own `.env`, `package.json`, `node_modules`, Docker/Postgres)
- `frontend/` — Vue app (own `.env`, `package.json`, `node_modules`)

Request/response contracts are duplicated: `api/src/contracts` is the source of truth; keep `frontend/src/shared/contracts` in sync in the same PR.

## Run the API

```bash
cd api
cp .env.example .env   # fill JWT_SECRET, CSRF_SECRET, SEED_ADMIN_PASSWORD
npm install
npm run db:up
npm run db:migrate
npm run db:seed
npm run dev            # http://localhost:3000
```

## Run the frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api → API)
```

## Checks

```bash
cd api
npm test
npm run typecheck
npm run lint
npm run build

cd ../frontend
npm test
npm run typecheck
npm run lint
npm run build
```

## Status

| Module                        | State                      |
| ----------------------------- | -------------------------- |
| Authentication                | Done                       |
| Users                         | Not started                |
| Companies                     | Not started                |
| Tasks, comments, activity log | Not started (tables exist) |
