# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TDM (Transportation Demand Management) Calculator, built by Hack for LA with LADOT. Developers enter project details (land uses, parking, etc.) and pick TDM strategies to earn points toward a parking-based target. Monorepo (Lerna) with two independent npm packages: `client/` (React 19 + Vite) and `server/` (Express + MS SQL Server). Main branch is `develop`.

## Commands

Install dependencies separately in root, `client/`, and `server/` (each has its own `package-lock.json`).

Root:
- `npm start`: runs backend and frontend together (the frontend waits for `http://localhost:5001/api/calculations` to respond first)
- `npm run lint`: runs `lint` in both packages via Lerna (also the Husky pre-commit hook)
- `npm run spellcheck`: cspell over `.jsx` files; add accepted words to `project-words.txt`

Server (`cd server`):
- `npm start`: nodemon `server.js` (port from `PORT` in `server/.env`; the client proxy expects 5001)
- `npm test`: Jest + supertest integration tests. **Requires Docker**: global setup starts an MSSQL container via Testcontainers on host port 1450, creates `tdmtestdb`, runs all Flyway migrations, and backs it up; each test file restores that backup in `beforeAll`. Test env vars are hard-coded in `_jest-setup_/utils/env-setup.js` (not `.env`).
- Single test file: `npx jest __tests__/project.test.js --runInBand --forceExit` (keep `--runInBand`; suites share one DB)
- `npm run lint` / `npm run lint:fix`
- `npm run flyway:migrate` (also `info`, `validate`, `repair`, `clean`): applies `db/migration` to the DB configured in `server/.env`. The first run downloads the pinned Flyway CLI (`FLYWAY_VERSION` in `db/flyway-install.js`, ~570 MB) into the git-ignored `server/.flyway`; `npm run flyway:install` does just that step
- `./db/create-migration`: creates a new timestamped migration file `V{YYYYMMDD}.{hhmm}__edit_this_description....sql`; rename the description (convention: end with the issue number, e.g. `..._3247.sql`)

Client (`cd client`):
- `npm start`: Vite dev server on port 3000; proxies `/api`, `/api-docs` to `localhost:5001`
- `npm run build`, `npm run lint`, `npm run lint:fix`
- `npm test`: Jest with jsdom (`jest.config.cjs`). Single test: `npx jest --config=jest.config.cjs src/services/tdm-engine.test.js`

Docker: `docker compose up --build` at the root runs SQL Server, a one-time DB create + Flyway migrate (`redgate/flyway` image), the server, the client and Mailpit (catches email) in separate containers; adding `-f docker-compose.shared-db.yml` runs the server against the shared dev database from `server/.env` instead (no local DB, no migrations). See `docs/docker.md`.

CI (`.github/workflows/tdm-server-tests.yml`) runs only the server tests. Formatting is Prettier with `trailingComma: "none"` and `arrowParens: "avoid"`.

## Architecture

### Server (`server/`)
CommonJS Express app. `server.js` sets up Helmet CSP, serves `client/build` statically with a SPA catch-all, mounts all API routes under `/api` (`app/routes/index.js`), and starts a `node-cron` scheduler (`app/jobs/scheduler.js`) unless `TEST_ENV=true`. It exports `app` for supertest.

Request flow per resource: `app/routes/*.routes.js` → `app/controllers/*.controller.js` → `app/services/*.service.js` → SQL Server **stored procedures**.
- Routes apply auth from `middleware/jwt-session.js` (`validateUser`, `optionalUser`, `validateRoles(["isAdmin"])`, etc.; the JWT comes from the `Authorization` header or `jwt` cookie) and `writeLimiter` from `middleware/rateLimiter.js` on mutating endpoints.
- Controllers export request-body validation as arrays: `post: [validate({ body: schema }), post, validationErrorMiddleware]`, with JSON schemas in `app/schemas/`.
- Services use the shared `mssql` pool from `app/services/tedious-pool.js` (`await poolConnect; pool.request().input(...).execute("Proc_Name")`). There is no ORM, and almost all data access goes through stored procedures defined in migrations.
- HTML that admins can edit (rule descriptions/tooltips, etc.) is sanitized server-side with `app/utils/sanitize-html.js` because the client renders it with `dangerouslySetInnerHTML`.
- OpenAPI docs: JSDoc `@openapi` comments in route files plus `app/docs/`. They are served at `/api-docs` only when `ENABLE_API_DOCS=true`, outside production, and to admins.

