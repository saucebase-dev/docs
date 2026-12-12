---
title: Templates
description: Start a new app from a Saucebase template, or build your own template from a working app.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Templates

## Introduction

A template is a whole app to start from: the modules it needs, its own features, and the app files it replaces, such as the home page. You install a template once, into a new app. From then on the code is yours, and the template never changes your files again.

[Chat](../templates/chat.md), for example, gives you an AI chat product with plans, billing, and its own landing page.

## Starting an app from a template

```bash
saucebase new my-app --template=saucebase/chat
```

Without `--demo`, the installer asks whether to load the template's demo, and the answer defaults to no. Then the app starts clean: no users and no sample content. To try it with the demo data, add `--demo`:

```bash
saucebase new my-app --template=saucebase/chat --demo
```

`--demo` seeds the `default` state of the template and of the modules it requires. Every demo account signs in with the `DEMO_PASSWORD` saved in `.env`. When the template marks a demo account to start with, the installer prints it.

:::note
An app takes one template, and a template replaces some of the app's files. Install it into a new app.
:::

### Installing into an app you already created

```bash
php artisan saucebase:template-install chat
npm install && npm run build
```

A name without a vendor, such as `chat`, means `saucebase/chat`. For another vendor's template, use the full package name: `acme/notes`.

| Option | Description |
| --- | --- |
| `--state=<state>` | Seed one of the template's states, such as `default` (its demo). Without it, the app starts clean. |
| `--set=<module>.<key>=<value>` | Set a module's install setting, as with [`saucebase:module-install`](modules.md#install-options). Repeatable. |
| `--force` | Seed in production without asking first. |

`saucebase:template-install` does this:

