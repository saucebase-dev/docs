---
title: Navigation
description: Add links to the landing header, the app sidebar and the user menu from your app or a module, in PHP.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Navigation

## Introduction

Saucebase builds its menus in PHP. You add a link in a `routes/navigation.php` file, give it a group, and the layouts draw it: the landing page header, the app sidebar, or the user menu. A module adds its own links the same way, so installing a module puts its links in the menus and removing it takes them away.

The menus are built with [spatie/laravel-navigation](https://github.com/spatie/laravel-navigation), with a few additions: closure URLs, groups, ordering, and links that show only for some users.

## Adding a link

Core loads `routes/navigation.php` from your app and from every installed module. Call `Navigation::add()` with a title, a URL and a callback that sets the link's attributes:

```php title="routes/navigation.php"
use Saucebase\Core\Facades\Navigation;
use Saucebase\Core\Navigation\Section;

Navigation::add('Dashboard', fn () => route('dashboard'), function (Section $section) {
    $section->attributes([
        'group' => 'main',
        'slug' => 'dashboard',
        'icon' => 'dashboard',
        'order' => 0,
    ]);
});
```

The title is shown as written. Write it in English: the layouts translate it, so it is the translation key (see [Translations](translations.md)).

:::tip Pass named routes as a closure
Write `fn () => route('blog.index')`, not `route('blog.index')`. A module's `navigation.php` can run before its `web.php`, and then the route does not exist yet. The closure runs only when the menu is drawn. A plain URL (`'https://…'`, `'/pricing'`, `'#'`) needs no closure.
:::

## Groups: where a link appears

The `group` attribute decides which menu shows the link:

| Group       | Where it appears                                                   |
| ----------- | ------------------------------------------------------------------ |
| `landing`   | The public site header (the landing page, the blog, pricing)       |
| `main`      | The top of the app sidebar, for signed-in users                    |
| `secondary` | The bottom of the app sidebar (documentation, GitHub, admin link)  |
| `user`      | The user menu at the foot of the app sidebar (settings, log out)   |

A blog module, for example, adds its index to the public header:

```php title="modules/blog/routes/navigation.php"
use Saucebase\Core\Facades\Navigation;
use Saucebase\Core\Navigation\Section;

Navigation::add('Blog', fn () => route('blog.index'), function (Section $section) {
    $section->attributes([
        'group' => 'landing',
        'slug' => 'blog',
        'icon' => 'blog',
        'order' => 1,
    ]);
});
```

You can use any other group name. Items in it reach the frontend under that key, and you draw them yourself (see [Reading the menus in the frontend](#reading-the-menus-in-the-frontend)).

## Ordering

Links sort by `order` inside their group, lowest first. A link without `order` counts as `999`, so it goes last. Pick numbers with gaps between them, so other modules can place links in between. The roadmap module uses `-1` to sit just above the GitHub and Documentation links at `0`.

## Showing a link only to some users

`Navigation::addWhen()` takes a condition first. Core checks it on every request, so it can depend on the signed-in user. Check a permission, not a role (see [Authorization](authorization.md)):

```php title="routes/navigation.php"
use Illuminate\Support\Facades\Auth;
use Saucebase\Core\Facades\Navigation;
use Saucebase\Core\Navigation\Section;

Navigation::addWhen(
    fn () => Auth::user()?->can('access admin panel') ?? false,
    'Admin',
    fn () => route('filament.admin.pages.dashboard'),
    function (Section $section) {
        $section->attributes([
            'group' => 'secondary',
            'slug' => 'admin',
            'icon' => 'admin',
            'order' => 10,
            'external' => true,
            'newPage' => true,
        ]);
    }
);
```

The condition can check anything else too. The billing module shows "Pricing" only when there is a plan to sell:

```php title="modules/billing/routes/navigation.php"
use Modules\Billing\Models\Product;
use Saucebase\Core\Facades\Navigation;
use Saucebase\Core\Navigation\Section;

Navigation::addWhen(
    fn () => Product::displayable()->exists(),
    'Pricing',
    fn () => route('billing.plans'),
    function (Section $section) {
        $section->attributes(['group' => 'landing', 'slug' => 'pricing', 'order' => 1]);
    }
);
```

:::note
Hiding a link does not protect the page behind it. Protect the route too, with a middleware such as `permission:…` or a check in the controller.
:::

## Link attributes

| Attribute  | Type           | What it does                                                                                        |
| ---------- | -------------- | --------------------------------------------------------------------------------------------------- |
| `group`    | string         | Which menu shows the link (see the table above). Without it the link goes to `ungrouped`, which no layout draws. |
| `slug`     | string         | A stable id for the link. Defaults to the slugged title.                                            |
| `order`    | int            | Position in the group, lowest first. Default `999`.                                                 |
| `icon`     | string         | An icon name the frontend registered with `registerIcon()`.                                         |
| `action`   | string         | An action name the frontend registered with `registerAction()`. The link runs it instead of navigating. |
| `external` | bool           | Render a plain `<a>` instead of an Inertia link. Use it for other sites and for `#` fragments.      |
| `newPage`  | bool           | Open in a new tab.                                                                                  |
| `class`    | string         | Extra CSS classes.                                                                                  |
| `badge`    | array or bool  | A badge: `['content' => '3', 'variant' => 'destructive']`, or `true` for a small dot. Variants: `default`, `secondary`, `destructive`, `outline`. An optional `class` key styles it. |
| `active`   | bool or closure | Decides when the link is highlighted (see below).                                                  |
| `type`     | string         | `separator` or `label` draws a divider or a heading in the app sidebar instead of a link.          |

The `landing` header draws only `external` and `newPage` of these; it ignores `icon`, `action` and `badge`. In React, the `user` menu does not draw `badge`, `external` or `newPage` yet.

### Highlighting the current page

A link is active when its URL path equals the current path. For a section with pages under it, set `active` to a closure. The AI chat module keeps "Chat" highlighted on every chat:

```php
'active' => fn () => request()->routeIs('ai-chat.*'),
```

### Links that run an action

A link with `action` runs a frontend function instead of opening a URL. The auth module's "Log out" uses the `logout` action, which its frontend registers:

```php title="modules/auth/routes/navigation.php"
use Saucebase\Core\Facades\Navigation;
use Saucebase\Core\Navigation\Section;

Navigation::add('Log out', '#', function (Section $section) {
    $section->attributes([
        'group' => 'user',
        'action' => 'logout',
        'slug' => 'logout',
        'icon' => 'logout',
        'order' => 100,
    ]);
});
```

## Registering icons and actions

PHP only names an icon or an action. The frontend maps the name to a component or a function. Do this in your module's frontend entry, in its `setup()` function. The roadmap module registers the `roadmap` icon:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts title="modules/roadmap/resources/js/app.ts"
import { registerIcon } from '@saucebase/vue/lib/navigation';
import IconMap from '~icons/heroicons/map';

export function setup() {
    registerIcon('roadmap', IconMap);
}
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/roadmap/resources/js/app.tsx"
import { registerIcon } from '@saucebase/react/lib/navigation';
import IconMap from '~icons/heroicons/map';

export function setup() {
    registerIcon('roadmap', IconMap);
}
```

</TabItem>
</Tabs>

`registerAction('name', (event) => { … })` works the same way for actions. If no icon has the name, you see a placeholder icon (in Vue, only during development, with a console warning).

Your app registers its own icons and actions in `registerNavigationDefaults()`, in `resources/js/lib/navigation.ts`. It already registers `dashboard`, `github`, `admin` and `documentation`. Add yours there when a link in your app's `routes/navigation.php` names a new icon.

## Reading the menus in the frontend

Core shares every group with every page as the `navigation` prop. Each group is a list of items with `title`, `slug`, `active` (always a boolean), `url` (missing when the link has none) and the optional attributes above that you set. `group`, `order` and `when` stay on the server. The `Navigation` and `MenuItem` types come from `@saucebase/core/types`. The layouts already draw `landing`, `main`, `secondary` and `user`. Read the prop yourself only for a custom group or a custom layout:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import type { MenuItem } from '@saucebase/core/types';
import { Link, usePage } from '@inertiajs/vue3';
import { computed } from 'vue';

const page = usePage();
const items = computed(
    () => (page.props.navigation as Record<string, MenuItem[]>).footer ?? [],
);
</script>

<template>
    <nav>
        <Link v-for="item in items" :key="item.slug" :href="item.url ?? '#'">
            {{ $t(item.title) }}
        </Link>
    </nav>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import type { MenuItem } from '@saucebase/core/types';
import { useTranslation } from '@saucebase/react/i18n';
import { Link, usePage } from '@inertiajs/react';

export function FooterNav() {
    const { t } = useTranslation();
    const navigation = usePage().props.navigation as Record<string, MenuItem[]>;

    return (
        <nav>
            {(navigation.footer ?? []).map((item) => (
                <Link key={item.slug} href={item.url ?? '#'}>
                    {t(item.title)}
                </Link>
            ))}
        </nav>
    );
}
```

</TabItem>
</Tabs>

## Nested links

The section you get in the callback can hold children. The app sidebar draws them as a collapsible group. Children sort by their own `order` too:

```php
Navigation::add('Reports', '', function (Section $section) {
    $section->attributes(['group' => 'main', 'slug' => 'reports', 'order' => 30]);

    $section->add('Sales', fn () => route('reports.sales'));
    $section->add('Traffic', fn () => route('reports.traffic'));
});
```
