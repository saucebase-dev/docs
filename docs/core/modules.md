---
title: Modules
description: Install, seed, update, and remove Saucebase modules, the Composer packages that add features to your app as code you own.
---

# Modules

## Introduction

A module is one feature of your app, such as sign-in, billing, or a blog, shipped as a Composer package. It installs into `modules/<name>/` in your app as plain code. From then on the code is yours: read it, change it, and keep your changes when you update.

An installed module is active. There is no enable or disable switch: to turn a module off, remove it. Core finds each module in `modules/` and loads its routes, migrations, config, translations, admin pages, and frontend pages.

See [Modules overview](../modules/index.md) for the list of modules. To write your own, see [Building modules](building-modules.md).

## Installing a module

```bash
saucebase add blog   # or: php artisan saucebase:module-install blog
npm install && npm run build
```

Install several at once by naming them all: `saucebase add auth billing`. Run it with no name, in a terminal, to pick from a list of the modules on Packagist that your app does not have yet. On Windows, use the artisan command for the list.

The module's frontend is built with the rest of your app, so run `npm install` and `npm run build` (or restart `npm run dev`) after every install.

`saucebase add` is part of the [CLI](../getting-started/installation.md), from version 3.13. It runs your app's own `php artisan saucebase:module-install`, with the same options, so use whichever you prefer. Run it from the app's root folder. In a Docker app it runs in the `app` container, so start the containers first. It recognizes a Docker app by its `docker-compose.yml` and `DB_HOST=mysql` or `MAIL_HOST=mailpit` in `.env`. If you changed both values, run the artisan command in the container yourself:

```bash
docker compose exec app php artisan saucebase:module-install blog
```

:::tip
If `saucebase add` is not found, update the CLI with `composer global update saucebase/installer`, or use the artisan command.
:::

### What the install does

`saucebase:module-install` runs these steps for each module:

| Step | What happens |
| --- | --- |
| 1. Require | Runs `composer require saucebase/<name>`. The module lands in `modules/<name>/`, with only the frontend files for your stack (Vue or React). If Composer fails, `composer.json`, `composer.lock`, and `modules/` are put back as they were. |
| 2. Patch | Applies each file in `modules/<name>/patches/` with `git apply`. A patch adds a few lines to a file the module does not own. For example, Billing adds its `Billable` trait and `BillingOwner` interface to `app/Models/User.php`. |
| 3. Tasks | Adds the module's `Taskfile.yml` to your app's `Taskfile.yml`, so `task blog:test:php` works. |
| 4. Migrate | Runs `php artisan migrate --force`. |
| 5. Seed | Runs the module's `DatabaseSeeder`: data the module needs to work, such as its admin permission. |
| 6. Module steps | Runs the module's own install commands, if it has any. |

If one module requires another, Composer installs both, and the required module is set up first.

A patch that is already in your file is skipped. A patch that does not apply, usually because you changed that file, is listed in a warning at the end. Make that change by hand: the module's README shows it under "Manual install".

### Install options

Both commands take these options:

