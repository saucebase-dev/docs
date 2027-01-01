---
title: Blog
description: A public blog with posts, categories, tags, scheduling, draft preview, redirects, RSS, and SEO, managed from the admin panel.
---

import { Screenshot } from '@site/src/components/Screenshot';

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Blog

## Introduction

The Blog module adds a public blog at `/blog`. You write posts in the admin panel, and published posts appear on server-rendered pages that search engines can read. Use it for product news, guides, and changelogs.

What you get:

- **Posts** with a rich text editor, cover image, excerpt, and author
- **Categories and tags**, each with its own page
- **Scheduling**: a post goes live on its publish date
- **Draft preview** on the real post page, before you publish
- **Old links keep working**: a changed URL redirects to the new one
- **SEO**: server rendering, meta tags, breadcrumbs, structured data, and sitemap entries
- **RSS feed** at `/blog/feed`
- **Admin panel** for posts, categories, and tags
- **Vue and React**

<Screenshot src="modules/blog/blog" alt="The blog index page" />

For a quick look with screenshots, see the [Blog module](https://saucebase.dev/modules/saucebase/blog) on saucebase.dev.

## Installation

```bash
saucebase add blog   # or: php artisan saucebase:module-install blog
npm install && npm run build
```

There are no module-specific steps. See [Modules](../core/modules.md) for how installing works.

To add sample posts, categories, and tags, seed the `showcase` state:

```bash
php artisan modules:seed --module=blog --state=showcase
```

It also creates a staff account, `blog@saucebase.dev`, that only sees the blog in the admin panel. It signs in with the `DEMO_PASSWORD` from your `.env`. When that is empty, a random password is saved there and printed.

## Configuration

There is nothing to set up. The blog uses your site name and description from the admin panel's general settings for the RSS feed. See [Settings](../core/settings.md).

Cover images are stored on the `public` disk. New Saucebase apps already link it. If covers do not load, run:

```bash
php artisan storage:link
```

## Usage

### Writing a post

In the admin panel, open **Blog** and click **New post**.

| Field | Description |
| --- | --- |
| Title | Required |
| Slug | The post's URL. Leave it empty to build it from the title. `feed` is not allowed. |
| Content | Rich text. Required. |
| Excerpt | Optional, up to 500 characters. Shown on post cards and as the page description for search engines. |
| Status | `Draft` (default) or `Published` |
| Publish date | Empty means "now". A future date schedules the post. |
| Author | Defaults to you |
| Category | One category, optional. You can create one from this field. |
| Tags | Any number of tags. You can create them from this field. |
| Featured image | The cover image, optional |

### Publishing and scheduling

A post is public when its status is `Published` and its publish date is empty or in the past. If you publish a post with an empty date, the module sets the date to now.

To schedule a post, set the status to `Published` and pick a future publish date. The post stays hidden until that date. The check runs on every request, so you need no scheduled job.

### Previewing a draft

On a post that is not live yet, the admin shows a **Preview** button. It opens the post on its real page at `/blog/preview/{post}`, with a preview banner and a `noindex` tag. Only users who can manage the blog can open it. Everyone else gets a 404. Once the post is live, the button becomes **View Post**.

### Pages and URLs

All blog pages are public and server-rendered.

| URL | Route name | Page |
| --- | --- | --- |
| `/blog` | `blog.index` | All published posts, 12 per page, newest first |
| `/blog/category/{category}` | `blog.category` | Posts in one category |
| `/blog/tag/{tag}` | `blog.tag` | Posts with one tag |
| `/blog/{slug}` | `blog.show` | A post without a category |
| `/blog/{category}/{slug}` | `blog.show.category` | A post in a category |
| `/blog/feed` | `blog.feed` | RSS feed |
| `/blog/preview/{post}` | `blog.preview` | Draft preview, for blog admins |

A post's address depends on its category: `/blog/news/launch-day` when it is in "News", `/blog/launch-day` when it has none. Links, the canonical URL, the feed, and the sitemap always use the post's current address.

A category or tag page only exists while it has at least one published post. This keeps unannounced posts hidden. The category menu and the sitemap follow the same rule. Because of the URL patterns, a category cannot use the slug `category`, `tag`, or `preview`.

The post page shows breadcrumbs (Blog › category › post) and up to three related posts: same category first, then most shared tags, then newest.

### Old links keep working

When you change a post's slug or category, or a category or tag slug, the module remembers the old path. A visit to the old path gets a permanent (301) redirect to the current URL, so links in search results and emails keep working. You do not add redirects by hand.

If a new post takes an old path, the new post wins. When you delete a category, its posts move to `/blog/{slug}`, and their old URLs redirect there. Deleting a post, category, or tag deletes its own redirects.

### SEO and RSS

The post page adds its title, excerpt, cover image, canonical URL, and `article:published_time` and `article:author` meta tags to the page head. It also prints `Article` and `BreadcrumbList` structured data (JSON-LD).

The RSS 2.0 feed at `/blog/feed` lists the 50 newest published posts. The listing pages link to it, so feed readers find it on their own. Published posts, and categories and tags with published posts, are added to your app's `/sitemap.xml`. See [Routing](../core/routing.md) for the sitemap.

### Querying posts in your own code

Use the `published()` scope to get only public posts:

```php
use Modules\Blog\Models\Post;

$latest = Post::published()
    ->with(['category', 'tags', 'author', 'media'])
    ->orderByDesc('published_at')
    ->limit(3)
    ->get();

$latest->first()->url(); // the post's current public URL
```

`Modules\Blog\Data\PostData::fromPost($post)` turns a post into the shape the frontend components use.

## Customizing

The module is yours to change. Its pages, `Index` and `Show`, are in `modules/blog/resources/js/pages/`. Its components are in `modules/blog/resources/js/components/`: `PostCard`, `PostMeta`, `PostCategory`, `PostTags`, `CategoryNav`, and `LatestPostsSection`.

Post content is HTML from the editor. The `SanitizedHtml` cast on `Post::content` cleans it on every read, so scripts never reach a page. Keep that cast if you change the model.

### Showing the latest posts on the homepage

The module ships `LatestPostsSection`, but does not place it anywhere. To show the three newest posts on your homepage, use core's `home::content.after` slot.

First, share the posts on the homepage only. The homepage route is named `index` in a new app. Add this method to the module's service provider:

```php title="modules/blog/src/Providers/BlogServiceProvider.php"
use Inertia\Inertia;
use Modules\Blog\Data\PostData;
use Modules\Blog\Models\Post;

protected function shareInertiaData(): void
{
    Inertia::share('blog.home', fn () => request()->routeIs('index')
        ? Post::published()
            ->with(['category', 'tags', 'author', 'media'])
            ->orderByDesc('published_at')
            ->limit(3)
            ->get()
            ->map(fn (Post $post) => PostData::fromPost($post))
        : null);
}
```

Then give the new prop a type:

```ts title="modules/blog/resources/js/types/page-props.d.ts"
declare module '@inertiajs/core' {
    interface PageProps {
        blog?: { home?: Modules.Blog.Data.PostData[] | null };
    }
}

export {};
```

Next, add a component that reads the prop:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue title="modules/blog/resources/js/components/HomeLatestPosts.vue"
<script setup lang="ts">
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';
import LatestPostsSection from './LatestPostsSection.vue';

const posts = computed(() => usePage().props.blog?.home);
</script>

<template>
    <LatestPostsSection v-if="posts?.length" :posts="posts" />
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/blog/resources/js/components/HomeLatestPosts.tsx"
import { usePage } from '@inertiajs/react';
import LatestPostsSection from './LatestPostsSection';

export function HomeLatestPosts() {
    const posts = usePage().props.blog?.home;

    return posts?.length ? <LatestPostsSection posts={posts} /> : null;
}
```

</TabItem>
</Tabs>

Finally, register it in the module's `setup()`. A lower `order` renders first (the default is `100`):

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts title="modules/blog/resources/js/app.ts"
import { registerGlobalComponent } from '@saucebase/vue/lib/globalComponents';
import { registerIcon } from '@saucebase/vue/lib/navigation';
import IconBlog from '~icons/heroicons/newspaper';
import HomeLatestPosts from './components/HomeLatestPosts.vue';

export function setup() {
    registerIcon('blog', IconBlog);
    registerGlobalComponent('home::content.after', HomeLatestPosts, { order: 20 });
}
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/blog/resources/js/app.tsx"
import { registerGlobalComponent } from '@saucebase/react/lib/globalComponents';
import { registerIcon } from '@saucebase/react/lib/navigation';
import IconBlog from '~icons/heroicons/newspaper';
import { HomeLatestPosts } from './components/HomeLatestPosts';

export function setup() {
    registerIcon('blog', IconBlog);
    registerGlobalComponent('home::content.after', HomeLatestPosts, { order: 20 });
}
```

</TabItem>
</Tabs>

Run `npm run build` afterwards.

### Navigation

The module adds a **Blog** link to the `landing` navigation group in `modules/blog/routes/navigation.php`. Edit or remove it there. See [Navigation](../core/navigation.md).

## Admin panel

**Blog** is a top-level item in the admin panel. The posts table shows the cover, title, category, tags, status, author, and dates, with filters for status, category, and tags. Each row has **View Post** (or **Preview**) and **Edit**.

<Screenshot src="modules/blog/admin-blog-posts" alt="Blog posts in the admin panel" />

Categories and tags are not in the main menu. Open them from the posts list with **Manage Categories** and **Manage Tags**. Each has a name and a slug that is built from the name when you leave it empty.

To open the blog admin, a user needs two permissions: `access admin panel` to enter the panel, and `manage blog`. `manage blog` also opens draft previews. The module creates it on install but gives it to nobody. Users with the `admin` role pass every check. To give both permissions to another role, run this in a seeder (or `php artisan tinker`) after `modules:seed` has created the permission:

```php
use Spatie\Permission\Models\Role;

Role::findOrCreate('blog editor')->syncPermissions(['access admin panel', 'manage blog']);
```

See [Authorization](../core/authorization.md).

## Testing notes

```bash
php artisan test modules/blog/tests
npx playwright test --project="@blog*"
```
