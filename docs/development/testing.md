---
title: Testing
description: Run and write PHPUnit, Vitest and Playwright tests for your Saucebase app and its installed modules.
---

# Testing

## Introduction

A Saucebase app comes with three kinds of tests:

- **PHPUnit** for the backend: your app's tests and the tests of every installed module.
- **Vitest** for plain TypeScript code, such as the price and color helpers in modules.
- **Playwright** for end-to-end tests in a real browser. They run on their own server and database, so your app's data is never touched.

Modules are copied into your app with their tests. When you change a module, its tests tell you if something broke. Components are also tested in Storybook: `npm run test:stories` checks that every story renders and its checks pass (see [Frontend](../core/frontend.md)).

:::danger Run tests on the host, never inside a Docker container
Docker Compose sets `DB_CONNECTION` and the other database variables on the container. Saucebase's `phpunit.xml` forces the test database over them, but if those values ever win (for example, an edited `phpunit.xml`), the tests run against your app's real database, and `RefreshDatabase` wipes it. Run `php artisan test` and `npm run test:e2e` in a terminal on your machine, even when the app itself runs in Docker. Playwright needs your machine anyway: it starts its own PHP server there.
:::

:::warning Clear a cached config first
A cached config (`php artisan config:cache`) ignores `phpunit.xml`, so the tests would use your app's database. Run `php artisan config:clear` before testing, or use `composer test`, which clears it and then runs `php artisan test`.
:::

## Running PHP tests

```bash
php artisan test                                      # the app and every module
php artisan test --testsuite=Modules                  # modules only
php artisan test modules/blog/tests                   # one module
php artisan test modules/blog/tests/Feature/ShowcaseStaffTest.php   # one file
php artisan test --filter=test_every_declared_demo_account_is_created   # one test
```

`phpunit.xml` defines three suites: `Unit` (`tests/Unit`), `Feature` (`tests/Feature`) and `Modules` (every `*Test.php` under `modules/*/tests`). A module has no PHPUnit config of its own: its tests run inside your app.

The tests never need your app's database. `phpunit.xml` sets:

| Variable | Value | Effect |
| --- | --- | --- |
| `DB_CONNECTION`, `DB_DATABASE` | `sqlite`, `:memory:` | A fresh in-memory database |
| `CACHE_STORE`, `SESSION_DRIVER` | `array` | Cache and session data stay in memory |
| `MAIL_MAILER` | `array` | No mail is sent |
| `QUEUE_CONNECTION` | `sync` | Jobs run at once, inside the test |
| `BCRYPT_ROUNDS` | `4` | Faster password hashing |

It also raises PHP's memory limit to 2048 MB, because the larger modules need more than the default.

### Writing a feature test

Extend `Tests\TestCase` and use `RefreshDatabase`. Each test then starts with a fresh database, seeded by your `DatabaseSeeder` (`$seed = true`), so the roles exist. `createUser()` creates a user with the `user` role:

```php title="tests/Feature/DashboardTest.php"
<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_signed_in_user_sees_the_dashboard(): void
    {
        $user = $this->createUser();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Dashboard'));
    }
}
```

Create a test with `php artisan make:test DashboardTest`, or add `--unit` for a unit test.

:::note
`Tests\TestCase` always reads assets from the build manifest, never from the Vite dev server. A test that renders a page fails with "Unable to locate file in Vite manifest" until you run `npm run build`. Build again after you install a module or add a page.
:::

Assert what the code produces, not only that it ran. `assertOk()` alone also passes for a page that shows the wrong data. Check the Inertia props, the stored rows or the sent mail as well.

### Testing demo accounts

A state seeder, such as a module's `ShowcaseBlogDatabaseSeeder` or your app's `Database\Seeders\ShowcaseDatabaseSeeder`, declares the accounts it creates with `#[DemoAccount]`. The `AssertsDemoAccounts` trait checks that every declared account is really created, so the installer never shows a login that doesn't exist. From the blog module's tests:

```php
<?php

namespace Modules\Blog\Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Modules\Blog\Database\Seeders\ShowcaseBlogDatabaseSeeder;
use Saucebase\Core\Testing\AssertsDemoAccounts;
use Tests\TestCase;

class ShowcaseStaffTest extends TestCase
{
    use AssertsDemoAccounts;
    use RefreshDatabase;

    public function test_every_declared_demo_account_is_created(): void
    {
        $this->assertDemoAccountsSeeded(ShowcaseBlogDatabaseSeeder::class);
    }
}
```

`assertDemoAccountsSeeded()` first runs the `DatabaseSeeder` in the same namespace, as `modules:seed` does, then the state seeder. Pass `false` as the second argument when your test has seeded everything itself. See [Modules](../core/modules.md) for seed states and demo accounts.

## Running frontend unit tests

Vitest tests the plain TypeScript in each module's `resources/js/lib/` folder, such as Billing's price formatting or the Themes color math. This code has no Vue or React in it, so one test covers both stacks. Components and pages are tested in Playwright and Storybook instead.

