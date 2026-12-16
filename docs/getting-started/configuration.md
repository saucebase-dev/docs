---
title: Configuration
description: The .env values you set in a Saucebase app, and the site settings you change in the admin panel instead.
---

# Configuration

## Introduction

A Saucebase app is configured in two places. The `.env` file holds what differs per environment: URLs, the database, mail and API keys. The admin panel holds site settings that an admin changes while the app runs: the site name, logos, SEO and languages.

The installer writes a working `.env` for you. This page covers the values you are most likely to change. Everything else is standard Laravel: see the [Laravel configuration docs](https://laravel.com/docs/configuration).

## Environment variables

### App values

| Variable | What it does |
| --- | --- |
| `APP_NAME` | The app's name. The installer sets it from `--app-name`, or from the folder name. It is also the first site name in the admin panel (see [Site settings](#site-settings)). |
| `APP_URL` | The address of your app, used in links and emails. The installer sets it for your driver. Change it when you deploy. |
| `VITE_SAUCEBASE_CATALOG_URL` | Where the welcome page reads the list of Saucebase modules from. Leave it out of `.env` for Saucebase's public catalog, `https://catalog.saucebase.dev/v1.json`: set but empty, the page finds no modules. The visitor's browser fetches it, so the page never waits on it. It is read when the frontend is built: run `npm run build` after a change. |
| `DEMO_PASSWORD` | The password of every demo account. When demo content is seeded and it is empty, a random password is made and saved here. |

:::danger
Do not seed demo content in production. The demo accounts include admins, and anyone who knows `DEMO_PASSWORD` can sign in as them.
:::

The installer also writes `APP_HOST` and `APP_SLUG`. Only the installer reads them: `APP_HOST` is the hostname it offers when you run `saucebase install` again, and on Docker the database is named after `APP_SLUG`. You rarely change them. Changing `APP_SLUG` does not rename an existing database.

### Database and mail

The installer chooses these for your driver:

| Driver | Database | Mail |
| --- | --- | --- |
| Docker | MySQL in the `mysql` container (`DB_HOST=mysql`) | Mailpit (`MAIL_MAILER=smtp`, `MAIL_HOST=mailpit`) |
| Native, Herd, Lerd | SQLite (`DB_CONNECTION=sqlite`) | `MAIL_MAILER=log`: emails go to `storage/logs/laravel.log` |

For production, set your real database and mail service, as in any Laravel app.

### Queue and scheduler

Queued jobs use Laravel's `database` queue, and modules schedule tasks. For example, Billing ends grace periods on a schedule. Both need a process running:

| Driver | Queue worker | Scheduler |
| --- | --- | --- |
| Docker | The `queue` container | Run `docker compose exec app php artisan schedule:work` |
| Native | `composer dev` | Run `php artisan schedule:work` |
| Herd | Run `php artisan queue:listen` | Run `php artisan schedule:work` |
| Lerd | Lerd runs it, unless you said no to the workers at install (`--workers=no`) | Lerd runs it, unless you said no to the workers at install |

On native PHP and Herd, `task workers` runs both together ([Task](https://taskfile.dev) must be installed). In production, run a queue worker and add the scheduler's cron entry, as the [Laravel scheduling docs](https://laravel.com/docs/scheduling#running-the-scheduler) describe.

### Module values

Some modules need keys from outside services. Add them when you install the module:

| Module | Variables |
| --- | --- |
| [Auth](../modules/auth.md) | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` for social login. The callback URL is your `APP_URL` followed by `/auth/socialite/google/callback` or `/auth/socialite/github/callback`. Turn the provider on under **Settings → Authentication**. |
| [Billing](../modules/billing.md) | `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET` |
| [AI Chat](../modules/ai-chat.md) | A provider key such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`, or set it under **Settings → AI chat**. `AI_CHAT_TEST_MODE=true` answers with demo replies, so you can try it without a key. Test mode never runs in production. |
| [Themes](../modules/themes.md) | `THEMES_ENABLED` and `THEMES_WRITABLE`, both on only in the `local` environment by default |

The other public modules need no keys. Each module page lists all of its settings.

## Site settings

Site settings live in the admin panel at `/admin`, under **Settings**. An admin changes them without a deploy, and they are stored in the database. A user needs the `manage settings` permission to see these pages.

| Page | What you set |
| --- | --- |
| **General** | Site name, tagline and description, and the logo and icon for light and dark backgrounds |
| **SEO** | Whether to publish `sitemap.xml` and `robots.txt`, and the `robots.txt` rules |
| **Localization** | Which languages users can pick, and the default language |

The site name starts as `APP_NAME` when you first run the migrations. After that, change it under **General**: editing `APP_NAME` no longer changes it.

A language appears under **Localization** when your app or a module has translations for it: a `lang/<locale>/` folder or a `lang/<locale>.json` file.

Modules add their own pages under **Settings**. For example, Auth adds **Authentication**, Billing adds **Billing** and AI Chat adds **AI chat**. A module page can ask for its own permission instead: the Billing page asks for `manage billing`.

See [Settings](../core/settings.md) for how settings work and how a module adds its own.
