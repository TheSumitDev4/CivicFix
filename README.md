# CivicFix — Community Civic Issue Reporting & Resolution Platform

CivicFix is a full-stack MERN civic-tech SaaS platform that enables citizens to report public infrastructure problems (**Roads**, **Garbage**, **Water Supply**, **Streetlights**, **Drainage**) with optional photographic evidence and track their resolution transparently, while providing municipal administrators with department assignment, workflow governance, combined filtering, and real-time analytics.

Designed with a modern **navy/blue and white** interface accented with subtle **civic green** for verified and resolved states.

## Key Features

### Citizen Portal
- **Account Registration & Authentication**: Secure sign-up and sign-in powered by JWT in `HttpOnly` cookies and `bcryptjs` password hashing. Public registration strictly enforces the `citizen` role.
- **Report Civic Issues**: Submit complaints with category selection, area and exact street address, detailed description, and validated JPEG/PNG/WebP photo upload to Cloudinary (optional).
- **Public Issue Directory**: Browse, search, filter (by category, status, area), and sort (newest, oldest, most upvoted) community reports.
- **Atomic Upvoting**: Upvote high-priority issues with database-level duplicate prevention (`$ne` + `$addToSet` + `$inc`) and un-upvote support.
- **Personal Complaint Tracker (`/my-complaints`)**: Summary KPI cards, status filter pills, full status history timelines, and edit/withdraw controls while a report is in `Submitted` status.

### Administrator Console
- **Role-Based Access Control (RBAC)**: Protected `/api/admin/*` endpoints and `/admin` routes accessible exclusively to authenticated administrators.
- **Real-Time Analytics Dashboard (`/admin`)**: Live MongoDB aggregations powering KPI cards, category bar charts, status distribution donuts, 6-month reporting vs. resolution trends, and department workloads.
- **Complaint Management (`/admin/complaints`)**: Search and combine filters across **department**, **category**, **status**, and **area**; assign municipal departments (`Submitted`/`Under Review` → `Assigned`); enforce valid status transitions; record resolution notes; require mandatory rejection reasons (`>= 10` characters); and maintain a full status history audit trail.

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, React Router v7, Axios, Recharts, Lucide React, React Hot Toast |
| **Backend** | Node.js (`>= 20.19.0`), Express 5, Mongoose 9, JWT, `bcryptjs`, Cookie Parser, Helmet, CORS, Express Rate Limit, Multer 2.5 |
| **Database** | MongoDB Atlas (`MONGODB_URI`) |
| **Media Storage** | Cloudinary (optional; uploads return `503` until configured) |
| **Testing** | Vitest `4.1.12`, Supertest, MongoDB Memory Server `12.1.0` |

## Screenshots

| Homepage (`1440×900`) | Public Issues (`1440×900`) |
| --- | --- |
| ![CivicFix Homepage](docs/screenshots/01-home-hero.png) | ![CivicFix Public Issues](docs/screenshots/02-public-complaints.png) |

| Report Issue Form | Complaint Detail & Audit Trail |
| --- | --- |
| ![CivicFix Report Issue Form](docs/screenshots/03-report-issue-form.png) | ![CivicFix Complaint Detail Timeline](docs/screenshots/04-complaint-detail-timeline.png) |

| Citizen Tracker (`/my-complaints`) | Mobile Responsive (`390×844`) |
| --- | --- |
| ![CivicFix My Complaints](docs/screenshots/05-my-complaints.png) | ![CivicFix Mobile Responsive](docs/screenshots/08-mobile-responsive.png) |

| Admin Complaints & Combined Filters | Admin Manage Modal |
| --- | --- |
| ![CivicFix Admin Complaints](docs/screenshots/09-admin-complaints-page.png) | ![CivicFix Admin Manage Modal](docs/screenshots/07-admin-manage-modal.png) |

![CivicFix Admin Dashboard](docs/screenshots/06-admin-dashboard.png)

## Project Structure