### Database (`server/db/`)
Flyway migrations (`db/migration`, run by `db/flyway.js` with the official Flyway CLI) are the source of truth for the schema, the stored procedures (usually `CREATE OR ALTER PROCEDURE`), **and the calculation rules data**. Never edit an existing migration. Always add a new one. Baseline version `0002` must not change.

### Calculation model
The calculation logic is data-driven. Rules live in the `CalculationRule` table, and each `Calculation` row is one guidelines version. A rule has a `code`, `category` (input, measure, calculation, ...), `value`, `choices`, and JavaScript **function-body strings** (`functionBody`, `displayFunctionBody`, `validationFunctionBody`, `calcCode` references) that use `<<RULE_CODE>>` tokens. Changing calculator behavior (points, tooltips, land uses, strategies) is therefore usually a SQL migration that updates rule rows, not a JS change.

`client/src/services/tdm-engine.js` (`Engine`) is the pure-JS engine that evaluates these rules: it substitutes tokens, builds functions from the strings, and recursively computes results such as `PROJECT_LEVEL`, `TARGET_POINTS_PARK`, `PTS_EARNED`. It runs **only in the client**. A project stores its `formInputs` as a JSON string plus a `calculationId`. `hooks/useCalculator.js` uses the project's own calculationId if it is submitted or overridden (`isCalculationIdOverride`), and otherwise uses `CURRENT_CALCULATION_ID` from config.

### Client (`client/src/`)
- `App.jsx` defines all routes with React Router v7 `createBrowserRouter`. The root loader fetches configs (`helpers/Config.js`) and all calculations (`helpers/Calculations.js`), which are provided through `contexts/ConfigContext` and `contexts/CalculationsContext`. `UserContext` holds the logged-in account. `RequireAuth` guards protected routes.
- `services/*.service.js` are thin axios wrappers around `/api/*`, mirroring the server resources.
- The main feature is the multi-page project wizard at `/calculation/:page/:projectId?` (`components/ProjectWizard/`; `TdmCalculationContainer` owns state and engine runs, and `TdmCalculationWizard` and `WizardPages/` render the steps). Other major areas: `Projects/` (user's project list), `Submissions/`, `Admin/`, `Security/`.
- Styling mixes `react-jss` (`createUseStyles`, theme in `styles/theme.js`) and SCSS in `styles/`. Forms use Formik + Yup.

## Environment

`server/.env` (see `server/.env.example`) holds SQL Server connection settings (`SQL_SERVER_NAME`, `SQL_SERVER_PORT` or `SQL_SERVER_INSTANCE`, `SQL_DATABASE_NAME`, ...), `JWT_SECRET`, `ALLOWED_ADMIN_EMAIL_DOMAINS` (required: the server crashes at startup without it), SMTP email settings (`SMTP_*`, sent with nodemailer), and `CLIENT_URL`. Team members get the actual values from the team's shared docs. `client/.env` sets `VITE_ENV` (DEV/UAT/PROD).

## Further docs

- Wiki: [Software Architecture and Development](https://github.com/hackforla/tdm-calculator/wiki/Software-Architecture-and-Development), [Contributing Code](https://github.com/hackforla/tdm-calculator/wiki/Contributing-Code) (developer setup), and [Decision Records](https://github.com/hackforla/tdm-calculator/wiki/Decision-Records) (cited in code comments, e.g. the reasons for HTML sanitization)
- Internal API reference: `docs/api-documentation.md`

## PRs

Use `.github/pull_request_template.md`: start with `Fixes #<issue>`, describe what changed and why (reviewers test from this), and include before/after screenshots for UI changes.
