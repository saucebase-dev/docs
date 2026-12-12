---
title: Admin Panel
description: The Filament admin panel at /admin, who can open it, and how a module adds its resources, pages and dashboard widgets.
---

# Admin Panel

## Introduction

Saucebase has one admin panel, built with [Filament](https://filamentphp.com/docs). It lives at `/admin`. Admins use it for [site settings](settings.md) and, with modules installed, for users (auth), posts (blog), plans (billing) and more. Every module with admin screens adds them to this panel, so installing a module adds its screens and removing it takes them away.

The panel is defined in your app, in `app/Providers/Filament/AdminPanelProvider.php`. You own that file: change the colors, the path, or the pages it lists as you like.

## Who can open the panel

A user needs the `access admin panel` permission to open `/admin`. The panel checks it twice: in the panel's `permission:access admin panel` middleware, and in `canAccessPanel()` on your `User` model. Users with the `admin` role always pass.

```php title="app/Models/User.php"
public function canAccessPanel(Panel $panel): bool
{
    return $this->can('access admin panel');
}
```

Opening the panel does not open every screen in it. Each module's screens check their own permission, such as `manage blog`. A user sees only the screens they are allowed to use. See [Authorization](authorization.md) for roles, permissions and how to make a user an admin.

## What the panel shows

| Part              | Comes from                                                                         |
| ----------------- | ---------------------------------------------------------------------------------- |
| Dashboard         | Core's `Saucebase\Core\Filament\Pages\Dashboard`, with a date-range filter          |
| Settings group    | Core's General, Localization and SEO pages, plus each module's settings page        |
| Your own screens  | `app/Filament/Admin/Resources`, `app/Filament/Admin/Pages` and `app/Filament/Admin/Widgets` |
| Module screens    | Each installed module's Filament plugin                                            |

The user menu (top right) also links to the public site and to the user's home page.

## Adding a module's admin screens

Core finds a module's screens through one plugin class per module. Its name follows a fixed pattern: `Modules\{Name}\Filament\{Name}Plugin`, where `{Name}` is the module's folder name in StudlyCase (`blog` becomes `Blog`, `ai-chat` becomes `AiChat`). Core's `ModulesPlugin`, listed in your panel provider's `->plugins([...])`, registers every installed module's plugin, so you never list a module's plugin yourself. Keep `ModulesPlugin::make()` in that list.

The plugin uses core's `ModulePlugin` trait:

```php title="modules/blog/src/Filament/BlogPlugin.php"
namespace Modules\Blog\Filament;

use Filament\Contracts\Plugin;
use Saucebase\Core\Filament\ModulePlugin;

class BlogPlugin implements Plugin
{
    use ModulePlugin;

    public function getModuleName(): string
    {
        return 'Blog';
    }

    public function getId(): string
    {
        return 'blog';
    }
}
```

The trait then discovers these folders in the module:

| Folder                       | What goes there                             |
| ---------------------------- | ------------------------------------------- |
| `src/Filament/Resources/`    | Resources (lists, forms, record pages)      |
| `src/Filament/Pages/`        | Standalone pages, such as a settings page   |
| `src/Filament/Widgets/`      | Dashboard widgets                           |
| `src/Filament/Clusters/`     | Clusters, to group several pages under one entry (on by default) |
| `src/Livewire/`              | Livewire components the screens use         |

Write resources, pages and widgets the normal Filament way. The [module scaffolding](building-modules.md) creates the plugin for you.

The plugin can also define these optional methods:

| Method                                        | What it does                                                                     |
| --------------------------------------------- | -------------------------------------------------------------------------------- |
| `afterRegister(Panel $panel)`                 | Runs right after the trait's discovery, to change the panel further.            |
| `boot(Panel $panel)`                          | Runs when the panel boots, for example to register navigation groups.            |
| `getNavigationItems(): array`                 | Returns extra Filament `NavigationItem`s for the panel's sidebar.                |
| `static getNavigationGroupSort(): int`        | Orders plugin registration, and so the module's navigation groups. Lower comes first; plugins without it go last. |

## Protecting a module's screens

Each module's admin area has its own permission, usually named `manage {module}` (`manage blog`, `manage roadmap`; the auth module uses `manage users`). Check it in `canAccess()` on every resource and page. This hides the sidebar entry and blocks every page and action under it:

```php title="modules/blog/src/Filament/Resources/Blog/PostResource.php"
public static function canAccess(): bool
{
    return auth()->user()?->can('manage blog') ?? false;
}
```

The module creates the permission in its `DatabaseSeeder` (see [Authorization](authorization.md#adding-a-permission-to-a-module)). Widgets check it in `canView()`.

## Adding a dashboard widget

Put the widget in the module's `src/Filament/Widgets/` folder, or in `app/Filament/Admin/Widgets/` for your app's own widgets. The dashboard has a date-range filter in its header (today, 7 days, 30 days, 3 months, 12 months, or a custom range; 30 days by default). A widget reads the chosen range with the `ReadsPeriod` trait, and `TrendStat` shows a number with its change against the previous range.

This is a shortened copy of the app's users widget:

```php title="app/Filament/Admin/Widgets/UsersWidget.php"
namespace App\Filament\Admin\Widgets;

use App\Models\User;
use Filament\Widgets\StatsOverviewWidget;
use Filament\Widgets\StatsOverviewWidget\Stat;
use Saucebase\Core\Filament\Concerns\ReadsPeriod;
use Saucebase\Core\Filament\TrendStat;

class UsersWidget extends StatsOverviewWidget
{
    use ReadsPeriod;

    protected static ?int $sort = 10;

    protected ?string $pollingInterval = null;

    protected int|string|array $columnSpan = 1;

    protected int|array|null $columns = 2;

    public static function canView(): bool
    {
        return auth()->user()?->can('manage users') ?? false;
    }

    protected function getStats(): array
    {
        $period = $this->period();
        $previous = $period->previous();

        return [
            TrendStat::make(
                __('New users'),
                User::whereBetween('created_at', [$period->start, $period->end])->count(),
                User::whereBetween('created_at', [$previous->start, $previous->end])->count(),
                $period->series(User::query()),
            ),
            Stat::make(__('Total users'), number_format(User::count())),
        ];
    }
}
```

| API | What it gives you |
| --- | ----------------- |
| `$this->period()` | The chosen range as a `Saucebase\Core\Filament\Period`, with `start` and `end` dates. |
| `$period->previous()` | The range of the same length just before it, for comparison. |
| `$period->series($query, $aggregate = 'count(*)', $column = 'created_at')` | One value per day, week or month (it picks the size from the range length), for a chart line. Pass `'sum(amount)'` to add up a column. |
| `TrendStat::make($label, $now, $before, $chart = [], lowerIsBetter: false, format: null)` | A Filament `Stat` with the value, the change in percent, and the chart. A rise is green; set `lowerIsBetter: true` for numbers where a drop is good. `format` is a closure that formats the value, for money for example. |

### Placing a widget

The dashboard has two columns. A widget with one or two stats sets `$columnSpan = 1`, so it sits next to another one, and `$columns` to its number of stats (the columns inside the widget). A widget with three or more stats uses `$columnSpan = 'full'`. Set `$pollingInterval = null` unless the numbers must refresh by themselves.

The dashboard fills gaps: a half-width widget can move up past its `$sort` to sit next to another half-width one.

`$sort` places the widget. Use these bands:

| `$sort` | Band                                     |
| ------- | ---------------------------------------- |
| 10–19   | Key numbers (users, billing)             |
| 20–29   | Things that need attention now           |
| 30 and up | Charts                                 |

Pick a number nobody else uses: the app's users widget is 10, billing is 12 and 20, roadmap is 21.

:::tip
Hide a widget in `canView()` while it has nothing to show, rather than showing zeros. The roadmap widget only appears while there are suggestions to review.
:::
