# Meridian

Express + TypeScript API, Vue 3 + TypeScript frontend, PostgreSQL, MCP OAuth.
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
npm run dev            # http://localhost:3001
```

## Run the frontend

```bash
cd frontend
cp .env.example .env   # leave VITE_API_URL empty for local proxy
npm install
npm run dev            # http://localhost:3000 (proxies /api → API :3001)
```

## Production (Railway API + Cloudflare Pages)

### Railway (`api`)

Set:

| Variable | Example |
| --- | --- |
| `NODE_ENV` | `production` |
| `APP_ORIGIN` | `https://your-app.pages.dev` |
| `TRUST_PROXY` | `1` |
| `DATABASE_URL` | Railway Postgres URL |
| `JWT_SECRET` / `CSRF_SECRET` | long random secrets |
| `MCP_ISSUER_URL` | `https://your-api.up.railway.app` |
| `MCP_RESOURCE_URL` | `https://your-api.up.railway.app/mcp` |

When `APP_ORIGIN` ≠ `MCP_ISSUER_URL`, the API uses credentialed CORS and `SameSite=None; Secure` cookies.

### Cloudflare Pages (`frontend`)

Build: `npm run build` · output: `dist`

Set **build-time** env:

| Variable | Example |
| --- | --- |
| `VITE_API_URL` | `https://your-api.up.railway.app` |

(No trailing slash. Leave unset only for local Vite proxy.)

MCP clients (Claude / ChatGPT / Cursor) use **`MCP_RESOURCE_URL`**, not the Cloudflare URL.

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
