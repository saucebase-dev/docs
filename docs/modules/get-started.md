---
title: Get Started
description: A setup guide for a new Saucebase app, with first steps that tick themselves. It shows on your machine only, and one command removes it.
---

# Get Started

## Introduction

The Get Started module is a setup guide for a new app. It lists the first things to do, such as adding your logo or your Stripe keys, and ticks each one when it is done. It shows on your machine only, never to your users. Remove it when you are set up.

What you get:

- **A bubble on every page**, in the bottom-right corner, that shows how many steps are done and opens the guide
- **A sheet of steps** that opens beside the page, so you keep using the app
- **A "Next step" panel** on the dashboard
- **Steps that tick themselves**: each one is read from your app's real state
- **Steps for the modules you installed**: Auth, Billing and AI Chat
- **Two sidebar links**: **Documentation** and **Star us on Github**
- **Vue and React**

You do not need to sign in to see the guide, and it does not need the Auth module.

For a quick look with screenshots, see the [Get Started module](https://saucebase.dev/modules/saucebase/get-started) on saucebase.dev.

## Installation

```bash
saucebase add get-started   # or: php artisan saucebase:module-install get-started
npm install && npm run build
```

There are no module-specific steps. The module has no tables, settings, patches or pages. See [Modules](../core/modules.md) for how installing works.

## Configuration

There is nothing to set up. The guide shows while `APP_ENV` is `local`, and is hidden everywhere else.

To decide yourself, set `GET_STARTED_ENABLED` in `.env`:

| Env var | Default | Description |
| --- | --- | --- |
| `GET_STARTED_ENABLED` | not set | Not set: the guide shows while `APP_ENV` is `local`. `false` hides it on your machine without removing the module. `true` shows it in any environment. |

The value is read as `config('get-started.enabled')`.

:::danger
Do not set `GET_STARTED_ENABLED=true` in production. Every visitor sees the guide, signed in or not, and the steps tell them what is set up in your app and what is not.
:::

Where the guide is hidden, the two sidebar links are hidden too, and no step is checked.

## Using the guide

The guide opens by itself the first time you open the app in a browser. After that, click the bubble in the bottom-right corner. The sheet lists the steps, with the first one still to do opened. A step has a link to the page that does it, a command to copy, or both.

On a wide screen the sheet sits beside the page, which gets narrower to make room. On a small screen it covers the page.

On the dashboard, the "Next step" panel shows the next step to do, above the page's own content. **See all steps** opens the sheet.

### The steps

The guide's own steps always show. A module's steps show only while that module is installed.

| Step | Shows with | Ticked when |
| --- | --- | --- |
| Add your logo | Always | A logo or an icon is uploaded in the admin panel's brand settings |
| Create your first module | Always | `modules/` holds a module that is not a Saucebase module, such as one made with `php artisan saucebase:recipe` |
| Create your admin account | [Auth](./auth.md) | A user has the `admin` role |
| Connect Stripe | [Billing](./billing.md) | Your Stripe secret key and webhook secret are set in `.env` |
| Put a plan on the pricing page | [Billing](./billing.md) | A product is active and marked as visible |
| Give the chat a provider key | [AI Chat](./ai-chat.md) | A provider key is saved in the AI chat settings, or `AI_CHAT_TEST_MODE=true` |

The steps are checked on each page load, from your app as it is now. There is nothing to tick by hand: do the step, load a page, and it is done.

## Customizing

The module is yours to change. It adds itself through core's [slots](../core/frontend.md#slots), so you do not edit any layout.

| To change | Edit |
| --- | --- |
| The steps, their text, links, commands and checks | `definitions()` in `modules/get-started/src/Steps.php` |
| When the guide shows | `shown()` in the same file, or `GET_STARTED_ENABLED` |
| The bubble and the sheet | `GetStartedGuide` in `modules/get-started/resources/js/components/` |
| The dashboard panel (Vue) | `GetStartedNextStep` in the same folder |
| The sidebar links | `modules/get-started/routes/navigation.php` |

A step's `key` starts with the name of the module it belongs to: `billing.stripe` shows only while Billing is installed. Keys that start with `get-started.` always show. For example, to add a step of your own:

```php title="modules/get-started/src/Steps.php"
[
    'key' => 'get-started.mail',
    'title' => 'Set up your mail',
    'description' => 'Set MAIL_MAILER in .env to send real emails.',
    'action' => ['url' => 'https://laravel.com/docs/mail', 'label' => 'Read the mail docs'],
    'done' => fn (): bool => config('mail.default') !== 'log',
],
```

`action` holds a `url` with its `label`, a `command` to copy, or both. `done` returns `true` when the step is done. If it throws, the error is reported and the step stays to do.

In your own frontend code, the shared `getStarted` prop holds `steps`. It is `null` where the guide is hidden.

## Removing the guide

When you are set up, remove the module:

```bash
php artisan saucebase:module-remove get-started
npm install && npm run build
```

Nothing of it stays in your app, as the module has no tables, settings or patches. The sheet and the dashboard panel show this command too. See [Removing a module](../core/modules.md#removing-a-module) for what the command does.

## Testing

```bash
php artisan test modules/get-started/tests
npx playwright test --project="@get-started*"
```
