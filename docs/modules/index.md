---
title: Modules
description: The Saucebase modules you can add to your app, each a feature you install with one command and then own.
---

import ModuleGrid from '@site/src/components/ModuleGrid';

# Modules

## Introduction

A module is a feature you add to your Saucebase app with one command: sign-in, billing, a blog. It installs into your app's `modules/` folder with its pages, admin screens, and tests, on Vue or React. From then on, the code is yours to change. See [Installing and managing modules](../core/modules.md) to install, update, and remove them.

```bash
saucebase add blog   # or: php artisan saucebase:module-install blog
npm install && npm run build
```

## Available modules

| Module | What it does |
| --- | --- |
| [AI Chat](./ai-chat.md) | A streaming AI chat with conversation history, web search, image generation, and limits per plan (with Billing) |
| [Announcements](./announcements.md) | Site-wide banners, scheduled and targeted at guests or signed-in users |
| [Auth](./auth.md) | Login, registration, social login, passkeys, magic links, and user admin |
| [Billing](./billing.md) | Stripe checkout, subscriptions, trials, invoices, and plan limits |
| [Blog](./blog.md) | Posts, categories, tags, scheduling, RSS, and SEO |
| [Changelog](./changelog.md) | A public page of what shipped, with GitHub releases imported as drafts you publish |
| [Coming Soon](./coming-soon.md) | A Coming Soon page for visitors until you launch, while admins see the real site |
| [Cookie Consent](./cookie-consent.md) | A cookie banner with categories, one consent check for your scripts, and Google Consent Mode |
| [Get Started](./get-started.md) | A setup guide for a new app, with first steps that tick themselves, shown on your machine only |
| [Newsletter](./newsletter.md) | Newsletter signups with double opt-in, synced to your list in Brevo, Resend, and other providers |
| [Roadmap](./roadmap.md) | A public roadmap with feature requests, upvotes, comments, and team replies |
| [Themes](./themes.md) | A visual theme editor with live preview that saves your theme as CSS, plus an admin panel theme |

<ModuleGrid
  title="Browse modules"
  subtitle="Pick what you need, skip what you don't. Each module installs into your codebase as code you own."
/>
