# Admission Analytics & Custom Dashboard Builder

A scalable MERN stack (MongoDB, Express.js, React.js, Node.js) analytics platform and no-code custom dashboard builder for an admissions business.

## Features

- **Role-Based Access Control (RBAC)**: Strict server-side enforcement for `admin`, `manager`, and `counsellor` roles using HTTP-only JWT cookies and CSRF double-submit protection.
- **Business Time & Revenue Engine**: `Asia/Kolkata` timezone, 7:00 PM daily enquiry cutoff, 25th-of-month business month close, and transaction-level net revenue (payments minus refunds in the month issued, excluding cancelled and pending invoices).
- **No-Code Chart Builder & Drag-and-Drop Dashboards**: Create Bar, Line, Pie, and KPI charts with live previews, save to personal or team-shared dashboards, and rearrange layouts via `react-grid-layout`.
- **3-Level Interactive Drill-Down**: Click any chart segment to break down by a secondary dimension and drill into paginated underlying `Leads` or `Invoices` with guaranteed chart-to-record total parity.
- **Synthetic Data Generator**: Deterministic seed scripts generating 20 users, 3 teams, historical team memberships, 62,000 canonical leads, 100,000+ enquiry events, and ~20,000 invoices with partial/full refunds.

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router DOM, Axios, Zustand, TanStack Query, Recharts, React Grid Layout, Lucide React
- **Backend**: Node.js, Express.js (CommonJS MVC), MongoDB, Mongoose, JWT, bcryptjs, Zod, Helmet, Express Rate Limit, Luxon
- **Testing**: Vitest, Supertest, Node Test Runner

## Installation (Local)

```bash
# 1. Install backend dependencies
cd server && npm install

# 2. Install frontend dependencies
cd ../client && npm install
```

## Environment Configuration

Copy the example env files (already pre-configured for local development):
- `server/.env` (from `server/.env.example`):
  - `PORT=5000`
  - `NODE_ENV=development`
  - `MONGODB_URI=mongodb://localhost:27017/admission_analytics`
  - `CLIENT_URL=http://localhost:5173`
  - `TIMEZONE=Asia/Kolkata`
  - `JWT_SECRET=...`
  - `COOKIE_NAME=access_token`
  - `COOKIE_SAME_SITE=lax`
- `client/.env` (from `client/.env.example`):
  - `VITE_API_URL=http://localhost:5000/api`

## Seeding Synthetic Data

Ensure MongoDB is running, then run from `server/`:

```bash
# Seed only if database is empty
npm run seed

# Wipe and deterministically re-seed all collections
npm run seed:reset
```

### Demo Credentials

All seeded users share the password `Password123!`:

| Role | Email | Scope |
| :--- | :--- | :--- |
| **Admin** | `admin@admissions.local` | All teams, users, dashboards, and records |
| **Manager** | `manager1@admissions.local` | North Admissions team records & team-shared dashboards |
| **Counsellor** | `counsellor1@admissions.local` | Own assigned leads, invoices, and private dashboards |

## Running the Application

### Option A: Single-Command Docker Compose

```bash
docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000/api/health`
- MongoDB: `localhost:27017`

To seed the Docker MongoDB container:
```bash
docker exec -it admission_analytics_server npm run seed
```

### Option B: Local Development

```bash
# Terminal 1 — Backend
cd server && npm run dev

# Terminal 2 — Frontend
cd client && npm run dev
```

## Running Tests

```bash
cd server && npm test
```

## API Overview

| Group | Endpoints | Notes |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Service status & environment |
| **Auth** | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | HTTP-only JWT cookie + CSRF token + rate limiting |
| **Users & Teams** | `GET /api/users`, `GET /api/teams` | Role-scoped active users & teams |
| **Leads** | `GET /api/leads`, `GET /api/leads/:id` | Paginated, filtered, RBAC-scoped canonical leads + enquiry history |
| **Invoices** | `GET /api/invoices`, `GET /api/invoices/:id` | Paginated, filtered, RBAC-scoped invoices + transaction ledger |
| **Analytics** | `POST /api/analytics/query`, `POST /api/analytics/drilldown` | Allowlisted server-side aggregations & 3-level drill-down |
| **Dashboards** | `GET/POST /api/dashboards`, `GET/PATCH/DELETE /api/dashboards/:id` | Ownership, private/team sharing, and layout persistence |
