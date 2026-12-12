---
title: Settings
description: Site settings in the admin panel, reading them in code, and adding your own settings pages and user settings sections.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Settings

## Introduction

Saucebase has two kinds of settings:

- **Site settings** belong to the whole app: its name, its logo, its languages. Admins change them in the admin panel, under **Settings**. They are stored in the database with [spatie/laravel-settings](https://github.com/spatie/laravel-settings).
- **User settings** belong to one person: their profile, their password, their billing. They open in the settings modal, over the page the user is on.

Core ships the general, SEO and localization site settings. Modules add their own pages to both places.

## Site settings in the admin panel

Core adds three pages to the **Settings** group of the [admin panel](admin-panel.md):

| Page         | What you set                                                                                   |
| ------------ | ---------------------------------------------------------------------------------------------- |
| General      | Site name, tagline, description, and the logo and icon (each in a light and a dark version)   |
| Localization | Which languages visitors can pick, and the default language                                    |
| SEO          | Whether `/sitemap.xml` and `/robots.txt` are served, and the rules in `robots.txt`             |

The site name is added to every page title. The description (or, when it is empty, the tagline) is the page's meta description. An empty logo or icon falls back to the app's own artwork in `public/images/`.

:::note
If your app has a `public/robots.txt` file (a new Laravel app ships one), the web server serves that file before Laravel sees the request. The SEO page's robots rules then have no effect. Delete `public/robots.txt` to use the setting.
:::

Only users with the `manage settings` permission see these pages. Users with the `admin` role always do (see [Authorization](authorization.md)).

## Reading site settings in PHP

Each group of settings is a class. Type-hint it, or resolve it from the container, and read its properties:

```php
use Saucebase\Core\Settings\GeneralSettings;

public function show(GeneralSettings $settings)
{
    $name = $settings->site_name;
}
```

| Class                                     | Properties                                                                                     |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `Saucebase\Core\Settings\GeneralSettings`  | `site_name`, `site_tagline`, `site_description`, `site_logo_on_light`, `site_logo_on_dark`, `site_icon_on_light`, `site_icon_on_dark` |
| `Saucebase\Core\Settings\SeoSettings`      | `sitemap_enabled`, `robots_enabled`, `robots_content`                                         |
| `Saucebase\Core\Settings\LocalizationSettings` | `enabled_locales`, `default_locale`                                                        |

The logo and icon properties hold the uploaded file's path. Use `$settings->logoOnLightUrl()`, `logoOnDarkUrl()`, `iconOnLightUrl()` or `iconOnDarkUrl()` for a URL you can render. Each returns `null` when nothing is uploaded.

## Reading site settings in the frontend

Every page gets the general settings in the `settings.general` prop, with the logo and icon already turned into URLs. Read it with `useSettings()`:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { useSettings } from '@saucebase/vue/composables/useSettings';

const settings = useSettings();
</script>

<template>
    <footer>© {{ settings.general.site_name }}</footer>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useSettings } from '@saucebase/react/hooks/useSettings';

export function Footer() {
    const settings = useSettings();

    return <footer>© {settings.general.site_name}</footer>;
}
```

</TabItem>
</Tabs>

## Adding a module's settings page

A module with its own site-wide options adds a page under **Settings** in the admin panel. The roadmap module, for example, lets the admin turn comments on and off. You need three files.

First, the settings class in the module's `src/Settings/` folder. Core finds it there:

```php title="modules/roadmap/src/Settings/RoadmapSettings.php"
namespace Modules\Roadmap\Settings;

use Spatie\LaravelSettings\Settings;

class RoadmapSettings extends Settings
{
    public bool $comments_enabled;

    public static function group(): string
    {
        return 'roadmap';
    }
}
```

Second, a settings migration in `database/settings/` that stores the default value. It runs with `php artisan migrate`. The `exists()` check keeps a value an admin already saved:

```php title="modules/roadmap/database/settings/0001_01_01_000014_create_roadmap_settings.php"
use Spatie\LaravelSettings\Migrations\SettingsMigration;

return new class extends SettingsMigration
{
    public function up(): void
    {
        if (! $this->migrator->exists('roadmap.comments_enabled')) {
            $this->migrator->add('roadmap.comments_enabled', true);
        }
    }
};
```

Third, the admin page in `src/Filament/Pages/`. Extend core's `SettingsPage`. It puts the page in the **Settings** group and only lets in users with `manage settings`:

```php title="modules/roadmap/src/Filament/Pages/RoadmapSettings.php"
namespace Modules\Roadmap\Filament\Pages;

use Filament\Forms\Components\Toggle;
use Filament\Schemas\Components\Section;
use Filament\Schemas\Schema;
use Filament\Support\Icons\Heroicon;
use Modules\Roadmap\Settings\RoadmapSettings as Settings;
use Saucebase\Core\Filament\Pages\SettingsPage;

class RoadmapSettings extends SettingsPage
{
    protected static string|\BackedEnum|null $navigationIcon = Heroicon::OutlinedMap;

