# Running the app with Docker Compose

`docker-compose.yml` at the repo root runs a complete local development
environment, with no Node, Java or SQL Server installed on your machine. You
only need [Docker Desktop](https://www.docker.com/products/docker-desktop/)
(or Docker Engine with the Compose plugin).

```sh
docker compose up --build
```

The first run downloads the images and installs the npm packages in them, so it
takes a few minutes. When it's done, open:

| What                  | URL                             |
| --------------------- | ------------------------------- |
| App (Vite dev server) | http://localhost:3000           |
| API (Express)         | http://localhost:5001/api       |
| Email the app sends   | http://localhost:8025 (Mailpit) |
| SQL Server            | `localhost,1434`, user `sa`     |

Sign in with the sample accounts from the migrations: `ladot@dispostable.com`
(admin) or `securityadmin@dispostable.com` (security admin), both with the
password `Dogfood1!`. Registration and password reset emails show up in
Mailpit, and none of them leave your machine.

## Containers

| Service      | What it does                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------- |
| `db`         | SQL Server 2022 Express. Its data is kept in the `sqldata` volume.                                 |
| `db-init`    | Creates the `tdmdev` database if it doesn't exist, then exits.                                     |
| `db-migrate` | Runs Flyway `migrate` on `server/db/migration`, then exits. New migrations apply on the next `up`. |
| `server`     | The API (`server/`), run by nodemon. It restarts when you change server code.                      |
| `client`     | The Vite dev server (`client/`). It sends `/api` requests to `server` and hot-reloads.             |
| `mailpit`    | A local SMTP server that catches all email the server sends.                                       |

`server/` and `client/` are bind-mounted into their containers, so you edit
the code on your machine as usual. File watching uses polling, because file
change events don't reach containers through bind mounts from Windows.

The server's settings are in `docker-compose.yml`, and they take precedence
over `server/.env`. By default the server uses the local database container
and never connects to the shared database. To use the shared database, see
[Using the shared development database](#using-the-shared-development-database).

## Common tasks

```sh
docker compose up -d --build     # start in the background
docker compose logs -f server    # follow the API's log
docker compose down              # stop (the database is kept)
docker compose down -v           # stop and delete the database
docker compose up db-migrate     # apply new migrations without restarting
docker compose build client      # after package.json changes in client/
```

After you add or update npm packages, rebuild that service's image
(`docker compose up --build`). The containers keep their own Linux
`node_modules` and don't use the one on your machine.

To rebuild the database from the migrations, run `docker compose down -v`,
then `docker compose up`.

## Using the shared development database

To run the server and client containers against the shared development
database instead of the local database container, add
`docker-compose.shared-db.yml`:

```sh
docker compose -f docker-compose.yml -f docker-compose.shared-db.yml up --build
```

- The database settings (`SQL_*`) come from `server/.env`: fill them in as
  Option 1 in `server/.env.example` describes, with the values from the
  team's shared docs. It fails to start if `server/.env` doesn't exist.
- The local `db`, `db-init` and `db-migrate` containers don't start, so
  Flyway never runs against the shared database.
- Everything else is as in local mode. Email still goes to Mailpit, so the
  app never sends real email, and the job that deletes inactive accounts
  stays off.
- You work with real shared data: projects and accounts you create or change
  are visible to the rest of the team.

To switch back, run plain `docker compose up`: the server is recreated with
the local database settings.

To stop, use plain `docker compose down`. With the `-f` options, `down`
leaves the local database containers running if they were started earlier.

To avoid typing the `-f` options every time, set `COMPOSE_FILE` in the
git-ignored `.env` file at the repo root. The separator is `;` on Windows and
`:` on macOS and Linux:

```sh
COMPOSE_FILE=docker-compose.yml;docker-compose.shared-db.yml
```

Then `docker compose up` and `docker compose down` use the shared database
until you remove that line.

## Settings

Defaults can be overridden with environment variables or in a `.env` file at
the repo root (git-ignored):

| Variable                          | Default                         |
| --------------------------------- | ------------------------------- |
| `TDM_CLIENT_HOST_PORT`            | `3000`                          |
| `TDM_SERVER_HOST_PORT`            | `5001`                          |
| `TDM_DB_HOST_PORT`                | `1434`                          |
| `TDM_MAILPIT_HOST_PORT`           | `8025`                          |
| `TDM_MAILPIT_SMTP_HOST_PORT`      | `1025`                          |
| `TDM_DB_NAME`                     | `tdmdev`                        |
| `TDM_DB_PASSWORD`                 | `Dogfood1!`                     |
| `TDM_JWT_SECRET`                  | a fixed development secret      |
| `TDM_ALLOWED_ADMIN_EMAIL_DOMAINS` | `dispostable.com,hackforla.org` |

`TDM_DB_PASSWORD` sets the `sa` password only when the `sqldata` volume is
first created. To change it later, run `docker compose down -v`.

## Flyway version

`db-migrate` uses the `redgate/flyway` image, and its settings mirror
`server/db/flyway-config.js`. When you change `FLYWAY_VERSION` in
`server/db/flyway-install.js`, change the image tag in `docker-compose.yml`
too.
