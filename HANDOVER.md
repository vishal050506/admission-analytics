# Customer Handover — Admission Analytics & Custom Dashboard Builder

## What Was Delivered
1. **Role-Scoped Analytics Dashboard**: Live KPIs (Total Leads, Total Revenue, Admitted Leads, Conversion Rate) and 5 interactive Recharts visualizations with date-range and role-aware owner filters.
2. **No-Code Custom Chart Builder & Dashboards**: Self-service chart builder supporting Bar, Line, Pie, and KPI widgets over Leads and Invoices, drag-and-drop grid arrangement (`react-grid-layout`), and persistent personal/team-shared dashboards.
3. **3-Level Drill-Down**: Click any chart bar or slice to break down by a secondary dimension and inspect paginated underlying Lead or Invoice records with guaranteed total parity.
4. **Business Calendar & Revenue Accuracy**: Enforces `Asia/Kolkata` 7:00 PM daily cutoff, 25th-of-month business month close, and net revenue (payments minus partial/full refunds in the refund's business month, excluding cancelled/pending invoices).
5. **Enterprise Security**: HTTP-only cookie JWT authentication, CSRF protection, rate-limited login, Zod request validation, and server-side RBAC (`admin`, `manager`, `counsellor`) enforced on every query and drill-down.

## Quick Start (Docker)
```bash
docker compose up --build
docker exec -it admission_analytics_server npm run seed
```
Open `http://localhost:5173` and sign in with:
- **Admin**: `admin@admissions.local` / `Password123!`
- **Manager**: `manager1@admissions.local` / `Password123!`
- **Counsellor**: `counsellor1@admissions.local` / `Password123!`

## Operational Notes
- **Production Secrets**: Set a strong `JWT_SECRET` environment variable and run behind HTTPS so `secure: true` cookies are enabled (`NODE_ENV=production`).
- **Verification**: Run `cd server && npm test` (Vitest + Supertest) and `cd client && npm run build` before deploying changes.