    protected static ?int $navigationSort = 4;

    protected static string $settings = Settings::class;

    public static function getNavigationLabel(): string
    {
        return __('Roadmap');
    }

    public function form(Schema $schema): Schema
    {
        return $schema->columns(1)->components([
            Section::make(__('Comments'))
                ->description(__('Let visitors discuss roadmap items.'))
                ->schema([
                    Toggle::make('comments_enabled')->label(__('Enable comments')),
                ]),
        ]);
    }
}
```

The module's Filament plugin finds the page there (see [Admin panel](admin-panel.md)). Pages sort by `$navigationSort`. Core's pages use 1 (General), 2 (Localization) and 3 (SEO).

If the settings belong to the module's own admin area rather than the whole site, override `canAccess()` with the module's permission. The roadmap page does this, so roadmap staff can change it:

```php
public static function canAccess(): bool
{
    return auth()->user()?->can('manage roadmap') ?? false;
}
```

Read and change the values anywhere by type-hinting the settings class (`Modules\Roadmap\Settings\RoadmapSettings`, not the page), as with core's settings:

```php
use Modules\Roadmap\Settings\RoadmapSettings;

public function index(RoadmapSettings $settings)
{
    if ($settings->comments_enabled) {
        // ...
    }
}

// Change a value in code
$settings->comments_enabled = false;
$settings->save();
```

To let `saucebase:module-install` ask for a setting, or let a template set it, mark the property with `#[InstallSetting]` (`Saucebase\Core\Settings\InstallSetting`). The first argument is the question; `rules` and `hint` are optional. The property's type picks the prompt: `bool` asks yes or no, `int` and `string` ask for text, and a backed enum shows a list.

```php title="modules/auth/src/Settings/AuthSettings.php"
use Saucebase\Core\Settings\InstallSetting;

#[InstallSetting('Let people sign up?', hint: 'Off: only invited or admin-created accounts.')]
public bool $registration_enabled;
```

## The user settings modal

The settings modal opens over the current page when the URL fragment is `#settings` or `#settings/<section>`. The left side lists sections, and each section is a panel. The auth module adds **Profile** and **Security**, and the billing module adds **Billing**.

To open it, link to the fragment with a plain `<a>`, not an Inertia link. The `settingsHref()` helper builds the address:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { settingsHref } from '@saucebase/vue/composables/useSettingsModal';
</script>

<template>
    <a :href="settingsHref('billing')">Manage billing</a>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { settingsHref } from '@saucebase/react/hooks/useSettingsModal';

export function ManageBillingLink() {
    return <a href={settingsHref('billing')}>Manage billing</a>;
}
```

</TabItem>
</Tabs>

From PHP, for a redirect or a link in an email, use `SettingsSection::url()`. It returns the user's home address with the fragment:

```php
use Saucebase\Core\Settings\SettingsSection;

return redirect()->to(SettingsSection::url('profile'));
```

A [navigation](navigation.md) link to the modal uses `'#settings'` as its URL and sets `'external' => true`, so it stays a plain anchor.

## Adding a section to the settings modal

Put a class that extends `Saucebase\Core\Settings\SettingsSection` in your module's `src/Settings/` folder (or in `app/Settings/` for your app). Core finds it, so there is nothing to register:

```php title="modules/billing/src/Settings/BillingSection.php"
namespace Modules\Billing\Settings;

use Saucebase\Core\Settings\SettingsSection;

class BillingSection extends SettingsSection
{
    public function slug(): string
    {
        return 'billing';
    }

    public function title(): string
    {
        return __('Billing');
    }

    public function icon(): ?string
    {
        return 'billing';
    }

    public function order(): int
    {
        return 30;
    }

    public function component(): string
    {
        return 'Billing::SettingsBilling';
    }

    public function props(): array
    {
        return [
            // The data the panel component needs: subscription, invoices, …
        ];
    }
}
```

| Method        | Required | What it does                                                                                     |
| ------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `slug()`      | yes      | The section's id in `#settings/<slug>`.                                                          |
| `title()`     | yes      | The name in the list. Translate it here.                                                         |
| `component()` | yes      | The page component that draws the panel, as `Module::Page`. `Billing::SettingsBilling` is `SettingsBilling` in the billing module's pages folder. |
| `props()`     | yes      | The data the component receives as props.                                                        |
| `icon()`      | no       | An icon name registered with `registerIcon()` (see [Navigation](navigation.md#registering-icons-and-actions)). |
| `order()`     | no       | Position in the list, lowest first. Default `100`. Profile is 10, Security 15, Billing 30.       |
| `visible()`   | no       | Return `false` to hide the section for this request, for example when the user has nothing to manage. |

Core resolves the section from the container, so ask for services in the constructor. Only the open section's `props()` runs. The others load when the user switches to them.

The panel component is a normal page in your module (see [Frontend](frontend.md)). To save, post a form to one of your module's routes and redirect back. The modal reloads the open section's props after every successful visit, so the panel shows the new data.
