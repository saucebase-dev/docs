---
title: Chat
description: The AI Chat template, a ready AI chat product with Free and Pro plans, monthly limits, a landing page and its own look.
---

import { Screenshot } from '@site/src/components/Screenshot';

# Chat template

## Introduction

The Chat template starts a whole AI chat product: people sign up, chat with an assistant, and pay for more messages and images. The chat itself is the [AI Chat module](../modules/ai-chat.md). The template adds the plans, the landing page and the look. You get:

- **The chat as the app**: after sign-in, users land in the chat, with their conversations in the app sidebar
- **Free and Pro plans** with monthly message and image limits
- **A landing page** that shows the chat in action, its features, the plans and questions
- **Its own theme, logo and icons**
- **Auth, Billing and Themes**, installed with it

A template is installed once, into a new app. From then on the code is yours. [Templates](../core/templates.md) explains how templates work in general.

<Screenshot src="templates/chat/chat-conversation" alt="The chat template" />

For a quick look with screenshots, see the [Chat template](https://saucebase.dev/templates/saucebase/chat) on saucebase.dev.

## Installation

```bash
saucebase new my-chat --template=saucebase/chat
```

This installs core, the [Auth](../modules/auth.md), [Billing](../modules/billing.md), [AI Chat](../modules/ai-chat.md) and [Themes](../modules/themes.md) modules, and the template, for Vue or React.

Then, to get the app working:

1. **Make yourself an admin.** Register in the app, then run `php artisan auth:make-admin you@example.com`.
2. **Add an AI provider key** in the admin panel, under **Settings → AI chat**, or in `.env` (for example `OPENAI_API_KEY`). Until then, you can try the app with test mode, which answers with canned demos (outside production only):

   ```env
   AI_CHAT_TEST_MODE=true
   ```

3. **Connect Stripe.** Add your Stripe keys and webhook as described in [Billing](../modules/billing.md#configuration), then create the plans in Stripe:

   ```bash
   php artisan billing:push-catalog
   ```

   Until the plans are in Stripe, the Pro plan's button on `/pricing` says *Not available*.

4. **Run a queue worker**, which writes conversation titles and sends billing emails.

## What it sets up

### Pages

| URL | What it does |
| --- | --- |
| `/` | The landing page: the chat in action, features, pricing, questions and a way to start |
| `/dashboard` | Sends signed-in users to the chat |
| `/chat` | The chat. Conversations and search are in the app sidebar, on every page |
| `/pricing` | The plans, from Billing |

The template sets `ai-chat.sessions` to `sidebar` (see [Where the chat list lives](../modules/ai-chat.md#where-the-chat-list-lives)), so there is no separate "Chat" item and no second panel. The chat's **New chat** and history lead the app sidebar. The template removes the starter kit's **Welcome** and **Documentation** items, but keeps **Star us on Github** and **Admin** in `routes/navigation.php`: delete the GitHub item before you launch.

### Plans

| Plan | Price | Messages a month | Images a month |
| --- | --- | --- | --- |
| Free | €0 | 50 | 5 |
| Pro | €12 a month, or €120 a year | 2,000 | 100 |

The limits are AI Chat's `ai_chat_messages` and `ai_chat_images` entitlements. The prices use the currency from **Settings → Billing** (EUR by default). If the app already has a Free plan, the template keeps it and adds the two limits to it, because Billing allows only one Free plan.

The template also names the app **AI Chat** while it still has the default name the installer made from the folder.

### Files it replaces

The template replaces these app files with its own:

- `routes/web.php`: the home page, and `/dashboard` sending users to the chat
- `routes/navigation.php`: no **Dashboard** item
- The landing page: `resources/js/pages/Index` and `resources/js/components/landing/`
- The header and footer (`resources/js/components/Header` and `Footer`), and the `useStartChatting` helper they use
- `resources/views/app.blade.php`
- The theme (`resources/css/`, `storage/app/themes/default.json`), the logo and the icons in `public/`

## Customizing

Everything is now your code.

### Changing the plans

Edit the plans in the admin panel, under **Billing → Products**: description, features, and the two limits in the **Plan** tab. Prices belong to Stripe once the plans are pushed: change them in Stripe, then run `php artisan billing:sync-catalog`. See [Setting up your plans](../modules/billing.md#setting-up-your-plans).

:::warning
The landing page quotes the plans as text, in euros. When you change a plan or the currency, also update every place in `resources/js/components/landing/content.ts` that mentions the prices or limits: `plans`, `questions` and the sample chats.
:::

### Changing the landing page

The landing page is `resources/js/pages/Index` with its sections in `resources/js/components/landing/`. Most words, features and questions are in `content.ts`, so you can change the copy without touching the layout.

### Changing the assistant

Models, keys, instructions and image settings are in **Settings → AI chat**. To add tools or change the chat page, see [Customizing AI Chat](../modules/ai-chat.md#customizing).

### Making the chat one feature among others

To turn the app back into a dashboard with a "Chat" item:

1. Delete the `config(['ai-chat.sessions' => 'sidebar'])` line in `boot()` of `modules/chat/src/Providers/ChatServiceProvider.php`. AI Chat's default, `page`, then applies.
2. In `routes/web.php`, point `/dashboard` back at `App\Http\Controllers\DashboardController`, which is still in your app.
3. Add a navigation item for the dashboard in `routes/navigation.php` (see [Navigation](../core/navigation.md)).

## Testing

```bash
php artisan test --compact modules/chat/tests
npx playwright test modules/chat/tests/e2e --project="@chat*"
```

See [Testing](../development/testing.md).
