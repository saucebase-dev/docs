---
title: AI Chat
description: A streaming AI chat for your Saucebase app, with history, web search, image generation, a model picker and monthly limits per plan.
---

import { Screenshot } from '@site/src/components/Screenshot';

# AI Chat

## Introduction

The AI Chat module adds an AI assistant to your app at `/chat`. It is built on [laravel/ai](https://github.com/laravel/ai), so it works with OpenAI, Anthropic, Gemini and the other providers laravel/ai supports. It needs the [Auth module](./auth.md). You get:

- **Streaming replies** in Markdown, with the steps behind them: thinking, tool calls and sources
- **Conversations** per user: titled automatically, renamed, pinned, deleted and searched
- **Tools**: web search, image generation, and `about_my_account`, which reads the user's own profile and plan
- **A model picker** with the models you choose to offer
- **Monthly limits per plan** for messages and images, with the [Billing module](./billing.md)
- **Dictation** in the message box
- **Test mode**: a demo provider answers, so you can build without an API key
- **WebMCP** (beta): the visitor's own browser agent can use the chat
- **An admin area** for API keys, models, instructions and image settings, and a read-only conversation viewer

<Screenshot src="modules/ai-chat/chat-conversation" alt="A chat conversation" />

For a quick look with screenshots, see the [AI Chat module](https://saucebase.dev/modules/saucebase/ai-chat) on saucebase.dev.

## Installation

```bash
saucebase add ai-chat   # or: php artisan saucebase:module-install ai-chat
npm install && npm run build
```

[Installing a module](../core/modules.md) explains what this command does. The install also offers a few common models from OpenAI, Anthropic and Gemini in the picker. They show up once their provider has an API key.

Conversation titles are written by a queued job, so run a queue worker. Generated images are stored on the `public` disk, so run `php artisan storage:link` if your app has not yet.

### Demo data

```bash
php artisan modules:seed --module=ai-chat --state=showcase
```

This gives the demo admin a few finished conversations, so the chat opens on something to read. No provider is called.

## Configuration

### API keys and models

Open the admin panel, under **Settings → AI chat**. In the **Models** section, add a provider, paste its API key, and list the models users can pick, each with a label and a model ID. Then choose the **default model**.

- Keys saved here are encrypted in the database.
- You can set keys in `.env` instead, with laravel/ai's names, such as `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` or `GEMINI_API_KEY`. A key saved in the admin panel wins over `.env`.
- The picker only offers models whose provider has a key.
- Amazon Bedrock also needs `composer require aws/aws-sdk-php`.

:::note
A queue worker keeps the keys it started with. Restart it after you change a key.
:::

### Other settings

The same page has three more sections:

| Section | What it sets |
| --- | --- |
| Assistant | Instructions added to the assistant's own, such as tone, scope or what your product does |
| Images | The provider, model and quality (`low`, `medium` or `high`) that image generation uses |
| WebMCP (beta) | Off by default. When on, the chat offers its tools to the visitor's own browser agent, in browsers that support WebMCP |

Image settings can also come from `.env`. The admin panel wins; without either, laravel/ai's default image provider is used:

```env
AI_CHAT_IMAGE_PROVIDER=openai
AI_CHAT_IMAGE_MODEL=gpt-image-2
AI_CHAT_IMAGE_QUALITY=medium
```

### Where the chat list lives

Set `sessions` in `modules/ai-chat/config/config.php` (the `ai-chat.sessions` config key):

| Value | Layout |
| --- | --- |
| `page` (default) | A **Chat** item in the app sidebar. On the chat page, the app sidebar starts collapsed to its icons, and the conversations, search and WebMCP sit in a resizable panel of their own (a sheet on phones). |
| `sidebar` | The conversations sit in the app sidebar on every page, with no item and no panel. Use it when the chat is the product. |

You can also set it from a service provider, as the [chat template](../templates/chat.md) does:

```php title="app/Providers/AppServiceProvider.php"
public function boot(): void
{
    config(['ai-chat.sessions' => 'sidebar']);
}
```

### Test mode

```env
AI_CHAT_TEST_MODE=true
```

Every provider call goes to a demo provider. The picker offers the demos (`Demo: Steps`, `Demo: Image`, and so on), and titles and images use it too. The real agent, tools, storage and streaming all run, so you can work on the chat without a key or cost. Each demo is a JSON file in `modules/ai-chat/resources/demos/`; to add one, add a file. Test mode is refused in production.

## Usage

### Pages

| URL | Route name | What it is |
| --- | --- | --- |
| `/chat` | `ai-chat.index` | A new chat |
| `/chat/{conversation}` | `ai-chat.show` | An existing chat |

Every chat route needs a signed-in user, and users only see their own conversations. A chat opens on its newest 50 messages and loads older ones as the user scrolls up.

A user can send 20 messages a minute, with or without the Billing module. To change this, edit the `ai-chat` rate limiter in `modules/ai-chat/src/Providers/AiChatServiceProvider.php`.

### Tools

The assistant has three tools:

| Tool | What it does |
| --- | --- |
| Web search | The provider's own web search. It works with OpenAI, Anthropic, Gemini, xAI, Groq, OpenRouter and Azure OpenAI; other providers answer without it. |
| `generate_image` | Draws an image from a description, with the image settings above. |
| `about_my_account` | Reads the signed-in user's name, email, join date, and, when installed, their plan and limits (with Billing) and their workspace (when the app has workspaces). |

### Limits per plan

With the Billing module installed, a plan can set two monthly limits. The module declares them, so they appear in the product's **Plan** tab in the admin panel (see [Checking a plan's limits](./billing.md#checking-a-plans-limits-in-code)):

| Key | Label | What it limits |
| --- | --- | --- |
| `ai_chat_messages` | AI chat messages per month | Messages a user can send |
| `ai_chat_images` | AI images per month | Images the assistant can generate for them |

How the limits work:

- **A limit that none of the user's plans sets is unlimited.** This is different from other billing limits, which count as `0` when unset. To give the Free plan no AI, set the limit to `0` on it.
- When several plans apply, the highest limit wins, as in Billing.
- Usage resets on the 1st of each month.
- From 80% of the limit, a bar above the message box shows the usage. At the limit, sending is turned off until next month, with a link to Billing's pricing page.
- At the image limit, the assistant tells the user instead of drawing.
- A message counts when it is sent, and an image when it is drawn. Deleting a chat does not give them back. If the reply or the image fails, it does not count.
- Without the Billing module, everything is unlimited.

To read a user's limit in your own code, use `Modules\AiChat\Usage`:

```php
use Modules\AiChat\Usage;

Usage::limit($user, Usage::MESSAGES);   // an int, or null for unlimited
Usage::messagesThisMonth($user);
Usage::reached($user, Usage::IMAGES);   // true when the monthly allowance is used up
```

## Customizing

The module's code is yours. The agent is `modules/ai-chat/src/Ai/ChatAgent.php`; the chat page and its components are in `modules/ai-chat/resources/js/` (`pages/Index`, `components/ChatMessage`, `components/ChatSessions`, and so on). An installed module keeps only your stack's files, so these paths have no `vue/` or `react/` folder.

### Changing the assistant's instructions

For a few lines of tone or scope, use the **Assistant** section in the admin panel. To change the base instructions, edit `instructions()` in `ChatAgent`.

### Adding a tool

A tool lets the assistant read or do something in your app. For example, a tool that lists the user's open invoices:

1. Create a class in `modules/ai-chat/src/Ai/Tools/` that implements `Laravel\Ai\Contracts\Tool`, with a `NAME` constant. Take the user in the constructor and return a string (JSON for structured results). Copy `AboutMyAccount.php` as a starting point.
2. Import it in `ChatAgent` (`use Modules\AiChat\Ai\Tools\OpenInvoices;`) and return it from `tools()`:

   ```php title="modules/ai-chat/src/Ai/ChatAgent.php"
   public function tools(): iterable
   {
       $tools = [new WebSearch];

       if ($this->user !== null) {
           $tools[] = new AboutMyAccount($this->user);
           $tools[] = new GenerateImage($this->user);
           $tools[] = new OpenInvoices($this->user);
       }

       return $tools;
   }
   ```

3. Give it labels in `TOOL_LABELS` in `modules/ai-chat/resources/js/lib/tools.ts`, or the steps show its name.
4. Optionally, add a demo in `modules/ai-chat/resources/demos/` so test mode can show it.

:::danger
A tool must act only on the user it was built with, never on a user ID the model passes in. The model's input comes from the chat, so anyone could ask it to read another account.
:::

## Admin panel

- **Settings → AI chat**: keys, models, instructions, images and WebMCP, described above.
- **Chats**: a read-only list of every conversation, with its transcript.

<Screenshot src="modules/ai-chat/admin-conversations" alt="Conversations in the admin panel" />

Both need the `manage ai chat` permission, which the install creates and gives to nobody; the `admin` role passes every check. See [Authorization](../core/authorization.md).

## Testing

```bash
php artisan test --compact modules/ai-chat/tests
npx vitest run modules/ai-chat
npx playwright test modules/ai-chat/tests/e2e --project="@ai-chat*"
```

The Vitest command needs the app's `vitest.config.ts`. See [Running frontend unit tests](../development/testing.md#running-frontend-unit-tests).

The browser tests turn on test mode, so they need no API key. See [Testing](../development/testing.md).
