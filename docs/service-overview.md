# express-ts-test-server: service reference

A small demo commerce backend written in TypeScript on Express. It exposes
order, catalog, cart, inventory, reporting, analytics, download, partner and
notification endpoints, all backed by in-memory demo data. It runs on Google
Cloud Run.

## At a glance

| | |
| --- | --- |
| Language / runtime | TypeScript 5.9, compiled to CommonJS (ES2020), on Node.js 22 |
| Framework | Express 5.3 |
| Dependencies | `express`, `dotenv` (dev: `typescript`, `ts-node`, `nodemon`, `@types/*`) |
| Hosting | Google Cloud Run, service `express-ts-test-server`, region `asia-south1`, project `developer-512406` |
| Public URL | `https://express-ts-test-server-34an3f2r5a-el.a.run.app` (unauthenticated) |
| Instance resources | Cloud Run defaults: `deploy.yml` sets no resource flags (default 512 MiB memory, 1 vCPU) |
| Source of truth | GitHub `imramkrishna/express-ts-test-server`, branch `main` |
| Deploys | Every push to `main` (GitHub Actions, then Cloud Run source deploy) |
| Persistence | None. All state is in process memory and resets when an instance restarts |

## Architecture

```
src/
├── server.ts            # loads .env (dotenv), starts the HTTP listener on PORT
├── index.ts             # creates the Express app, JSON body parser, registers routers
├── routes/              # one Express Router per feature area (auto-registered)
│   ├── root.ts          # /, /test, /health, /version
│   ├── inventory.ts     # /inventory/:sku, /webhooks/inventory
│   ├── reports.ts       # /reports/exports, /reports/exports/:id
│   ├── orders.ts        # /orders/:id
│   ├── shipping.ts      # /shipping/quote
│   ├── cart.ts          # /cart/estimate
│   ├── events.ts        # /analytics/events
│   ├── items.ts         # /items
│   ├── downloads.ts     # /downloads/:fileId/link, /downloads/:fileId
│   ├── partners.ts      # /partners/:partnerId/status
│   ├── help.ts          # /help/search
│   ├── jobs.ts          # /jobs/reconcile
│   ├── notifications.ts # /notifications/broadcast
│   └── delivery.ts      # /delivery/stats
├── services/
│   └── inventory.ts     # stock levels and stock adjustments
└── lib/
    ├── fetchWithRetry.ts # fetch with per-attempt timeout, retries and backoff
    ├── partnerApi.ts     # partner API endpoint and client settings
    └── log.ts            # structured (JSON) logger
```

- **Router registration:** `src/index.ts` reads the `routes/` directory at startup
  and mounts the default-exported `Router` of every `.js`/`.ts` file, in
  alphabetical order. To add a feature area, add a file to `src/routes/`.
- **Body parsing:** `express.json()` applies to every route.
  `/analytics/events` also accepts `application/x-ndjson` as text.
- **Error handling:** errors thrown in a handler, or rejected promises returned
  from one, go to Express 5's default error handler. It logs the stack to stderr
  and responds with a 500. Some routes catch their own errors and respond
  directly, as listed below.

## Endpoints

All responses are JSON unless noted.

### Platform

| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | `{"message":"Hello World!"}` |
| GET | `/health` | `{"status":"ok","timestamp":"<ISO>"}`. Use this for uptime checks |
| GET | `/version` | Package name, package version, Node.js version and dependency ranges |
| GET | `/test` | Diagnostic route: logs a sample error and returns the text `error` |

### Inventory

| Method | Path | Description |
| --- | --- | --- |
| GET | `/inventory/:sku` | Current stock `{sku, onHand, updatedAt}`; 404 for an unknown SKU |
| POST | `/webhooks/inventory` | Stock change pushed by the warehouse system. Body: `{"sku":"SKU-1001","delta":-2}`. Replies `202 {"accepted":true}` at once, then applies the adjustment in the background. A malformed body gets a 400 |

Demo SKUs: `SKU-1001` (40), `SKU-1002` (12), `SKU-1003` (0), `SKU-1004` (125).

### Reports

| Method | Path | Description |
| --- | --- | --- |
| POST | `/reports/exports` | Generates a sales CSV. Body `{"days": 1-90}`, default 30. Returns `201 {id, days, rows, sizeBytes, downloadUrl}`. 30 days is 240,000 rows, about 30 MB |
| GET | `/reports/exports/:id` | Downloads a generated export as `text/csv`; 404 if the id is unknown |

CSV columns: `order_date, order_id, customer_email, sku, product_name, quantity,
unit_price, currency, region, channel` (synthetic data).

### Orders

| Method | Path | Description |
| --- | --- | --- |
| GET | `/orders/:id` | Order summary `{id, customerId, status, placedAt, itemCount, total, shipTo}` |

Demo orders: `ord_1001` (shipped), `ord_1002` (paid), `ord_1003` (delivered).

### Catalog

| Method | Path | Description |
| --- | --- | --- |
| GET | `/items?page=&pageSize=` | Paginated catalog of 45 items. `page` is 1-based (default 1); `pageSize` defaults to 10, max 50. Returns `{page, pageSize, totalPages, totalItems, items[]}`. Non-integer values get a 400 |

### Cart and shipping

| Method | Path | Description |
| --- | --- | --- |
| GET | `/cart/estimate?items=SKU-1001:2,SKU-1004:1` | Subtotal, shipping and total in USD. Quantity defaults to 1; unknown SKUs and invalid quantities are skipped. Shipping is free from $75, otherwise $6.99 flat |
| GET | `/shipping/quote?zip=&weightKg=` | Ground shipping estimate. `zip` must be 5–6 digits and `weightKg` positive (otherwise 400). Checks the carrier rates API before quoting: $4.50 plus $1.75 per started kg, 4 days |

