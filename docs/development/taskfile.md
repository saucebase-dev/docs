---
title: Taskfile
description: Run common jobs with short commands. The tasks in your app's Taskfile.yml, module tasks, Docker, and your own tasks.
---

# Taskfile

## Introduction

[Task](https://taskfile.dev) is a task runner: it gives long commands short names. Your app's `Taskfile.yml` has tasks for development, tests, the database and translations. Each installed module adds its own tasks.

## Installing Task

Your app has Task as an npm dev dependency (`@go-task/cli`). After `npm install`, run it with `npx`:

```bash
npx task --list
```

The first run downloads the Task binary. To type `task` instead of `npx task`, install it globally:

```bash
npm install -g @go-task/cli
```

[taskfile.dev](https://taskfile.dev) lists other ways to install it. The examples on this page use `task`.

## Running a task

```bash
task --list                                # every task, with what it does
task test:php
task test:php -- --filter=DashboardTest    # arguments after -- go to the command
task translation:export LOCALE=pt_BR       # some tasks need a variable
```

## Your app's tasks

| Task | Runs |
| --- | --- |
| `task dev` | `npm run dev` |
| `task serve` | `composer dev`: the server, queue worker, logs and Vite |
| `task queue` | `php artisan queue:listen --tries=1 --timeout=0`. Restarts when your code changes |
| `task schedule` | `php artisan schedule:work` |
| `task workers` | `queue` and `schedule` together. When one stops, both stop |
| `task build` | `npm run build` |
| `task artisan -- <command>` | `php artisan <command>`, for example `task artisan -- route:list` |
| `task composer -- <command>` | `composer <command>` |
| `task lint` | `vendor/bin/pint`, then `npm run lint`. Both fix files in place |
| `task format` | `npm run format` |
| `task analyse` | `vendor/bin/phpstan analyse --memory-limit=2G` |
| `task test:php` | `php artisan test` |
| `task test:unit` | `npm run test:unit` |
| `task test:e2e` | `npm run test:e2e` |
| `task test:e2e:single` | `npm run test:e2e -- --workers=1 --max-failures=1` |
| `task db:reset` | `php artisan migrate:fresh --seed`, then `php artisan modules:seed`. Asks first: it erases all data |
| `task db:reset:showcase` | The same, but seeds the `showcase` sample data. Asks first |
| `task db:seed:showcase` | `php artisan modules:seed --state=showcase` |
| `task translation:export LOCALE=<locale>` | `php artisan translatable:export <locale>` |
| `task translation:missing LOCALE=<locale>` | `php artisan translatable:inspect-translations <locale>` |
| `task check` | `lint`, `analyse`, `test:php`, then `test:e2e`. Stops at the first failure |

[Testing](testing.md) explains the test tasks. [Modules](../core/modules.md#seeding-sample-data) explains seed states.

:::note `task analyse` and `task check` need PHPStan
A new app doesn't have PHPStan yet, so both tasks fail at `analyse`. Install [Larastan](https://github.com/larastan/larastan), PHPStan for Laravel:

```bash
composer require --dev larastan/larastan
```

Then add a `phpstan.neon` to your app's root. This one checks your app and your modules at level 5:

```yaml title="phpstan.neon"
includes:
    - vendor/larastan/larastan/extension.neon

parameters:
    level: 5
    paths:
        - app/
        - modules/
    excludePaths:
        - modules/*/vendor/*
    # Larastan reads model columns from the migrations. Core and the modules have their own.
    databaseMigrationsPath:
        - database/migrations
        - vendor/saucebase/core/database/migrations
        - modules/*/database/migrations
    # Larastan expects env() only in config/. Module config files live in modules/*/config/.
    ignoreErrors:
        - identifier: larastan.noEnvCallsOutsideOfConfig
          paths:
              - modules/*/config/*.php
```
:::

:::note The translation tasks need a package
`task translation:export` and `task translation:missing` run commands from `kkomelin/laravel-translatable-string-exporter`, which a new app doesn't have. Install it as [Translations](../core/translations.md) shows.
:::

## Running tasks in Docker

The tasks that run PHP in your app put the `APP` variable before the command. These are `queue`, `schedule`, `artisan`, `composer`, and the `db:*` and `translation:*` tasks. `APP` is empty, so they run on your machine.

When your app runs in Docker, set `APP` at the top of `Taskfile.yml`. `saucebase new --driver=docker` does this for you:

```yaml title="Taskfile.yml"
vars:
  APP: 'docker compose exec app'
```

Now `task artisan -- migrate` runs `docker compose exec app php artisan migrate`. The other tasks, such as `dev`, `build`, `lint` and the tests, still run on your machine. For the tests this is what you want: never run them inside the container (see [Testing](testing.md)).

You can also set `APP` for one run, as in `task db:reset APP="docker compose exec app"`. This only reaches your app's own tasks. Module tasks read `APP` from `Taskfile.yml`.

## Module tasks

A module can ship its own `Taskfile.yml`. `saucebase:module-install` adds it to your app's `Taskfile.yml`, between the `BEGIN MODULES` and `END MODULES` lines. `saucebase:recipe` does the same for a module you create:

```yaml title="Taskfile.yml"
includes:
    # ── BEGIN MODULES ────────────────────────────────────────────────
    # saucebase:module-install adds each installed module's tasks here.
    blog:
        taskfile: ./modules/blog/Taskfile.yml
        optional: true
    # ── END MODULES ──────────────────────────────────────────────────
```

Run a module's task with the module's name in front:

```bash
task blog:test:php
task blog:test:e2e
```

Most modules have these tasks. Some add more, such as `task billing:webhook:stripe:listen`. Run `task --list` to see them.

| Task | Runs |
| --- | --- |
| `task <module>:test:php` | The module's PHPUnit tests |
| `task <module>:test:e2e` | The module's Playwright tests |
| `task <module>:db:seed:showcase` | `php artisan modules:seed --module=<module> --state=showcase` |
| `task <module>:types:generate` | `php artisan module:generate-types <module>` |

`optional: true` lets Task skip a module whose folder is gone. If the list gets out of step with `modules/`, for example after you remove a module, write it again:

```bash
php artisan saucebase:taskfile-sync
```

The command replaces everything between the two lines with the installed modules that have a `Taskfile.yml`. Keep your own lines outside them. It fails if the lines are missing.

## Adding your own task

Add your task under `tasks:` in `Taskfile.yml`. Put `{{.APP}}` before PHP commands, so the task also works in Docker:

```yaml title="Taskfile.yml"
tasks:
    # ...

    demo-accounts:
        desc: List the demo accounts and what they show
        cmd: '{{.APP}} php artisan modules:demo-accounts'
```

`task --list` shows only tasks with a `desc`. To pass on what comes after `--`, add `{{.CLI_ARGS}}` to the command, as `test:php` does. The [Task docs](https://taskfile.dev) cover everything else a task can do.
