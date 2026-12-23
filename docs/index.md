---
slug: /
title: Introduction
description: Saucebase is a modular Laravel SaaS starter kit. Sign-in, billing and an admin panel are built, on a Vue or React UI you own.
---

import { Screenshot } from '@site/src/components/Screenshot';

# What is Saucebase?

<Screenshot src="modules/billing/pricing" alt="The pricing page of a Saucebase app" />

Saucebase is a modular Laravel SaaS starter kit. Sign-in, Stripe billing, a blog, an admin panel and the rest of what every SaaS needs are already built and tested. You start with a working app and spend your time on the parts that make your product different.

The app runs on Laravel 13 and Inertia.js, with your choice of **Vue 3 or React 19** for the frontend, Tailwind CSS 4 and shadcn components. You pick the framework when you install, and every module works with both.

## How Saucebase is built

A Saucebase app has three parts:

| Part | What it is |
| --- | --- |
| **Core** | The `saucebase/core` package. It installs the starter UI into your app and gives every app the module system, navigation, settings, the sitemap and the admin panel. It stays in `vendor/`. |
| **Modules** | Features you add as you need them: auth, billing, a blog, and more. Each module is a Composer package that installs into your app's `modules/` folder. |
| **Templates** | A whole product built from modules, with its own pages, plans and look. For example, the [Chat template](./templates/chat.md) is an AI chat product with free and paid plans. |

## You own the code

The starter UI and every module you install are copied into your app. The pages, components, models and migrations are in your repository, not hidden in `vendor/`. To change a field, a page or a rule, you edit the file.

You choose when to update. When you update a module, Composer merges the new version with your changes, and marks any conflict for you to fix. See [Modules](./core/modules.md) for how updates work.

## Modules

| Module | What it does |
| --- | --- |
| [Auth](./modules/auth.md) | Login, registration, social login (Google, GitHub), passkeys, magic links, password reset, impersonation and user admin |
| [Billing](./modules/billing.md) | Stripe checkout, subscriptions, free trials, a pricing page, invoices and plan limits |
| [Blog](./modules/blog.md) | Posts, categories, tags, scheduling, an RSS feed and SEO |
| [Announcements](./modules/announcements.md) | Site-wide banners, scheduled and targeted at visitors or signed-in users |
| [Roadmap](./modules/roadmap.md) | A public roadmap with feature requests, upvotes and comments |
| [Coming Soon](./modules/coming-soon.md) | A coming soon page that keeps visitors out while you build |
| [Cookie Consent](./modules/cookie-consent.md) | A cookie banner with categories, and one consent check for your scripts |
| [Get Started](./modules/get-started.md) | A setup guide for a new app, with first steps that tick themselves |
| [Newsletter](./modules/newsletter.md) | Newsletter signups with double opt-in, synced to your email provider's list |
| [Themes](./modules/themes.md) | A visual theme editor for colors, fonts, radius and shadows, with live preview |
| [AI Chat](./modules/ai-chat.md) | A streaming AI chat with history, web search, image generation and monthly limits per plan |

## Ready for AI agents

Saucebase is built for working with a coding agent such as Claude Code or Cursor. Core and every module ship [Laravel Boost](https://github.com/laravel/boost) guidelines and skills, so your agent knows how each part works before it writes code. See [AI agents](./core/ai-agents.md).

## Quick start

On macOS or Linux, one command installs PHP and Composer if they are missing, then creates your app:

```bash
curl -fsSL https://install.saucebase.dev | bash
```

It asks how to run the app (Docker or native PHP, plus Laravel Herd or Lerd when you have them), Vue or React, and which modules to add. When it finishes, it prints the URL of your new app. You need Node.js 22.12 or newer to build the frontend. See [Installation](./getting-started/installation.md) for the full requirements, every option, Windows, and how to add Saucebase to a Laravel app you already created.
