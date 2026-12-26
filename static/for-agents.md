# Saucebase for Agents

This page is for AI coding agents that help a developer create or work on a Saucebase app.
Human docs: https://docs.saucebase.dev/

## Is this a Saucebase app?

Check for `saucebase.json` in the project root. If it exists, read its `framework` key (`vue` or
`react`) and go to the user's task. If not, create the app below.

## Create the app

Ask the user for an app name and a frontend framework (Vue or React). Ask about modules only if
they already know; otherwise install all of them or none. Then run:

```bash
composer global require saucebase/installer
saucebase new <name> --driver=native --stack=vue --all-modules --demo --no-interaction
```

- Use `--stack=react` for React, `--modules=auth,billing` for some modules, `--modules=none` for none.
- `--demo` adds demo content and demo accounts. Leave it out for an empty app.
- `--driver` is `native`, `docker`, `herd` or `lerd`. Use the one the user has; `native` needs only PHP and Composer.
- Composer's global bin folder must be on `PATH` (`composer global config bin-dir --absolute`).
- Without PHP, the user can run `curl -fsSL https://install.saucebase.dev | bash -s -- <name>` in their own terminal (it is interactive).

The CLI prints the URL and the next steps.

## After creating the app

1. Set up Boost, so you get the Saucebase guidelines and skills. `boost:install` asks which agents to set up:

```bash
php artisan boost:install
php artisan modules:boost
php artisan boost:update
```

   Then read the `AGENTS.md` (or `CLAUDE.md`) that Boost wrote in the app root.
2. On the native driver, tell the user to run `composer dev` in their own terminal (server, queue, logs and Vite). Do not run it yourself; it never exits. Other drivers serve the app already; the user runs `npm run dev` for live frontend changes.
3. Signing in needs the Auth module. With `--demo`, the admin is `chef@saucebase.dev` and the password is `DEMO_PASSWORD` in `.env`. Without it, the user registers at `/auth/register`, then you run `php artisan auth:make-admin <email>`. The admin panel is at `/admin`.

## Rules

- Read `saucebase.json` before writing frontend code. Write Vue 3 (`<script setup>`) or React (`.tsx`, hooks) to match. Never both.
- Check `modules/` before building a feature: it may already exist in an installed module.
- Module code in `modules/<name>/` is the app's own code. Edit it there.
- Add a module with `php artisan saucebase:module-install <name>` (`saucebase add <name>` is the short form, with the `saucebase` CLI 3.13 or later), then `npm install && npm run build`. Never copy module files by hand.
- Remove a module with `php artisan saucebase:module-remove <name>`, then `npm install && npm run build`. Never delete its folder by hand.
- `skip-updates` in `saucebase.json` lists modules the developer keeps at their version. Do not take one off the list, or update it another way, unless asked.
- Create a module with `php artisan saucebase:recipe <Name>`.
- Check permissions, never role names (`can('manage blog')`, not `hasRole('admin')`).
- Send signed-in users to `route('home')` or `Home::url(...)`, never `route('dashboard')`.
- Text people read goes through `__()` / `t()` with the English sentence as the key.
- Run tests on the host, never inside a Docker container: the container's env vars point tests at the real database.

## Where things live

| What | Where |
| --- | --- |
| App pages | `resources/js/pages/` (render with `Inertia::render('Dashboard')`) |
| App components, layouts | `resources/js/components/`, `resources/js/layouts/` |
| A module's PHP code | `modules/<name>/src/` (namespace `Modules\<Name>`) |
| A module's pages | `modules/<name>/resources/js/pages/` (render with `Inertia::render('Blog::Index')`) |
| A module's migrations, seeders | `modules/<name>/database/` |
| A module's agent context | `modules/<name>/resources/boost/` |

Frontend import aliases:

| Alias | Points to |
| --- | --- |
| `@/` | `resources/js/` |
| `@saucebase/core/` | Saucebase helpers for both frameworks |
| `@saucebase/vue/` or `@saucebase/react/` | Saucebase composables (Vue) or hooks (React) |
| `@modules/` | `modules/` |

## Commands

```bash
php artisan saucebase:module-install <name>   # add a module and set it up
php artisan saucebase:module-remove <name>    # remove a module (its tables and settings stay)
php artisan modules:list                      # installed modules
php artisan modules:seed --state=showcase     # demo content of the installed modules
php artisan modules:demo-accounts             # demo accounts and what they show
php artisan saucebase:recipe <Name>           # create a module
php artisan auth:make-admin <email>           # make a user an admin (Auth module)
php artisan test                              # PHP tests
npm run test:unit                             # Vitest, lib/ code (a new app needs vitest.config.ts, see Testing docs)
npm run build                                 # production build of the frontend
```

More: https://docs.saucebase.dev/
