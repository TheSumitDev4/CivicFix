# CivicFix Testing Documentation

## 1. Automated Backend Test Suite

The backend includes an automated integration test suite built with **Vitest**, **Supertest**, and **mongodb-memory-server**.

### Test Files (26 Integration Tests)

| File | Tests | Coverage |
| --- | --- | --- |
| `server/src/tests/setup.js` | Setup | Spins up an isolated in-memory MongoDB instance (or connects to `MONGODB_TEST_URI` if set) and clears collections between tests. |
| `server/src/tests/auth.test.js` | 7 | Environment-specific secure auth-cookie attributes & clearing flags, citizen registration, HTTP-only cookie verification, password hash omission, privilege escalation prevention (`role: "admin"` ignored), duplicate email rejection (`409`), login/logout, `/api/auth/me`, invalid credentials (`401`), and malformed auth-cookie rejection on protected routes. |
| `server/src/tests/complaints.test.js` | 5 | Backend field validation, complaint creation & `statusHistory` initialization, private reporter email hiding on public routes, ownership enforcement on edit/delete (`403`), concurrent atomic duplicate upvote prevention (`[200, 409, 409]`), un-upvoting, search/filtering, and `/api/complaints/my`. |
| `server/src/tests/admin.test.js` | 6 | Unauthenticated admin route guard (`401` before role check), citizen RBAC blocking (`403`) on `/api/admin/*`, department assignment, valid vs. invalid status transition enforcement, terminal state protection, mandatory rejection reason validation, complete `statusHistory` audit trail, real MongoDB aggregation stats, and department filtering (standalone and combined with search, category, and status). |
| `server/src/tests/security.test.js` | 8 | Secure admin seeding & idempotency, known example/placeholder credential refusal, `assertSafeTestDatabaseUri` test DB guard, refusal to promote existing citizen accounts, weak admin password rejection, Multer 2.5 MIME & magic-byte spoofed upload rejection, dynamic `CLIENT_URL` CORS enforcement & cross-origin rejection, and NoSQL query-object injection resilience. |

### Running Automated Tests Locally

Requires **Node.js >= 20.19.0** and **npm >= 10.0.0**.

```bash
npm install
npm run install:all
npm test
```

For interactive watch mode:

```bash
npm run test:watch
```

> **Optional External Test DB**: If your machine restricts downloading the MongoDB binary used by `mongodb-memory-server`, set `MONGODB_TEST_URI` to a dedicated test database URI before running `npm test`.

## 2. Verification Results

Each verification category is reported separately below; counts are never combined.

### Automated backend tests

- **Full suite on merged `main` (`npm test`):** Executed on Node.js `v22.20.0` and npm `10.9.3` (Vitest `v4.1.12`, MongoDB `8.3.16`): **4/4 test files passed, 26/26 tests passed** in `129.47s` (`auth`: 7, `complaints`: 5, `admin`: 6, `security`: 8).
- **Targeted regression run (recorded in [code0-usage-log.md](code0-usage-log.md)):** `npm --prefix server test -- src/tests/auth.test.js src/tests/security.test.js src/tests/admin.test.js` passed **3/3 test files, 21/21 tests**.

### Live API integration checks (MongoDB Atlas)

Live **MongoDB Atlas** connectivity and API health endpoints were **successfully verified** against the running development server via the Vite proxy (`http://localhost:5174/api`, `Origin: http://localhost:5174`, `HttpOnly` cookie sessions). Temporary citizen test records created during verification were deleted immediately afterward (`0` leftover test users or complaints).

**19/19 live API integration checks passed:**

