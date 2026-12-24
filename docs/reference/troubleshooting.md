---
title: Troubleshooting
description: Fixes for common problems in a Saucebase app, from missing assets and sign-in pages to Docker, queues and tests.
---

# Troubleshooting

## Introduction

This page lists problems people often hit in a Saucebase app, with the fix for each. Find your error message or symptom, then follow the steps.

If your app runs in Docker, run the `php artisan` and `composer` commands below inside the container (`docker compose exec app php artisan …`). Tests are the exception: run them on your machine (see [Testing](../development/testing.md)).

## Installing with Composer

### Composer refuses `openspout/openspout` because of a security advisory

`composer require saucebase/core` and `composer update` can stop with "Your requirements could not be resolved" and name `openspout/openspout` and the advisory `PKSA-fzw3-cjhk-3239`. The admin panel's library, Filament, needs OpenSpout 4, and the fix for this advisory is only in OpenSpout 5.

The flaw is in reading ODS and XLSX files. Filament only writes them, for its Excel exports. If your app doesn't read spreadsheets from other people with OpenSpout, tell Composer to accept this one advisory:

```bash
composer config --merge audit.ignore PKSA-fzw3-cjhk-3239
```

Composer still blocks every other advisory. Apps created with the `saucebase` CLI already have this setting.

Once a Filament release accepts a fixed OpenSpout, open `composer.json`, delete `PKSA-fzw3-cjhk-3239` from `config` and update. It is under `audit`, or under `policy` in apps created with version 3.12.0 of the CLI:

```bash
composer update
```

## Installing modules

### `npm ci` says the lockfile is out of date

Modules are npm workspaces, so a new module can add npm packages. After you install a module, run `npm install` so `package-lock.json` lists them, then commit the lockfile.

## Pages and assets

### "Vite manifest not found" or "Unable to locate file in Vite manifest"

The app reads its JavaScript and CSS from the last build. The same fix applies when your change doesn't show. After you install a module, add a page or change frontend code, build again, or run the Vite dev server while you work:

```bash
npm run build      # once
npm run dev        # live, while you work
```

PHPUnit tests that render pages also need a build. They always use the build, never the dev server.

### A new language or translation doesn't show

The frontend bundles the `lang/*.json` files when it builds. Run `npm run build` (or restart `npm run dev`) after you add a language or change a translation.

A new language also has to be turned on. In the admin panel, open **Localization** and tick it under **Available languages**. See [Translations](../core/translations.md).

### Pages are not rendered on the server

With Herd or Lerd and built assets, server-side rendering only works while the SSR server runs. Start it, or run `npm run dev`, which renders on the server in development:

```bash
php artisan inertia:start-ssr
```

The SSR server keeps the bundle it loaded when it started. After each `npm run build`, stop it (`php artisan inertia:stop-ssr`) and start it again.

On Docker, the `ssr` container renders pages from the last build. While `npm run dev` runs, pages render in the browser only, because PHP in the container can't reach Vite on your machine. To check server-side rendering, stop `npm run dev`, build, then start (or restart) the container:

```bash
npm run build
docker compose up -d ssr          # first time
docker compose restart ssr        # after later builds
```

See [Server-side rendering](../core/ssr.md).

## Signing in

### `/dashboard` or `/admin` returns 404

Core has no sign-in page. Until a module adds a `login` route, pages for signed-in users return 404 to guests. Install the [auth module](../modules/auth.md):

```bash
saucebase add auth   # or: php artisan saucebase:module-install auth
npm install && npm run build
```

### `/admin` returns 403

Your account doesn't have the `access admin panel` permission. Make it an admin, which passes every check:

```bash
php artisan auth:make-admin you@example.com
```

This replaces the account's other roles with `admin`.

### Which demo account and password?

Demo accounts exist only after you load the sample content (the showcase state). Every demo account uses the password saved as `DEMO_PASSWORD` in `.env`. To list the accounts the installed modules declare:

```bash
php artisan modules:demo-accounts
```

To load the sample content, run `task db:reset:showcase`. It erases all data first. See [Modules](../core/modules.md) for seed states.

## Database

### SQLite: "database is locked"

The Herd, Lerd and native setups use SQLite, which allows one writer at a time. When a request and a queue worker write at the same moment, one of them can fail with this error. In `config/database.php`, under `sqlite`, set:

```php title="config/database.php"
'journal_mode' => 'wal',
'transaction_mode' => 'IMMEDIATE',
```

With `wal`, reads no longer block writes. With `IMMEDIATE`, a transaction takes the write lock when it starts, so it waits for the other writer instead of failing halfway. The Docker setup uses MySQL and isn't affected.

## Docker

### A `.env` change has no effect

Docker Compose passes the values listed under `environment:` in `docker-compose.yml` (such as the `DB_*` settings and `APP_KEY`) to the containers when they start, and those win over the `.env` file inside the app. Recreate the containers after you change them:

```bash
docker compose up -d --wait --force-recreate
```

### "getaddrinfo for mysql failed"

You ran an Artisan command on your machine. In `.env`, `DB_HOST=mysql` is the name of the database container, which only exists inside Docker. Run the command in the container, or through Task, which adds the prefix for you:

```bash
docker compose exec app php artisan migrate
task artisan -- migrate
```

### A port is already in use

Docker reports "port is already allocated": another app on your machine uses the port. Change the port in `.env`, then recreate the containers. If you change `APP_PORT` or `APP_HTTPS_PORT`, update `APP_URL` to match:

| Variable | Default |
| --- | --- |
| `APP_PORT` | `80` |
| `APP_HTTPS_PORT` | `443` |
| `FORWARD_DB_PORT` | `3306` |
| `FORWARD_REDIS_PORT` | `6379` |
| `FORWARD_MAILPIT_PORT` | `1025` |
| `FORWARD_MAILPIT_DASHBOARD_PORT` | `8025` |

## Queues and mail

### Jobs or scheduled tasks never run

Jobs wait in the queue until a worker runs them. Start one:

| Setup | Run |
| --- | --- |
| Native | `composer dev` runs a queue worker. Add `task schedule` for scheduled tasks |
| Herd | `task workers` (queue worker and scheduler) beside `npm run dev` |
| Lerd | The installer starts both, unless you answered no. Start them with `lerd queue:start` and `lerd schedule:start`. After you change a job, run `php artisan queue:restart` |
| Docker | The `queue` container runs a worker. Add `task schedule` for scheduled tasks. After you change a job, run `docker compose restart queue` |

### Emails never arrive

In development, emails don't leave your machine:

- **Native, Herd and Lerd:** `MAIL_MAILER=log` writes each email to `storage/logs/laravel.log`.
- **Docker:** emails go to Mailpit. Open `http://localhost:8025` (or the port in `FORWARD_MAILPIT_DASHBOARD_PORT`).

Many emails are sent by queued jobs, so check that a queue worker runs too.

## Tests

### PHPUnit tests use my app's database

You cached the configuration (`php artisan config:cache`). A cached config ignores `phpunit.xml`, so the tests run against your app's database, and `RefreshDatabase` wipes it. Clear the cache before you run tests, or use `composer test`, which clears it for you:

```bash
php artisan config:clear
php artisan test
```

### Playwright: ".env.e2e is missing"

The end-to-end suite runs on its own server and database, set in `.env.e2e`. Create the file:

```bash
php artisan playwright:env
```

### Playwright: "the Playwright process has APP_ENV=…"

Something put `APP_ENV` into the Playwright process: an exported shell variable, or a config that loads `.env` (`import 'dotenv/config'`). Its values would beat `.env.e2e` and give the test server your app's database, so Playwright refuses to start. Unset the variable (`unset APP_ENV`), and in `playwright.config.ts` read only `.env.e2e`.

### Playwright: "APP_URL in .env.e2e must be http:"

The test server runs `php artisan serve`, which has no HTTPS. Set an `http://` URL, for example with `php artisan playwright:env --force --url=http://localhost:8100`.

### Playwright: "Executable doesn't exist"

Playwright's browser isn't downloaded yet, or Playwright was updated. Download it:

```bash
npx playwright install chromium
```

### Playwright: 404 from `/playwright/...`

The testing endpoints only exist in the `e2e` and `testing` environments. Let Playwright start its own server from `.env.e2e`, and don't point the tests at your development server.

### Playwright: tests pass alone but fail together

Playwright tests run in parallel against one database. Look for tests that change the same rows, or use the same email or other unique value. Use new values in each test, and the `credentials` fixture for accounts. To find the failing test, run with one worker:

```bash
task test:e2e:single
```
