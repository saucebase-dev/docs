---
title: Roadmap
description: A public roadmap board with feature requests, upvotes, comments, team replies, and duplicate merging, managed from the admin panel.
---

import { Screenshot } from '@site/src/components/Screenshot';

# Roadmap

## Introduction

The Roadmap module adds a public board at `/roadmap`. Your users send feature requests and bug reports, vote on what they want, and follow your progress. You review each request in the admin panel before it appears on the board. Anyone can read the board, but sending requests, voting and commenting need a signed-in user, so install the [Auth module](./auth.md) too.

What you get:

- **A public board** with three columns, Planned, In Progress, and Shipped, and a backlog underneath
- **Feedback from your users**, reviewed by you before it appears
- **Upvotes**: one per person, click again to take it back
- **Team replies**, shown above the comments
- **Comments**, which you can hide (kept in the database) or delete
- **Merging duplicates**, which keeps their votes and comments
- **Email updates** to the author and voters when an item changes status
- **SEO**: every item is a real, server-rendered page in your sitemap
- **Admin panel** to review, change status, and moderate
- **Vue and React**

<Screenshot src="modules/roadmap/roadmap" alt="The public roadmap board" />

For a quick look with screenshots, see the [Roadmap module](https://saucebase.dev/modules/saucebase/roadmap) on saucebase.dev.

## Installation

```bash
saucebase add roadmap   # or: php artisan saucebase:module-install roadmap
npm install && npm run build
```

There are no module-specific steps. See [Modules](../core/modules.md) for how installing works.

To add sample items with votes and comments, seed the `showcase` state:

```bash
php artisan modules:seed --module=roadmap --state=showcase
```

It also creates sample voters and a staff account, `roadmap@saucebase.dev`, that only sees the roadmap in the admin panel. The staff account signs in with the `DEMO_PASSWORD` from your `.env`. When that is empty, a random password is saved there and printed.

## Configuration

The module has one setting, in the admin panel under **Settings → Roadmap**:

| Setting | Default | Description |
| --- | --- | --- |
| Enable comments | on | Lets signed-in users comment on public items. When off, comments are hidden and posting one returns a 404. Existing comments come back when you turn it on again. |

Status emails are queued. Run a queue worker in production so they are sent. Mail must also be set up in your `.env`.

## Usage

### How an item moves through the roadmap

Every item has a status. Two statuses are for moderation and stay hidden from visitors. Four are public.

| Status | Public | Where it shows |
| --- | --- | --- |
| Under Review | No | Every new suggestion starts here |
| Backlog | Yes | The list under the board |
| Planned | Yes | Board column |
| In Progress | Yes | Board column |
| Shipped | Yes | Board column |
| Closed | No | Rejected, cancelled, or merged into another item |

Every item also has a type: Feature, Bug, or Improvement.

A typical flow: a user suggests "Dark mode". It arrives as Under Review. You move it to Backlog to collect votes, then to Planned, In Progress, and Shipped. Each time the status changes, the author and every voter get an email.

### The public board

Anyone can read the board at `/roadmap` and open an item at `/roadmap/{slug}`. Voting, commenting, and suggesting need a signed-in user. If your `User` model uses `MustVerifyEmail`, the user also needs a verified email. Guests who click these buttons are sent to the login page.

The board shows up to 50 public items. Users can sort them by **Trending** (most votes), **Newest**, or **Oldest**. Signed-in users also get **My feedback**, which lists everything they sent, including items still under review or closed. An author can open their own hidden item, read-only, and so can users who manage the roadmap. Everyone else gets a 404.

Clicking an item on the board opens it in a panel over the board. The same URL opened directly, or by a search engine, renders a full page.

### Suggesting, voting, and commenting

**Submit feedback** opens a form with a type, a title (up to 255 characters), and an optional description (up to 2,000 characters). The new item is saved as Under Review, and the author's vote is added to it.

A vote is an upvote. Clicking again removes it. Each user has one vote per item, and voting on an item subscribes you to its status emails.

Comments are plain text, up to 2,000 characters. You can only vote and comment on public items.

The module limits how often one user (or IP address) can write:

| Action | Limit |
| --- | --- |
| Suggest | 3 per minute, 20 per day |
| Comment | 5 per minute, 30 per hour |
| Vote | 30 per minute |

### Replying as the team

Each item has a **Team response** field in the admin panel. The response is shown at the top of the item, above the comments, with the date you wrote it. Use it to explain a decision, such as why an item is in the backlog.

### Merging duplicates

When two items ask for the same thing, use **Merge** on the duplicate in the admin's roadmap table and pick the item to keep. The kept item must be public. The module then:

- moves the votes and comments to the kept item, counting a person who voted on both only once,
- closes the duplicate and redirects its URL (301) to the kept item,
- emails the duplicate's author and voters where it went.

A merge cannot be undone.

### Routes

| Method | URL | Route name | Who |
| --- | --- | --- | --- |
| GET | `/roadmap` | `roadmap.index` | Everyone |
| GET | `/roadmap/{slug}` | `roadmap.show` | Everyone |
| POST | `/roadmap` | `roadmap.store` | Signed-in users |
| POST | `/roadmap/{item}/vote` | `roadmap.vote` | Signed-in users |
| POST | `/roadmap/{slug}` | `roadmap.comments.store` | Signed-in users |

Public items are added to your app's `/sitemap.xml`. See [Routing](../core/routing.md).

### Events

The module fires these Laravel events, in `Modules\Roadmap\Events`, for your own listeners:

| Event | When | Carries |
| --- | --- | --- |
| `ItemVoted` | A user votes, or takes the vote back | `$item`, `$user`, `$voted` (`false` when taken back) |
| `CommentPosted` | A user posts a comment | `$comment` |
| `StatusChanged` | An item moves to another status, except when a merge closes it | `$item` |

## Customizing

The module is yours to change. Its pages, `Index` and `Show`, are in `modules/roadmap/resources/js/pages/`. Its components are in `modules/roadmap/resources/js/components/`: `ItemCard`, `ItemDetail` (the item, shared by the panel and the full page), and `VoteButton`.

| To change | Edit |
| --- | --- |
| Which statuses are public or on the board | `publicStatuses()` and `boardStatuses()` in `modules/roadmap/src/Enums/RoadmapStatus.php` |
| Who can open a hidden item | `modules/roadmap/src/Policies/RoadmapItemPolicy.php` |
| Rate limits | `registerRateLimits()` in `modules/roadmap/src/Providers/RoadmapServiceProvider.php` |
| The status and merge emails | `modules/roadmap/src/Notifications/` |

For example, to let each user suggest up to 50 items a day instead of 20, change this line inside `registerRateLimits()`:

```php title="modules/roadmap/src/Providers/RoadmapServiceProvider.php"
RateLimiter::for('roadmap-suggest', fn (Request $request) => [
    Limit::perMinute(3)->by($this->limitKey($request)),
    Limit::perDay(50)->by($this->limitKey($request)),
]);
```

The module also adds a **Roadmap** link to the `landing` and `secondary` navigation groups in `modules/roadmap/routes/navigation.php`. Edit or remove them there. See [Navigation](../core/navigation.md).

## Admin panel

**Roadmap** is a top-level item in the admin panel. The table lists every item, newest first, with its type, status, votes, comments, and author. Filter by status to find items waiting for review, or by type. Each row has **Edit**, and **Merge** until the item has been merged. Use **New roadmap item** to add an item yourself, and select rows to delete them.

<Screenshot src="modules/roadmap/admin-roadmap-items" alt="Roadmap items in the admin panel" />

The item form has the title, slug (built from the title when empty), description, team response, status, type, and the user who submitted it.

**Comments** on the roadmap list opens every comment. Filter by item or by hidden. **Hide** asks for an optional reason, which only admins see, and removes the comment from the public page, but keeps it in the database. **Show again** brings it back. **Delete** removes a comment for good.

While items are waiting for review, the admin dashboard shows a **Suggestions to review** card that links to the list.

To open the roadmap admin and its settings, a user needs two permissions: `access admin panel` to enter the panel, and `manage roadmap`. The module creates `manage roadmap` on install but gives it to nobody. Users with the `admin` role pass every check. To give both permissions to another role, run this in a seeder (or `php artisan tinker`) after `modules:seed` has created the permission:

```php
use Spatie\Permission\Models\Role;

Role::findOrCreate('roadmap editor')->syncPermissions(['access admin panel', 'manage roadmap']);
```

See [Authorization](../core/authorization.md).

## Testing notes

```bash
php artisan test modules/roadmap/tests
npx playwright test --project="@roadmap*"
```