```bash
npm run test:unit                                                     # every test
npm run test:unit -- modules/billing/resources/js/lib/money.test.ts   # one file
```

The tests run in Node, without a browser, so they are fast.

:::note A new app needs a `vitest.config.ts`
Apps created with `saucebase new` don't have one yet. Without it, Vitest also picks up the Playwright tests and the tests inside `vendor/`, and the run fails. Add this file to your app's root:

```ts title="vitest.config.ts"
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: [
            'resources/js/lib/**/*.test.ts',
            'modules/*/resources/js/lib/**/*.test.ts',
        ],
        environment: 'node',
    },
});
```

It keeps Vitest away from `vite.config.js`, so the tests don't load the Laravel or framework plugins.
:::

### Writing a unit test

Put the test next to the file it tests, and name it `*.test.ts`. Import `describe`, `it` and `expect` from `vitest`. This test from the billing module checks `formatMoney()`, which turns an amount in cents into a price in the given language:

```ts title="modules/billing/resources/js/lib/money.test.ts"
import { describe, expect, it } from 'vitest';
import { formatMoney } from './money';

describe('formatMoney', () => {
    it('formats minor units in the given language', () => {
        expect(formatMoney(1999, 'eur', 'en')).toBe('€19.99');
        expect(formatMoney(1999, 'EUR', 'de')).toBe('19,99\u00a0€');
    });

    it('falls back to euros when the currency is missing', () => {
        expect(formatMoney(500, null, 'en')).toBe('€5.00');
    });
});
```

Keep code you want to test this way in a `lib/` folder, free of Vue, React and Inertia imports. For your app's own code, use `resources/js/lib/`.

## Running end-to-end tests

The Playwright suite runs on its own server and its own SQLite database, set in `.env.e2e`. Playwright starts that server itself, so it does not matter how you serve your app (Herd, Lerd, Docker or `composer dev`).

```bash
npx playwright install chromium         # first run only: downloads the browser
npm run test:e2e                        # every test
npx playwright test --project="@blog*"  # one module
npm run test:e2e:ui                     # pick tests and watch them run
```

| Command | What it does |
| --- | --- |
| `npm run test:e2e` | Runs every test, headless |
| `npm run test:e2e:ui` | Opens Playwright's UI mode |
| `npm run test:e2e:headed` | Runs with a visible browser |
| `npm run test:e2e:debug` | Runs with the Playwright inspector |
| `npm run test:e2e:report` | Opens the HTML report of the last run |

### What happens in a run

1. `laravelServer()` (in `playwright.config.ts`) migrates the E2E database and serves the app on the port of `APP_URL` in `.env.e2e` (`http://localhost:8100` by default). Outside CI, it reuses a server that is already running.
2. Before the tests start, outside CI, `npm run build` runs, so the tests use built assets. Your Vite dev server is not used. In CI (`CI` is set), nothing is built: run `npm run build` yourself before `npm run test:e2e`.
3. The `database.setup` project resets the E2E database once, before any test: `migrate:fresh`, `db:seed`, then `modules:seed`.
4. Your app's tests in `tests/e2e` run as the `@Core` project. Each module's tests in `modules/<module>/tests/e2e` run as `@<module>`, for example `@blog [Desktop Chrome]`.

### The E2E environment file

`saucebase new` creates `.env.e2e` for you. It is a copy of your `.env` with its own server and database:

```dotenv title=".env.e2e"
APP_ENV=e2e
APP_URL=http://localhost:8100
DB_CONNECTION=sqlite
DB_URL="sqlite:///database/e2e.sqlite?transaction_mode=IMMEDIATE&busy_timeout=10000"
DB_DATABASE=database/e2e.sqlite
SESSION_DRIVER=file
CACHE_STORE=file
QUEUE_CONNECTION=sync
MAIL_MAILER=log
```

If the file is missing, or you changed `.env` and want the copy to follow, write it again:

```bash
php artisan playwright:env --backup                              # keeps the old file as .env.e2e.backup
php artisan playwright:env --force --url=http://localhost:9000   # another port
```

Without `--backup` or `--force`, the command asks what to do with an existing file. To change one of the values above, set it in `.env` with an `E2E_` prefix (for example `E2E_MAIL_MAILER=smtp`), then write the file again. Don't edit `DB_DATABASE` alone: `DB_URL` wins over it.

`.env.e2e` holds your app's secrets. Saucebase's `.gitignore` already keeps it out of git.

:::warning
The suite wipes the E2E database on every run. `playwright:env` refuses a database that is also your app's.
:::

### Writing an end-to-end test

Put your app's tests in `tests/e2e`, named `*.spec.ts`. Import `test` and `expect` from `@e2e/fixtures`, not from `@playwright/test`, to get Saucebase's fixtures.

