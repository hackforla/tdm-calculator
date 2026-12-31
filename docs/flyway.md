# Flyway Database Migrations

The TDM Calculator uses [Flyway](https://documentation.red-gate.com/flyway) to manage its SQL Server database. Migrations in `server/db/migration` are the source of truth for the schema, the stored procedures, and reference data such as the calculation rules. Flyway applies them in version order and records each one in the `flyway_schema_history` table.

We run the official Flyway command-line tool, Community edition, which is free. The version is pinned in the repository, so every developer, the automated tests and CI use the same version.

## Installing Flyway

There is nothing to install by hand. The first time you run any `flyway:*` npm script, Flyway is downloaded automatically. To install it ahead of time, run this from the `server` folder:

```bash
npm run flyway:install
```

- The download is about 570 MB. Flyway is installed into `server/.flyway` (git-ignored) and reused by later runs.
- Flyway runs on Java. The downloads for **Windows x64, Linux x64 and macOS (Intel and Apple silicon)** include their own Java, so nothing else is needed.
- On **other systems**, such as arm64 Linux, a generic download without Java is used. Install Java 17 or later and set `JAVA_HOME`, or put `java` on your `PATH`.
- If you work on both a Windows host and a Linux container that share the `server` folder, each gets its own install, e.g. `server/.flyway/flyway-13.15.0-windows-x64` and `server/.flyway/flyway-13.15.0-linux-x64`.
- To reinstall from scratch, delete `server/.flyway` and run `npm run flyway:install` again.

## Running Flyway

Run these from the `server` folder. They act on the database configured in `server/.env`:

| Command | What it does |
| --- | --- |
| `npm run flyway:migrate` | Applies any migrations not yet applied. This is the one you will use most. |
| `npm run flyway:info` | Lists every migration and its state: `Success`, `Pending`, and so on. |
| `npm run flyway:validate` | Checks the applied migrations against the files in `db/migration`. It fails if a file was edited after it was applied (a checksum mismatch), if an applied migration has no file, or if a migration is still pending. |
| `npm run flyway:repair` | Repairs `flyway_schema_history`: removes failed entries and updates checksums to match the files. |
| `npm run flyway:clean` | Drops every object in the database. Flyway disables this by default (`cleanDisabled`), so it reports an error. Never run it against a shared database. |
| `npm run flyway:install` | Installs Flyway without running it (see above). |

### Database connection settings

`server/db/flyway-config.js` builds the Flyway settings from these `server/.env` values:

| Variable | Used for |
| --- | --- |
| `SQL_SERVER_NAME` | Server host name. Connections to `localhost` are not encrypted; all others are. |
| `SQL_SERVER_PORT` or `SQL_SERVER_INSTANCE` | Port, or a named instance (common on Windows). Leave both empty for the default instance and port. |
| `SQL_DATABASE_NAME` | Database to migrate. |
| `SQL_USER_NAME`, `SQL_PASSWORD` | SQL Server login. |
| `SQL_TRUST_SERVER_CERTIFICATE` | Set to `true` to accept a self-signed certificate, which local SQL Server installs usually have. |

The Flyway settings that keep our migration history valid (`baselineVersion` `0002`, `baselineOnMigrate`, the migration naming rules) live in `flyway-config.js`. **Do not change the baseline version.**

### Adding a migration

1. From the `server` folder, run `./db/create-migration`. It creates `db/migration/V{YYYYMMDD}.{hhmm}__edit_this_description....sql`.
2. Rename the description part. By convention it ends with the issue number, e.g. `V20261227.1144__update_login_select_allarchived_sporc_3643.sql`.
3. Write the SQL, then run `npm run flyway:migrate` against your local database.
4. **Never edit a migration that has already been merged.** Its checksum would no longer match the databases it has been applied to, and `validate` and `migrate` would fail there. Add a new migration instead.

### Automated tests and CI

`npm test` in `server` (Docker required) starts a SQL Server container, creates an empty `tdmtestdb`, and runs `npm run flyway:migrate` on it before the tests. This rebuilds the whole database from the migrations, so it is also a good check of a new migration.

The server test workflow (`.github/workflows/tdm-server-tests.yml`) runs `npm run flyway:install` before the tests. It caches `server/.flyway` with `actions/cache`, keyed on `server/db/flyway-install.js`, so Flyway is downloaded again only when that file changes.

### Troubleshooting

| Message | Meaning |
| --- | --- |
| `Validate failed: ... Migration checksum mismatch` | A migration file changed after it was applied. Restore the original file. For a local database only, `flyway:repair` accepts the new checksum. |
| `Detected resolved migration not applied to database` | A migration is pending. Run `flyway:migrate`. |
| `No Java was found that runs on this system` | Your platform uses the generic Flyway download. Install Java 17 or later and set `JAVA_HOME`. |
| `Unable to install Flyway: Checksum mismatch ...` | The download doesn't match the pinned checksum. Try again; if it keeps failing, check whether the version or the checksums in `flyway-install.js` are wrong. |
| `You are not signed in to Flyway` | Informational only. The Community edition needs no sign-in. |

## How it works

Two small Node.js scripts in `server/db` replace the `node-flywaydb` package we used before ([#3830](https://github.com/hackforla/tdm-calculator/issues/3830)). They use only Node's built-in modules, so they add no npm dependencies.

```
npm run flyway:<command>
   └─► db/flyway.js  (launcher)
          ├─► db/flyway-config.js  ─ connection + Flyway settings from server/.env
          ├─► db/flyway-install.js ─ ensureFlyway(): returns server/.flyway/flyway-<version>-<platform>,
          │                          downloading and extracting it first if needed
          └─► java  -cp <Flyway jars>  org.flywaydb.commandline.Main  -url=… -locations=…  <command>
                 (credentials passed as FLYWAY_USER / FLYWAY_PASSWORD environment variables)
```

### `db/flyway-install.js`: the installer

- **Pinned version.** `FLYWAY_VERSION` sets the Flyway release. Each archive's SHA-1 checksum, as published by Redgate, is stored next to it in `ARCHIVES`/`GENERIC_ARCHIVES`.
- **Choosing a download.** `${process.platform}-${process.arch}` selects the archive. Windows x64, Linux x64 and both macOS architectures get the build with Java included. Everything else gets the generic `.zip` (Windows) or `.tar.gz` build.
- **Download.** The archive comes from Redgate's download server (`download.red-gate.com`) over HTTPS, using Node's `fetch`. It is streamed to disk and hashed on the way, and the download is retried up to 3 times if the connection drops. If the SHA-1 doesn't match the pinned value, the install stops.
- **Extraction.** The archive is unpacked with the operating system's `tar`. On Windows this is `%SystemRoot%\System32\tar.exe`, which can read zip files. Git Bash's `tar` can't, so it is not used.
- **Atomic install.** Everything is unpacked into a temporary `server/.flyway/.install-<pid>` folder, and only a complete install is renamed into place. An install counts as complete when `lib/flyway/flyway-commandline-<version>.jar` exists, so an interrupted install is never mistaken for a good one.
- `ensureFlyway()` does nothing if the install already exists. The launcher calls it on every run; `npm run flyway:install` calls it on its own.

### `db/flyway.js`: the launcher

- **Runs Java directly.** It does not use the `flyway`/`flyway.cmd` scripts that come with Flyway. This means:
  - No shell is involved, so special characters in the database URL or password need no escaping.
  - On platforms without a Java-bundled download, it can fall back to another Java.
- **Finding Java.** It tries, in order: the Java bundled with Flyway, `$JAVA_HOME/bin/java`, then `java` on the `PATH`. It uses the first one that runs `java -version` successfully.
- **Classpath and JVM options.** These copy Flyway's own launcher scripts: its `lib/...` and `drivers/...` folders, `--enable-native-access=ALL-UNNAMED`, `-XX:-UseBASE64Intrinsics`, and, except on Linux, `-Djava.library.path=<install>/native`. `JAVA_ARGS` and `CLASSPATH` from your environment are honored, as in Flyway's scripts.
- **Credentials.** The user and password are passed as the `FLYWAY_USER` and `FLYWAY_PASSWORD` environment variables, not as command-line arguments, so they don't show up in process listings. Flyway also masks the JDBC URL in its own output.
- **Telemetry.** `REDGATE_DISABLE_TELEMETRY=true` stops Flyway from sending usage data to Redgate.
- **Other settings.** Everything else from `flyway-config.js` is passed as `-key=value` arguments, followed by the command. Flyway's exit code is passed through, so a failed migration fails the npm script and the test setup.

### Upgrading Flyway

1. Set `FLYWAY_VERSION` in `server/db/flyway-install.js` to the new release. Released versions are listed in Redgate's [release notes](https://documentation.red-gate.com/flyway/release-notes-and-older-versions).
2. Replace all six checksums with the ones Redgate publishes next to each archive: `<archive url>.sha1`, for example `https://download.red-gate.com/maven/release/com/redgate/flyway/flyway-commandline/<version>/flyway-commandline-<version>-windows-x64.zip.sha1`.
3. Compare the classpath and JVM options in `getJavaArgs()` in `db/flyway.js` with the new version's `flyway` and `flyway.cmd` scripts, and update them if they changed.
4. Run `npm run flyway:install`, then `npm run flyway:info` and `npm run flyway:validate` against an existing database, and run `npm test`. Changing `flyway-install.js` also refreshes the CI cache.

Flyway's migration checksums haven't changed across versions: a database migrated with Flyway 9.22.3 has the same `flyway_schema_history` as one migrated with 13.15.0. A major-version upgrade can still change behavior, though, so check its release notes.
