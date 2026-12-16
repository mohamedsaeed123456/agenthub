# Project Constitution

The rules every developer (human or AI) follows in this repository. If code and this document disagree, fix one of them in the same pull request.

> **Status:** design document. It describes how the application is to be built.

## Contents

1. [Product scope](#1-product-scope)
2. [Core principles](#2-core-principles)
3. [Tech stack](#3-tech-stack)
4. [Repository structure](#4-repository-structure)
5. [Domain model and database](#5-domain-model-and-database)
6. [Roles and permissions](#6-roles-and-permissions)
7. [Authentication and sessions](#7-authentication-and-sessions)
8. [API design and routing](#8-api-design-and-routing)
9. [Backend architecture](#9-backend-architecture)
10. [Middleware](#10-middleware)
11. [Errors, validation, logging](#11-errors-validation-logging)
12. [Frontend architecture](#12-frontend-architecture)
13. [State management with Pinia](#13-state-management-with-pinia)
14. [Security checklist](#14-security-checklist)
15. [Testing](#15-testing)
16. [Conventions and workflow](#16-conventions-and-workflow)

---

## 1. Product scope

| Module        | Features                                                                                                                      |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Auth**      | Register, login, logout, logout everywhere, silent token refresh, current user, change password, list and revoke own sessions |
| **Users**     | List (search, filter, sort, paginate), create, view, edit, change platform role, deactivate and reactivate, own profile       |
| **Companies** | List, create, view, edit, archive and restore, add and remove members, change member role                                     |
| **Tasks**     | Create, list, view, edit, delete, mark complete or incomplete, assign, priority, due date, comments, activity log             |

**Out of scope for v1:** email verification, password reset by email, invitations by email, file attachments, notifications, real-time updates. Password reset is the first thing to add before real users arrive; it needs an email provider.

---

## 2. Core principles

1. **The server is the authority.** The frontend hides buttons for convenience; the backend enforces every permission.
2. **Dependencies point inward.** HTTP → service → repository → database. Never the reverse.
3. **Organise by feature,** not by file type.
4. **Validate at the boundary.** All external input is parsed by a Zod schema before use.
5. **Contracts: API owns the truth.** Zod schemas and DTOs live in `api/src/contracts`. The frontend keeps a copy in `frontend/src/shared/contracts`. When a contract changes, update both in the same pull request. The API copy wins if they disagree.
6. **Strict TypeScript.** No `any`; no `@ts-ignore` without a comment explaining why.
7. **No speculative abstraction.** Add a layer or a library when a real need appears.
8. **Independent stacks.** `api` and `frontend` each have their own `package.json`, `node_modules`, and `.env`. No npm workspaces.

---

## 3. Tech stack

| Area               | Choice                                                        |
| ------------------ | ------------------------------------------------------------- |
| Runtime            | Node.js LTS (separate installs in `api` and `frontend`)       |
| Language           | TypeScript (`strict`, `noUncheckedIndexedAccess`), ES modules |
| Backend            | Express 5                                                     |
| Database           | PostgreSQL (Docker Compose for local development)             |
| ORM and migrations | Prisma                                                        |
| Validation         | Zod                                                           |
| Passwords          | argon2id (`argon2` package)                                   |
| Tokens             | `jose` for JWT                                                |
| Logging            | Pino, `pino-http`                                             |
| Security           | `helmet`, `express-rate-limit`, `cookie-parser`               |
| Frontend           | Vue 3 (Composition API, `<script setup>`), Vite               |
| Routing and state  | Vue Router, Pinia                                             |
| HTTP client        | Axios                                                         |
| Styling            | Tailwind CSS with our own base components                     |
| Testing            | Vitest, Supertest, Vue Test Utils, Playwright                 |
| Quality            | ESLint, Prettier                                              |

---

## 4. Repository structure

```
.
├── api/
│   ├── .env / .env.example
│   ├── package.json         own dependencies and scripts
│   ├── docker-compose.yml   PostgreSQL for local development
│   ├── docker/init.sql
│   ├── prisma/              schema.prisma, migrations/, seed.ts
│   ├── src/
│   │   ├── config/          env.ts (validated environment)
│   │   ├── contracts/       Zod schemas, DTO types (source of truth)
│   │   ├── db/              prisma client, transaction type
│   │   ├── middleware/      authenticate, authorize, validate, csrf, errorHandler …
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── companies/
│   │   │   └── tasks/       includes comments and activity
│   │   ├── shared/          errors/, logger.ts, pagination.ts, password.ts
│   │   ├── app.ts           builds the Express app (no listen)
│   │   ├── routes.ts        mounts module routers under /api/v1
│   │   └── server.ts        listens, graceful shutdown
│   └── tests/               integration tests
├── frontend/
│   ├── .env / .env.example
│   ├── package.json         own dependencies and scripts
│   └── src/                 see section 12
├── .gitignore
├── README.md
└── CONSTITUTION.md
```

Docker Compose lives under `api/` only. The frontend does not run a database.

A backend module looks like this:

```
modules/tasks/
├── tasks.routes.ts        URL + middleware → controller
├── tasks.controller.ts    HTTP in, HTTP out
├── tasks.service.ts       business rules, permissions, transactions
├── tasks.repository.ts    database queries only
├── tasks.mapper.ts        database row → response DTO
├── tasks.service.test.ts
└── index.ts               the module's public exports
```

A module imports another module only through its `index.ts`.

---

## 5. Domain model and database

```
users ──< sessions ──< refresh_tokens
users ──< company_members >── companies
companies ──< tasks ──< task_comments
                  └───< task_activities
```

| Table             | Columns                                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`           | id, email (unique, lowercased), password_hash, first_name, last_name, platform_role (`SUPER_ADMIN`, `USER`), is_active, created_at, updated_at                            |
| `sessions`        | id, user_id, user_agent, ip, created_at, last_used_at, expires_at, revoked_at                                                                                             |
| `refresh_tokens`  | id, session_id, token_hash (unique), created_at, expires_at, used_at                                                                                                      |
| `companies`       | id, name, description, website, archived_at, created_by, created_at, updated_at                                                                                           |
| `company_members` | company_id, user_id, role (`OWNER`, `ADMIN`, `MEMBER`), joined_at. PK (company_id, user_id)                                                                               |
| `tasks`           | id, company_id, title, description, priority (`LOW`, `MEDIUM`, `HIGH`), due_date, assignee_id, created_by, completed_at, completed_by, deleted_at, created_at, updated_at |
| `task_comments`   | id, task_id, author_id, body, created_at, updated_at, deleted_at                                                                                                          |
| `task_activities` | id, task_id, actor_id, type, changes (jsonb), created_at                                                                                                                  |

**Rules**

- A user can belong to many companies, with a separate role in each.
- A task belongs to exactly one company. Its assignee must be a member of that company. Removing a member unassigns their tasks and records it in the activity log.
- A task is complete when `completed_at` is not null. There is no separate boolean to drift out of sync.
- Users are **deactivated**, companies **archived**, tasks and comments **soft-deleted**. History must stay readable.
- `task_activities` is **append-only**. No update or delete endpoint exists.
- Activity types: `CREATED`, `UPDATED`, `COMPLETED`, `REOPENED`, `ASSIGNED`, `COMMENT_ADDED`, `COMMENT_EDITED`, `COMMENT_DELETED`, `DELETED`.
- A change and its activity row are written in **one transaction**.

**Database conventions**

- UUID primary keys. `timestamptz` in UTC. `due_date` is a `date`.
- Tables and columns are `snake_case` (mapped with Prisma `@map`); TypeScript is `camelCase`.
- Index every foreign key and the common filters, e.g. `tasks (company_id, completed_at)`.
- Schema changes go through migrations only. Never edit an applied migration.

---

## 6. Roles and permissions

`SUPER_ADMIN` is a platform role and can do everything below. The other columns are roles inside one company.

| Action                                   | Super admin |       Owner        |      Admin      |         Member         |
| ---------------------------------------- | :---------: | :----------------: | :-------------: | :--------------------: |
| Manage all users                         |     ✅      |         —          |        —        |           —            |
| Create a company (creator becomes owner) |     ✅      | any signed-in user |                 |                        |
| View company and members                 |     ✅      |         ✅         |       ✅        |           ✅           |
| Edit company                             |     ✅      |         ✅         |       ✅        |           —            |
| Archive or restore company               |     ✅      |         ✅         |        —        |           —            |
| Add or remove members                    |     ✅      |         ✅         | ✅ (not owners) |           —            |
| Change member roles                      |     ✅      |         ✅         |        —        |           —            |
| View and create tasks, comment           |     ✅      |         ✅         |       ✅        |           ✅           |
| Edit, complete, reopen task              |     ✅      |         ✅         |       ✅        | if creator or assignee |
| Delete task                              |     ✅      |         ✅         |       ✅        |       if creator       |
| Edit a comment                           | author only |    author only     |   author only   |      author only       |
| Delete a comment                         |     ✅      |         ✅         |       ✅        |       if author        |

- A company must always keep at least one owner.
- The first super admin is created by the seed script. Registration can never set a role.
- A user who is not a member of a company gets **404**, not 403, for its resources, so IDs cannot be probed.

Permission rules live in pure functions (`tasks.policy.ts`) and are called by services.

---

## 7. Authentication and sessions

We combine **JWT**, **cookies** and **server-side sessions**, each with one job.

| Piece         | What it is                        | Lifetime               | Stored                                                                                         |
| ------------- | --------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- |
| Access token  | JWT `{ sub, sid }`                | 15 minutes             | `access_token` cookie, `HttpOnly`, path `/api`                                                 |
| Refresh token | Random 256-bit string (not a JWT) | 7 days, renewed on use | `refresh_token` cookie, `HttpOnly`, path `/api/v1/auth`; only its SHA-256 hash in the database |
| Session       | Database row, one per device      | 30 days maximum        | `sessions` table                                                                               |
| CSRF token    | HMAC bound to the session id      | Same as session        | `csrf_token` cookie, readable by JavaScript                                                    |

All cookies use `SameSite=Lax`, and `Secure` in production. **Tokens never go in `localStorage` or response bodies.**

**Flows**

- **Register / login:** verify input → hash or verify password → create session and refresh token → set cookies → return the user.
- **Request:** `authenticate` verifies the JWT signature and expiry, then checks that the session is not revoked and the user is active. Logout and deactivation therefore take effect immediately.
- **Refresh:** mark the old refresh token used and issue a new pair (rotation), in one transaction.
- **Reuse detection:** a used refresh token presented again revokes the whole session. Within 10 seconds of rotation it is only rejected, so two browser tabs do not log each other out.
- **Logout:** revoke the session and clear cookies.
- **Password change:** revoke all other sessions.

Login errors are generic ("Invalid email or password"). JWT verification pins the algorithm, issuer and audience.

**CSRF:** every `POST`, `PUT`, `PATCH` and `DELETE` must come from an allowed `Origin`. Signed-in requests must also send `X-CSRF-Token` matching the cookie and the session.

**Same origin:** in development Vite proxies `/api` to the API; in production a reverse proxy serves both from one domain. We do not need CORS.

---

## 8. API design and routing

- Base path `/api/v1`. Plural nouns, kebab-case, nesting at most one level deep.
- Status codes: 200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500.

```
Auth
  POST   /auth/register
  POST   /auth/login
  POST   /auth/refresh
  POST   /auth/logout
  POST   /auth/logout-all
  GET    /auth/me
  PATCH  /auth/me
  PUT    /auth/me/password
  GET    /auth/sessions
  DELETE /auth/sessions/:sessionId

Users (super admin)
  GET    /users
  POST   /users
  GET    /users/:userId
  PATCH  /users/:userId
  PATCH  /users/:userId/status            { isActive }

Companies
  GET    /companies
  POST   /companies
  GET    /companies/:companyId
  PATCH  /companies/:companyId
  PATCH  /companies/:companyId/status     { archived }
  GET    /companies/:companyId/members
  POST   /companies/:companyId/members    { email, role }
  PATCH  /companies/:companyId/members/:userId
  DELETE /companies/:companyId/members/:userId

Tasks
  GET    /companies/:companyId/tasks
  POST   /companies/:companyId/tasks
  GET    /tasks/:taskId
  PATCH  /tasks/:taskId
  DELETE /tasks/:taskId
  PATCH  /tasks/:taskId/completion        { completed }
  GET    /tasks/:taskId/comments
  POST   /tasks/:taskId/comments
  PATCH  /tasks/:taskId/comments/:commentId
  DELETE /tasks/:taskId/comments/:commentId
  GET    /tasks/:taskId/activity

Operations
  GET    /health
```

**Response shapes**

```jsonc
// one
{ "data": { "id": "…" } }

// list
{ "data": [], "meta": { "page": 1, "pageSize": 20, "total": 57 } }

// error
{ "error": { "code": "VALIDATION_ERROR", "message": "Invalid input",
             "details": [{ "path": "title", "message": "Required" }],
             "requestId": "…" } }
```

**Lists** accept `page`, `pageSize` (max 100), `search`, `sort` (e.g. `-createdAt`, from an allow-list) and module filters such as `completed`, `priority`, `assigneeId`.

---

## 9. Backend architecture

A **modular monolith** with layers.

```
Request → middleware → route → controller → service → repository → PostgreSQL
```

| Layer      | Does                                                        | Must not                                  |
| ---------- | ----------------------------------------------------------- | ----------------------------------------- |
| Route      | Declares URL and middleware                                 | Contain logic                             |
| Controller | Reads validated input, calls a service, sends the response  | Query the database, decide permissions    |
| Service    | Business rules, permissions, transactions, activity logging | Import `req` or `res`                     |
| Repository | Prisma queries                                              | Contain business rules, throw HTTP errors |
| Mapper     | Builds DTOs                                                 | Leak `passwordHash` or internal columns   |

Dependencies are passed into constructors and wired in the module's `index.ts`. No DI framework.

```ts
// tasks.routes.ts
export function tasksRouter(controller: TasksController): Router {
  const router = Router();

  router.patch(
    '/:taskId/completion',
    validate({ params: taskParamsSchema, body: setCompletionSchema }),
    controller.setCompletion,
  );

  return router;
}
```

```ts
// tasks.controller.ts
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  setCompletion = async (req: Request, res: Response) => {
    const { taskId } = res.locals.params as TaskParams;
    const { completed } = res.locals.body as SetCompletionInput;

    const task = await this.tasks.setCompletion(res.locals.auth, taskId, completed);

    res.json({ data: task });
  };
}
```

```ts
// tasks.service.ts
async setCompletion(actor: AuthContext, taskId: string, completed: boolean) {
  return this.db.$transaction(async (tx) => {
    const task = await this.repo.findForUser(tx, taskId, actor);
    if (!task) throw new NotFoundError('Task');
    if (!canEditTask(actor, task)) throw new ForbiddenError();

    // Repeating the same request changes nothing and logs nothing.
    if ((task.completedAt !== null) === completed) return toTaskDto(task);

    const updated = await this.repo.setCompletion(tx, taskId, completed ? actor.userId : null);
    await this.activity.record(tx, {
      taskId,
      actorId: actor.userId,
      type: completed ? 'COMPLETED' : 'REOPENED',
    });

    return toTaskDto(updated);
  });
}
```

Express 5 forwards rejected promises to the error handler, so controllers need no `try/catch`.

---

## 10. Middleware

Order matters. `app.ts` registers them like this:

| #   | Middleware                         | Purpose                                                 |
| --- | ---------------------------------- | ------------------------------------------------------- |
| 1   | `requestId`                        | Attach an id to every request and log line              |
| 2   | `pino-http`                        | Request logging, with cookies and auth headers redacted |
| 3   | `helmet`                           | Security headers                                        |
| 4   | `express.json({ limit: '100kb' })` | Body parsing                                            |
| 5   | `cookie-parser`                    | Read cookies                                            |
| 6   | `rateLimit`                        | Global limit; stricter on login, register, refresh      |
| 7   | `originCheck`                      | First CSRF defence                                      |
| 8   | Routers                            | Public routes first, then `authenticate`                |
| 9   | `notFound`                         | Unknown routes                                          |
| 10  | `errorHandler`                     | Always last                                             |

For protected requests the chain is `authenticate` → `csrfProtect` → `requirePlatformRole(…)` → `validate(…)` → controller. `routes.ts` applies the first two once when mounting protected routers, so individual routes declare only the rest.

`validate` stores parsed values in `res.locals.body`, `res.locals.params` and `res.locals.query`. In Express 5 `req.query` is read-only, and controllers must only see parsed data.

Set `trust proxy` to match the real deployment, or rate limits and logged IPs will be wrong.

---

## 11. Errors, validation, logging

**Errors**

- Services throw subclasses of `AppError(status, code, message)`: `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`.
- Only `errorHandler` turns errors into responses. It maps known database errors (unique violation → 409).
- Unknown errors are logged in full and returned as a plain 500. No stack traces reach clients.

**Validation**

- Schemas live in `api/src/contracts` (source of truth) and are mirrored in `frontend/src/shared/contracts`.
- Object schemas strip unknown keys, so a client cannot set `platformRole` or `companyId`.
- Passwords: 12–128 characters, no forced composition rules.

```ts
// api/src/contracts/tasks.ts (mirror into frontend/src/shared/contracts)
export const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000).default(''),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  dueDate: z.iso.date().nullable().default(null),
  assigneeId: z.uuid().nullable().default(null),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;
```

Write update schemas without `.default()`, or a partial update will silently reset fields.

**Configuration and logging**

- `config/env.ts` parses `process.env` with Zod and exits on anything missing. Nothing else reads `process.env`.
- Each stack has its own `.env`. Commit `.env.example`, never `.env`.
- Structured logs only; no `console.log`. Never log passwords, tokens or cookies.
- On `SIGTERM`, stop accepting requests, finish open ones, then disconnect the database.

---

## 12. Frontend architecture

```
frontend/src/
├── app/                 main.ts, App.vue
├── router/              index.ts, guards.ts
├── layouts/             AuthLayout.vue, DashboardLayout.vue
├── features/
│   ├── auth/            api/ stores/ views/ components/ routes.ts
│   ├── users/
│   ├── companies/
│   └── tasks/
│       ├── api/tasks.api.ts
│       ├── stores/tasks.store.ts
│       ├── views/       TaskListView.vue, TaskDetailView.vue
│       ├── components/  TaskForm.vue, TaskComments.vue, ActivityTimeline.vue
│       └── routes.ts
└── shared/
    ├── contracts/       copy of api/src/contracts (keep in sync)
    ├── api/http.ts      the only Axios instance
    ├── components/      BaseButton, BaseInput, BaseModal, BaseTable, Pagination
    ├── composables/     useForm, usePagination, useDebounce
    └── utils/
```

**Data flow:** `View → store → api module → http client`. Components never call Axios directly.

**Pages**

| Route                                 | Access                                       |
| ------------------------------------- | -------------------------------------------- |
| `/login`, `/register`                 | Guests only                                  |
| `/`                                   | Dashboard: my open and overdue tasks         |
| `/companies`, `/companies/:companyId` | Signed in                                    |
| `/companies/:companyId/tasks`         | Company members                              |
| `/tasks/:taskId`                      | Company members: details, comments, activity |
| `/users`, `/users/:userId`            | Super admin                                  |
| `/profile`                            | Signed in: details, password, sessions       |
| anything else                         | Not found                                    |

**Routing**

- Each feature exports its routes; `router/index.ts` combines them. Views are lazy-loaded.
- Access is declared in `meta`; one global guard enforces it.

```ts
router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.ensureLoaded(); // calls /auth/me once, on first load

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }
  if (to.meta.guestOnly && auth.isAuthenticated) return { name: 'dashboard' };
  if (to.meta.superAdminOnly && !auth.isSuperAdmin) return { name: 'dashboard' };
});
```

Only follow a `redirect` value that starts with a single `/`.

**HTTP client**

On a 401 the client refreshes once, shares that one refresh between all waiting requests, then retries.

```ts
export const http = axios.create({
  baseURL: '/api/v1',
  xsrfCookieName: 'csrf_token',
  xsrfHeaderName: 'X-CSRF-Token',
});

let refreshing: Promise<unknown> | null = null;

http.interceptors.response.use(undefined, async (error) => {
  const config = error.config;
  const skip = ['/auth/login', '/auth/register', '/auth/refresh'].includes(config?.url);

  if (error.response?.status !== 401 || skip || config._retried) throw error;

  config._retried = true;
  refreshing ??= http.post('/auth/refresh').finally(() => (refreshing = null));
  await refreshing; // if this fails, the app's error handler sends the user to login
  return http(config);
});
```

**Components**

- `<script setup lang="ts">` with typed `defineProps` and `defineEmits`.
- Views load data and compose; components receive props and emit events. Never mutate a prop.
- Split a component before it passes about 200 lines.
- Reusable logic goes in composables named `useX`.
- Every data screen handles **loading, empty, error and success** states.
- Never use `v-html` with user content.
- Forms validate with the shared Zod schemas and show server field errors. Disable submit while saving.
- Use semantic HTML, labelled inputs and keyboard-accessible dialogs.

---

## 13. State management with Pinia

**What goes where**

| State                                           | Where                                |
| ----------------------------------------------- | ------------------------------------ |
| Current user and auth status                    | `auth` store                         |
| Data shared between views (lists, current task) | Feature store                        |
| Form fields, open dialogs, hover                | Local `ref` in the component         |
| Filters, page, sort                             | URL query, so links and refresh work |
| Derived values                                  | `computed`, never a second copy      |

**Rules**

- Use **setup stores**.
- Only actions change state.
- A store may use another store, but never in a cycle.
- Use `storeToRefs` when destructuring state.
- Do not persist stores to `localStorage`. The server and cookies are the truth.
- On logout, do a full page load of `/login` so no store keeps the previous user's data. (Setup stores have no built-in `$reset`.)

```ts
export const useTasksStore = defineStore('tasks', () => {
  const items = ref<TaskDto[]>([]);
  const total = ref(0);
  const loading = ref(false);
  const error = ref<string | null>(null);
  let latest = 0;

  async function fetchList(companyId: string, query: TaskQuery) {
    const request = ++latest;
    loading.value = true;
    error.value = null;
    try {
      const res = await tasksApi.list(companyId, query);
      if (request !== latest) return; // a newer request replaced this one
      items.value = res.data;
      total.value = res.meta.total;
    } catch (e) {
      if (request === latest) error.value = toMessage(e);
    } finally {
      if (request === latest) loading.value = false;
    }
  }

  async function setCompletion(taskId: string, completed: boolean) {
    const updated = await tasksApi.setCompletion(taskId, completed);
    const index = items.value.findIndex((t) => t.id === taskId);
    if (index !== -1) items.value[index] = updated;
  }

  return { items, total, loading, error, fetchList, setCompletion };
});
```

---

## 14. Security checklist

- [ ] Passwords hashed with argon2id
- [ ] Cookies `HttpOnly` (except CSRF), `Secure` in production, `SameSite=Lax`
- [ ] CSRF protection on every unsafe method
- [ ] Rate limiting on auth endpoints
- [ ] Every query scoped to what the current user may see
- [ ] Every input validated, unknown keys stripped
- [ ] No raw SQL built from strings
- [ ] No secrets in git; different secrets per environment
- [ ] HTTPS in production
- [ ] `npm audit` in CI

---

## 15. Testing

| Level       | Tool                                 | Covers                                                             |
| ----------- | ------------------------------------ | ------------------------------------------------------------------ |
| Unit        | Vitest                               | Services, policies, composables, stores                            |
| Integration | Vitest + Supertest + real PostgreSQL | Every endpoint: success, invalid input, not signed in, not allowed |
| Component   | Vue Test Utils                       | Forms and components with logic                                    |
| End-to-end  | Playwright                           | Register → company → task → comment → complete                     |

Must be tested: refresh rotation and reuse, CSRF rejection, every row of the permission table, cross-company access, last-owner protection, activity log entries. Tests use a separate database. A bug fix starts with a failing test.

---

## 16. Conventions and workflow

| Item                    | Style                        |
| ----------------------- | ---------------------------- |
| Backend files           | `tasks.service.ts`           |
| Vue components          | `PascalCase.vue`, multi-word |
| Composables and stores  | `useX`, `useXStore`          |
| Variables and functions | `camelCase`                  |
| Types and classes       | `PascalCase`                 |
| Constants               | `UPPER_SNAKE_CASE`           |

- Named exports, except Vue components.
- `async/await`, not `.then` chains.
- Comments explain why, not what.
- Branches `feature/…`, `fix/…`; [Conventional Commits](https://www.conventionalcommits.org/).
- Small pull requests. CI runs lint, type-check, tests and build.

**Definition of done**

- Types, lint and tests pass
- Permissions enforced on the server and tested
- Input validated with contracts (API schema; frontend copy matches)
- UI handles loading, empty and error states
- Migration included if the schema changed
- This document updated if a rule changed

**Build order**

1. Independent `api` and `frontend` projects, TypeScript, lint, Docker PostgreSQL under `api`, env validation
2. Database schema, migrations, seed
3. Authentication (backend, then login and register screens)
4. Users
5. Companies and members
6. Tasks, then comments and activity log
7. End-to-end tests, CI, deployment