```text
CivicFix/
├── client/                  # React 19 + Vite 6 + Tailwind CSS v4 frontend (port 5174)
│   ├── src/
│   │   ├── components/      # Reusable UI, complaint, filter, and admin components
│   │   ├── context/         # AuthContext (cookie session state)
│   │   ├── hooks/           # useAuth, useDebounce
│   │   ├── layouts/         # MainLayout, AdminLayout
│   │   ├── pages/           # Public, Citizen, and Admin pages
│   │   ├── services/        # Axios API client and domain services
│   │   └── utils/           # Constants and formatters
│   ├── .env.example
│   ├── package.json
│   ├── package-lock.json
│   └── vite.config.js
├── server/                  # Express 5 + Mongoose 9 REST API (port 5000)
│   ├── src/
│   │   ├── config/          # env.js (eager dotenv), MongoDB, Cloudinary, constants
│   │   ├── controllers/     # Auth, Complaint, Admin controllers
│   │   ├── middleware/      # JWT auth, RBAC, Multer 2.5 upload, error handler
│   │   ├── models/          # User & Complaint Mongoose schemas
│   │   ├── routes/          # Express routers
│   │   ├── services/        # Cloudinary service, secure admin seed script
│   │   ├── tests/           # Vitest + Supertest integration test suite (26 tests)
│   │   ├── utils/           # AppError, JWT cookie helper, status state machine
│   │   ├── validators/      # Backend request validation middleware
│   │   ├── app.js
│   │   └── server.js
│   ├── package.json
│   ├── package-lock.json
│   └── vitest.config.js
├── docs/
│   ├── architecture.md      # System & security architecture
│   ├── api.md               # Complete REST API reference
│   ├── testing.md           # Automated & manual testing guide
│   ├── screenshots.md       # Screenshot capture guidelines
│   ├── screenshots/         # Genuine application screenshots
│   └── code0-usage-log.md   # Code0 activity log
├── .env.example
├── .gitignore
├── package.json
└── package-lock.json
```

## Architecture Overview

CivicFix separates the React SPA (`client/`) and REST API (`server/`):
- In local development, Vite serves the frontend on `http://localhost:5174` and proxies `/api` requests to the Express 5 API on `http://localhost:5000`.
- Authentication uses signed JWTs stored in `HttpOnly` cookies (never `localStorage`), validated per request by `protect` and `authorizeRoles('admin')`.
- Complaint status transitions are governed by an explicit backend state machine (`server/src/utils/statusTransitions.js`).
- See [docs/architecture.md](docs/architecture.md) and [docs/api.md](docs/api.md) for full diagrams and endpoint contracts.

## Setup Instructions

### Prerequisites
- **Node.js**: `>= 20.19.0` (verified on `v22.20.0`)
- **npm**: `>= 10.0.0` (verified on `10.9.3`)
- **MongoDB Atlas** cluster (or local MongoDB 7+)
- **Cloudinary** account *(optional — required only for photo uploads)*

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/TheSumitDev4/CivicFix.git
cd CivicFix
npm install
npm run install:all
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and fill in your own values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | Backend API port (default `5000`) |
| `MONGODB_URI` | MongoDB Atlas connection URI |
| `JWT_SECRET` | Cryptographically random secret (`32+` characters required in production) |
| `JWT_EXPIRES_IN` | JWT & cookie lifetime (e.g. `7d`) |
| `COOKIE_SAME_SITE` | Optional (`strict`, `lax`, or `none`; defaults to `lax` in dev, `none` + `Secure` in prod) |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated (default `http://localhost:5174`) |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name *(optional in dev)* |
| `CLOUDINARY_API_KEY` | Cloudinary API key *(optional in dev)* |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret *(optional in dev)* |
| `ADMIN_NAME` | Initial administrator full name |
| `ADMIN_EMAIL` | Dedicated administrator email (must not match a citizen account) |
| `ADMIN_PASSWORD` | Strong password (`>= 10` chars with uppercase, lowercase, and a digit) |

> Never commit `.env` or real credentials to Git. `.gitignore` excludes all `.env` files while keeping `.env.example` templates.

### 3. Provision Initial Admin Account

```bash
npm run seed:admin
```

`seed:admin` rejects placeholder/example credentials, enforces password complexity, hashes with `bcryptjs`, runs idempotently, and refuses to promote an existing citizen account.

### 4. Run in Development

```bash
npm run dev
```

- Frontend (Vite): `http://localhost:5174`
- Backend API: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

Or run separately: `npm run dev:server` and `npm run dev:client`.

### 5. Production Build & Start

