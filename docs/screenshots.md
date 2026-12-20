# CivicFix Screenshot Capture Instructions

Because the application is delivered as a source archive without pre-seeded fake screenshots, capture authentic screenshots after running CivicFix locally against your MongoDB Atlas and Cloudinary accounts.

## Recommended Capture Setup

- **Desktop Viewport**: `1440 x 900` (100% zoom)
- **Mobile Viewport**: `390 x 844` (Chrome DevTools device toolbar)
- **Output Folder**: Save PNGs into `docs/screenshots/`

## Recommended Screenshots

| Filename | Route | What to Show |
| --- | --- | --- |
| `01-home-hero.png` | `/` | Forest-green hero banner, live public KPI bar, and category cards |
| `02-public-complaints.png` | `/complaints` | Search/filter bar and responsive grid of complaint cards with upvote buttons |
| `03-report-issue-form.png` | `/report` | Complaint submission form with category pills and photo preview |
| `04-complaint-detail-timeline.png` | `/complaints/:id` | Photo evidence, metadata card, resolution notes, and vertical Status History timeline |
| `05-my-complaints.png` | `/my-complaints` | Citizen personal tracker with summary cards and status filter pills |
| `06-admin-dashboard.png` | `/admin` | Live KPI cards and Recharts analytics (Category Bar, Status Donut, 6-Month Trend) |
| `07-admin-manage-modal.png` | `/admin/complaints` | Complaint queue with the Manage Modal open showing department assignment and valid next statuses |
| `08-mobile-responsive.png` | `/complaints` (390px) | Mobile navigation drawer and stacked complaint cards |
