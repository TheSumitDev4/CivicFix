# Code0 Usage Log

Record genuine development, debugging, testing, and review activities performed on CivicFix below.

## Activity 1: Architecture and Security Review (Read-only)

- **Date:** 2026-12-21
- **Tool:** Static CodeZero repository and security review
- **Work:** Reviewed the MERN application architecture and security controls across backend separation of concerns, authentication and authorization, JWT cookies and sessions, MongoDB validation, API errors, frontend/backend integration, and test coverage. Reviewed server middleware, routes, JWT utilities, models, controllers, and tests.
- **Outcome:** No confirmed exploitable vulnerability was identified; findings were none. Deployment-specific CORS, TLS/proxy, cookie, and secret configuration remained runtime verification items. No files were modified and no tests were executed.

## Activity 2: Security Regression Test Coverage

- **Date:** 2026-12-21
- **Command:** `npm --prefix server test -- src/tests/auth.test.js src/tests/security.test.js src/tests/admin.test.js`
- **Files:** `server/src/tests/auth.test.js`, `server/src/tests/security.test.js`, and `server/src/tests/admin.test.js`
- **Work:** Added focused tests covering JWT cookie attributes, cross-origin state-changing request rejection, CORS restrictions, malformed auth cookies, and unauthenticated/citizen admin authorization.
- **Verified result:** 3 test files passed and 21 tests passed (21/21).

## Activity 3: Frontend Accessibility and UI Improvements

- **Date:** 2026-12-21
- **Commit reviewed:** `ec9d94e`
- **Commands:**
  - `npm --prefix server test -- src/tests/auth.test.js src/tests/security.test.js src/tests/admin.test.js`
  - `npm --prefix client run build`
- **Files reviewed:** `client/src/components/admin/ManageComplaintModal.jsx`, `client/src/components/complaints/ComplaintForm.jsx`, `client/src/layouts/AdminLayout.jsx`, and `client/src/layouts/MainLayout.jsx`
- **Improvements:**
  - `ManageComplaintModal.jsx` adds an ARIA dialog relationship and title, close-button focus on open, Escape-to-close, Tab focus trapping, and focus restoration. Department, status, rejection, and progress fields are associated with explicit labels and IDs.
  - `ComplaintForm.jsx` adds assertive live error feedback, field error relationships, fieldset/legend category radio semantics, keyboard-focus styling for category options, a polite character-count live region, and darker helper text.
  - `AdminLayout.jsx` and `MainLayout.jsx` add `aria-expanded`/`aria-controls` navigation state and a named mobile navigation region.
- **Verified backend result:** 3 test files passed and 21 tests passed (21/21).
- **Verified frontend production build:** Vite built successfully after transforming 2,122 modules in 14.29 seconds. A 885.91 kB JavaScript chunk remained and triggered Vite's 500 kB chunk-size warning.