```bash
npm run build
npm run start
```

When deploying frontend and backend on separate origins, set `VITE_API_URL=https://your-api-domain.com/api` in `client/.env` before building and set `CLIENT_URL` on the server to your frontend HTTPS origin.

## Testing & Verification

```bash
npm test         # Backend integration tests (Vitest 4.1.12 + Supertest + MongoDB Memory Server 12.1.0)
npm run build    # Frontend production bundle check (Vite 6)
```

Latest verified results (Node `v22.20.0`, npm `10.9.3`):
- **Automated backend tests (`npm test`)**: **26 / 26 tests passed** across 4 suites (`auth`: 7, `complaints`: 5, `admin`: 6, `security`: 8) on merged `main` (`129.47s`, Vitest `v4.1.12`, MongoDB `8.3.16`)
- **Live API integration checks**: **19 / 19 checks passed** via Vite proxy (`http://localhost:5174/api`) against live **MongoDB Atlas** (health, auth, role escalation guard, RBAC, complaint CRUD without images, filters/search/sorting, upvoting, tracking, public stats, NoSQL hardening, CORS)
- **Browser UI workflow checks (CDP against live app)**: **27 / 27 checks passed** across citizen and administrator workflows (`0` console errors, `0` page exceptions, `0` unexpected HTTP errors; `1440×900` desktop & `390×844` mobile)
- **Frontend production build (`npm run build`)**: **Passed** (`vite v6.4.6`, `2,122` modules transformed in `14.29s`; non-blocking chunk-size warning for `885.91 kB` JS bundle)
- **Security audits (`npm audit`)**: **0 vulnerabilities** in root (25 deps), server (250 deps), and client (228 deps)
- **Cloudinary image uploads**: **Untested** (Cloudinary credentials unavailable)

See [docs/testing.md](docs/testing.md) for the test matrix and verification results.

## AI Development Experience – Frigga Code0

I used Frigga Code0 as a development assistant and independently reviewed its changes and verification results:

### 1. Architecture and security review (Read-only)

- **Code0 helped with:** Reviewing the MERN architecture and security controls across authentication, authorization, JWT cookies, validation, API errors, and frontend/backend integration.
- **I independently reviewed or verified:** The relevant middleware, routes, JWT utilities, models, controllers, and tests, and distinguished repository findings from deployment-specific checks.
- **Outcome:** No confirmed exploitable vulnerability was identified. CORS, TLS/proxy, cookie, and secret configuration remained runtime verification items; the review changed no files and ran no tests.

### 2. Security regression test coverage

- **Code0 helped with:** Adding focused regression tests in `server/src/tests/auth.test.js` (secure cookie attributes & malformed cookie rejection), `server/src/tests/security.test.js` (CORS / cross-origin checks), and `server/src/tests/admin.test.js` (unauthenticated admin RBAC check).
- **I independently reviewed or verified:** The added test coverage and ran `npm --prefix server test -- src/tests/auth.test.js src/tests/security.test.js src/tests/admin.test.js`, plus the full `npm test` suite on merged `main`.
- **Outcome:** All 3 targeted test files passed (**21/21 tests**). The full automated backend suite separately passed (**4/4 files, 26/26 tests**).

### 3. Frontend accessibility and UI improvements

- **Code0 helped with:** Improving dialog keyboard/focus behavior, form semantics and live feedback, and accessible mobile navigation in `ManageComplaintModal.jsx`, `ComplaintForm.jsx`, `AdminLayout.jsx`, and `MainLayout.jsx`.
- **I independently reviewed or verified:** The committed changes in commit `ec9d94e`, reran the targeted backend tests, and ran `npm --prefix client run build`.
- **Outcome:** The targeted backend tests passed (3 files, **21/21 tests**), and the Vite production build succeeded after transforming 2,122 modules in `14.29s` (non-blocking warning for an `885.91 kB` JavaScript chunk).

See the [Code0 usage log](docs/code0-usage-log.md) for the recorded activity details.

## Documentation

- [Application Architecture](docs/architecture.md)
- [REST API Reference](docs/api.md)
- [Testing Guide](docs/testing.md)
- [Screenshot Guidelines](docs/screenshots.md)
- [Code0 Usage Log](docs/code0-usage-log.md)
