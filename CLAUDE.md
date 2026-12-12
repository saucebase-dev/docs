# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Docusaurus-based documentation site for **Saucebase** — a modular Laravel SaaS starter kit. The documentation is deployed to Laravel Cloud as a static site at https://docs.saucebase.dev/.

**Important context:** Saucebase supports both Vue 3 and React as frontend frameworks — documentation must remain framework-neutral. Do not write Vue-specific instructions or refer to the "VILT stack". Say "your frontend framework" or "Vue 3 or React" instead.

## Commands

- `npm install` — Install dependencies
- `npm start` — Start dev server at http://localhost:3000/
- `npm run build` — Build production static files to `build/`
- `npm run serve` — Serve production build locally
- `npm run clear` — Clear Docusaurus cache
- `npm run swizzle` — Customize Docusaurus components
- `npm run write-translations` — Generate translation files
- `npm run write-heading-ids` — Auto-generate heading IDs

## Architecture

- **docusaurus.config.ts** — Main config: navigation, theme, plugins, deployment settings
- **sidebars.ts** — Sidebar structure
- **tsconfig.json** — Extends `@docusaurus/tsconfig` with `@site/*` alias
- **Base URL**: `/` on https://docs.saucebase.dev, docs at the site root (`routeBasePath: '/'`)
- **Search**: `@easyops-cn/docusaurus-search-local` (no Algolia)
- **Edit links**: point to `https://github.com/saucebase-dev/docs/tree/main/`

## Documentation Structure

The docs are the **single source of truth** for Saucebase. Module READMEs will become a short
summary that links here, so a module page must hold everything a developer needs.

```
docs/
├── index.md              # Introduction (slug: /)
├── getting-started/      # Installation, configuration, directory structure
├── core/                 # What saucebase/core gives every app: modules, templates, navigation, settings, admin, ...
├── modules/              # One page per public module, plus an overview
├── templates/            # One page per public template
├── development/          # Testing, contributing
└── reference/            # Artisan commands, troubleshooting
```

### Sidebar categories (sidebars.ts)

Getting Started → Core → Modules → Templates → Development → Reference

Only **public** repos get pages (modules: ai-chat, announcements, auth, billing, blog,
coming-soon, roadmap, themes; templates: chat). Private ones (tenancy, api-tokens, newsletter,
packages, notes, uptime) are not documented here.

## Writing Documentation

### Style: Laravel docs

Write like laravel.com/docs: a short `## Introduction`, then task-shaped `##` sections
("Installing a module", "Adding a navigation link"), each with a sentence or two and a code example.
Show, then explain. No marketing, no history, no "why we built it".

- Simple, general English. Many readers are not native speakers. Short sentences, common words.
- Write to "you", active voice, present tense.
- Technical only where it helps. Name a class or file when the reader will touch it, not to show depth.
- Pragmatic over complete: the 80% path first. Edge cases only when people hit them.
- Use a real-world example when a concept is abstract ("a blog adds its posts to the sitemap").
- One idea per paragraph, 1–3 sentences. Tables for options, env vars and commands.
- Never invent: every command, option, env var, config key, class and path must exist in the code.
- Readers include AI coding agents: exact names, copy-pasteable commands, no ambiguity.

### Framework neutrality

Saucebase ships Vue 3 and React. Never say "VILT". When frontend code is needed, show both
using Docusaurus tabs:

~~~mdx
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">
...
</TabItem>
<TabItem value="react" label="React">
...
</TabItem>
</Tabs>
~~~

### Philosophy (intro and module overviews only)

Lead with what you gain, never what others lack. Core message: the foundation is built, focus on
your product. You own the code from day one.

### Page Structure

1. `## Introduction` — one paragraph: what it is, when you use it
2. Task sections — how to use it, with code
3. Configuration / reference tables — if any
4. No "Next steps" lists of everything; link inline where it helps

Module pages: Introduction (what you get, as a short list) → Installation → Configuration →
Usage → Customizing → Admin panel (if any) → Testing notes (if any).

### Admonitions

- `:::tip` — shortcut or best practice
- `:::note` — prerequisite or context
- `:::warning` — side effects (migrations, overwrites)
- `:::danger` — security or data loss

### Code Blocks

Include the file path via `title` when the code lives in a file:

~~~
```php title="app/Providers/AppServiceProvider.php"
```
~~~

Shell commands get `bash` and no title.

### Frontmatter

```yaml
---
title: Page Title
description: Clear, concise description (50-160 characters)
---
```

Order comes from `sidebars.ts`, not `sidebar_position`.

## Special Files

- **`static/for-agents.md`** — Machine-readable agent guide served at `/for-agents.md`. Plain markdown, no Docusaurus rendering. Describes end-user project structure and conventions for AI coding agents. Keep this aligned with `saucebase/CLAUDE.md`.

## Related Repositories

- **Main Repository**: [saucebase-dev/saucebase](https://github.com/saucebase-dev/saucebase) — The Laravel SaaS starter kit
- **Auth Module**: [saucebase-dev/auth](https://github.com/saucebase-dev/auth)
- **Core**: [saucebase-dev/core](https://github.com/saucebase-dev/core)
- **Installer**: [saucebase-dev/installer](https://github.com/saucebase-dev/installer)

## Deployment

Laravel Cloud deploys `main` as a static site: build command `npm ci --audit false && npm run build`, static root `build`, served at https://docs.saucebase.dev/.

The old GitHub Pages address (https://saucebase-dev.github.io/docs/) only redirects. `.github/workflows/deploy.yml` publishes `.github/pages-redirect/`: a `404.html` that sends every old `/docs/<page>` to `https://docs.saucebase.dev/<page>`, and a plain `for-agents.md` stub for agents that do not run JavaScript.
