# CivicFix Testing Documentation

## 1. Automated Backend Test Suite

The backend includes an automated integration test suite built with **Vitest**, **Supertest**, and **mongodb-memory-server**.

### Test Files (23 Integration Tests)

| File | Tests | Coverage |
| --- | --- | --- |
| `server/src/tests/setup.js` | Setup | Spins up an isolated in-memory MongoDB instance (or connects to `MONGODB_TEST_URI` if set) and clears collections between tests. |
| `server/src/tests/auth.test.js` | 5 | Citizen registration, HTTP-only cookie verification, password hash omission, privilege escalation prevention (`role: "admin"` ignored), duplicate email rejection, login/logout, and `/api/auth/me`. |
| `server/src/tests/complaints.test.js` | 5 | Backend field validation, complaint creation & `statusHistory` initialization, private reporter email hiding on public routes, ownership enforcement on edit/delete (`403`), concurrent atomic duplicate upvote prevention (`[200, 409, 409]`), un-upvoting, search/filtering, and `/api/complaints/my`. |
| `server/src/tests/admin.test.js` | 5 | Citizen RBAC blocking (`403`) on `/api/admin/*`, department assignment, valid vs. invalid status transition enforcement, terminal state protection, mandatory rejection reason validation, complete `statusHistory` audit trail, real MongoDB aggregation stats, and department filtering (standalone and combined with search, category, and status). |
| `server/src/tests/security.test.js` | 8 | Secure admin seeding & idempotency, known example/placeholder credential refusal, `assertSafeTestDatabaseUri` test DB guard, refusal to promote existing citizen accounts, weak admin password rejection, Multer 2.5 MIME & magic-byte spoofed upload rejection, dynamic `CLIENT_URL` CORS enforcement, and NoSQL query-object injection resilience. |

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

## 2. Verification Summary (Pre-Packaging)

Executed on Node.js `v22.20.0` and npm `10.9.3`:
- **Dependency Installation & Security Audits**: Upgraded backend dev dependencies to `mongodb-memory-server@12.1.0` and `vitest@4.1.12` and regenerated `server/package-lock.json` cleanly (`npm ci --dry-run` passes with zero errors). Full `npm audit` (including dev dependencies) reported **0 vulnerabilities** across root (25 deps), server (250 deps), and client (228 deps).
- **Backend Automated Tests**: `npm test` executed all 4 test files (Vitest `v4.1.12`, MongoDB `8.3.16`) — **23/23 tests PASSED** (`86.42s`).
- **Frontend Production Build**: `npm run build` (`vite v6.4.6`) transformed 2,122 modules and built `client/dist` cleanly in `23.83s` with zero errors (non-blocking Rollup chunk-size warning for `dist/assets/index-FTF2y1G2.js` at `881.55 kB` minified / `252.22 kB` gzip).
- **External Cloud Services (Not Executed Without User Credentials)**: Live MongoDB Atlas cluster connectivity and live Cloudinary image upload require your personal `.env` credentials and should be verified locally after configuration.

## 3. Manual End-to-End Verification Checklist

1. **Auth & RBAC**:
   - Register a new citizen at `/register` and confirm redirect to `/my-complaints`.
   - Attempt to navigate to `/admin` as a citizen and verify redirection to `/`.
   - Seed the admin (`npm run seed:admin`), sign in at `/login`, and verify redirect to `/admin`.
2. **Citizen Workflow**:
   - Submit a new complaint at `/report` with a JPEG/PNG/WebP image.
   - Verify it appears on `/complaints` and `/my-complaints` with `Submitted` status and 1 entry in Status History.
   - Click **Upvote** once (count increments); click again to remove upvote.
   - Edit the complaint while `Submitted` and confirm changes persist.
3. **Admin Workflow**:
   - Open `/admin` and verify KPI cards and Recharts graphs reflect live database counts.
   - Open `/admin/complaints`, click **Manage**, assign a department, and verify status moves to `Assigned`.
   - Transition to `In Progress`, then `Resolved` with resolution notes.
   - On another complaint, attempt to reject with an empty reason (blocked), then submit a reason >= 10 characters and verify the `Rejected` banner appears on the public detail page.
