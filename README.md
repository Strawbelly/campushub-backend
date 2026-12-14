# CampusHub

CampusHub is a campus resource reservation system that allows students to browse and reserve study rooms, equipment, and labs for specific time slots while preventing double-booking.

## 1. Project Overview

**Main Features**
- Browse resources by type and availability.
- Create reservations for specific time slots.
- Prevent overlapping reservations with a `409 RESERVATION_CONFLICT` response.
- View a user's reservations and their status.
- Confirm or cancel reservations. Cancellation requires a valid JWT from the reservation owner.

**Tech Stack**

| Part | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, CSS Modules |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB, Mongoose 9 |
| Testing | Jest, Supertest, mongodb-memory-server, Playwright |
| Deployment | Docker, Render, Vercel |

The API contract is available in [`docs/openapi.yaml`](docs/openapi.yaml).

### Project Demo

**Screencast Video:** [Watch the 5-Minute CampusHub Demonstration](https://www.youtube.com/watch?v=r3-ZlIvAbNE)

## 2. Architecture

![CampusHub Architecture](docs/architecture.png)

The React frontend communicates with the Express backend through typed API requests. The backend follows a layered architecture: Routes handle request mapping, Controllers handle HTTP requests and responses, and Services implement business logic and database operations through Mongoose Models.

## 3. Getting Started

### Prerequisites

- Node.js 20 or later and npm.
- Docker Desktop with Docker Compose (for the Docker option).
- MongoDB running locally (for the standard Node.js option).

### Option A: Docker

Create a local environment file and configure a JWT secret:

```bash
cp .env-example .env
```

Set `JWT_SECRET` in `.env` to a long random value. If ports 5000 or 27017 are already in use, add alternative host ports:

```bash
BACKEND_HOST_PORT=5001
MONGO_HOST_PORT=27018
```

Build and start the application:

```bash
docker-compose up --build
```

Open the frontend at:

- Frontend: http://localhost:3000
- API Health Check: http://localhost:5000/api/v1/health

If you changed `BACKEND_HOST_PORT`, use that port for the API URL.

Stop the application:

```bash
docker-compose down
```

### Option B: Standard Node.js

Start MongoDB locally on `127.0.0.1:27017`, then install dependencies:

```bash
npm install
npm install --prefix client
```

Start the backend from the repository root:

```bash
MONGODB_URI=mongodb://127.0.0.1:27017/campushub JWT_SECRET=dev-only-secret npm run dev
```

In another terminal, start the frontend:

```bash
npm run dev --prefix client
```

Open:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000/api/v1

The Vite development server proxies `/api/v1` requests to the backend.

## 4. Environment Configuration

Copy `.env-example` to `.env` for local configuration. Never commit real credentials or secrets.

### Backend Variables

| Variable | Purpose | Required |
|---|---|---|
| `MONGODB_URI` | MongoDB connection string, including database name | Yes |
| `JWT_SECRET` | Secret used to verify JWT tokens | Yes |
| `PORT` | Backend server port (default: `3000`) | Optional |
| `CLIENT_ORIGIN` | Allowed frontend origin(s) for CORS | Production |
| `NODE_ENV` | Runtime environment, such as `production` | Deployment |

Example local values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/campushub
JWT_SECRET=replace-with-a-long-random-secret
PORT=3000
```

For production, configure `MONGODB_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` in the Render dashboard. Do not store production secrets in the repository.

### Docker Compose Variables

| Variable | Purpose | Default |
|---|---|---|
| `BACKEND_HOST_PORT` | Host port mapped to the backend | `5000` |
| `MONGO_HOST_PORT` | Host port mapped to MongoDB | `27017` |
| `JWT_SECRET` | JWT verification secret | Must be configured |

Docker Compose configures the internal MongoDB connection and backend port automatically.

### Frontend Variable

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API base URL used by the frontend |

For local development, it defaults to `/api/v1`. For production, set it to the Render API URL:

```env
VITE_API_BASE_URL=https://campushub-api-rr9g.onrender.com/api/v1
```

This variable is applied at build time, so changing it requires a new frontend build or deployment.

## 5. Production Deployment

| Service | URL | Platform |
|---|---|---|
| Frontend | [CampusHub](https://campushub-hewen.vercel.app/) | Vercel |
| API Health Check | [API Health](https://campushub-api-rr9g.onrender.com/api/v1/health) | Render |
| Database | MongoDB Atlas (`campushub`) | MongoDB Atlas |

The backend is deployed through the Render configuration in `render.yaml`. The frontend is deployed through `vercel.json`.

The production backend connects to MongoDB Atlas. Production environment variables and secrets are configured through the hosting platforms rather than committed to Git.

**Deployment note:** Render's free service may sleep after inactivity, so the first request after a quiet period may take longer to respond.

## 6. Testing

`npm test` runs the complete suite: Jest unit and integration tests with coverage, then the
Playwright end-to-end tests. It stops at the first failing stage.

| Command | What it runs |
| --- | --- |
| `npm test` | `npm run test:unit`, then `npm run test:e2e` |
| `npm run test:unit` | Jest with coverage and the 80% thresholds |
| `npm run test:e2e` | Playwright E2E for `e2e/reservation.spec.ts` against an isolated database |

### Prerequisites for `npm test`

- A local MongoDB on `127.0.0.1:27017`, used only by the E2E stage; Jest needs none.
- Playwright browsers, installed once with `npx playwright install`.
- Frontend dependencies (`npm install --prefix client`), because Playwright starts the Vite
  dev server.
- Free ports 3000 and 5173. Stop the Docker stack first (`docker-compose down`).
- A POSIX shell (macOS/Linux) with `openssl`; the E2E script uses both.

### Jest Unit and Integration Tests

```bash
npm run test:unit
```

- **What runs:** every `src/**/*.test.ts` file, against an in-memory MongoDB from
  `mongodb-memory-server`. No `.env` is needed.
- **Coverage:** measured over all backend source (`src/**/*.ts`, excluding tests). The run
  **fails if statements, branches, functions, or lines fall below 80%** (`coverageThreshold`
  in `jest.config.ts`).
- **Report:** written to `coverage/`, which is git-ignored. Open
  `coverage/lcov-report/index.html` for the HTML view.

### Playwright End-to-End Tests

```bash
npm run test:e2e
```

- **What it does:** `playwright.config.ts` starts the API (`npm run dev`, port 3000) and the
  Vite client (port 5173), then runs both CampusHub scenarios in Chromium, Firefox, and WebKit.
- **Database:** the script sets `MONGODB_URI=mongodb://127.0.0.1:27017/campushub_e2e`, a
  throwaway database, and a random `JWT_SECRET`. These shell values take precedence over
  `.env`. To use another test database or a fixed secret, set `E2E_MONGODB_URI` or
  `E2E_JWT_SECRET`. Never point it at development or production data.
- **Settings:** `CI=1`, so Playwright starts fresh servers instead of reusing running ones;
  `--workers=1`, because all browsers book the same time slots; and `--retries=0`.
- **Excluded:** `e2e/example.spec.ts`, the generated Playwright sample.
- **Cleanup:** test reservations are cancelled afterwards through the authenticated API.

### Continuous Integration

`.github/workflows/ci.yml` runs lint, then the same `npm test`. The test job adds a `mongo:8.0`
service container for the E2E database, installs the frontend dependencies and Playwright
browsers, and uploads the test log, plus `test-results/` on failure. If the test job fails,
the existing auto-fix job runs with the same setup.

### Lint

```bash
npm run lint
npm run lint --prefix client
```

## 7. Project Structure

```text
campushub-backend/
├── src/
│   ├── config/        # Environment and database configuration
│   ├── routes/        # API route definitions
│   ├── middleware/    # Authentication, sanitization, and error handling
│   ├── controllers/  # HTTP request and response handling
│   ├── services/     # Business logic and database operations
│   ├── models/       # Mongoose schemas
│   ├── types/        # Shared TypeScript API types
│   └── test/         # Jest test setup
├── client/
│   └── src/
│       ├── api/       # Typed API client
│       ├── hooks/     # React hooks
│       └── components/# UI components
├── e2e/               # Playwright end-to-end tests
├── docs/              # API specification and project documentation
├── Dockerfile
├── docker-compose.yml
├── render.yaml
├── vercel.json
├── .env-example
└── CLAUDE.md
```

## 8. Troubleshooting

- **MongoDB connection refused:** Make sure MongoDB is running and `MONGODB_URI` points to the correct host and database.
- **JWT secret missing:** Configure `JWT_SECRET` in your local environment or Docker `.env` file.
- **Docker port conflict:** Change `BACKEND_HOST_PORT` or `MONGO_HOST_PORT` in `.env`.
- **Frontend cannot reach the production API:** Verify `VITE_API_BASE_URL` and the backend's `CLIENT_ORIGIN` CORS configuration.
- **Cancellation returns 401:** The cancel endpoint requires a valid JWT belonging to the reservation owner. The frontend does not currently provide a complete login/token flow.