# CivicFix Application Architecture

## 1. High-Level System Overview

CivicFix follows a decoupled client–server MERN architecture:

- **Client (`client/`)**: Single-Page Application built with React 19, Vite 6, React Router v7, and Tailwind CSS v4. Communicates exclusively with the backend REST API using Axios (`withCredentials: true`).
- **Server (`server/`)**: Stateless REST API built with Express 5 and Mongoose 9 (requiring Node.js >= 20.19.0). Handles authentication, RBAC, backend validation, atomic database updates, real-time analytics aggregations, and Cloudinary uploads.
- **Database**: MongoDB Atlas stores `users` and `complaints` collections (referenced via `MONGODB_URI`).
- **Object Storage**: Cloudinary stores validated complaint photographs under the `civicfix/complaints` folder.

## 2. Environment Initialization & CORS

- Because the backend uses ES Modules (`"type": "module"`), static `import` statements are hoisted before module bodies execute.
- `server/src/config/env.js` loads `.env` immediately on import and is imported **first** in `server/src/server.js`, `server/src/app.js`, and `server/src/services/seedAdmin.js` so `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, Cloudinary keys, and `ADMIN_*` variables are always populated before any module reads `process.env`.
- CORS dynamically evaluates `process.env.CLIENT_URL` on each request, supports comma-separated origins, enables `credentials: true`, and rejects unauthorized origins with `403 Forbidden`.

## 3. Authentication & Security Architecture

### HTTP-Only Cookie JWT Sessions
1. On `/api/auth/register` or `/api/auth/login`, the server signs a JWT containing `{ sub: user._id, role: user.role }` and sets it in an `HttpOnly` cookie named `civicfix_token`.
2. Cookie security flags adapt to deployment: `sameSite` defaults to `'lax'` in development and `'none'` (with `secure: true`) in production, and can be explicitly overridden via `COOKIE_SAME_SITE` (`strict` | `lax` | `none`).
3. `AuthContext` calls `GET /api/auth/me` on boot to hydrate the session cleanly.

### Privilege Escalation Prevention & Safe Admin Provisioning
- Public registration (`POST /api/auth/register`) strictly forces `role: 'citizen'` and ignores any `role` field sent in the payload.
- Administrators are provisioned exclusively through the CLI seed script (`npm run seed:admin`) reading `ADMIN_*` environment variables.
- `seedAdmin.js` refuses to promote an existing citizen account if `ADMIN_EMAIL` matches a citizen, enforces password complexity, never logs credentials, and is idempotent on repeated runs.
- Every route under `/api/admin/*` runs `protect` followed by `authorizeRoles('admin')`, returning `403 Forbidden` to citizens.

### Input Hardening, Rate Limiting & Privacy
- Global `/api` rate limiting (250 req / 15 min per IP) plus stricter `/api/auth/register` and `/api/auth/login` rate limiting (30 req / 15 min).
- Query parameters (`search`, `category`, `status`, `area`, `department`, `sort`) are strictly type-checked (`typeof === 'string'`) to prevent MongoDB query-operator object injection.
- `User.password` is marked `select: false` and stripped in `toJSON` / `toObject` transforms.
- Public complaint endpoints never expose reporter email addresses or raw `upvotes` user ID arrays.

## 4. Core Business Logic

### Atomic Upvote Deduplication
To prevent duplicate upvotes even under concurrent requests, `POST /api/complaints/:id/upvote` executes an atomic MongoDB `findOneAndUpdate`:

```js
Complaint.findOneAndUpdate(
  { _id: complaintId, upvotes: { $ne: userId } },
  { $addToSet: { upvotes: userId }, $inc: { upvoteCount: 1 } },
  { returnDocument: 'after' }
);
```

### Status Transition State Machine
All status changes are validated on the backend against `VALID_STATUS_TRANSITIONS`:

| Current Status | Allowed Next Statuses |
| --- | --- |
| `Submitted` | `Under Review`, `Assigned`, `Rejected` |
| `Under Review` | `Assigned`, `In Progress`, `Rejected` |
| `Assigned` | `In Progress`, `Resolved`, `Rejected` |
| `In Progress` | `Resolved`, `Rejected` |
| `Resolved` | *(Terminal — no further transitions)* |
| `Rejected` | *(Terminal — no further transitions)* |

### Secure Image Upload Pipeline (Multer 2.5 + Cloudinary)
1. Upgraded to **Multer `^2.5.0`** (patched against 1.x/2.0.x/2.1.x DoS advisories) with `multer.memoryStorage()` and strict multipart limits (`fileSize: 5 MB`, `files: 1`, `fields: 15`, `parts: 20`, `fieldSize: 100 KB`).
2. `fileFilter` restricts uploads to `image/jpeg`, `image/png`, and `image/webp`.
3. `hasValidImageSignature(buffer)` verifies binary magic bytes (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WebP `RIFF...WEBP`) to reject spoofed uploads before streaming to Cloudinary.