1. Requires the template with Composer. Composer brings the modules it requires.
2. Copies each file of the template's `stubs/` folder over the same file in your app.
3. Adds the keys of the template's `stubs/.env.example` that your `.env` is missing. It asks first when you run it in a terminal.
4. Sets up the template and every module it requires: patches, migrations, seeders, and install settings. See [What the install does](modules.md#what-the-install-does).
5. Seeds the state you asked for with `--state`.

It refuses an app that already has another template. If Composer fails, nothing is changed. If a later step fails, it prints the command to run again once you fix the problem.

:::warning
Step 2 replaces your app's files, such as `routes/web.php` and the home page. Commit your work first.
:::

### A template from your own repository

When the template is not on Packagist, add its repository first, then install it by its package name:

```bash
composer config repositories.notes vcs https://github.com/acme/notes
php artisan saucebase:template-install acme/notes
npm install && npm run build
```

For a folder on your machine, use a path repository that copies the files. The module installer refuses a symlink:

```bash
composer config repositories.notes '{"type": "path", "url": "../notes", "options": {"symlink": false}}'
```

## Building a template

You build a template inside a normal Saucebase app. The app is where you see the template running. The template itself is a module in the app's `modules/` folder, with the Composer type `saucebase-template`.

### 1. Create the app and the template

```bash
saucebase new notes --modules=auth,billing --make-template=acme/notes
cd notes
```

Choose the modules your template builds on, as for any app. `--make-template` then creates the template in `modules/notes/`, named `acme/notes`. In an app you already have, do the same with the `template` recipe:

```bash
php artisan saucebase:recipe Notes template --vendor=acme
composer update acme/notes
```

The recipe writes the template's `composer.json`:

- `type` is `saucebase-template`.
- `require` lists core and every Saucebase module the app has.
- `extra.saucebase.frameworks` lists the stacks the template ships.

It also adds `"template": "notes"` to the app's `saucebase.json`. An app builds one template.

:::note
The template ships only the stack of the app you build it in. Built in a Vue app, it installs only into Vue apps. Choose that stack before you start.
:::

When you add a module later with `php artisan saucebase:module-install <module>`, also add it to `require` in `modules/notes/composer.json` by hand. Before you publish, replace every `*` in `require` with a version range, such as `^3.1`.

### 2. Build its features

Write the template's pages, models, and routes in `modules/notes/`, as for any [module](building-modules.md).

One difference: a template's frontend files stay in `resources/js/vue/` (or `resources/js/react/`), not in `resources/js/` as a module's do. On install, its files move up to `modules/notes/resources/js/` in the new app. Keep that folder.

### 3. Replace app files

To change one of the app's own files, such as the home page, edit it in the app, then copy it into the template:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```bash
php artisan saucebase:template-capture resources/js/pages/Index.vue
```

The copy lands in `modules/notes/stubs/resources/js/vue/pages/Index.vue`.

</TabItem>
<TabItem value="react" label="React">

```bash
php artisan saucebase:template-capture resources/js/pages/Index.tsx
```

The copy lands in `modules/notes/stubs/resources/js/react/pages/Index.tsx`.

</TabItem>
</Tabs>

`stubs/` mirrors the app's folders, and frontend files go under the stack folder for you. When the template installs, each stub replaces that file in the new app. The command only runs in an app that builds a template.

Most templates replace these app files:

| File | Why |
| --- | --- |
| `resources/js/pages/Index.vue` (`Index.tsx`) | Your home page |
| `routes/web.php` | Your own routes, such as your own dashboard |
| `routes/navigation.php` | Drop the starter kit's GitHub and Documentation links |
| `resources/js/components/Footer.vue` (`Footer.tsx`) | Drop the starter kit's links and credit |

After you edit a captured file again, run `template-capture` with no arguments. It refreshes every stub. `--check` changes nothing and fails when a stub is out of date, which is useful in CI.

Replace only what the template must. A stub is copied once, so a later release of the template never reaches apps that already installed it.

:::warning
A template can't replace `composer.json`, `composer.lock`, or any `.env` file except `.env.example`. `template-capture` also refuses `package.json`, `package-lock.json`, and `saucebase.json`.
:::

To add settings, add them to the app's `.env.example`, then capture it:

```bash
php artisan saucebase:template-capture .env.example
```

On install, the new app's `.env.example` is replaced by yours, and the keys its `.env` is missing are added to it. Always edit the app's file, not the stub: a capture with no arguments copies the app's files over the stubs.

### 4. Choose module settings

A template can set the install settings of the modules it uses. Put them in `extra.saucebase.configure` in the template's `composer.json`:

```json title="modules/notes/composer.json"
{
    "extra": {
        "saucebase": {
            "configure": {
                "auth": { "registration_enabled": true }
            }
        }
    }
}
```

A `--set` flag on the install wins over these values.

### 5. Add data

The seeders live in `modules/notes/database/seeders/`:

| Seeder | Runs |
| --- | --- |
| `DatabaseSeeder` | On every install. Data the app needs to work, such as plans and permissions. The recipe doesn't create it: add it when you need it. |
| `DefaultNotesDatabaseSeeder` | Only with `--demo` (the `default` state). Sample accounts and content. The recipe creates it empty. |

Write seeders that can run twice, with `firstOrCreate`, and give demo accounts `config('saucebase.demo_password')`. Mark the account people should sign in with on the seeder class, and the installer prints it after `--demo`:

```php title="modules/notes/database/seeders/DefaultNotesDatabaseSeeder.php"
<?php

namespace Modules\Notes\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Saucebase\Core\Attributes\DemoAccount;

#[DemoAccount('notes@example.com', 'your notes and lists', featured: true)]
class DefaultNotesDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'notes@example.com'],
            ['name' => 'Demo User', 'password' => bcrypt(config('saucebase.demo_password'))],
        );
    }
}
```

A clean install has no demo data, so give every empty page an empty state and a first action. Try the demo in your app, twice, to check that nothing is duplicated:

```bash
php artisan modules:seed --module=notes --state=default
```

Test the template's pages and seeders as for any module. See [Testing](building-modules.md#testing).

### 6. Publish and check it

`modules/notes` becomes a Git repository of its own, inside the app's folder. Tag each release with the `version` in the template's `composer.json` (the recipe starts at `0.1.0`). The app accepts stable versions only, so a release needs a tag. Composer skips a tag that doesn't match `version`:

```bash
cd modules/notes
git init -b main && git add -A && git commit -m "First version"
git tag v0.1.0
git remote add origin https://github.com/acme/notes.git
git push -u origin main --tags
```

The recipe also adds GitHub workflows in `.github/workflows/`. The release workflow uses Saucebase's own release setup and needs secrets your repository doesn't have: change it or delete it before you push.

Then check it as your users get it: install it into a new app, as shown in [A template from your own repository](#a-template-from-your-own-repository). Do this in a separate app, never in the app that builds the template.

While you try changes through a path repository, `composer update` brings nothing new as long as the `version` in the template's `composer.json` stays the same. Run `composer reinstall acme/notes`, then `template-install` again.
