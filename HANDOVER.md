# Customer Handover — Admission Analytics & Custom Dashboard Builder

## What This Product Does
1. **Executive & Role-Scoped Dashboards**: Live KPIs (Total Leads, Net Revenue in Cr, Admitted Leads, Conversion Rate) and interactive charts with date-range, counsellor, and 30-second live auto-refresh controls.
2. **No-Code Chart Builder & Shared Dashboards**: Managers and Admins can build Bar, Line, Pie, and KPI charts in plain English, set custom drill-down paths, arrange widgets on a drag-and-drop grid, and share dashboards privately or with their team.
3. **Multi-Level Drill-Down**: Click any chart bar or slice to break down further and inspect the exact deduplicated Lead or Invoice records behind the number—always filtered by your role (`Admin` sees all, `Manager` sees their team, `Counsellor` sees only their own rows).
4. **Leads, Invoices & Filtered CSV Export**: Dedicated **Leads** (`/leads`) and **Invoices** (`/invoices`) directories with URL-synced filters, live Net Revenue / Total Refunded KPIs, transaction history modals, and filtered CSV export.
5. **Your Business Calendar & Revenue Rules**: All dates use India time (`Asia/Kolkata`) with the **7:00 PM daily cutoff** (post-7 PM enquiries count toward tomorrow) and **25th-of-month close** (26th–25th). Net revenue deducts refunds in the business month they go out and ignores cancelled/pending invoices.
6. **User & Team Management**: Admins can create users, change roles, deactivate accounts, and transfer counsellors between teams (moving open leads to the new team while keeping admitted/lost history on the old team's board).

## Live Links
- **Web App (Vercel):** https://admission-analytics-bi.vercel.app
- **Backend API (Railway):** https://admission-analytics-production.up.railway.app/api/v1

## Quick Start (Docker)
```bash
docker compose up --build -d
docker compose exec server npm run seed
docker compose exec server npm run seed:dashboards
```
Open `http://localhost:5173` and sign in with:
- **Admin**: `admin@admissions.local` / `Password123!`
- **Manager**: `manager1@admissions.local` / `Password123!`
- **Counsellor**: `counsellor1@admissions.local` / `Password123!`

## Current Limits
- **CSV Export Cap**: Filtered CSV exports are capped at 5,000 rows per download to keep browser and API response times fast.
- **Single-Instance Cache**: Analytics results are cached in server memory for 30 seconds (`queryCache.js`); if you scale to multiple API servers, switch to Redis.
- **New Data Sources**: Adding a new collection beyond Leads and Invoices requires adding one entry to `server/config/dataSources.js` (no UI or controller code needed, though a server restart is required).

## What to Build Next
1. **Pre-Aggregated Rollup Collections + Redis**: For 5M+ leads, run nightly/hourly rollup jobs and move the TTL cache to Redis.
2. **Scheduled Report Digests**: Email/Slack summaries of key dashboards on the 25th month-close.
3. **Password Reset & SSO**: Add SMTP-based password reset or Google Workspace SSO for counsellors.
