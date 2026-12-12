---
title: Breadcrumbs
description: Define breadcrumb trails for your routes in PHP, in the app or in a module, and show them in the signed-in layout.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Breadcrumbs

## Introduction

Breadcrumbs show where a page sits, such as **Dashboard / Projects / Website redesign**. In Saucebase you define them in PHP, one trail per route name, and `AppLayout`, the layout of the signed-in area, shows them in its header.

Trails are defined with [`saucebase/breadcrumbs`](https://github.com/saucebase-dev/breadcrumbs), a fork of `diglactic/laravel-breadcrumbs` that returns data instead of HTML. Core already requires it.

## Defining a trail

Define trails in `routes/breadcrumbs.php`. The name of each trail is the name of the route it belongs to. A new app already has one for the dashboard:

```php title="routes/breadcrumbs.php"
use Saucebase\Breadcrumbs\Breadcrumbs;
use Saucebase\Breadcrumbs\Generator as Trail;

Breadcrumbs::for('dashboard', function (Trail $trail) {
    $trail->push('dashboard', route('dashboard'));
});
```

Say your app has a list of projects and a page for each project. `parent()` starts the trail with another trail, and `push()` adds one item:

```php title="routes/breadcrumbs.php"
use App\Models\Project;

Breadcrumbs::for('projects.index', function (Trail $trail) {
    $trail->parent('dashboard');
    $trail->push('projects', route('projects.index'));
});

Breadcrumbs::for('projects.show', function (Trail $trail, Project $project) {
    $trail->parent('projects.index');
    $trail->push('project', null, ['data' => ['label' => $project->name]]);
});
```

The route's parameters reach the callback after model binding, so `projects.show` gets the `Project`.

They are matched by name. Call the callback's parameter `$project` for a `{project}` route parameter, or the page fails with an "Unknown named parameter" error.

`push()` takes a title and an optional URL. An item with a URL is a link. Leave the URL out (`null`) for the last item, the page the user is on, so it shows as plain text.

## Translating titles

A title is a translation key, not text. Core puts `breadcrumbs.` in front of every title, and the layout translates the result. So `push('projects', ...)` shows the `projects` entry of `lang/<locale>/breadcrumbs.php`:

```php title="lang/en/breadcrumbs.php"
return [
    'dashboard' => 'Dashboard',
    'projects' => 'Projects',
];
```

When a key is missing, the user sees the key itself, such as `breadcrumbs.projects`. See [Translations](./translations.md) for how translation files reach the frontend.

For text from your data, such as a project's name, give the item a `label`, as `projects.show` does above. The layout shows the `label` instead of the title. It is still passed through the translator, so only a label that matches an existing translation key changes.

:::warning
Pass a key to `push()`, not text you have already translated. `push(__('Projects'))` looks for `breadcrumbs.Projects`, which does not exist, so the user sees `breadcrumbs.Projects`.
:::

## Breadcrumbs in a module

A module puts its trails in its own `routes/breadcrumbs.php`. Core loads this file from every installed module, so there is nothing to register. Its titles go in the module's `lang/<locale>/breadcrumbs.php`. For example, a trail for the AI Chat page, under the dashboard:

```php title="modules/ai-chat/routes/breadcrumbs.php"
use Saucebase\Breadcrumbs\Breadcrumbs;
use Saucebase\Breadcrumbs\Generator as Trail;

Breadcrumbs::for('ai-chat.index', function (Trail $trail) {
    $trail->parent('dashboard');
    $trail->push('chat', route('ai-chat.index'));
});
```

```php title="modules/ai-chat/lang/en/breadcrumbs.php"
return [
    'chat' => 'Chat',
];
```

Each route name can have only one trail. Defining the same name twice, in the app or in two modules, throws a `DuplicateBreadcrumbException`.

## Showing breadcrumbs

Core shares the trail of the current route with every page as the `breadcrumbs` prop, and `AppLayout` shows it in its header. When a route has no trail, core builds one from the [navigation](./navigation.md) instead: the active navigation item and the items above it. Core does the same when building a trail throws an exception, and reports the exception.

When there is no trail at all, the header shows the page's `title`. `SiteLayout`, the public layout, does not show breadcrumbs.

### Setting the trail from the page

To set the trail in the page instead, pass the `breadcrumbs` prop to `AppLayout`. A non-empty list replaces the shared one; an empty list shows the shared trail. Each item has a `title` and an optional `url`. The layout translates each title without adding the `breadcrumbs.` prefix:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<template>
    <AppLayout
        :title="$t('Projects')"
        :breadcrumbs="[
            { title: 'Dashboard', url: route('dashboard') },
            { title: 'Projects' },
        ]"
    >
        ...
    </AppLayout>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
const t = useT(); // from '@saucebase/react/i18n'

<AppLayout
    title={t('Projects')}
    breadcrumbs={[
        { title: 'Dashboard', url: route('dashboard') },
        { title: 'Projects' },
    ]}
>
    ...
</AppLayout>
```

</TabItem>
</Tabs>

### Reading the trail

To show the trail in your own component, read the prop. Show each item's `attributes.label` when it has one, else translate its `title`, as `AppLayout` does:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts
import { usePage } from '@inertiajs/vue3';
import { computed } from 'vue';

const breadcrumbs = computed(() => usePage().props.breadcrumbs ?? []);
```

```vue
<span v-for="(item, index) in breadcrumbs" :key="index">
    {{ $t(item.attributes?.label || item.title) }}
</span>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { usePage } from '@inertiajs/react';

const t = useT(); // from '@saucebase/react/i18n'
const breadcrumbs = usePage().props.breadcrumbs ?? [];

return breadcrumbs.map((item, index) => (
    <span key={index}>{t(item.attributes?.label ?? item.title)}</span>
));
```

</TabItem>
</Tabs>

The type of each item is `Breadcrumb` from `@saucebase/core/types`.