This test from the announcements module creates a banner with a factory, signs a user in, and checks the dashboard:

```ts title="modules/announcements/tests/e2e/tests/announcement.spec.ts"
import { expect, test } from '@e2e/fixtures';

test('banner is visible on dashboard when active and show_on_dashboard is true', async ({
    page,
    laravel,
    credentials,
    loginAs,
}) => {
    await laravel.factory('Modules\\Announcements\\Models\\Announcement', {
        text: 'Dashboard announcement',
        is_active: true,
        show_on_dashboard: true,
    });

    await loginAs(credentials.user);
    await page.goto('/dashboard');

    await expect(page.getByText('Dashboard announcement')).toBeVisible();
});
```

The fixtures from `@e2e/fixtures`:

| Fixture | What it gives you |
| --- | --- |
| `laravel` | Calls into your app: factories, Artisan, queries, config and time (see below) |
| `credentials` | `admin` and `user`: new accounts for each test, with a random email and password. `subscriber` and `cancelled`: shared accounts, created once in `database.setup` and only read |
| `loginAs(user)` | Signs the user in by setting a session cookie, without going through a login form |
| `allowedPageErrors` | Patterns of page errors a test expects: `test.use({ allowedPageErrors: [/Network error/] })` |

Any uncaught JavaScript error in the page fails the test, unless it matches `allowedPageErrors`.

Two helpers cover common checks:

- `expectAuthenticated(page)` and `expectGuest(page)` from `@e2e/helpers/auth` check whether the page has a signed-in user.
- `isModuleInstalled(laravel, 'billing')` from `@e2e/helpers/modules` lets a test skip when a module it needs is missing.

Select elements by `data-testid` (`page.getByTestId('login-button')`), never by translated text. A test then keeps working in every language.

### Calling Laravel from a test

The `laravel` fixture comes from [`saucebase/laravel-playwright`](https://github.com/saucebase-dev/laravel-playwright). It calls testing endpoints under `/playwright`, which exist only in the `e2e` and `testing` environments.

| Method | Use it to |
| --- | --- |
| `factory(model, attributes?, count?)` | Create models. `'User'` means `App\Models\User`; pass the full class name for a module model |
| `artisan(command)` | Run an Artisan command: `artisan('db:seed --class=DatabaseSeeder')` |
| `select(sql, bindings?)` | Read rows from the database |
| `query(sql, bindings?)` | Run a statement that changes the database |
| `callFunction(callable, args?)` | Call a static PHP method and get its JSON result |
| `config(key, value)` | Change a config value for the rest of this test |
| `travel(datetime)` | Move Laravel's clock for the rest of this test |
| `registerBootFunction(callable)` | Run a static PHP method at the start of each later request in this test, for example one that calls `Mail::fake()` |

`config()`, `travel()` and boot functions apply only to the current test and are undone when it ends. `travel()` moves the server's clock, not the browser's. Database rows are not undone: use unique emails and values, so tests that run in parallel don't collide.

For example, the ai-chat tests turn on its test mode, so a demo provider answers instead of a real AI model:

```ts
await laravel.config('ai-chat.test_mode', true);
```

For setup that needs more than one factory call, write a static PHP method in `tests/Support` and call it with `callFunction()`. The `credentials` fixture works this way:

```ts
import type { TestCredentials } from '@e2e/fixtures';

const credentials = await laravel.callFunction<TestCredentials>(
    String.raw`Tests\Support\TestFixtures::credentials`,
);
await loginAs(credentials.admin);
```

### Setup projects for a module

A module can add setup steps, or ask to run alone, in its own `playwright.config.ts`. Billing seeds its subscriber fixtures in a `billing.setup` project:

```ts title="modules/billing/playwright.config.ts"
import type { ModulePlaywrightOptions } from '@saucebase/core/modules';

export const playwright = {
    setups: [
        {
            name: 'billing.setup',
            testMatch: /billing\.setup\.ts/,
            dependencies: ['database.setup'],
        },
    ],
} satisfies ModulePlaywrightOptions;
```

| Option | What it does |
| --- | --- |
| `setups` | Setup projects the module's tests wait for. Each needs a `name` |
| `runAlone` | The tests change something the whole site shares (coming-soon turns on a site-wide redirect), so they run last, with nothing beside them |
| `project` | Extra Playwright options for the module's project, such as `use`, `timeout` or `retries` |

## Task shortcuts

The app's `Taskfile.yml` wraps the same commands:

| Task | Runs |
| --- | --- |
| `task test:php` | `php artisan test` |
| `task test:unit` | `npm run test:unit` |
| `task test:e2e` | `npm run test:e2e` |
| `task test:e2e:single` | `npm run test:e2e` with one worker, stopping at the first failure |

Pass arguments after `--`: `task test:php -- --filter=DashboardTest`. See [Taskfile](taskfile.md) for every task.

When a test run fails in a way you don't expect, see [Troubleshooting](../reference/troubleshooting.md).
