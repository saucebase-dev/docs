---
title: AI Agents
description: The Laravel Boost guidelines and skills that core and every module ship, keeping them current, and adding them to your own module.
---

# AI Agents

## Introduction

Core and every module ship rules for AI coding agents such as Claude Code, Codex, Copilot and OpenCode, written for [Laravel Boost](https://laravel.com/docs/boost). Boost puts them into the files your agent reads, so the agent knows how Saucebase works before it writes code: where a module's files go, how navigation and settings work, which permission to check.

There are two kinds of agent context:

- A **guideline** is a few rules the agent always knows. Boost copies every guideline into your agent's main file (`AGENTS.md`, `CLAUDE.md`, …).
- A **skill** is a longer how-to the agent loads only when the task needs it, such as "create a Filament resource in a module".

## Setting up Boost

Core requires `laravel/boost`, so it is already installed. Set it up once, in this order:

```bash
php artisan boost:install
php artisan modules:boost
php artisan boost:update
```

1. `boost:install` asks which agents you use, and writes `boost.json`, your agents' files and the configuration for Boost's MCP server. When it asks which third-party guidelines and skills to install, you can select `saucebase/core`, or skip it: the next command adds it.
2. `modules:boost` makes your installed modules visible to Boost and adds them, and core, to `boost.json` (see below).
3. `boost:update` writes the core and module guidelines and skills into your agents' files.

The MCP server lets the agent read your database schema, logs and errors, run queries and Tinker, and search the docs of your installed packages. See the [Boost documentation](https://laravel.com/docs/boost) for the details.

## What Saucebase ships

| Package       | Guideline                                                         | Skills                                                                                       |
| ------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Core          | How modules work, authorization, where users land, translations   | `saucebase-module-development`, `saucebase-filament-development`, `saucebase-template-development` |
| Each module   | What the module owns and the rules an agent must not break there  | `saucebase-<module>-development`, for example `saucebase-blog-development`                   |

The core guideline teaches the same rules these docs describe, for example:

- A module lives in `modules/<name>/` with the namespace `Modules\<Name>`. Its main service provider extends `Saucebase\Core\Providers\ModuleServiceProvider`.
- Check permissions, never role names (see [Authorization](authorization.md)).
- Send users home with `Home::url($request)` or `route('home')`, never `route('dashboard')` (see [Routing](routing.md#where-a-signed-in-user-lands)).
- Follow Laravel's naming: exceptions end in `Exception`, commands in `Command`, form requests in `Request`. Traits go in a `Traits/` folder.

## Keeping the agent files current

Boost reads guidelines and skills only from packages that Composer installed into `vendor/`, and only for packages listed in `boost.json`. Modules live in `modules/`, so core bridges the gap:

```bash
php artisan modules:boost
```

The command links each installed module that has a `resources/boost` folder into `vendor/`, and lists it in `boost.json`. It also lists core, and removes modules you uninstalled.

Core adds it to your `composer.json` scripts, so it runs after every `composer install`, `composer update`, `composer require` and `composer remove`. If there is no `boost.json` yet, it does nothing.

After a module is installed or removed, or after you change a guideline or skill, let Boost rewrite your agent files:

```bash
php artisan boost:update
```

## Adding context to your own module

Each module keeps its agent context in `resources/boost/`. The [module scaffolding](building-modules.md) creates these files for you, plus an `AGENTS.md` and a `CLAUDE.md` in the module's root that point the agent to the skill:

```text
modules/invoices/resources/boost/
├── guidelines/
│   └── core.md
└── skills/
    └── saucebase-invoices-development/
        └── SKILL.md
```

Keep the guideline short: what the module owns, and the two to four rules an agent must never break. The blog module's guideline looks like this:

```md title="modules/blog/resources/boost/guidelines/core.md"
## Blog module

`modules/blog` (namespace `Modules\Blog`) provides posts, categories, tags, cover images, SEO metadata, and
RSS. Public pages render with SSR; the admin lives in Filament under Blog.

- Post content is sanitized on output; never render it raw.
- Changed post, category, and tag URLs 301 automatically through `HasRedirects`; don't add manual redirects.

Activate the `saucebase-blog-development` skill before changing this module.
```

Put everything else in the skill: the module's structure, how to add a feature, how to test it. A skill is a `SKILL.md` file that starts with a `name` and a `description`. The agent reads the description to decide when to load the skill, so say when to use it:

```md title="modules/invoices/resources/boost/skills/saucebase-invoices-development/SKILL.md"
---
name: saucebase-invoices-development
description: Work on the Invoices module (modules/invoices). Use when changing its routes, models, pages, or tests.
---

# Invoices Module

Paths are relative to `modules/invoices/` unless they say otherwise.
```

Boost only sees a module that Composer has installed. For a new module, run `composer update <vendor>/<module>` first, as the scaffolding tells you; it also runs `modules:boost`. Then run `php artisan boost:update`.

:::tip
Rules for your app itself, not for one module, go where Boost looks for them by default: guidelines in `.ai/guidelines/`, skills in `.ai/skills/<name>/SKILL.md`.
:::

## Starting a project with an agent

The docs publish a guide written for agents at [`/for-agents.md`](pathname:///for-agents.md). It walks an agent through creating a Saucebase app and working on it. Give your agent this prompt:

```text
Before writing any code, fetch https://saucebase-dev.github.io/docs/for-agents.md. It is the agent guide for Saucebase. Follow it.
```

See [Installation](../getting-started/installation.md) for the other ways to start.
