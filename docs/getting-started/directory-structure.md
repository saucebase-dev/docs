---
title: Directory Structure
description: The folders and files of a new Saucebase app, what each one holds, and where modules and the starter UI live.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Directory Structure

## Introduction

A Saucebase app is a Laravel app. It has the usual Laravel folders, plus the starter UI, the admin panel and a `modules/` folder, which `saucebase:install` adds. This page shows what a new app looks like and what each part is for. For the standard Laravel folders, see the [Laravel directory structure](https://laravel.com/docs/structure).

## The app

This tree shows the main files Saucebase adds to a Laravel app or replaces in it. Folders such as `bootstrap/`, `config/` and `storage/` are standard Laravel.

```
my-app/
├── app/
│   ├── Filament/Admin/Widgets/      # Dashboard widgets for the admin panel
│   ├── Http/Controllers/            # IndexController (home, terms, privacy), DashboardController
│   ├── Models/User.php
│   └── Providers/
│       ├── AppServiceProvider.php
│       └── Filament/AdminPanelProvider.php   # The admin panel at /admin
├── database/seeders/DatabaseSeeder.php       # Seeds the roles and permissions
├── lang/en/                         # Your translations
├── modules/                         # Installed modules, one folder each
├── public/
│   ├── icons/                       # Favicons
│   ├── images/                      # Default logo and icon
│   └── site.webmanifest
├── resources/
│   ├── css/
│   │   ├── app.css
│   │   ├── theme.css                # Colors, fonts, radius and shadows
│   │   └── filament/admin/theme.css # The admin panel's theme
│   ├── js/                          # The starter UI (see below)
│   └── views/app.blade.php          # The HTML shell for the app's pages
├── routes/
│   ├── web.php
│   ├── navigation.php               # Header, sidebar and user menu links
│   └── breadcrumbs.php
├── tests/
│   ├── Support/                     # Test helpers
│   └── e2e/                         # Playwright setup, fixtures and helpers
├── vendor/                          # saucebase/core lives here
├── .env.e2e                         # The E2E test environment
├── playwright.config.ts
├── saucebase.json                   # Project settings: framework, template, SSR, skipped updates
├── Taskfile.yml                     # Shortcuts for common commands
├── components.json                  # shadcn settings
├── composer.json
├── eslint.config.js
├── package.json
├── tsconfig.json
└── vite.config.js
```

The starter UI in `resources/js` depends on the framework you chose:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```
resources/js/
├── .storybook/              # Storybook config
├── app.ts                   # The frontend entry point
├── components/              # Header, footer, sidebar and more
│   └── ui/                  # shadcn components
├── composables/
├── layouts/                 # SiteLayout, AppLayout, CardLayout
├── lib/
├── pages/                   # Index, Dashboard, Settings, Terms, Privacy, Error
└── types/
```

</TabItem>
<TabItem value="react" label="React">

```
resources/js/
├── .storybook/              # Storybook config
├── app.tsx                  # The frontend entry point
├── components/              # Header, footer, sidebar and more
│   └── ui/                  # shadcn components
├── hooks/
├── layouts/                 # SiteLayout, AppLayout, AppSidebar, CardLayout
├── lib/
├── pages/                   # Index, Dashboard, Settings, Terms, Privacy, Error
└── types/
```

</TabItem>
</Tabs>

The starter UI in `resources/` and the files in `app/` are yours. Change them like any other file in your app. The shared library stays in `vendor/saucebase/core`, and you import from it.

## Key files and folders

### `modules/`

Each module you install gets its own folder here, named after its package: `saucebase/auth` goes in `modules/auth`. The code is yours to change. When you update a module, Composer merges the new version with your changes. When both changed the same lines, it marks the conflict in the file for you to fix. See [Modules](../core/modules.md). A [template](../core/templates.md) installs into `modules/` too.

### `saucebase.json`

Records the frontend framework the app was installed with:

```json title="saucebase.json"
{
    "framework": "vue"
}
```

Modules read it to install their Vue or React files. Do not change `framework` by hand: the starter UI in `resources/js` was installed for this framework.

Three more keys can appear. `template` names the template this app builds, such as `"template": "chat"`. `saucebase:recipe` sets it when you start building a template. An app installed from a template does not have this key. `"ssr": false` turns server-side rendering off for every page. `skip-updates` lists the modules that `composer update` leaves at their version. See [Modules](../core/modules.md#turning-a-modules-updates-off), [Templates](../core/templates.md), and [SSR](../core/ssr.md).

### `composer.json`

`saucebase:install` adds two things here. A `modules/*` path repository lets Composer find a module you write yourself in `modules/`. And `post-autoload-dump` scripts run after each Composer run: they refresh the admin panel assets and regenerate each module's TypeScript types, AI guidelines and skills.

### `routes/navigation.php`

Adds links to the landing header, the app sidebar and the user menu. Modules add their own links in their own `routes/navigation.php`. See [Navigation](../core/navigation.md).

### `.env.e2e`

The environment for Playwright tests. By default it has its own SQLite database and port, so `npm run test:e2e` does not use your app's data. `saucebase:install` creates it, and `php artisan playwright:env` creates it again. See [Testing](../development/testing.md).

### `Taskfile.yml`

Shortcuts for [Task](https://taskfile.dev), such as `task dev`, `task test:php` and `task artisan -- route:list`. Each installed module adds its own tasks. Run `task --list` to see them all.

## Docker files

When you install with `--driver=docker`, the installer adds these:

```
my-app/
├── docker/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── php.ini
│   ├── xdebug.ini
│   └── ssl/                 # mkcert certificates, when HTTPS is on
└── docker-compose.yml       # app, nginx, mysql, redis, mailpit, queue, ssr
```

## Inside a module

A module looks like a small Laravel app. This is the Blog module, as installed in an app:

```
modules/blog/
├── config/config.php
├── database/
│   ├── factories/
│   ├── migrations/
│   └── seeders/              # DatabaseSeeder, plus ShowcaseBlogDatabaseSeeder for the demo content
├── resources/
│   ├── boost/                # Guidelines and skills for AI agents
│   └── js/
│       ├── app.ts            # app.tsx on React
│       ├── components/
│       ├── pages/
│       └── types/            # Generated TypeScript types
├── routes/
│   ├── web.php
│   └── navigation.php
├── src/                      # PHP classes, namespace Modules\Blog
│   ├── Filament/             # Admin panel resources
│   ├── Http/Controllers/
│   ├── Models/
│   └── Providers/BlogServiceProvider.php
├── tests/
│   ├── Feature/
│   ├── Unit/
│   └── e2e/
├── composer.json
└── Taskfile.yml
```

A module ships both a `vue/` and a `react/` folder in `resources/js`. When it installs, only your framework's files are kept, moved up into `resources/js`.

Some modules have more folders, such as `lang/` for translations, `database/settings/` for their admin settings, or `patches/`, which change files in your app when the module is installed (Auth adds traits to `app/Models/User.php`). See [Building modules](../core/building-modules.md) for the full layout.
