---
title: Contributing
description: Set up the Saucebase contributor workspace, work on core and modules, run the checks, and send a pull request.
---

# Contributing

## Introduction

This page is for people who work on Saucebase itself: core, a module, the installer or these docs. If you are building your own app with Saucebase, you don't need it. Start with [Installation](../getting-started/installation.md) instead.

You work in the contributor workspace: the [`saucebase-dev/saucebase`](https://github.com/saucebase-dev/saucebase) repository, a Laravel app set up to develop Saucebase. Most of the code lives in other repositories, which you link into it.

## Where the code lives

| Repository | What it holds |
| --- | --- |
| [`saucebase-dev/saucebase`](https://github.com/saucebase-dev/saucebase) | The contributor workspace: a Laravel app wired to develop Saucebase. New apps don't start from it: `saucebase new` creates a plain Laravel app and installs core's `stubs/app` |
| [`saucebase-dev/core`](https://github.com/saucebase-dev/core) | The framework, the Vue and React UI (`stubs/stack/`), the Vite preset and the app stubs (`stubs/app/`) |
| `saucebase-dev/<module>`, for example [`saucebase-dev/auth`](https://github.com/saucebase-dev/auth) | One module each, installed into `modules/<module>` |
| [`saucebase-dev/installer`](https://github.com/saucebase-dev/installer) | The `saucebase` CLI: `saucebase new`, `saucebase install`, `saucebase stack` |
| [`saucebase-dev/laravel-playwright`](https://github.com/saucebase-dev/laravel-playwright) | The `laravel` fixture for Playwright tests |
| [`saucebase-dev/docs`](https://github.com/saucebase-dev/docs) | These docs |

Fix a bug in the repository where its code lives, and open the pull request there.

## Setting up the workspace

You need PHP 8.4+ with Composer, Node 22.12+ with npm 10.5+, and the `saucebase` CLI:

```bash
composer global require saucebase/installer
```

Then clone the workspace and pick a frontend stack:

```bash
git clone https://github.com/saucebase-dev/saucebase.git
cd saucebase
composer install
saucebase stack vue --dev          # or: react. Also runs npm install.
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed         # the seeder creates the roles
php artisan boost:install          # pick your agents; do this before adding modules
composer dev                       # http://127.0.0.1:8000
```

`saucebase stack <vue|react> --dev` runs the UI straight from `vendor/saucebase/core`. It writes an entry file, `resources/js/app.ts` (`app.tsx` for React), that points at core. It also copies the stack's config files (`package.json`, `vite.config.js`, `tsconfig.json`, `eslint.config.js`, `components.json`, `resources/views/app.blade.php`) and records the stack in `saucebase.json`. These files are marked `skip-worktree`, so they don't show up in `git status`. A change you make to them, such as a new npm package in `package.json`, belongs in core's `stubs/stack/<stack>/config/` (`views/` for `app.blade.php`).

Run `php artisan boost:install` before you add a module. Every `composer require` and `composer update` runs `boost:update`, which fails until Boost is installed with at least one agent.

`.env.example` uses SQLite, so nothing else is needed. For MySQL or PostgreSQL, set the `DB_*` variables and create the database before you migrate.

:::tip Laravel Herd
Herd serves the folder name as the domain. Clone into a folder named after the site you want, for example `saucebase-dev` for `https://saucebase-dev.test`. Set `APP_URL=https://saucebase-dev.test` in `.env`, run `herd secure saucebase-dev`, then run `npm run dev` instead of `composer dev`.
:::

### With Docker

The CLI can publish Docker files for the workspace (nginx, PHP-FPM, MySQL, Redis, Mailpit and a queue worker). PHP, Composer and Node still run on your machine for the CLI, Vite and the tests.

```bash
git clone https://github.com/saucebase-dev/saucebase.git
cd saucebase
saucebase docker:publish --ssl=no
cp .env.example .env               # then set the DB_* values below
docker compose up -d --wait
docker compose exec app composer install
saucebase stack vue --dev          # or: react
docker compose exec app php artisan key:generate
docker compose up -d --wait --force-recreate
docker compose exec app php artisan migrate --seed
docker compose exec app php artisan boost:install
npm run dev                        # http://localhost
```

```dotenv title=".env"
DB_CONNECTION=mysql
DB_DATABASE=saucebase
DB_USERNAME=saucebase
DB_PASSWORD=secret
```

- Compose passes `.env` values to the containers when they start, and those win over `.env` inside the app. Recreate the containers (`docker compose up -d --wait --force-recreate`) after every `.env` change.
- Prefix Artisan and Composer commands with `docker compose exec app`. To run tasks in the container too, set `APP: 'docker compose exec app'` in `Taskfile.yml` (don't commit it).
- Run `boost:install` interactively and pick your agents. Inside the container it can't detect them.
- Ports taken by Herd or another service? Change `APP_PORT`, `APP_HTTPS_PORT`, `FORWARD_DB_PORT`, `FORWARD_REDIS_PORT`, `FORWARD_MAILPIT_PORT` or `FORWARD_MAILPIT_DASHBOARD_PORT` in `.env`, and update `APP_URL` to match.
- Server-side rendering doesn't run with `npm run dev`: PHP in the container can't reach Vite on your machine, so pages render in the browser only.
- Compose already runs a queue worker. Run `task schedule` when you need the scheduler.

:::danger
Run tests on your machine, never inside the container. The container's `DB_CONNECTION` overrides the workspace's `phpunit.xml`, so the tests would run against your app's database and wipe it.
:::

### Signing in

The workspace has no sign-in of its own. The home page works, but `/dashboard` and `/admin` need a login route, which the [auth module](../modules/auth.md) adds. Install it when your change needs signed-in pages (see [Working on a module](#working-on-a-module)). Then register at `/auth/register` and make yourself an admin:

```bash
php artisan auth:make-admin you@example.com
```

## Working on core

Core comes from Packagist by default. To change it, clone it next to the workspace and link it as a Composer path repository:

```bash
git clone https://github.com/saucebase-dev/core.git ../core
composer config repositories.core '{"type":"path","url":"../core","options":{"symlink":true}}'
composer update saucebase/core
```

`vendor/saucebase/core` is now a symlink, so your edits to core show up at once. Don't commit the `composer.json` and `composer.lock` changes this makes. To go back to the released version:

```bash
composer config --unset repositories.core
composer update saucebase/core
```

The app's UI lives in core, under `stubs/stack/vue/js/` and `stubs/stack/react/js/`. Edit it there, never in the generated entry files in `resources/js/`.

The CSS is the exception. It also lives in core (`stubs/stack/css/`), but `saucebase stack` copies it into `resources/css/`, which git ignores in the workspace. Edit that copy to see changes live, then copy it back to core and commit there:

```bash
saucebase stack --sync
```

A shared frontend change must work in both stacks, and a module's Vue and React files must stay in step. To switch stacks:

```bash
saucebase stack --reset
saucebase stack react --dev
```

`saucebase stack --reset` refuses to run while `resources/css` has edits that core doesn't have. Run `saucebase stack --sync` to keep them, or `saucebase stack --reset --force` to drop them.

Core's components have Storybook stories, next to the components in `stubs/stack/<stack>/js/`. Every story is also a test: it must render, and its `play` function must pass. When you change a component, update its stories.

:::note
With core linked, `npm run dev` and `npm run build` print "Could not resolve ... treating it as an external dependency" warnings for the build plugins. They are harmless.
:::

## Working on a module

Clone the module into `modules/`, then follow its install steps from its page in these docs, for example [Auth](../modules/auth.md):

```bash
git clone https://github.com/saucebase-dev/auth.git modules/auth
saucebase add auth   # or: php artisan saucebase:module-install auth
npm install && npm run build
```

The workspace's `composer.json` has a `modules/*` path repository, so Composer installs the module from your clone. Like the core link, the changes this makes (`composer.json`, `composer.lock`, applied patches, the module lines in `Taskfile.yml`) stay local. Don't commit them. To list exactly the modules you have in `Taskfile.yml`, run `php artisan saucebase:taskfile-sync`.

In an app, the module installer keeps only the selected stack and moves its files into `resources/js/`. Documentation shipped with a module (its `README.md`, `CLAUDE.md` and `resources/boost/`) must describe that installed layout, not the workspace.

To create a new module, see [Building modules](../core/building-modules.md).

## Day-to-day commands

```bash
composer dev            # native PHP: server, queue worker, logs and Vite
npm run dev             # Vite only (use this with Herd or Docker)
npm run build           # production client and SSR builds
task workers            # queue worker and scheduler, with no web server
npm run storybook       # core's components, at http://localhost:6006
```

`composer dev` runs a queue worker but no scheduler. Run `task schedule` beside it when your change needs scheduled tasks.

## Running the checks

Run the smallest check that covers your change while you work. Before you open a pull request, run the full set in the workspace:

```bash
php artisan test
php -d memory_limit=2048M artisan test --testsuite=Modules
composer analyse          # Larastan / PHPStan, level 5
composer lint             # Laravel Pint, fixes files in place
npm run lint              # ESLint, fixes files in place
npm run format:check      # Prettier
npm run test:unit         # Vitest, modules' lib/ code
npm run test:stories      # every Storybook story renders and its checks pass
npm run test:e2e          # Playwright, on its own server and database
npm run build
```

[Testing](testing.md) explains each kind of test, how to run one module, and the end-to-end setup.

### Core's own checks

Core has its own test suite, run with Orchestra Testbench, so it needs no app. Install its dependencies once, then run it from the core checkout:

```bash
cd ../core
composer install
vendor/bin/phpunit
vendor/bin/phpstan analyse --memory-limit=2G
vendor/bin/pint --test
cd resources/js && npm install && npm test     # Vitest, core's TypeScript
```

`task check` in the core checkout runs Pint (which fixes files in place), PHPStan and PHPUnit together.

### Other databases

People install Saucebase on MySQL, PostgreSQL and SQLite, so shipped migrations and queries must work on all three. Before you change a migration or a raw query, run the tests on MySQL and PostgreSQL too, in the workspace. Point them at an empty database of their own, never your app's:

```bash
DB_CONNECTION=mysql DB_HOST=127.0.0.1 DB_DATABASE=testing DB_USERNAME=testing DB_PASSWORD=testing \
    php -d memory_limit=2048M artisan test modules/billing/tests
```

Use `DB_CONNECTION=pgsql` with port 5432 for PostgreSQL. This works only in the workspace: an installed app's `phpunit.xml` forces SQLite, so these variables are ignored there.

## Working on the installer or the docs

The `saucebase` CLI is a standalone PHP app. Clone it, install it, and run your copy instead of the global one:

```bash
git clone https://github.com/saucebase-dev/installer.git ../installer
cd ../installer
composer install
composer test                       # PHPUnit
bin/saucebase stack vue --dev --path=../saucebase   # your local CLI, on the workspace
```

These docs are a Docusaurus site:

```bash
git clone https://github.com/saucebase-dev/docs.git
cd docs
npm install
npm start                           # http://localhost:3000/
```

## Branches and pull requests

Work happens on each repository's `dev` branch. Every repository's default branch is `main`, so switch to `dev` after you clone (`git switch dev`). Create your branch from `dev`, and open your pull request against `dev`.

`main` holds released code. Every merge into `main` publishes a release, so only maintainers merge there.

A pull request should:

- explain the problem and the solution,
- name the stacks (Vue, React) and the modules it touches,
- list the checks you ran,
- include screenshots when the UI changes,
- hold no unrelated changes.

## Commit messages

Every repository uses a strict form of Conventional Commits: one lowercase line.

```text
type(scope): subject
```

- The scope is optional.
- Type, scope and subject are all lowercase.
- One line only: no body and no footer.
- At most 150 characters.

| Type | Use it for |
| --- | --- |
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation only |
| `style` | Formatting, with no change in behaviour |
| `refactor` | A code change that is neither a fix nor a feature |
| `perf` | A performance improvement |
| `test` | Adding or fixing tests |
| `chore` | Tooling and maintenance |
| `ci` | CI configuration |
| `build` | The build system or dependencies |
| `revert` | Reverting an earlier commit |

```bash
git commit -m "feat(auth): add magic link login"
git commit -m "fix: prevent duplicate module registration"
git commit -m "test(e2e): cover login validation"
```

:::warning
The release workflow reads every commit message since the last release to choose the next version. Don't mark a commit as a breaking change. If you think your change breaks existing apps, say so in the pull request, and the maintainers decide how to release it.
:::

## Agent instructions

The workspace's agent instructions come from `.ai/`: `.ai/guidelines/` (always loaded), `.ai/skills/` and `.ai/rules/`. Module and Filament conventions live in core's `resources/boost/`. The root `AGENTS.md`, `boost.json` and agent folders such as `.claude/` are generated locally and not tracked.

Edit the files in `.ai/`, then regenerate your local copies:

```bash
composer boost:update
```

Never edit the `<laravel-boost-guidelines>` block in `AGENTS.md` by hand: the next update overwrites it. `boost:install` also rewrites the tracked `.mcp.json`. Don't commit that change.