| Option | Description |
| --- | --- |
| `--state=<state>` | Also seed a state, such as `showcase` (sample content). See [Seeding sample data](#seeding-sample-data). |
| `--set=<module>.<key>=<value>` | Set an install setting without being asked. Repeat it for each setting. It can also answer an option of the module's own install command. |
| `--force` | Seed in production without asking first. |

Some modules have install settings. Auth, for example, asks "Configure auth?". If you say yes, it asks about sign-up, the sign-in modal, emailed sign-in links, and passkeys. Set them up front with `--set`, which also works without a terminal (in CI or a script):

```bash
saucebase add auth --set=auth.registration_enabled=false
```

You can change these settings later in the admin panel.

### When a module needs a newer core

A module can need a newer version of Saucebase core than your app has. From core 3.10, the install then says which version it needs and asks "Update core too?":

- **Yes** updates core and the packages its new version needs, within the limits in your `composer.json`, then installs the module.
- **No**, the default, changes nothing.

Without a terminal (in CI or a script), it stops and prints the command to run first:

```bash
composer update saucebase/core --with-all-dependencies --minimal-changes
```

Like any update, do this in development with your work committed, and test your app before you deploy.

### When a step fails

If migrating, seeding, or the module's own steps fail, the command stops and prints a command to run once you fix the problem. Run that exact command: it starts like this, and keeps the options you gave.

```bash
php artisan saucebase:module-setup blog --configure
```

The printed command leaves out `--state`: the install seeds the state last, on its own. If you asked for one, seed it once setup succeeds:

```bash
php artisan modules:seed --module=blog --state=showcase
```

`saucebase:module-setup` repeats steps 2 to 6 for modules that are already in `modules/`. It is safe to run more than once. It takes `--state`, `--set`, `--force`, and `--configure`, and it does not show in `php artisan list`. Install settings given with `--set` are saved only with `--configure`, which `saucebase:module-install` always adds.

### A module from another vendor

`saucebase:module-install` installs packages from the `saucebase/` vendor. For another vendor's module (Composer type `saucebase-module`), require it with Composer, then run the setup by its folder name:

```bash
composer require acme/reports
php artisan saucebase:module-setup reports --configure
npm install && npm run build
```

`--configure` asks for the module's install settings, as `saucebase:module-install` does.

## Seeding sample data

A fresh install has no sample content. Sample data comes in **states**, and you seed one when you want it:

```bash
php artisan modules:seed --state=showcase                 # every module
php artisan modules:seed --module=blog --state=showcase   # only the blog
```

| State | Who provides it | What it holds |
| --- | --- | --- |
| `showcase` | Modules | Sample content for each module, and a staff account for each admin area |
| `default` | A [template](templates.md) | The template's demo, such as sample accounts and content. Its contents depend on the template; some ship none yet. |

`modules:seed` always runs the `DatabaseSeeder` of each module it seeds first, then the seeders of the state. A state seeder follows the name `<State><Module>DatabaseSeeder`, for example `Modules\Blog\Database\Seeders\ShowcaseBlogDatabaseSeeder`. Without `--state`, only the `DatabaseSeeder`s run.

Your app can have a state of its own too: `database/seeders/ShowcaseDatabaseSeeder.php` (class `Database\Seeders\ShowcaseDatabaseSeeder`) runs last, after every module's. It does not run when you pass `--module`.

| Option | Description |
| --- | --- |
| `--module=<name>` | Seed only this module. Repeat it for several. |
| `--state=<state>` | Also run each module's seeder for this state. |
| `--force` | Seed in production without asking first. |

:::warning
A state creates accounts that sign in with a known password. Seed states on local and demo apps, not on production.
:::

### Demo accounts

Every account a state creates signs in with the `DEMO_PASSWORD` from your `.env`. If it is not set, `modules:seed` creates a random password, saves it to `.env`, and prints it.

After seeding, the command names the account to start with. To list every account of a state:

```bash
php artisan modules:demo-accounts --state=showcase
```

With the Auth module installed, the `showcase` state creates `chef@saucebase.dev`, an admin who sees everything.

## Updating a module

```bash
composer update saucebase/blog
php artisan saucebase:module-setup blog
npm install && npm run build
```

`saucebase:module-setup` applies new patches, runs new migrations, and seeds new data the module needs. It leaves the install settings alone, so changes you made in the admin panel stay.

:::tip
Commit your work before you update. Then `git diff` shows exactly what the update changed.
:::

### How your changes are kept

The module installer (`saucebase/module-installer`, a Composer plugin) does not overwrite the module folder. It merges the new version into your copy:

| File | Result |
| --- | --- |
| You did not change it | You get the new version. |
| You changed it | Your copy, the old version, and the new version are merged, as `git merge` does. |
| You added it | It stays. |
| You deleted it | It comes back with the new version. Delete it again after the update. |
| The new version deletes it | It is deleted, also when you changed it. Your copy is in the backup, if backups are on. |

Files whose names start with a dot, such as `.gitignore`, and every file inside a folder whose name starts with a dot, such as `.config/settings.json`, are not merged: the new version replaces yours, and one you added is dropped. Copy your changes back from the backup.

When you and the new version changed the same lines, the file gets conflict markers. Inside a Git repository it also shows as a conflict in `git status`; outside one, look for the markers yourself. Resolve it as you would a Git merge conflict.

Before each update, the installer backs up the module folder to `storage/app/module-backups/<name>/<date>-<version>.tar.gz`. It keeps the last three backups per module. To restore one, extract it first, then swap the folders, so no file of the new version stays behind and a wrong archive path leaves the module in place:

```bash
tmp=$(mktemp -d) && tar -xzf storage/app/module-backups/blog/<archive>.tar.gz -C "$tmp" \
  && rm -rf modules/blog && mv "$tmp/blog" modules/blog
```

### Turning a module's updates off

When you have changed a module so much that you no longer want new versions of it, turn its updates off:

```bash
saucebase disable-updates blog   # or: php artisan saucebase:module-disable-updates blog
```

This adds the module to `skip-updates` in `saucebase.json`. Commit the file, so the setting applies to your whole team:

```json title="saucebase.json"
{
    "framework": "vue",
    "skip-updates": ["blog"]
}
```

From then on, `composer update` keeps the module at the version in your `composer.lock`. Its files stay as they are, also when you name the module: `composer update saucebase/blog`. Your other packages update as usual, including the ones the module requires, within the versions it allows. `composer install` works as before, on your computer and on a server.

When there is a newer version, Composer tells you on each update:

```text
saucebase/blog stays at v3.5.2: its updates are off (skip-updates in saucebase.json). v3.6.0 is available.
```

If another package needs a newer version of the module, Composer stops with a conflict and changes nothing. Turn the module's updates on again, or keep the other package at its version too.

:::warning
You also miss security fixes. Read the module's release notes when Composer names a new version.

If the version you stay at has a published security advisory, Composer refuses it and `composer update` stops, for your other packages too. Turn the module's updates on again to get the fixed version.
:::

To get updates again, turn them on and update the module. The new version is merged into your copy, as in [any update](#how-your-changes-are-kept):

```bash
saucebase enable-updates blog   # or: php artisan saucebase:module-enable-updates blog
composer update saucebase/blog
php artisan saucebase:module-setup blog
npm install && npm run build
```

If Composer still keeps the old version, the new one may need newer versions of other packages. Let it update those too: `composer update saucebase/blog -W`.

### Installer settings

Set these in the `extra` section of your app's `composer.json`. You rarely need them.

| Key | Default | Description |
| --- | --- | --- |
| `module-update-strategy` | `merge` | `merge` keeps your changes. `overwrite` replaces the folder with the new version, and your changes are lost. |
| `module-backups` | `3` | Backups kept per module. `0` turns backups off. |
| `module-delete-on-remove` | `true` while backups are on | Whether `composer remove` deletes the module folder. A folder another installed package uses is kept. With backups off, `true` deletes it without an archive. |

## Deploying a module

Commit the `modules/` folder with the rest of your app: the server uses your copy, not a fresh download. On the server, a new or updated module needs its migrations, its required data, and a frontend build. Run this after each deploy that adds or updates a module:

```bash
php artisan saucebase:module-setup blog --force --no-interaction
npm ci && npm run build
```

`--force` lets it seed in production without asking, which a deploy script can't answer. `--no-interaction` makes the module's own install steps, which run again, take their defaults instead of asking. If you build the frontend in CI instead, drop the last line.

## Removing a module

```bash
php artisan saucebase:module-remove billing
npm install && npm run build
```

The command takes one module name. Before you run it, remove the code in your app that uses the module.

`saucebase:module-remove` runs these steps:

| Step | What happens |
| --- | --- |
| 1. Check | Stops, with nothing changed, if the module is not installed, if another installed module requires it, if removing it would also remove a module only it requires, if `modules/<name>` is your own git checkout, or if one of its patches can no longer be reversed. |
| 2. Undo patches | Reverses each file in `modules/<name>/patches/` with `git apply --reverse`, last applied first, so your files no longer refer to the module's classes. |
| 3. Remove | Runs `composer remove` for the module. A folder Composer leaves in `modules/` is moved to `storage/app/module-backups/`, and the module's assets in `public/modules/<name>` are removed. |
| 4. Tasks | Takes the module's tasks out of your app's `Taskfile.yml`. |

The module's frontend is built with the rest of your app, so run `npm install` and `npm run build` (or restart `npm run dev`) after every removal.

### A patch that no longer reverses

A patch stops reversing when the lines it added have changed since. A code formatter that sorted the imports is enough. The command then stops and names the patch, with nothing changed. Undo that patch's changes by hand, then run the command again with `--force`:

```bash
php artisan saucebase:module-remove billing --force
```

Your app fails to boot while a file still refers to the removed module.

### When Composer fails

If Composer cannot remove the module, the command puts `composer.json`, `composer.lock` and the module's patches back as they were, and the module stays.

### The module's data

The command keeps the module's tables, settings and permissions in the database. To drop the tables too, roll back the module's migrations **before** you remove it, while its `database/migrations` folder is still there:

```bash
php artisan migrate:reset --path=modules/billing/database/migrations
```

Lines that say "Migration not found" are other migrations, which it leaves alone. The module's settings and permissions stay in the database.

:::danger
`migrate:reset` deletes the module's data. Back up your database first.
:::

### When Composer keeps the folder

Composer keeps the module folder when you turned backups off without setting `module-delete-on-remove` to `true` (see [Installer settings](#installer-settings)). The command then moves the folder to `storage/app/module-backups/<name>-<date>-<time>`, so your changes are not lost.

A folder that is your own Git checkout, or a symlink, is not moved. The command warns you: your app does not boot until you delete the folder, or require the module again.

## Where module code lives

Every module follows the same layout. A typical module, here named `blog`, installed in a Vue app:

```text
modules/blog/
├── composer.json          # Package name, namespace (Modules\Blog), service provider
├── config/config.php      # Read as config('blog.<key>')
├── database/
│   ├── migrations/        # Run with your app's migrations
│   ├── settings/          # Settings and their defaults (edited in the admin panel)
│   ├── seeders/           # DatabaseSeeder, ShowcaseBlogDatabaseSeeder
│   └── factories/
├── lang/                  # Translations
├── patches/               # Changes to your app's files, applied on install
├── resources/
│   ├── js/                # Pages, components, app.ts (your stack only)
│   ├── assets/            # Images and files; vendor:publish --tag=module-assets copies them to public/modules/blog
│   └── boost/             # Guidelines and skills for AI agents
├── routes/
│   ├── web.php
│   └── navigation.php     # Links in the menus
├── src/                   # PHP code: Providers, Http, Models, Filament, ...
├── tests/
└── Taskfile.yml           # The module's tasks: task blog:<task>
```

Not every module has every folder. The PHP namespace is `Modules\<Name>` (`Modules\Blog`, `Modules\ComingSoon`). In the module's own repository, the frontend lives in `resources/js/vue/` and `resources/js/react/`. The install keeps only your stack's folder and moves its files up into `resources/js/`.

See [Building modules](building-modules.md) for what each part does.
