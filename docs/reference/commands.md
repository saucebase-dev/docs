---
title: Commands
description: Reference of the Saucebase artisan commands, the app's Composer and npm scripts, and the Taskfile tasks.
---

# Commands

## Introduction

This page lists the commands a Saucebase app adds to a Laravel app: artisan commands from core and the module loader, the app's Composer and npm scripts, and the tasks in `Taskfile.yml`. Laravel's own commands (`migrate`, `test`, `queue:work`) work as usual and are not repeated here. The `saucebase` command that creates new apps (`saucebase new`) is covered in [Installation](../getting-started/installation.md). It also adds modules to one: `saucebase add <module>` is short for `php artisan saucebase:module-install <module>`.

Run `php artisan <command> --help` for every option of a command.

## Artisan commands

### Modules

| Command | Description |
| --- | --- |
| `saucebase:module-install [modules...]` | Installs modules and sets them up: Composer, patches, migrations, seeders. Without a name, pick from a list. See [Modules](../core/modules.md#installing-a-module). |
| `saucebase:module-setup <modules...>` | Sets up modules that are already in `modules/`: patches, migrations, seeders, the module's own install steps. Safe to run again. Hidden from `php artisan list`. |
| `saucebase:module-remove <module>` | Removes a module: reverses its patches, runs `composer remove`, and takes it out of `Taskfile.yml`. Its tables and settings stay in the database. See [Removing a module](../core/modules.md#removing-a-module). |
| `saucebase:module-disable-updates <modules...>` | Keeps modules at their current version when you run `composer update`. Short form: `saucebase disable-updates`. See [Turning a module's updates off](../core/modules.md#turning-a-modules-updates-off). |
| `saucebase:module-enable-updates <modules...>` | Lets `composer update` update those modules again. Short form: `saucebase enable-updates`. |
| `saucebase:recipe [module] [recipe]` | Creates a new module (recipe `basic`) or template (recipe `template`). See [Building modules](../core/building-modules.md). |
| `modules:seed` | Runs every module's `DatabaseSeeder`, and a state's seeders with `--state`. See [Seeding sample data](../core/modules.md#seeding-sample-data). |
| `modules:demo-accounts` | Lists the demo accounts a state creates. They sign in with `DEMO_PASSWORD` from `.env`. |
| `modules:boost` | Registers each module's AI guidelines and skills with Laravel Boost. See [AI agents](../core/ai-agents.md). |
| `module:generate-types [modules...]` | Writes TypeScript types for a module's PHP enums and data classes marked `#[TypeScript]`, to `modules/<name>/resources/js/types/generated.d.ts`. Without a name, it asks which modules. |
| `saucebase:taskfile-sync` | Rewrites the module list in `Taskfile.yml` to match the installed modules that have a `Taskfile.yml`. Needs the `BEGIN MODULES` and `END MODULES` lines. |

Key options:

| Command | Option | Description |
| --- | --- | --- |
| `saucebase:module-install` | `--state=<state>` | Also seed a state, such as `showcase`. |
| `saucebase:module-install` | `--set=<module>.<key>=<value>` | Set an install setting, such as `auth.registration_enabled=false`. Repeatable. |
| `saucebase:module-install` | `--force` | Seed in production without asking. |
| `saucebase:module-setup` | `--state`, `--force` | As for `saucebase:module-install`. |
| `saucebase:module-setup` | `--configure` | Set the modules' install settings: can ask for them, and saves those given with `--set`. `saucebase:module-install` always adds it. |
| `saucebase:module-setup` | `--set=<module>.<key>=<value>` | An install setting (saved only with `--configure`), or an option for the module's own install command. |
| `saucebase:recipe` | `--vendor=<vendor>` | The Composer vendor of the new package. Default: `modules`. |
| `saucebase:recipe` | `--type=<type>` | The Composer package type. Default: `laravel-module`. |
| `modules:seed` | `--module=<name>` | Seed only this module. Repeatable. |
| `modules:seed` | `--state=<state>` | Also run each module's seeder for this state (`showcase`, `default`). |
| `modules:seed` | `--force` | Seed in production without asking. |
| `modules:demo-accounts` | `--state=<state>` | The state to list. Default: `showcase`. |
| `modules:demo-accounts` | `--json` | Print JSON. |
| `module:generate-types` | `--all`, `-a` | Every installed module. |

### Templates and install

| Command | Description |
| --- | --- |
| `saucebase:install [vue\|react]` | Installs Saucebase into a Laravel app: the starter UI for your stack and the app files. `--force` replaces existing files without asking. See [Installation](../getting-started/installation.md). |
| `saucebase:template-install <template>` | Installs a template into a new app. Options: `--state`, `--set`, `--force`. See [Templates](../core/templates.md). |
| `saucebase:template-capture [files...]` | In an app that builds a template, copies app files into the template's `stubs/`. With no files, refreshes every stub. `--check` fails when a stub is out of date, without writing. `--restore` copies the stubs for your stack back into the app. |

### Module loader

These come from [internachi/modular](https://github.com/InterNACHI/modular), which loads the modules:

| Command | Description |
| --- | --- |
| `modules:list` | Lists the installed modules. |
| `modules:cache` | Caches the module list, for production. |
| `modules:clear` | Removes that cache. |
| `make:<type> --module=<name>` | Laravel's generators, inside a module: `php artisan make:model Entry --module=changelog`. |

To create a module, use `saucebase:recipe`, not the module loader's `make:module`: the recipe adds the service provider, pages, and tests Saucebase expects.

### Testing

| Command | Description |
| --- | --- |
| `playwright:env [environment]` | Writes `.env.e2e` (`.env.<environment>`), the env file the Playwright suite runs on, from your `.env`. `--url` sets its `APP_URL` (default `http://localhost:8100`). `--force` replaces an existing file; `--backup` backs it up first, then replaces it. See [Testing](../development/testing.md). |

Modules add their own commands, such as `auth:make-admin`. Each module's page lists them.

## Composer scripts

Your app's `composer.json` comes from Laravel, with a few lines added by Saucebase.

| Script | Description |
| --- | --- |
| `composer setup` | First setup of a cloned app: installs dependencies, creates `.env` and the app key, migrates, installs npm packages, and builds the frontend. |
| `composer dev` | Runs the app server, queue worker, logs, and Vite together. |
| `composer test` | Clears the config cache, then runs `php artisan test`. |

After every `composer install`, `update`, and `dump-autoload`, Saucebase runs `php artisan filament:upgrade`, `php artisan module:generate-types --all`, and `php artisan modules:boost`.

## npm scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Starts the Vite dev server, with hot reload. |
| `npm run host` | Same, reachable from other devices on your network. |
| `npm run build` | Production build, for the browser and for server-side rendering. |
| `npm run preview` | Serves the production build. |
| `npm run lint` | ESLint, with fixes, on `resources/js` and every module. |
| `npm run format` | Prettier on `resources/js`, `resources/css`, and every module. |
| `npm run format:check` | Same, but only checks. |
| `npm run test:unit` | Frontend unit tests (Vitest). |
| `npm run test:e2e` | Playwright end-to-end tests. Also `test:e2e:ui`, `test:e2e:headed`, `test:e2e:debug`, and `test:e2e:report`. |
| `npm run storybook` | Starts Storybook on port 6006. |
| `npm run storybook:build` | Builds Storybook to `storage/storybook`. |
| `npm run test:stories` | Runs every story as a test. |

## Taskfile

`Taskfile.yml` gives the common jobs short names, such as `task db:reset` and `task blog:test:php`. Run `npx task --list` to see them all. The [Taskfile](../development/taskfile.md) page lists every task, how to run them in a container, and how module tasks are added.