1. Proxy health check (`GET /api/health` → `200`, `status: "healthy"`)
2. Citizen registration with `role: "admin"` blocked (`201`, role forced to `citizen`, `password` omitted, `HttpOnly` cookie set)
3. Duplicate email registration rejected (`409`)
4. Authenticated session check (`GET /api/auth/me` → `200`)
5. Logout (`POST /api/auth/logout` → `200`)
6. Logged-out access restrictions (`GET /api/auth/me`, `GET /api/complaints/my`, `POST /api/complaints`, `GET /api/admin/stats`, `GET /api/admin/complaints` → `401`)
7. Invalid login rejected (`401`)
8. Valid login succeeds (`200`, `password` omitted)
9. Citizen blocked from admin endpoints (`GET /api/admin/stats`, `GET /api/admin/complaints` → `403`)
10. Submit two complaints without images (`201`, `status: "Submitted"`, `statusHistory` length `1`, `imageUrl: ""`)
11. Public Issues listing returns complaint with `reporterEmail` hidden and abbreviated `reporterName`
12. Combined search, category, status, and area filtering
13. Chronological sorting (`sort=newest` and `sort=oldest`)
14. Upvote (`200`), duplicate upvote rejected (`409`), `sort=upvotes` ordering, and remove upvote (`200`)
15. Personal tracker (`GET /api/complaints/my` → `200`, accurate `summary` counts and `isOwner: true`)
16. Live public statistics (`GET /api/complaints/stats/public` → `200`) reflects live MongoDB Atlas counts
17. Complaint detail (`GET /api/complaints/:id` → `200`, `isOwner: true`, `reporterEmail` hidden)
18. NoSQL query-string injection handled safely (`?area[$ne]=Injected&category[$gt]=` → `200`)
19. Disallowed CORS origin rejected (`Origin: https://evil-site.example` → `403`)

*(Separately, the seeded administrator account `admin@civicfix.test` was verified against MongoDB Atlas and live `/api/auth/login`, `/api/auth/me`, `/api/admin/stats`, and `/api/admin/complaints` endpoints — `10/10` admin RBAC/API checks passed.)*

### Browser UI workflow verification (CDP)

Interactive browser UI verification ran via Chrome DevTools Protocol (CDP) against the live app at `http://localhost:5174` across desktop (`1440×900`) and mobile (`390×844`) viewports, cleaning up temporary records afterward:

- **Citizen workflows:** Homepage rendering, protected-route redirects (`/my-complaints`, `/report`, `/admin` → `/login`), registration validation & redirect, header logout (`aria-label="Sign out"`), invalid/valid login, citizen redirect away from `/admin`, report form validation & submission without images, Public Issues search/category/status/area filters & sorting, complaint detail upvoting, and `/my-complaints` tracking.
- **Administrator workflows:** Admin login redirect to `/admin`, Operations Dashboard KPI cards & Recharts analytics, `/admin/complaints` table, **Department dropdown filter** (standalone and combined with category, status, and search), department assignment (`Submitted → Assigned`), status transitions (`Assigned → In Progress → Resolved`) with resolution notes, and full vertical `Status History` audit trail.
- **Responsive layout:** Zero horizontal overflow at `1440×900` and `390×844` (including mobile navigation drawer).
- **Result:** **27/27 browser UI checks passed** (`0` console errors, `0` page exceptions, `0` unexpected HTTP errors).

These browser UI checks are reported separately from both the automated backend suite (`26/26`) and the live API integration checks (`19/19`).

### Build and dependency checks

- **Frontend production build:** `npm run build` with Vite `v6.4.6` transformed 2,122 modules and completed successfully in `14.29s`. Rollup emitted a non-blocking chunk-size warning for the `885.91 kB` JavaScript chunk.
- **Dependency installation and security audits:** `npm ci --dry-run` completed with zero errors. Full `npm audit` reported **0 vulnerabilities** across root (25 deps), server (250 deps), and client (228 deps).

## 3. Cloudinary Upload Status

Cloudinary image upload was **not tested** because Cloudinary credentials were unavailable in the development environment. Photo uploads return `503` until `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are configured; end-to-end upload behavior with live credentials remains unverified.

## 4. Related Documentation

- [README](../README.md)
- [Application Architecture](architecture.md)
- [REST API Reference](api.md)
- [Screenshot Guidelines](screenshots.md)
- [Code0 Usage Log](code0-usage-log.md)
