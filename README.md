# express-ts-test-server

A TypeScript Express.js hello world server

## Features

- TypeScript with strict mode enabled
- Express.js REST API
- Source code in `src/` directory
- Compiled output in `dist/` directory
- Development mode with hot reload using ts-node

## Getting Started

### Installation

```bash
npm install
```

### Development

Run the server in development mode (TypeScript):

```bash
npm run dev
```

### Build

Compile TypeScript to JavaScript:

```bash
npm run build
```

### Production

Run the compiled server:

```bash
npm start
```

## Configuration

Copy `.env.example` to `.env` for local development.

| Variable | Description |
| --- | --- |
| `PORT` | Port the server listens on (default `3000`) |
| `DOWNLOAD_SIGNING_KEY` | Secret used to sign temporary download links |

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | Hello World |
| `GET` | `/health` | Health check: `{"status": "ok", "timestamp": "..."}` |
| `GET` | `/inventory/:sku` | Current stock level for a SKU |
| `POST` | `/webhooks/inventory` | Warehouse stock update: `{"sku": "SKU-1001", "delta": -2}` |
| `POST` | `/reports/exports` | Generate a sales CSV export: `{"days": 30}` |
| `GET` | `/reports/exports/:id` | Download a generated export |
| `GET` | `/orders/:id` | Order summary |
| `GET` | `/shipping/quote?zip=&weightKg=` | Ground shipping estimate |
| `GET` | `/cart/estimate?items=SKU-1001:2,SKU-1004:1` | Cart subtotal, shipping and total |
| `POST` | `/analytics/events` | Newline-delimited JSON event batch (`Content-Type: application/x-ndjson`) |
| `GET` | `/items?page=&pageSize=` | Paginated item catalog |
| `GET` | `/downloads/:fileId/link` | Signed, expiring download link |
| `GET` | `/downloads/:fileId?expires=&signature=` | Validate a download link |
| `GET` | `/partners/:partnerId/status` | Reachability check for a partner API |

## Project Structure

```
express-ts-test-server/
├── src/
│   ├── index.ts        # App setup; registers every router in src/routes
│   ├── server.ts       # Loads .env and starts the HTTP server
│   ├── routes/         # One Express router per feature area
│   ├── services/       # Domain logic used by routes
│   └── lib/            # Shared helpers (HTTP client, config)
├── dist/               # Compiled JavaScript (generated)
├── .github/workflows/  # Build and Cloud Run deploy
├── package.json
└── tsconfig.json
```

## Deployment

Every push to `main` builds the project and deploys it to Cloud Run
(`asia-south1`) through GitHub Actions; see `.github/workflows/deploy.yml`.
