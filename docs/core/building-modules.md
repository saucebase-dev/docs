---
title: Building modules
description: Create your own Saucebase module with saucebase:recipe, then add routes, pages, migrations, seeders, and AI agent context.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Building modules

## Introduction

Your own features can be modules too. A module keeps one feature in one folder, with its routes, pages, tables, and tests, and it plugs into the same menus, settings, and admin panel as the Saucebase modules. Use a module when a feature is big enough to have its own pages and tables. Small changes can stay in `app/`.

This page builds a small **Changelog** module: a page that lists what changed in your product.

## Creating a module

```bash
php artisan saucebase:recipe Changelog basic --vendor=acme
composer update acme/changelog
npm run build
```

Open `/changelog` in your browser: the module's first page is there. Run `npm run dev` instead of `npm run build` while you work.

`saucebase:recipe` copies a **recipe**, a starter module, into `modules/changelog/` and fills in the names. It keeps only your stack's frontend (Vue or React; a [contributor checkout](../development/contributing.md) keeps both, under `resources/js/vue/` and `resources/js/react/`), adds `acme/changelog` to your `composer.json`, and adds the module's tasks to `Taskfile.yml`. `composer update` then makes Composer load the new module.

The name becomes the class names and the PHP namespace (`Modules\Changelog`). The folder is the name in kebab case: `ReleaseNotes` goes to `modules/release-notes/`.

| Argument or option | Description |
| --- | --- |
| `module` | The module's name, such as `Changelog`. Asked for when you leave it out. |
| `recipe` | The recipe's folder name: `basic` for a module, `template` for a [template](templates.md). Asked for when you leave it out. |
| `--vendor=` | The Composer vendor: `acme` makes `acme/changelog`. Without it, the vendor is `modules`. |
| `--type=` | The Composer package type. Default: `laravel-module`. |

Run the command without arguments to choose from a list. Without a terminal (in a script or for an AI agent), pass both the module and the recipe.

### Your own recipes

To start every module from your own files, add a recipe to your app at `stubs/recipes/<name>/`. A recipe is a folder with a `composer.json`, and an optional `recipe.json` that names it in the list (`{"name": "Admin only"}`). A recipe in your app replaces core's recipe of the same folder name. Copy core's `vendor/saucebase/core/stubs/recipes/basic/` to start.

## The folder layout

The `basic` recipe creates this module, shown here for a Vue app:

```text
modules/changelog/
├── composer.json                  # Name, namespace, service provider
├── package.json                   # npm packages the module needs
├── Taskfile.yml                   # task changelog:test:php, ...
├── config/config.php              # config('changelog.<key>')
├── database/seeders/
│   └── ShowcaseChangelogDatabaseSeeder.php
├── patches/                       # Changes to your app's files
├── resources/
│   ├── boost/                     # Guidelines and a skill for AI agents
│   └── js/
│       ├── app.ts                 # Frontend setup (app.tsx in React)
│       └── pages/Index.vue        # The first page (Index.tsx in React)
├── routes/
│   ├── web.php
│   └── navigation.php
├── src/
│   ├── Filament/ChangelogPlugin.php
│   ├── Http/Controllers/ChangelogController.php
│   └── Providers/ChangelogServiceProvider.php
└── tests/
    ├── Feature/IndexTest.php
    └── e2e/index.spec.ts
```

The recipe also adds a `README.md`, an `AGENTS.md` for coding agents, and GitHub workflows in `.github/workflows/` for when the module gets its own repository.

Core and the module loader pick up these folders on their own. You never register them:

| Path | What it does |
| --- | --- |
| `routes/web.php` | Loaded as a route file, like every other `.php` file in `routes/`. Wrap web routes in the `web` middleware, as the recipe does. |
| `routes/navigation.php` | Links in the menus. See [Navigation](navigation.md). |
| `routes/breadcrumbs.php` | Breadcrumbs for the module's pages. See [Breadcrumbs](breadcrumbs.md). |
| `database/migrations/` | Runs with `php artisan migrate`. |
| `config/config.php` | Merged as `config('changelog.<key>')`. |
| `lang/` | Translations, as `__('changelog::<file>.<key>')`. |
| `src/Console/Commands/` | Artisan commands. |
| `src/Listeners/` | Event listeners, found by Laravel's event discovery. |
| `src/Filament/` | Admin panel resources, pages, and widgets. See [Admin panel](admin-panel.md). |
| `resources/js/pages/` | Inertia pages, named `Changelog::<Page>`. |
| `resources/js/app.ts` | The module's frontend setup. |
| `resources/assets/` | Images and other files, copied to `public/modules/changelog/` by `php artisan vendor:publish --tag=module-assets`. |
| `resources/boost/` | Context for AI agents. See [Context for AI agents](#context-for-ai-agents). |

## The service provider

Each module has one main service provider, listed in its `composer.json`. It extends core's `ModuleServiceProvider`:

```php title="modules/changelog/src/Providers/ChangelogServiceProvider.php"
<?php

namespace Modules\Changelog\Providers;

use Inertia\Inertia;
use Saucebase\Core\Providers\ModuleServiceProvider;

class ChangelogServiceProvider extends ModuleServiceProvider
{
    protected array $providers = [
        // Other providers of this module
    ];

    protected function shareInertiaData(): void
    {
        Inertia::share('changelog.enabled', fn () => true);
    }
}
```

The base provider already loads the module's config and translations. Share data with every Inertia page in `shareInertiaData()`, and pass a closure so the value is read on each request. List any other providers of the module in `$providers`. If you override `boot()`, call `parent::boot()`.

## Adding a page

The recipe's route and controller already render a page. Here the Changelog replaces it with a list of entries.

### The table and model

Make the migration and model inside the module with `--module`:

```bash
php artisan make:migration create_changelog_entries_table --module=changelog
php artisan make:model Entry --module=changelog
```

```php title="modules/changelog/database/migrations/xxxx_xx_xx_xxxxxx_create_changelog_entries_table.php"
Schema::create('changelog_entries', function (Blueprint $table) {
    $table->id();
    $table->string('title');
    $table->text('body');
    $table->timestamp('published_at')->nullable();
    $table->timestamps();
});
```

```php title="modules/changelog/src/Models/Entry.php"
<?php

namespace Modules\Changelog\Models;

use Illuminate\Database\Eloquent\Model;

class Entry extends Model
{
    protected $table = 'changelog_entries';

    protected $fillable = ['title', 'body', 'published_at'];

    protected function casts(): array
    {
        return ['published_at' => 'datetime'];
    }
}
```

Run `php artisan migrate` to create the table.

### The route and controller

```php title="modules/changelog/routes/web.php"
<?php

use Illuminate\Support\Facades\Route;
use Modules\Changelog\Http\Controllers\ChangelogController;

Route::middleware('web')->group(function () {
    Route::get('changelog', [ChangelogController::class, 'index'])->name('changelog.index');
});
```

```php title="modules/changelog/src/Http/Controllers/ChangelogController.php"
<?php

namespace Modules\Changelog\Http\Controllers;

use Inertia\Inertia;
use Modules\Changelog\Models\Entry;

class ChangelogController
{
    public function index()
    {
        return Inertia::render('Changelog::Index', [
            'entries' => Entry::latest('published_at')->get(),
        ]);
    }
}
```

`Changelog::Index` means "the `Index` page of the Changelog module". It loads `modules/changelog/resources/js/pages/Index.vue` (or `Index.tsx`). A page name without `::`, such as `Dashboard`, loads from your app's own `resources/js/pages/`.

The recipe's test still expects the old `module` prop. Check `entries` instead:

```php title="modules/changelog/tests/Feature/IndexTest.php"
$this->get('/changelog')->assertOk()->assertInertia(fn ($page) => $page
    ->component('Changelog::Index', false)
    ->has('entries')
);
```

### The page

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue title="modules/changelog/resources/js/pages/Index.vue"
<script setup lang="ts">
import AppLayout from '@/layouts/AppLayout.vue';

defineProps<{
    entries: { id: number; title: string; body: string }[];
}>();
</script>

<template>
    <AppLayout :title="$t('Changelog')" :breadcrumbs="[{ title: $t('Changelog') }]">
        <div class="flex flex-col gap-6 p-6">
            <article v-for="entry in entries" :key="entry.id">
                <h2 class="text-xl font-semibold">{{ entry.title }}</h2>
                <p class="text-muted-foreground">{{ entry.body }}</p>
            </article>
        </div>
    </AppLayout>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/changelog/resources/js/pages/Index.tsx"
import AppLayout from '@/layouts/AppLayout';
import { useT } from '@saucebase/react/i18n';

type Entry = { id: number; title: string; body: string };

export default function Index({ entries }: { entries: Entry[] }) {
    const t = useT();

    return (
        <AppLayout title={t('Changelog')} breadcrumbs={[{ title: t('Changelog') }]}>
            <div className="flex flex-col gap-6 p-6">
                {entries.map((entry) => (
                    <article key={entry.id}>
                        <h2 className="text-xl font-semibold">{entry.title}</h2>
                        <p className="text-muted-foreground">{entry.body}</p>
                    </article>
                ))}
            </div>
        </AppLayout>
    );
}
```

</TabItem>
</Tabs>

See [Frontend](frontend.md) for the layouts and components you can use.

### The frontend setup

`resources/js/app.ts` (`app.tsx` in React) runs when the app starts. `setup()` runs before the first render, on the server too. `afterMount()` runs in the browser once the app is mounted, so put code that needs `window` or `document` there.

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts title="modules/changelog/resources/js/app.ts"
import { registerIcon } from '@saucebase/vue/lib/navigation';
import IconScroll from '~icons/lucide/scroll-text';

export function setup() {
    // The icon named 'changelog' in routes/navigation.php
    registerIcon('changelog', IconScroll);
}

export function afterMount() {
    //
}
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/changelog/resources/js/app.tsx"
import { registerIcon } from '@saucebase/react/lib/navigation';
import IconScroll from '~icons/lucide/scroll-text';

export function setup() {
    // The icon named 'changelog' in routes/navigation.php
    registerIcon('changelog', IconScroll);
}

export function afterMount() {
    //
}
```

</TabItem>
</Tabs>

Saucebase's own frontend code comes from `@saucebase/core` and `@saucebase/vue` (or `@saucebase/react`). Your app's UI comes from `@/components`, `@/layouts`, and `@/lib/utils`.

### npm packages

When the module needs an npm package your app does not have yet, add it to the module's `package.json` and run `npm install` from the app root. Your app's `package.json` lists `modules/*` as npm workspaces, so the package installs with the rest.

```json title="modules/changelog/package.json"
{
    "name": "@acme/changelog",
    "private": true,
    "type": "module",
    "dependencies": {
        "marked": "^16.0.0"
    }
}
```

## Seeders and sample data

A module has two kinds of seeders. Both run with `php artisan modules:seed` (see [Seeding sample data](modules.md#seeding-sample-data)).

| Seeder | Runs | Holds |
| --- | --- | --- |
| `Modules\Changelog\Database\Seeders\DatabaseSeeder` | On install, and on every `modules:seed` | Data the module needs to work, such as its admin permission |
| `Modules\Changelog\Database\Seeders\ShowcaseChangelogDatabaseSeeder` | With `--state=showcase` | Sample content for local work and demos |

The recipe creates only the showcase seeder. Add a `DatabaseSeeder` when the module needs data to work, such as the permission for its admin area:

```php title="modules/changelog/database/seeders/DatabaseSeeder.php"
<?php

namespace Modules\Changelog\Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Permission::findOrCreate('manage changelog');
    }
}
```

Write seeders that can run twice without making duplicates, with `findOrCreate`, `firstOrCreate`, or `updateOrCreate`:

```php title="modules/changelog/database/seeders/ShowcaseChangelogDatabaseSeeder.php"
<?php

namespace Modules\Changelog\Database\Seeders;

use Illuminate\Database\Seeder;
use Modules\Changelog\Models\Entry;

class ShowcaseChangelogDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Entry::firstOrCreate(
            ['title' => 'Dark mode'],
            ['body' => 'Switch between light and dark from the header.', 'published_at' => now()],
        );
    }
}
```

When a state seeder creates an account, declare it on the class with `#[DemoAccount]`. `modules:demo-accounts` lists it. Add `featured: true` to the one or two accounts people should sign in with first: `modules:seed` names them when it finishes. Give accounts the demo password, never a password in the code:

```php title="modules/changelog/database/seeders/ShowcaseChangelogDatabaseSeeder.php"
<?php

namespace Modules\Changelog\Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Saucebase\Core\Attributes\DemoAccount;
use Spatie\Permission\Models\Role;

#[DemoAccount('changelog@example.com', 'staff: the changelog admin', featured: true)]
class ShowcaseChangelogDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // A staff account that sees only this module's admin area.
        Role::findOrCreate('changelog admin')->syncPermissions(['access admin panel', 'manage changelog']);

        User::firstOrCreate(
            ['email' => 'changelog@example.com'],
            ['name' => 'Changelog Admin', 'password' => bcrypt(config('saucebase.demo_password'))],
        )->syncRoles('changelog admin');
    }
}
```

When your data builds on another module's data, add `#[SeedAfter('billing')]` (`Saucebase\Core\Attributes\SeedAfter`). The seeder then runs after that module's seeder of the same kind. A module named there that is not installed is ignored.

## Changing your app's files

When a module must change a file it does not own, such as adding a trait to `app/Models/User.php`, ship a patch in `patches/`. The install applies every `patches/*.patch` with `git apply`. Several modules patch the same files, in any order, so a patch should only **add** lines:

- Add your own `use` line next to an existing one.
- Add an interface on its own line after `implements`, never as the last one (the last one has no comma).

Make the change in your app, then save it as a patch:

```bash
git diff app/Models/User.php > modules/changelog/patches/user.patch
```

## Navigation, settings, and the admin panel

These are core features, each with its own page:

| To add | Put it in | See |
| --- | --- | --- |
| A link in the menus | `routes/navigation.php` | [Navigation](navigation.md) |
| Breadcrumbs | `routes/breadcrumbs.php` | [Breadcrumbs](breadcrumbs.md) |
| A section in the user's settings, or a site-wide settings page | `src/Settings/` | [Settings](settings.md) |
| Admin resources, pages, and widgets | `src/Filament/` | [Admin panel](admin-panel.md) |
| Who may open the module's admin area | The `manage changelog` permission, created in `DatabaseSeeder` | [Authorization](authorization.md) |
| Pages in the sitemap | The service provider's `boot()` | [Routing](routing.md) |
| Translated text | `lang/` | [Translations](translations.md) |
| Toasts after an action | `Saucebase\Core\Toast` | [Toasts and dialogs](toasts-and-dialogs.md) |

The recipe's `routes/navigation.php` already adds a **Changelog** link to the sidebar. If a module has no pages, empty that file: a link to a route that does not exist fails when the menu renders.

## Context for AI agents

The recipe gives the module its own [Laravel Boost](https://github.com/laravel/boost) context, so a coding agent knows how the module works before it changes it:

| File | Holds |
| --- | --- |
| `resources/boost/guidelines/core.md` | The few rules an agent must always know about this module |
| `resources/boost/skills/saucebase-changelog-development/SKILL.md` | Everything else: key files, how to test, how things fit together |

Fill both in as the module grows. Boost must be set up in your app first (`php artisan boost:install`). Then, after you edit them:

```bash
php artisan boost:update
```

`php artisan modules:boost` registers every module that has a `resources/boost` folder with Boost. It runs on its own after every `composer install` and `composer update`, so a new module is picked up by the `composer update` you ran after `saucebase:recipe`. See [AI agents](ai-agents.md).

## TypeScript types

Mark a PHP enum or data class with `#[TypeScript]` (`Spatie\TypeScriptTransformer\Attributes\TypeScript`), and Saucebase writes a matching type to the module's `resources/js/types/generated.d.ts`. Do not edit that file. It is generated again after every `composer install` and `composer update`, or by hand:

```bash
php artisan module:generate-types changelog
```

## Testing

The recipe adds a feature test and an E2E test. Run the module's tests alone:

```bash
task changelog:test:php
task changelog:test:e2e
```

The module's PHPUnit tests live in `modules/changelog/tests/` and run in the `Modules` test suite with the rest. See [Testing](../development/testing.md).

## Sharing a module

A module is a normal Composer package. To use it in another app, push `modules/changelog/` to its own Git repository and publish it on Packagist, or add the repository to the other app's `composer.json`. Before you publish:

- Check the GitHub workflows the recipe added. The release workflow uses Saucebase's release setup and needs secrets your repository doesn't have: change it or delete it.
- Keep `"version"` in the module's `composer.json` in step with your Git tags (`v1.0.0`), or remove it. Composer ignores tags that don't match a `version` field. The release workflow, if you keep it, updates `version` for you.
- Set `type` to `saucebase-module` if Saucebase should treat it as one of its modules, for example when a template requires it.

The recipe keeps only your app's stack, so the module works in apps on the same stack (Vue or React). Then install it in the other app:

```bash
composer require acme/changelog
php artisan saucebase:module-setup changelog --configure
npm install && npm run build
```

`saucebase:module-setup` applies the module's patches, migrates, seeds, and adds its tasks, as an install does. `--configure` also sets the module's install settings, if it has any. See [Modules](modules.md#a-module-from-another-vendor).
