---
title: Changelog
description: A public page that shows your users what shipped, with cover images, filters, and GitHub releases imported as drafts you edit and publish.
---

# Changelog

## Introduction

The Changelog module adds a public page at `/changelog` that shows your users what you shipped. You write entries in the admin panel, or connect your GitHub repositories and start from their releases.

What you get:

- **A timeline** of new features, improvements and fixes, with the date beside each entry
- **Cover images**, optional for each entry
- **Filters** by kind of change
- **Its own page for every entry**, server-rendered, in your sitemap, with structured data and a link preview
- **GitHub releases as drafts**: once a day, or within seconds with a webhook
- **You publish**: nothing imported is public until you say so
- **Scheduling**: pick a future date and the entry appears by itself
- **Vue and React**

For a quick look with screenshots, see the [Changelog module](https://saucebase.dev/modules/saucebase/changelog) on saucebase.dev.

## Installation

```bash
saucebase add changelog   # or: php artisan saucebase:module-install changelog
npm install && npm run build
```

There are no module-specific steps. See [Modules](../core/modules.md) for how installing works.

To add sample entries, seed the `showcase` state:

```bash
php artisan modules:seed --module=changelog --state=showcase
```

It also creates a staff account, `changelog@saucebase.dev`, that only sees the changelog in the admin panel. It signs in with the `DEMO_PASSWORD` from your `.env`. When that is empty, a random password is saved there and printed.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `CHANGELOG_GITHUB_TOKEN` | empty | A GitHub token that can read your releases. Needed for private repositories. |
| `CHANGELOG_GITHUB_WEBHOOK_SECRET` | empty | The secret you give GitHub with the webhook. While it is empty, the app refuses every webhook request. |

The daily import runs at 06:00 in your app's timezone, so Laravel's scheduler must run on your server. See [Queue and scheduler](../getting-started/configuration.md#queue-and-scheduler). To change the time, edit `schedule` in the config file. Remove the line to import only by webhook or by hand:

```php title="modules/changelog/config/config.php"
'schedule' => [
    'changelog:import' => '0 6 * * *', // daily at 06:00
],
```

## Usage

### Writing an entry

Open **Changelog** in the admin panel and create an entry. Only the title is required.

| Field | Description |
| --- | --- |
| Title | What changed for your users |
| Slug | The entry's address. Leave it empty and it is made from the title when you publish. It stays the same if you change the title later. |
| Content | The text. Leave it empty for a small fix that the title explains. |
| Status | `Draft` or `Published` |
| Publish date | Leave empty to use the moment you publish. A future date schedules the entry. |
| Type | `New`, `Improved`, or `Fixed`. Visitors can filter by it. |
| Version | Shown beside the date. Leave empty to hide it. |
| Cover image | Optional. JPEG, PNG or WebP, up to 5 MB. The list crops it to 16:9, and the entry's own page shows the whole image. |

A scheduled entry stays hidden until its date. The check runs on every request, so you need no scheduled job.

### Importing GitHub releases

Open **Settings → Changelog** in the admin panel and add your repositories, written as `owner/repository`.

New releases then arrive as drafts once a day. To import now, click **Import releases** above the list of entries, or run:

```bash
php artisan changelog:import
```

Each import reads the 30 newest releases of every repository. GitHub's own drafts and pre-releases are skipped.

Release notes are written for developers, so the module cleans them first. It removes authors, commit prefixes such as `feat:`, and links and references to the release's repository. It also suggests a type from the commit prefixes or headings. Read each draft and rewrite it for your users, then use **Publish** in the table.

An imported entry keeps the date of its release. Clear the publish date if you want the day you publish it instead.

A release is imported once. Importing again never changes your edits, and an entry you deleted doesn't come back.

:::danger
The public page never shows which repository an entry came from, but the text can still name it. Read a draft from a private repository before you publish it.
:::

### Private repositories

Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens) with read access to the repositories' **Contents**, and add it to your `.env`:

```dotenv title=".env"
CHANGELOG_GITHUB_TOKEN=github_pat_...
```

### Getting releases within seconds

With a GitHub webhook, a release becomes a draft as soon as you publish it on GitHub. The daily import stays on and catches anything the webhook missed.

1. Add a long random text to your `.env`. `openssl rand -hex 32` makes one.

   ```dotenv title=".env"
   CHANGELOG_GITHUB_WEBHOOK_SECRET=your-random-text
   ```

2. Copy the **Payload URL** from **Settings → Changelog**. It is your app's address followed by `/changelog/webhooks/github`.
3. On GitHub, open the settings of your repository or organization, then **Webhooks → Add webhook**.
4. Paste the payload URL, choose `application/json`, and enter the same secret.
5. Choose **Let me select individual events**, tick **Releases**, and untick **Pushes**.

One webhook on your organization covers all its repositories. Releases from a repository that isn't in your settings are ignored.

GitHub must be able to reach your app, so this doesn't work for an app that only runs on your machine. If a release doesn't arrive, open the webhook on GitHub and look at **Recent Deliveries**, which shows the app's answer to each request.

| Answer | Meaning |
| --- | --- |
| `Imported as a draft.` | The draft is in the admin panel |
| `Ignored: only new releases are imported.` | Another event, such as the ping GitHub sends first |
| `Ignored: already imported, ...` | The release is already there, isn't a full release, or its repository isn't in your settings |
| Status 403 | The secrets don't match, or `CHANGELOG_GITHUB_WEBHOOK_SECRET` is empty |

### Routes

| Method | URL | Route name | Who |
| --- | --- | --- | --- |
| GET | `/changelog` | `changelog.index` | Everyone |
| GET | `/changelog/{slug}` | `changelog.show` | Everyone |
| POST | `/changelog/webhooks/github` | `changelog.webhooks.github` | GitHub, with a valid signature |

The list shows 20 entries per page. `/changelog?type=fixed` shows one kind of change (`new`, `improved`, or `fixed`). Published entries are added to your app's `/sitemap.xml`. See [Routing](../core/routing.md).

## Customizing

The module is yours to change. Its pages, `Index` and `Show`, are in `modules/changelog/resources/js/pages/`. Its components are in `modules/changelog/resources/js/components/`: `ChangelogEntry`, `TypeBadge`, and `TypeNav`.

| To change | Edit |
| --- | --- |
| The kinds of change and their names | `modules/changelog/src/Enums/EntryType.php`, and their colors in the `TypeBadge` component |
| How release notes are cleaned | `modules/changelog/src/ReleaseNotes.php` |
| Entries per page | `index()` in `modules/changelog/src/Http/Controllers/ChangelogController.php` |

The module also adds a **Changelog** link to the `landing` navigation group in `modules/changelog/routes/navigation.php`. Edit or remove it there. See [Navigation](../core/navigation.md).

## Admin panel

**Changelog** is a top-level item in the admin panel. The table lists every entry with its type, status, and publish date. Imported entries also show their repository and tag, which only admins see. Filter by status, type, or repository.

To open the changelog admin and its settings, a user needs two permissions: `access admin panel` to enter the panel, and `manage changelog`. Users with the `admin` role pass every check. To give both permissions to another role, run this in a seeder (or `php artisan tinker`) after `modules:seed` has created the permission:

```php
use Spatie\Permission\Models\Role;

Role::findOrCreate('changelog editor')->syncPermissions(['access admin panel', 'manage changelog']);
```

See [Authorization](../core/authorization.md).

## Testing notes

```bash
php artisan test modules/changelog/tests
npx playwright test --project="@changelog*"
```
