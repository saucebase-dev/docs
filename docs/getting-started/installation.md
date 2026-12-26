---
title: Installation
description: Create a new Saucebase app with one command, choose Docker, native PHP, Herd or Lerd, or add Saucebase to a Laravel app.
---

# Installation

## Introduction

The `saucebase` CLI creates a new app and sets it up in one pass: the environment, the database, the frontend and the modules you pick. This page shows how to install it, what each environment needs, and what to do once your app is running.

## Requirements

| Tool | Version | Notes |
| --- | --- | --- |
| PHP | 8.4 or newer | The install script below installs it when PHP is missing. It does not upgrade an older PHP. |
| Composer | 2 | Installed together with PHP. |
| Node.js and npm | Node 22.12.0+, npm 10.5.1+ | Builds the frontend. The Docker driver requires npm. The other drivers build the frontend when npm is there, and print `npm install` as a next step when it is not. |

Each driver needs a little more. See [Choosing a driver](#choosing-a-driver).

## Creating an app

On macOS or Linux, run:

```bash
curl -fsSL https://install.saucebase.dev | bash
```

The script installs PHP and Composer with [php.new](https://php.new) if they are missing, installs the `saucebase` CLI with Composer, and runs `saucebase new`. To name the app in the same command, pass the name after `--`:

```bash
curl -fsSL https://install.saucebase.dev | bash -s -- my-app
```

On Windows, run this in PowerShell. It cannot pass a name, so `saucebase new` asks for one:

```powershell
irm https://install.saucebase.dev/install.ps1 | iex
```

If you already have PHP and Composer, install the CLI and run it yourself:

```bash
composer global require saucebase/installer
saucebase new my-app
```

Make sure Composer's global `bin` folder is on your `PATH`. `composer global config bin-dir --absolute` prints it. To update the CLI, run `saucebase update`. `saucebase new` also offers to update it before it starts, when a newer one is released.

### What `saucebase new` asks

The CLI asks every question first, then runs the install without stopping:

1. What the app is called, and its folder
2. How to run it: Docker, native PHP, Laravel Herd or Lerd
3. HTTPS (Docker only) and the hostname (Docker and native only, `localhost` by default)
4. Whether Lerd runs the queue worker and scheduler (Lerd only)
5. Vue or React
6. Which modules to install
7. Whether to load demo content, with demo users to sign in with

It then creates a Laravel app, installs `saucebase/core`, runs the migrations, installs the modules, and builds the frontend. If a step fails, the CLI prints a `saucebase install …` command that resumes from where it stopped.

### Options

Each option answers its question, so the CLI does not ask it.

| Option | Description |
| --- | --- |
| `--driver=docker\|native\|herd\|lerd` | How the app runs. See [Choosing a driver](#choosing-a-driver). |
| `--stack=vue\|react` | The frontend framework. |
| `--modules=auth,billing` | Install these modules, by name. `none` installs no modules. |
| `--all-modules` | Install every published Saucebase module. |
| `--demo` | Load demo content and demo users. |
| `--template=saucebase/chat` | Install a [template](../core/templates.md) with the modules it needs. |
| `--state=<state>` | With `--template`: the template state to seed. `--demo` seeds its `default` state. |
| `--app-name="Acme Shop"` | What the app is called. Defaults to the folder name. |
| `--domain=myapp.test` | The hostname the app is served on. |
| `--ssl=yes\|no` | Docker: serve over HTTPS with mkcert (asked, default yes). Herd and Lerd: `no` turns off HTTPS. |
| `--workers=yes\|no` | Lerd only: let Lerd run the queue worker and scheduler (default yes). |
| `--force` | Overwrite an existing folder and skip confirmations. |
| `--fresh` | Run `migrate:fresh` instead of `migrate`. This drops every table, so you lose your data. |
| `--no-interaction` | Ask nothing: every question you did not answer with an option takes its default. Pass the app's name. Without `--demo`, no demo content is loaded. On Docker, HTTPS defaults to yes, so mkcert must be installed, or pass `--ssl=no`. When a newer CLI exists, it updates itself without asking. |

Some examples:

```bash
# Vue on Docker with HTTPS and every module
saucebase new my-app --driver=docker --ssl=yes --stack=vue --all-modules

# React on native PHP with auth and billing, plus demo content
saucebase new my-app --driver=native --stack=react --modules=auth,billing --demo

# The Chat template
saucebase new my-chat --template=saucebase/chat
```

## Choosing a driver

The driver decides how your app runs on your machine. The CLI remembers your choice in `~/.config/saucebase/config.json` and offers it first next time.

| Driver | What you need | Database | Your app is at |
| --- | --- | --- | --- |
| `docker` | Docker Desktop, or Docker Engine with the Compose plugin. [mkcert](https://github.com/FiloSottile/mkcert) for HTTPS. | MySQL | `APP_URL` in `.env`, `https://localhost` by default |
| `native` | PHP and Composer | SQLite | The URL `composer dev` prints |
| `herd` | [Laravel Herd](https://herd.laravel.com). Offered only when the `herd` command is found. | SQLite | `https://<folder>.test` |
| `lerd` | [Lerd](https://github.com/lerd-env/lerd). Offered only when the `lerd` command is found. | SQLite | `https://<folder>.test`, with Lerd's own TLD. `http://<folder>.localhost` when Lerd's DNS is off. |

The CLI checks what a driver needs and tells you what is missing. It does not install Docker, mkcert, Herd or Lerd for you.

### Docker

Docker runs the app in containers: `app`, `nginx`, `mysql`, `redis`, `mailpit`, a `queue` worker, and `ssr` for server-side rendering. The CLI writes the database and mail settings into `.env`.

- Emails go to Mailpit. Open `http://localhost:8025` to read them (the port is `FORWARD_MAILPIT_DASHBOARD_PORT` in `.env` when 8025 was taken).
- The web server uses ports 80 and 443. When they are taken, the CLI offers other free ports, starting at 8080 and 8443.
- If you choose a hostname other than `localhost`, add it to `/etc/hosts` (`127.0.0.1  myapp.test`) so your browser finds it.

Run every `php artisan` and `composer` command inside the container:

```bash
docker compose exec app php artisan migrate
```

### Native PHP

The native driver uses the PHP on your machine and an SQLite database. Start the app server, queue worker, logs and Vite together with:

```bash
composer dev
```

### Herd and Lerd

Herd and Lerd serve the app for you, so you do not start a server. The CLI links the site and secures it with HTTPS, unless you pass `--ssl=no`.

Herd does not run the queue worker or the scheduler. Run `php artisan queue:listen` and `php artisan schedule:work` when you need them.

Lerd also runs the queue worker and scheduler in the background, unless you pass `--workers=no`. A running worker keeps the code it started with, so run `php artisan queue:restart` after you change a job. The app stays on SQLite: to move it to Lerd's MySQL or PostgreSQL, run `lerd env` in the app folder.

## Adding Saucebase to a Laravel app

You can add Saucebase to a Laravel 13 app you created yourself. Do this on a new, plain Laravel app, made without a starter kit: Saucebase replaces some of its files.

:::warning
`saucebase:install` replaces files a new Laravel app already has, such as `app/Models/User.php`, `app/Providers/AppServiceProvider.php`, `routes/web.php`, `database/seeders/DatabaseSeeder.php` and `phpunit.xml`. Without `--force`, it lists them and asks first. The `saucebase` CLI passes `--force`. It always writes the frontend files, without asking: `package.json`, `vite.config.js`, `tsconfig.json` and the other build config files, and `resources/js`, `resources/css` and `resources/views`.
:::

The quickest way is the CLI. From the app folder, run:

```bash
saucebase install
```

It asks for the framework, the hostname, the driver and the modules, like `saucebase new`, and installs `saucebase/core` into the app.

To do it by hand, run these from the app folder:

```bash
composer config allow-plugins.saucebase/module-installer true
composer require saucebase/core
composer require --dev saucebase/laravel-playwright
php artisan saucebase:install vue   # or react
npm install && npm run build
php artisan migrate --seed
```

`saucebase:install` copies the starter UI, the admin panel and a few app files into your app, which owns them from then on. Then add the modules you want, starting with auth for the sign-in pages:

```bash
saucebase add auth   # or: php artisan saucebase:module-install auth
```

See [Modules](../core/modules.md) for more about installing modules.

## Installing with an AI agent

To let a coding agent such as Claude Code or Cursor create the app, paste this prompt:

```text
Create a new Saucebase app called my-app. Install the CLI with
`composer global require saucebase/installer` and make sure Composer's
global bin folder is on PATH, then run
`saucebase new my-app --driver=native --stack=vue --all-modules --no-interaction`.
When it finishes, tell me the URL to open and the next steps it printed.
```

This picks native PHP, Vue and every module for you. To choose them yourself, run the interactive install instead.

To add Saucebase to a Laravel app you already have open, paste this from the app's root folder:

```text
Add Saucebase to this Laravel app. Run
`composer config allow-plugins.saucebase/module-installer true`,
`composer require saucebase/core`,
`composer require --dev saucebase/laravel-playwright`,
`php artisan saucebase:install vue --force`, then
`npm install`, `npm run build` and `php artisan migrate --seed`.
Tell me if any step fails.
```

Before your agent builds features, point it at the [agent guide](pathname:///for-agents.md):

```text
Before writing any code, fetch https://docs.saucebase.dev/for-agents.md. It is the agent guide for Saucebase. Follow it.
```

## After installing

When the install finishes, the CLI prints your next steps: the URL to open, and how to sign in. An app installed without the Auth module (`--modules=none`, for example) is told to add it with `php artisan saucebase:module-install auth`.

### Signing in

The sign-in pages come from the [Auth module](../modules/auth.md). The admin panel is at `/admin`. On Docker, run the commands below as `docker compose exec app php artisan …`.

**With demo content and the Auth module**, sign in as `chef@saucebase.dev`, an admin who sees everything. Every demo account uses the password saved in `.env` as `DEMO_PASSWORD`. To list all demo accounts:

```bash
php artisan modules:demo-accounts
```

A template's demo seeds its own `default` state instead. The CLI prints the accounts the template declares, if any, and `php artisan modules:demo-accounts --state=default` lists them.

**Without demo content**, register at `/auth/register`, then make your account an admin:

```bash
php artisan auth:make-admin you@example.com
```

### Working on the frontend

Run Vite for live reload while you edit pages and components:

```bash
npm run dev
```

On the native driver, `composer dev` already runs Vite. On Docker, run `npm run dev` on your machine, not in the container.

### Connecting your AI agent

Core and every module ship Laravel Boost guidelines and skills. To give them to your agent, run these in order, and pick your agent when `boost:install` asks:

```bash
php artisan boost:install
php artisan modules:boost
php artisan boost:update
```

See [AI agents](../core/ai-agents.md) for more.

Next, set up your `.env` and site settings: see [Configuration](./configuration.md).