### Analytics

| Method | Path | Description |
| --- | --- | --- |
| POST | `/analytics/events` | Event batch as newline-delimited JSON (`Content-Type: application/x-ndjson`, max 256 kb). One event per line; each needs a string `name`, with optional `userId`, `ts` and `props`. Returns `202 {"accepted": n}`. An invalid line rejects the whole batch with a 400. Other content types get a 415 |

The 500 most recent events are kept in memory.

### Downloads

| Method | Path | Description |
| --- | --- | --- |
| GET | `/downloads/:fileId/link` | Issues a signed URL valid for 15 minutes: `{file, sizeBytes, url, expiresAt}`. HMAC-SHA256 over `fileId:expires`, keyed by `DOWNLOAD_SIGNING_KEY` |
| GET | `/downloads/:fileId?expires=&signature=` | Checks a signed link. 200 if valid, 403 for a bad signature, 404 if expired or unknown |

Demo files: `invoice-2026-11`, `catalog-q4`, `price-list`.

### Partners

| Method | Path | Description |
| --- | --- | --- |
| GET | `/partners/:partnerId/status` | Checks a partner's API through `fetchWithRetry`. Returns `{partner, name, status:"reachable", latencyMs}`, or `502 {status:"unreachable"}` when every attempt fails. 404 for an unknown partner |

Partners: `acme` (Acme Logistics), `globex` (Globex Wholesale), `initech` (Initech Supplies).

### Help center and jobs

| Method | Path | Description |
| --- | --- | --- |
| GET | `/help/search?q=` | Case-insensitive search over help article titles and tags. 400 if `q` is empty |
| POST | `/jobs/reconcile` | Compares 25 local account balances with the ledger service. Returns `{status:"complete", checked, mismatched, attempts}`, or `202 {status:"deferred"}` when the ledger is unreachable |

### Notifications

| Method | Path | Description |
| --- | --- | --- |
| POST | `/notifications/broadcast` | Body `{"subject":"..."}`. Validates each of the 20 demo subscribers' email addresses and queues an email for every valid one. Returns `{queued, failed, total}`. 400 without a subject |

### Delivery

| Method | Path | Description |
| --- | --- | --- |
| GET | `/delivery/stats` | Delivery-time statistics over the 15 most recent deliveries: `{deliveries, fastestHours, slowestHours, medianHours, p90Hours, averageHours}` |

## Outbound dependencies

| Used by | Upstream | Client |
| --- | --- | --- |
| `/shipping/quote` | Carrier rates API: `https://httpbin.org/delay/1` | `fetch` with an abort timeout |
| `/partners/:id/status` | Partner status API: `https://httpbin.org/delay/2` | `fetchWithRetry` with settings from `src/lib/partnerApi.ts` |
| `/jobs/reconcile` | Ledger service: `https://httpbin.org/delay/1` | `fetch`; two attempts with increasing timeouts |

`fetchWithRetry` retries network errors, timeouts and 5xx responses with
exponential backoff. It returns 4xx responses to the caller unchanged.

## Configuration

| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | no | Listen port. Cloud Run sets it; the local default is `3000` |
| `DOWNLOAD_SIGNING_KEY` | yes, for download links | Secret used to sign and verify download URLs |

For local development, copy `.env.example` to `.env`. The `.env` file is never committed.

## Logging

All logs go to stdout and stderr and are collected by Cloud Logging under the
`cloud_run_revision` resource for this service.

- **Plain text** (`console.log` / `console.error`) is used by most routes. Cloud
  Run stores these lines as `textPayload` with no severity. A multi-line stack
  trace arrives as one line per log entry; the `at ...` lines are indented.
- **Structured JSON** (one object per line, with a `severity` field and a
  `message`) is used by `/analytics/events` (parse failures at `ERROR`), and by
  `/help/search` and `/jobs/reconcile` (`INFO` / `WARNING`, via `src/lib/log.ts`).
- **Request logs:** Cloud Run writes one entry per HTTP request with method, URL,
  status and latency. This includes requests whose handlers log nothing.
- **Platform events:** Cloud Run writes container lifecycle messages, such as
  instance start, container exit, and memory-limit terminations.

## Build, run and deploy

| Task | Command |
| --- | --- |
| Install | `npm ci` |
| Build | `npm run build` (runs `tsc` and writes to `dist/`) |
| Run compiled | `npm start` (`node dist/server.js`) |
| Dev | `npm run dev` (ts-node), or `npm run dev:watch` (nodemon; restarts on changes in `src/`) |

CI/CD (`.github/workflows/`):

1. `deploy.yml` runs on every push to `main`, and on manual dispatch.
2. It first calls `test.yml`, which checks out the code, sets up Node 22, and runs
   `npm ci` and `npm run build`.
3. Then it authenticates to Google Cloud with Workload Identity Federation and
   runs `google-github-actions/deploy-cloudrun` with `source: .` and
   `--allow-unauthenticated`. Cloud Build's Node.js buildpack builds the image
   and starts the app with the package's `start` script.

A deploy takes about 2 minutes. Every deploy creates a new Cloud Run revision
and sends 100% of traffic to it. To roll back, route traffic to an earlier
revision in Cloud Run, or `git revert` the change and push.

## Operational notes

- All demo data, generated exports, stock levels, analytics events and queued
  notifications are kept in memory per instance. They are not shared across
  instances and are lost when an instance restarts.
- `/health` has no dependencies and is the right target for uptime checks.
- `/version` shows which dependency ranges are deployed.
