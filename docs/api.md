# CivicFix REST API Documentation

Base URL (local development): `http://localhost:5000/api`

All authenticated requests use the `civicfix_token` HTTP-only cookie set by `/api/auth/login` or `/api/auth/register` (Bearer token header is also supported for API testing).

---

## Health Check

### `GET /api/health`
Returns API liveness status.

- **Access**: Public
- **Response (`200`)**:
```json
{
  "success": true,
  "service": "CivicFix API",
  "status": "healthy",
  "timestamp": "2026-01-15T10:00:00.000Z"
}
```

---

## Authentication (`/api/auth`)

### `POST /api/auth/register`
Registers a new citizen account and sets the HTTP-only auth cookie. Any `role` field in the request body is ignored; public registration always creates a `citizen`.

- **Access**: Public (rate-limited)
- **Body**:
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword123!"
}
```
- **Responses**: `201 Created`, `400 Bad Request` (validation errors), `409 Conflict` (duplicate email).

### `POST /api/auth/login`
Authenticates a citizen or administrator and sets the HTTP-only auth cookie.

- **Access**: Public (rate-limited)
- **Body**:
```json
{
  "email": "aarav@example.com",
  "password": "StrongPassword123!"
}
```
- **Responses**: `200 OK`, `400 Bad Request`, `401 Unauthorized`.

### `POST /api/auth/logout`
Clears the `civicfix_token` HTTP-only cookie.

- **Access**: Public
- **Response (`200`)**: `{ "success": true, "message": "Signed out successfully." }`

### `GET /api/auth/me`
Returns the currently authenticated user profile (without password hash).

- **Access**: Authenticated (`citizen` or `admin`)
- **Response (`200`)**:
```json
{
  "success": true,
  "user": {
    "id": "65f...",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "role": "citizen",
    "createdAt": "2026-01-15T10:00:00.000Z"
  }
}
```

---

## Complaints (`/api/complaints`)

### `GET /api/complaints/stats/public`
Returns live public community metrics aggregated from MongoDB.

- **Access**: Public
- **Response (`200`)**: `{ "success": true, "stats": { "total", "resolved", "inProgress", "open", "rejected", "resolutionRate", "byCategory": [...] } }`

### `GET /api/complaints`
Lists public complaints with search, filters, sorting, and pagination. Never exposes private reporter email addresses.

- **Access**: Public (optional auth enriches `hasUpvoted` and `isOwner`)
- **Query Parameters**:
  - `search` — Matches title, description, area, or address
  - `category` — `Roads` | `Garbage` | `Water Supply` | `Streetlights` | `Drainage`
  - `status` — `Submitted` | `Under Review` | `Assigned` | `In Progress` | `Resolved` | `Rejected`
  - `area` — Case-insensitive area filter
  - `sort` — `newest` (default) | `oldest` | `upvotes`
  - `page` (default `1`), `limit` (default `12`, max `50`)
- **Response (`200`)**: `{ "success": true, "complaints": [...], "pagination": { "page", "limit", "total", "totalPages" } }`

### `GET /api/complaints/my`
Lists complaints submitted by the authenticated user along with personal status summary counts.

- **Access**: Authenticated
- **Query Parameters**: `status`, `category`, `search`, `page`, `limit`
- **Response (`200`)**: `{ "success": true, "complaints": [...], "summary": { "total", "submitted", "inProgress", "resolved", "rejected" }, "pagination": {...} }`

### `GET /api/complaints/:id`
Returns full details and complete `statusHistory` for a single complaint.

- **Access**: Public (optional auth)
- **Responses**: `200 OK`, `400 Bad Request` (invalid ObjectId), `404 Not Found`.

### `POST /api/complaints`
Creates a new civic complaint with optional photo upload (`multipart/form-data` or `application/json`).

- **Access**: Authenticated
- **Fields**:
  - `title` (required, 5–140 chars)
  - `description` (required, 15–2000 chars)
  - `category` (required, valid enum)
  - `area` (required, 2–120 chars)
  - `address` (required, 5–300 chars)
  - `image` (optional file, JPEG/PNG/WebP, max 5 MB)
- **Responses**: `201 Created`, `400 Bad Request`, `401 Unauthorized`, `503 Service Unavailable` (if photo attached without Cloudinary configured).

### `PUT /api/complaints/:id`
Updates an existing complaint. Restricted to the original reporter while status is `Submitted`.

- **Access**: Authenticated (Owner only)
- **Responses**: `200 OK`, `400 Bad Request`, `403 Forbidden`, `404 Not Found`.

### `DELETE /api/complaints/:id`
Deletes a complaint (and cleans up its Cloudinary image). Restricted to the original reporter while status is `Submitted`.

- **Access**: Authenticated (Owner only)
- **Responses**: `200 OK`, `400 Bad Request`, `403 Forbidden`, `404 Not Found`.

### `POST /api/complaints/:id/upvote`
Atomically adds the authenticated user's upvote. Prevents duplicate upvotes even under concurrent requests.

- **Access**: Authenticated
- **Responses**: `200 OK` (`{ "success": true, "upvoteCount": 1, "hasUpvoted": true }`), `404 Not Found`, `409 Conflict` (already upvoted).

### `DELETE /api/complaints/:id/upvote`
Atomically removes the authenticated user's upvote.

- **Access**: Authenticated
- **Responses**: `200 OK` (`{ "success": true, "upvoteCount": 0, "hasUpvoted": false }`), `400 Bad Request` (not previously upvoted), `404 Not Found`.

---

## Administrator (`/api/admin`)

All endpoints require authentication **and** `role === 'admin'`. Citizens receive `403 Forbidden`.

### `GET /api/admin/stats`
Returns live MongoDB aggregation analytics: `overview`, `byCategory`, `byStatus`, `byDepartment`, `monthlyTrend` (last 6 months), and `recentComplaints`.

- **Access**: Admin only

### `GET /api/admin/complaints`
Lists all complaints with reporter contact details (`reporterName`, `reporterEmail`) and `allowedNextStatuses` for workflow UI.

- **Access**: Admin only
- **Query Parameters**: `search`, `category`, `status`, `department`, `area`, `sort`, `page`, `limit`

### `PATCH /api/admin/complaints/:id/assign`
Assigns a municipal department. Automatically moves `Submitted` or `Under Review` complaints to `Assigned` and appends to `statusHistory`.

- **Access**: Admin only
- **Body**:
```json
{
  "department": "Stormwater & Drainage",
  "note": "Dispatched ward inspection team."
}
```
- **Responses**: `200 OK`, `400 Bad Request` (terminal state or invalid department), `403 Forbidden`, `404 Not Found`.

### `PATCH /api/admin/complaints/:id/status`
Transitions a complaint to a valid next status and appends to `statusHistory`.

- **Access**: Admin only
- **Body**:
```json
{
  "status": "Resolved",
  "department": "Public Works & Roads",
  "resolutionNotes": "Pothole resurfaced with hot-mix asphalt.",
  "note": "Verified on site."
}
```
When `status` is `"Rejected"`, `rejectionReason` (minimum 10 characters) is **mandatory**.
- **Responses**: `200 OK`, `400 Bad Request` (invalid transition or missing rejection reason), `403 Forbidden`, `404 Not Found`.

---

## Standard Error Format

```json
{
  "success": false,
  "message": "Human-readable explanation of the error",
  "errors": [
    { "field": "title", "message": "Title must be between 5 and 140 characters." }
  ]
}
```
