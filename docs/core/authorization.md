---
title: Authorization
description: Roles and permissions in Saucebase, the admin role, module permissions, and how to make a user an admin.
---

# Authorization

## Introduction

Saucebase uses [spatie/laravel-permission](https://spatie.be/docs/laravel-permission) for roles and permissions. The rule is simple: **your code checks permissions, never role names.** Roles only group permissions, so you can add a "support" or "editor" role later without changing any code.

Pages for signed-in users need only the `auth` middleware. Use a permission only for areas some users must not open, such as the admin panel or a module's admin screens.

## Roles

Core creates two roles:

| Role    | Who has it                                                                                     |
| ------- | ---------------------------------------------------------------------------------------------- |
| `admin` | The people who run the app. They pass every permission check.                                  |
| `user`  | Everyone who signs up. The auth module gives it to each new account.                           |

The `admin` role has no permissions of its own. Core adds a `Gate::before` check that lets admins through every `can()` check, policy and `permission:` middleware. In short:

```php
Gate::before(fn ($user) => $user->hasRole('admin') ? true : null);
```

You can add your own roles. Give them permissions; do not check their names in code.

## Permissions

| Permission            | Created by                    | What it allows                                                   |
| --------------------- | ----------------------------- | ---------------------------------------------------------------- |
| `access admin panel`  | Core                          | Opening the [admin panel](admin-panel.md) at `/admin`.           |
| `manage settings`     | Core                          | The site-wide [settings pages](settings.md) in the admin panel.  |
| `manage {module}`     | Most modules with admin screens | That module's admin screens: `manage blog`, `manage billing`, `manage ai chat`. |

Some modules name theirs after what they manage: the auth module adds `manage users` and `impersonate users`. Coming Soon's settings page uses `manage settings`. Each module's page lists its permissions.

`access admin panel` only opens the panel. A user also needs the module's permission to see that module's screens.

## Seeding roles and permissions

Core's `Saucebase\Core\Database\Seeders\RolesDatabaseSeeder` creates the two roles and core's two permissions. Your app's `DatabaseSeeder` calls it:

```php title="database/seeders/DatabaseSeeder.php"
use Saucebase\Core\Database\Seeders\RolesDatabaseSeeder;

public function run(): void
{
    $this->call([
        RolesDatabaseSeeder::class,
    ]);
}
```

Run it with `php artisan migrate --seed` or `php artisan db:seed`. Each module creates its own permissions in its `DatabaseSeeder`. `php artisan saucebase:module-install` runs it when it installs the module, and `php artisan modules:seed` runs it again (see [Modules](modules.md)).

## Making a user an admin

With the auth module installed, promote an existing account by its email:

```bash
php artisan auth:make-admin you@example.com
```

This replaces the user's roles with `admin`. Without the auth module, assign the role yourself, for example in `php artisan tinker`:

```php
User::where('email', 'you@example.com')->first()->assignRole('admin');
```

## Checking permissions

Use Laravel's normal authorization tools with the permission name. In code:

```php
if ($request->user()->can('manage blog')) {
    // ...
}
```

On a route, with the `permission` middleware:

```php title="routes/web.php"
Route::get('/reports', ReportController::class)
    ->middleware(['auth', 'permission:manage blog']);
```

In a Filament resource or page:

```php
public static function canAccess(): bool
{
    return auth()->user()?->can('manage blog') ?? false;
}
```

Core registers the `permission`, `role` and `role_or_permission` middleware aliases for you.

:::warning
Use `can()`, not `hasPermissionTo()`. `hasPermissionTo()` skips the `Gate::before` check, so it returns `false` for an admin who has not been given that permission, directly or through another role.
:::

Saucebase sends no permissions prop to the frontend, so don't read permissions from the shared user. When a page needs to know, pass the answer as a prop from the controller, for example `'canEdit' => $request->user()->can('manage blog')`. To hide a menu link, use `Navigation::addWhen()` (see [Navigation](navigation.md#showing-a-link-only-to-some-users)).

## Adding a permission to a module

A module with admin screens creates its `manage {module}` permission in its `DatabaseSeeder`, and gives it to nobody:

```php title="modules/blog/database/seeders/DatabaseSeeder.php"
namespace Modules\Blog\Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        Permission::findOrCreate('manage blog');
    }
}
```

Admins have it through `Gate::before`. Your app decides which other roles get it. Then check it in `canAccess()` on each of the module's resources and pages (see [Admin panel](admin-panel.md#protecting-a-modules-screens)).

For finer rules than "can use the whole area", such as "can edit but not delete", add a policy. A policy for the module's own model (in `src/Models/`) goes in `src/Policies/<Model>Policy.php`, where Laravel finds it without registration.

## Giving permissions to your own roles

Create staff roles in your app's seeder. Create the permissions with `findOrCreate()` too, so the seeder works even before the modules' seeders have run:

```php title="database/seeders/DatabaseSeeder.php"
use Saucebase\Core\Database\Seeders\RolesDatabaseSeeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

public function run(): void
{
    $this->call([RolesDatabaseSeeder::class]);

    Role::findOrCreate('editor')->syncPermissions([
        Permission::findOrCreate('access admin panel'),
        Permission::findOrCreate('manage blog'),
    ]);
}
```

A user with the `editor` role can now open the admin panel and see the blog screens, and nothing else.
