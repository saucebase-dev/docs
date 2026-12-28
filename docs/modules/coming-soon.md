---
title: Coming Soon
description: Send visitors to a Coming Soon page while you build, and keep browsing the real site as an administrator.
---

import { Screenshot } from '@site/src/components/Screenshot';

# Coming Soon

## Introduction

The Coming Soon module hides your site behind a "coming soon" page until you launch. You turn it on in the admin panel. Visitors are sent to the Coming Soon page, while administrators keep using the real site.

What you get:

- **A Coming Soon page** with a title and message you edit in the admin panel
- **One switch** in the admin panel to turn it on and off
- **Route exceptions**, with wildcards, for pages that must stay open
- **Administrator access**: settings managers browse the site as normal
- **An administrator banner** at the bottom of the page while Coming Soon is on
- **Server rendering**, light and dark themes
- **Vue and React**

<Screenshot src="modules/coming-soon/coming-soon" alt="The Coming Soon page" />

For a quick look with screenshots, see the [Coming Soon module](https://saucebase.dev/modules/saucebase/coming-soon) on saucebase.dev.

## Installation

```bash
saucebase add coming-soon   # or: php artisan saucebase:module-install coming-soon
npm install && npm run build
```

There are no module-specific steps, and no demo data. See [Modules](../core/modules.md) for how installing works.

Coming Soon is off after you install it. Before you turn it on, keep your sign-in pages open (see [Keeping pages open](#keeping-pages-open)). Otherwise, administrators who are signed out cannot sign in again.

## Configuration

### Admin settings

In the admin panel, open **Settings → Coming Soon**:

| Setting | Default | Description |
| --- | --- | --- |
| Enable Coming Soon | off | Sends visitors to the Coming Soon page |
| Title | `Coming soon` | The page heading. Required. |
| Message | `Our site is under construction. Please check back soon.` | The text under the heading. Required. Plain text that keeps its line breaks: HTML is shown as typed. |

### Config file

The module reads two values from `config('coming-soon')`. To change them, create `config/coming-soon.php` in your app:

```php title="config/coming-soon.php"
<?php

return [
    'path' => '/coming-soon',

    'except_routes' => [
        'login',
        'password.request',
        'password.reset',
    ],
];
```

| Key | Default | Description |
| --- | --- | --- |
| `coming-soon.path` | `/coming-soon` | The URL of the Coming Soon page. Do not use your homepage (`/`). |
| `coming-soon.except_routes` | `[]` | Route names that stay open while Coming Soon is on. Wildcards like `auth.socialite.*` work. A route without a name cannot be kept open. |

The page's route name is always `coming-soon.index`, whatever the path. If you cache config or routes, run `php artisan config:cache` and `php artisan route:cache` again after you change this file.

## Usage

### Turning it on

Open **Settings → Coming Soon**, turn on **Enable Coming Soon**, edit the title and message, and save. Visitors who open a page are now sent to the Coming Soon page.

To launch, turn the switch off. The Coming Soon URL then redirects to `/`, so old links to it still work.

### Who is redirected

The module redirects page visits only: `GET` and `HEAD` requests for HTML, and Inertia visits. These keep working as normal:

- API and JSON requests
- Form submissions and other `POST`, `PUT`, and `DELETE` requests
- Assets such as scripts and images
- Unknown URLs, which still return a 404
- The admin panel, which does not use the `web` middleware group

Users with the `manage settings` permission are never redirected. They see the real site and a banner at the bottom of every page: "Coming Soon is active for non-admin users." Users who also have `access admin panel` get a **Settings** link in the banner.

Signed-in users without `manage settings` are redirected like any visitor.

:::note
Coming Soon is not a security feature. It does not replace authentication or Laravel's maintenance mode (`php artisan down`).
:::

### Keeping pages open

Add a route name to `except_routes` to keep its page open. The module keeps no routes open by default.

Always keep your sign-in pages open, so administrators can sign in. The Coming Soon page has no sign-in link, so a signed-out administrator opens the sign-in URL directly (`/auth/login` with the [Auth module](./auth.md)). These are the Auth module's routes for each way to sign in:

| If you use | Add these route names |
| --- | --- |
| Email and password | `login` |
| Forgot password | `password.request`, `password.reset` |
| Magic links | `magic-link.create`, `magic-link.authenticate` |
| Social login | `auth.socialite.redirect`, `auth.socialite.callback` |
| Email verification | `verification.verify` |

Passkey sign-in needs no exception: its requests are not page visits.

Links in emails are page visits too. If people must use them before launch, add their routes from the table above, and the route of the page the link then sends them to.

For example, to keep sign-in and your app's privacy and terms pages open:

```php title="config/coming-soon.php"
'except_routes' => [
    'login',
    'privacy',
    'terms',
],
```

Run `php artisan route:list` to see your route names.

## Customizing

The module is yours to change:

| To change | Edit |
| --- | --- |
| The Coming Soon page | `Index` in `modules/coming-soon/resources/js/pages/` |
| The administrator banner | `ComingSoonBanner` in `modules/coming-soon/resources/js/components/` |
| Which requests are redirected | `modules/coming-soon/src/Http/Middleware/RedirectToComingSoon.php` |

The banner is added through core's `app::page.after` slot, so you do not edit any layout.

## Admin panel

The settings page is **Settings → Coming Soon**. It uses core's `manage settings` permission, the same as the other settings pages, so the module adds no permission of its own. See [Settings](../core/settings.md) and [Authorization](../core/authorization.md).

<Screenshot src="modules/coming-soon/admin-coming-soon-settings" alt="Coming Soon settings in the admin panel" />

## Testing notes

```bash
php artisan test modules/coming-soon/tests
npx playwright test --project="@coming-soon*"
```

The Playwright test turns Coming Soon on for the whole app, so it runs alone, after all other projects. Because of that, the command above runs the other projects first. To run only this test against an app that is already migrated and seeded, add `--no-deps`:

```bash
npx playwright test --project="@coming-soon*" --no-deps
```
