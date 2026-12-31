# Architecture & Engineering Decisions

## 1. Architecture
- **Monorepo Separation**: Separate `client/` (React + Vite) and `server/` (Express CommonJS MVC) allow independent scaling, builds, and containerization.
- **Config-Driven Data Source Registry (`dataSources.js`)**: Data sources, metrics, dimensions, and RBAC rules are declared in `server/config/dataSources.js`, driving Zod validation, `GET /api/v1/analytics/sources`, and generic aggregation/drill-down pipelines without duplicating route/controller code.
- **API Contract**: All endpoints are mounted under `/api/v1` (`auth`, `analytics`, `dashboards`, `leads`, `invoices`, `users`, `teams`) returning standardized `ApiResponse` JSON envelopes (`{ statusCode, data, message, success }`).

## 2. Database Design
- **Canonical Leads + Event Trail**: Repeated enquiries for the same `normalizedPhone` update one `Lead` document (`ownerId`, `lastEnquiryAt`) while appending immutable `EnquiryEvent` documents. This avoids duplicate student records while preserving 100k+ historical touchpoints.
- **Team Transfer History (`TeamMembership` + `boardTeamId`)**: `Lead` separates `currentTeamId` (owner's current team) from `boardTeamId` (board attribution). When a counsellor transfers teams, open leads (`new`, `open`) move to the new team's board while closed leads (`admitted`, `lost`) remain on the historical team's board.
- **Transaction-Level Revenue (`InvoiceTransaction`)**: Partial and full refunds are recorded as separate `refund` transactions with their own `occurredAt` timestamps, enabling exact net revenue attribution per business month.

## 3. Security
- **HTTP-Only JWT + DB Re-hydration**: Tokens are stored in `httpOnly` cookies and carry only `{ sub }`. Every authenticated request re-fetches the user from MongoDB so deactivated accounts or role/team changes take effect immediately.
- **CSRF Double-Submit Protection**: State-changing endpoints (`POST`, `PATCH`, `DELETE`) verify `Origin` (when present) and compare the `csrf_token` cookie against the `X-CSRF-Token` header in constant time (`crypto.timingSafeEqual`).
- **Zero Client-Side Queries**: The frontend never sends MongoDB pipelines or arbitrary field paths. All analytics and drill-downs pass through strict Zod allowlists (`analytics.validator.js`).

## 4. Aggregation Strategy & Scalability
- **Index-First `$match`**: Every pipeline places RBAC scope + date/category filters at stage 0 so MongoDB uses compound indexes (`{ ownerId: 1, status: 1, lastEnquiryAt: -1 }`, `{ boardTeamId: 1, status: 1, lastEnquiryAt: -1 }`, `{ type: 1, occurredAt: -1 }`) before any `$group` or `$lookup`.
- **Post-Group `$lookup` & Bounded Results**: Counsellor names are joined only after `$group` + `$limit: 50`, keeping memory usage constant even over 100k+ events.
- **RBAC-Scoped TTL Query Cache (`queryCache.js`)**: Repeated `/analytics/query` and `/analytics/drilldown` calls are cached in memory (30s TTL, max 500 entries, `X-Cache: HIT | MISS`, bypassable via `?nocache=1`). Cache keys include `user.role`, `user._id`, and `user.currentTeamId` so cached results never cross permission boundaries.
- **Business Calendar in MongoDB**: `businessDate.js` implements the 7:00 PM `Asia/Kolkata` cutoff (`$dateAdd` +5h) and 25th-of-month close (`$dateToParts` + `$cond`) directly in aggregation expressions so time-series charts and drill-downs stay 100% consistent.

## 5. Trade-offs & Features Not Implemented
- **Offset Pagination vs. Cursor Pagination**: Offset pagination (`page` + `limit`) was chosen for Leads, Invoices, and Drill-downs so the UI can display exact `total` counts matching chart values and support multi-column sorting. For an infinite-scroll export over 100k+ raw `EnquiryEvent`s, cursor pagination would be preferable.
- **In-Memory TTL Cache vs. Redis**: An in-memory TTL cache keeps single-instance Docker deployment simple with zero extra infrastructure. At multi-instance scale (5M+ leads behind a load balancer), swapping `queryCache.js` for Redis + pre-aggregated daily/monthly rollup collections is a drop-in upgrade.
- **In-Memory Stubbed Test Harness**: Automated Vitest/Supertest suites stub Mongoose model methods so CI/local verification runs in `< 1s` without requiring a live MongoDB daemon. Full integration against MongoDB can be run with `npm run seed` + `npm run seed:dashboards` + `docker compose up --build`.
- **What Was Cut / Deferred**: Email-based password reset / SMTP flows, scheduled PDF/email report digests, custom calculated formula columns in the UI, and pre-aggregated rollup worker jobs (not needed at 100k enquiries, planned for 5M+ scale).
