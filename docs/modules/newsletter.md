---
title: Newsletter
description: Collect newsletter signups with double opt-in and sync them to your list in Brevo, Resend, MailChimp, MailerLite, or Mailcoach.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Newsletter

## Introduction

The Newsletter module collects newsletter signups on your site and adds them to a list at your email provider. It is built on [`spatie/laravel-newsletter`](https://github.com/spatie/laravel-newsletter). By default a visitor confirms their address by email before they are added (double opt-in).

The module collects subscribers only. You write and send your newsletters in the provider, and people unsubscribe through the provider's emails. The module stores no subscribers in your database.

What you get:

- **A signup section** above the footer on every public page
- **A `NewsletterForm` component** you can place anywhere
- **Double opt-in**: a confirmation email with a signed link that works once
- **A status page** for the result, with a button to resend an expired link
- **Five providers**: Brevo, Resend, MailChimp, MailerLite, and Mailcoach, or your own driver
- **Admin settings** to turn double opt-in on and off
- **A subscriber count** on the admin dashboard (Brevo only)
- **Vue and React**

For a quick look with screenshots, see the [Newsletter module](https://saucebase.dev/modules/saucebase/newsletter) on saucebase.dev.

## Installation

```bash
saucebase add newsletter   # or: php artisan saucebase:module-install newsletter
npm install && npm run build
```

Then choose a provider in your `.env` (see [Configuration](#configuration)). Until you do, the signup section is hidden and signups are refused. See [Modules](../core/modules.md) for how installing works.

The module needs three things from your app:

- **Mail** set up in your `.env`, to send the confirmation email.
- **A queue worker**. The confirmation email is a queued notification, so it is only sent while a worker runs. See [Queue and scheduler](../getting-started/configuration.md#queue-and-scheduler).
- **A route named `privacy`**. The signup section links to it. A new Saucebase app has this route in `routes/web.php`.

## Configuration

### Choosing a provider

Set the provider by name, with its API key and list:

```ini title=".env"
NEWSLETTER_DRIVER=brevo
NEWSLETTER_API_KEY=your-api-key
NEWSLETTER_LIST_ID=your-list-id
```

| Variable | Default | Description |
| --- | --- | --- |
| `NEWSLETTER_DRIVER` | none | The provider: `brevo`, `resend`, `mailchimp`, `mailerlite`, `mailcoach`, or `none`. Required: there is no default provider. |
| `NEWSLETTER_API_KEY` | none | The provider's API key |
| `NEWSLETTER_LIST_ID` | none | The provider's list that subscribers are added to |
| `NEWSLETTER_ENDPOINT` | none | MailChimp and Mailcoach only. For Mailcoach, the API endpoint of your Mailcoach account. Optional for MailChimp. |
| `NEWSLETTER_CONFIRMATION_EXPIRY_MINUTES` | `10080` (7 days) | How long a confirmation link stays valid |

What the list ID is depends on the provider:

| Driver | `NEWSLETTER_LIST_ID` | Also needs |
| --- | --- | --- |
| `brevo` | The numeric list ID (**Contacts → Lists**) | An API key from **SMTP & API → API Keys** |
| `resend` | The segment ID (**Audience → Segments**) | An API key with **Full access** |
| `mailchimp` | The audience ID | `composer require drewm/mailchimp-api` |
| `mailerlite` | The group ID | `composer require mailerlite/mailerlite-php` |
| `mailcoach` | The list UUID | `composer require spatie/mailcoach-sdk-php` |
| `none` | Not used | Nothing. Signups are accepted and stored nowhere. |

The Brevo and Resend SDKs are installed with the module. The other three providers need their SDK installed first.

:::note
Brevo and Resend are tested against live accounts. MailChimp, MailerLite, and Mailcoach follow their driver in `spatie/laravel-newsletter` and are not tested against a live account. Test a signup yourself before you rely on them.
:::

These are the only variables the module reads. It replaces the `newsletter` config of `spatie/laravel-newsletter` with its own (`modules/newsletter/config/config.php`), so a `config/newsletter.php` in your app is not used.

### When signups fail

A wrong driver, API key, or list ID does not show while people sign up. It shows when the address is sent to the provider: the visitor ends on the status page with "Something went wrong". When `NEWSLETTER_DRIVER` is not set at all, the signup section is hidden, a signup sent anyway also ends on that page, and the log says that `NEWSLETTER_DRIVER` is not set.

The provider's error message is written to your Laravel log.

A driver name that does not exist fails earlier: the app throws `Unknown NEWSLETTER_DRIVER` as soon as it loads its config.

### Using your own driver

`NEWSLETTER_DRIVER` also takes a class that implements `Spatie\Newsletter\Drivers\Driver`:

```ini title=".env"
NEWSLETTER_DRIVER='App\Newsletter\MyDriver'
```

Use single quotes or no quotes. Double quotes break on the backslashes. A custom driver receives the same name fields as Brevo (see [Fields sent to the provider](#fields-sent-to-the-provider)).

### Admin settings

In the admin panel, open **Settings → Newsletter**:

| Setting | Default | Description |
| --- | --- | --- |
| Double opt-in | on | Sends a confirmation link before a subscriber is added. When off, a signup goes to the provider straight away. Some countries require double opt-in. |
| Skip confirmation for verified users | on | A signed-in user with a verified email, who subscribes that same email, is added straight away. Only shown while **Double opt-in** is on. |

The provider, API key, list ID, and link lifetime stay in your `.env`.

## Usage

### How a signup works

1. The visitor enters an email and clicks **Subscribe**.
2. The module sends a confirmation email. A toast says "Check your inbox", and the form changes to a thank-you. Nothing is sent to the provider yet.
3. The visitor clicks **Confirm Email** in the email. The link is signed and stays valid for `NEWSLETTER_CONFIRMATION_EXPIRY_MINUTES`.
4. The module adds the address to your list and shows the status page: "You're subscribed".

A link works once. An expired or already used link opens the status page with a **Resend confirmation email** button, which sends a new link to the same address. A link that was changed gets a 403.

If the provider fails, the status page shows "Something went wrong", and the same link can be tried again.

With **Double opt-in** off, steps 2 and 3 are skipped. They are also skipped for a verified user who subscribes their own email, while **Skip confirmation for verified users** is on. In both cases the address goes to the provider and the visitor lands on the status page.

With Resend, a contact can opt out of all your emails. Signing up again opts them back in only when they prove the address is theirs, by the confirmation link or as a verified user. With **Double opt-in** off, their opt-out stays.

The form remembers the last signup in the browser (`localStorage` key `newsletter`), so it still shows the thank-you after a reload. **Use a different email** brings the form back.

:::note
A link is marked as used in your app's cache. Use a cache store that keeps its data between requests, such as `database` or `redis`.
:::

### Routes

| Method | URL | Route name | Limit | What it does |
| --- | --- | --- | --- | --- |
| `POST` | `/newsletter/subscribe` | `newsletter.subscribe` | 5 per minute | Validates `email` (required, up to 255 characters), then sends the confirmation email or subscribes |
| `GET` | `/newsletter/confirm` | `newsletter.confirm` | 6 per minute | The signed link in the email. Adds the address to your list. |
| `POST` | `/newsletter/confirm` | none | 6 per minute | Sends a new confirmation email for an expired link |
| `GET` | `/newsletter/status` | `newsletter.status` | none | Shows the result. Opened directly, it redirects to `/`. |

### The signup section

After you set `NEWSLETTER_DRIVER`, a "Subscribe to our newsletter" section shows above the footer on your public pages. Guests and signed-in users both see it, because an account is not a subscription. The module adds it through core's `site::content.after` slot, so you do not edit any layout.

The section links to your privacy policy with `route('privacy')`.

### Placing the form yourself

`NewsletterForm` is the form alone, without the heading and privacy line. Import it from the module:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { NewsletterForm } from '@modules/newsletter/resources/js';
</script>

<template>
    <NewsletterForm />
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { NewsletterForm } from '@modules/newsletter/resources/js';

export function Sidebar() {
    return <NewsletterForm />;
}
```

</TabItem>
</Tabs>

The form tells you when it changes between the form and the thank-you: the `change` event in Vue, the `onChange` prop in React. Content for the `heading` slot (Vue) or `heading` prop (React) shows under the check icon once the visitor has signed up.

### Fields sent to the provider

The form asks for an email only. When the email belongs to a registered user, the module also sends that user's first and last name.

| Driver | Name fields | Also sent |
| --- | --- | --- |
| `brevo`, or your own driver | `FIRSTNAME`, `LASTNAME` | |
| `resend` | `first_name`, `last_name` | |
| `mailchimp` | `FNAME`, `LNAME` | |
| `mailerlite` | `name`, `last_name` | The option `status: active` |
| `mailcoach` | `first_name`, `last_name` | `skip_confirmation` |

The extra values stop the provider from sending a second confirmation email of its own. The module decides whether to confirm, not the provider.

With Resend, unsubscribing through the `Newsletter` facade removes the contact from the segment and keeps the contact, like Brevo.

### Using the Newsletter facade

To subscribe or check someone from your own code, call the `spatie/laravel-newsletter` facade. It uses the provider and list from your `.env`:

```php
use Spatie\Newsletter\Facades\Newsletter;

Newsletter::subscribeOrUpdate('jane@example.com', ['FIRSTNAME' => 'Jane']);
Newsletter::isSubscribed('jane@example.com');
Newsletter::unsubscribe('jane@example.com');
```

The field names are the provider's own. The example uses Brevo's.

### Events

`Modules\Newsletter\Events\NewsletterSubscribed` fires each time the provider accepts a signup, after the confirmation when **Double opt-in** is on. It carries the `$email`. Someone who signs up again fires it again. Listen to it like any Laravel event, for example to count signups in your analytics:

```php
use Modules\Newsletter\Events\NewsletterSubscribed;

Event::listen(NewsletterSubscribed::class, function (NewsletterSubscribed $event) {
    // $event->email
});
```

## Customizing

The module is yours to change:

| To change | Edit |
| --- | --- |
| The section's heading, text, and privacy link | `NewsletterSignup` in `modules/newsletter/resources/js/components/` |
| The form and its thank-you state | `NewsletterForm` in the same folder |
| The status page | `Status` in `modules/newsletter/resources/js/pages/` |
| The confirmation email | `modules/newsletter/src/Notifications/NewsletterConfirmation.php` |
| The fields sent to each provider | `attributes()` in `modules/newsletter/src/Http/Controllers/NewsletterController.php` |
| Where the section shows | `setup()` in the module's `app` entry (`modules/newsletter/resources/js/app.ts`, or `app.tsx` in React) |

To place the form yourself and hide the section, remove the `registerGlobalComponent('site::content.after', NewsletterSignupSlot)` line from `setup()`. Run `npm run build` afterwards.

## Admin panel

The settings page is **Settings → Newsletter**. It uses core's `manage settings` permission, the same as the other settings pages, so the module adds no permission of its own. See [Settings](../core/settings.md) and [Authorization](../core/authorization.md).

With Brevo, the admin dashboard also shows a **Newsletter Subscribers** widget with the size of your list. It appears once `NEWSLETTER_API_KEY` and `NEWSLETTER_LIST_ID` are set, and it refreshes every five minutes. It shows "—" when Brevo cannot be reached.

The widget is hidden for every other provider, Resend included. It reads the count from Brevo's API directly, because the drivers of `spatie/laravel-newsletter` share no method to count subscribers.

## Testing notes

```bash
php artisan test modules/newsletter/tests
npx playwright test --project="@newsletter*"
npx vitest run modules/newsletter
```

See [Testing](../development/testing.md) for the shared test setup.

The tests never call a real provider. In your own tests, fake the facade:

```php
use Spatie\Newsletter\Facades\Newsletter;

Newsletter::shouldReceive('subscribeOrUpdate')->once()->andReturn(['email' => 'jane@example.com']);
```

Your `.env` can select any driver. A test that expects one provider's fields sets the driver first:

```php
use Spatie\Newsletter\Drivers\BrevoDriver;

config(['newsletter.driver' => BrevoDriver::class]);
```
