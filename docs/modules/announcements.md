---
title: Announcements
description: Site-wide announcement banners with scheduling, audience targeting, and dismissal, managed from the admin panel.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import { Screenshot } from '@site/src/components/Screenshot';

# Announcements

## Introduction

The Announcements module shows a banner at the top of your app's pages. You write the message in the admin panel, choose who sees it, and set when it starts and ends. Use it for a launch, planned downtime, or a new feature.

What you get:

- **A banner on every page** of your app (not the admin panel), sticky at the top, above the navigation
- **Scheduling** with an optional start and end date
- **Audience**: guests, signed-in users, or both
- **Dismissal**: visitors can close the banner, and it stays closed for a year
- **Rich text**: bold, italic, underline, strike, links, and lists
- **Admin panel** to write and manage announcements
- **Vue and React**

<Screenshot src="modules/announcements/banner" alt="An announcement banner at the top of the page" />

For a quick look with screenshots, see the [Announcements module](https://saucebase.dev/modules/saucebase/announcements) on saucebase.dev.

## Installation

```bash
saucebase add announcements   # or: php artisan saucebase:module-install announcements
npm install && npm run build
```

There are no module-specific steps. See [Modules](../core/modules.md) for how installing works.

To add a sample banner and a staff account, seed the `showcase` state:

```bash
php artisan modules:seed --module=announcements --state=showcase
```

The staff account is `announcements@saucebase.dev`. It only sees announcements in the admin panel and signs in with the `DEMO_PASSWORD` from your `.env`. When that is empty, a random password is saved there and printed. The sample banner is only added when there are no announcements yet.

## Configuration

There is nothing to set up. The module has one config value in `modules/announcements/config/config.php`:

| Key | Default | Description |
| --- | --- | --- |
| `announcements.cookie_name` | `saucebase_announcement_dismissed` | The cookie that remembers which announcement a visitor closed |

## Usage

### Writing an announcement

In the admin panel, open **Announcements** and click **New announcement**. Write the message, turn on **Active**, and save. The banner appears on the next page load.

| Field | Default | Description |
| --- | --- | --- |
| Message (`text`) | none | The banner text. Required. The banner shows up to two lines. |
| Active (`is_active`) | off | The banner shows only while this is on |
| Visitors can dismiss it (`is_dismissable`) | off | Shows a close button on the banner |
| Starts (`starts_at`) | empty | The banner is hidden before this time. Empty means "now". |
| Ends (`ends_at`) | empty | The banner is hidden after this time. Empty means "no end". Must be at or after **Starts**. |
| Show on Public Pages (`show_on_frontend`) | on | Show the banner to guests |
| Show on Dashboard (`show_on_dashboard`) | on | Show the banner to signed-in users |

The module saves the admin who created the announcement in `created_by`.

### Who sees which banner

The audience depends on whether the visitor is signed in, not on the page. Guests see announcements with **Show on Public Pages** on. Signed-in users see announcements with **Show on Dashboard** on, on every page they visit.

Only one banner shows at a time: the newest active announcement for that visitor's audience. An announcement is active when **Active** is on and the current time is inside its schedule. The check runs on every request, so you need no scheduled job.

For example, to warn customers about maintenance on Saturday, create an announcement with only **Show on Dashboard** on, **Starts** set to Friday morning, and **Ends** set to Saturday night.

### Dismissing a banner

When **Visitors can dismiss it** is on, the banner has a close button. Clicking it sends `POST /announcements/{announcement}/dismiss` (route `announcements.dismiss`). The server sets a cookie with the announcement's ID for one year and sends the page back without the banner.

The cookie holds one ID. When you publish a new announcement, visitors see it even if they closed the old one. To show a closed banner again, create a new announcement instead of editing the old one.

### Using the announcement in your own code

The module shares the banner's data with every Inertia page as the `announcement` prop. It is `null` when there is nothing to show.

```ts
type Announcement = {
    id: number;
    text: string; // HTML, sanitized on the server
    is_dismissable: boolean;
    show_on_frontend: boolean;
    show_on_dashboard: boolean;
};
```

On the server, the `Announcement::active()` scope returns the active announcements, newest first:

```php
use Modules\Announcements\Models\Announcement;

$current = Announcement::active()->where('show_on_dashboard', true)->first();
```

## Customizing

The module is yours to change. It adds the banner through core's `app::page.before` slot, so you do not edit any layout.

| To change | Edit |
| --- | --- |
| The banner's look (color, height, close button) | `AnnouncementBanner` in `modules/announcements/resources/js/components/` |
| When the banner shows on the client | `AnnouncementBannerSlot` in the same folder |
| How the page moves down to make room for the banner | `modules/announcements/resources/css/style.css` |
| Which announcement is shared | `shareInertiaData()` in `modules/announcements/src/Providers/AnnouncementsServiceProvider.php` |

The banner is indigo by default. For example, to use your theme's primary color, replace `bg-indigo-600` and `dark:bg-indigo-700` with `bg-primary`:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue title="modules/announcements/resources/js/components/AnnouncementBanner.vue"
<div
    v-if="open"
    data-announcement-banner
    class="sticky inset-x-0 top-0 z-50 flex min-h-16 items-center bg-primary"
>
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/announcements/resources/js/components/AnnouncementBanner.tsx"
<div
    data-announcement-banner
    className={cn(
        'sticky inset-x-0 top-0 z-50 flex min-h-16 items-center bg-primary transition-all duration-300',
        // ...
    )}
>
```

</TabItem>
</Tabs>

Keep the `data-announcement-banner` attribute: `style.css` uses it to move the header and sidebar down while the banner is shown. If you change the banner's height (`min-h-16`), set `--announcement-banner-spaces` in `style.css` to the same number.

:::note
The server always sanitizes `text`, because the banner renders it as HTML. Keep the `SanitizedHtml` cast on the `Announcement` model if you change it.
:::

## Admin panel

Announcements is a top-level item in the admin panel. The table shows the message, **Active**, **Dismissable**, the schedule, and who created each announcement. You can filter by **Active** and delete several announcements at once.

<Screenshot src="modules/announcements/admin-announcement-edit" alt="Editing an announcement in the admin panel" />

To open it, a user needs two permissions: `access admin panel` to enter the panel, and `manage announcements`. The module creates `manage announcements` on install but gives it to nobody. Users with the `admin` role pass every check. To give both permissions to another role, run this in a seeder (or `php artisan tinker`) after `modules:seed` has created the permission:

```php
use Spatie\Permission\Models\Role;

Role::findOrCreate('announcements editor')->syncPermissions(['access admin panel', 'manage announcements']);
```

See [Authorization](../core/authorization.md).

## Testing notes

```bash
php artisan test modules/announcements/tests
npx playwright test --project="@announcements*"
```

See [Testing](../development/testing.md) for the shared test setup.

The Playwright tests check the banner on public pages and the dashboard, dismissal across reloads, and the schedule window.
