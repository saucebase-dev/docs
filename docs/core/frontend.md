---
title: Frontend
description: Vue or React with Inertia, where pages, layouts and components live, shadcn components, light and dark mode, Storybook, and generated types.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Frontend

## Introduction

A Saucebase app runs Vue 3 or React 19 on Inertia.js, with TypeScript, Tailwind CSS 4 and shadcn components. You choose the framework once, when you create the app. The starter UI (pages, layouts and components) is copied into `resources/js` and is yours to change. The shared library (the page resolver, composables or hooks, and the Vite preset) stays in `vendor/saucebase/core` and updates with Composer.

Modules ship their frontend for both frameworks. When you install a module, only the files for your framework are copied into the app.

## Choosing Vue or React

You pick the framework when you create the app:

```bash
saucebase new my-app --stack=react
```

To add Saucebase to an existing Laravel app, name the framework in the install command:

```bash
composer require saucebase/core
php artisan saucebase:install vue
```

The choice is saved in `saucebase.json` at the root of the app:

```json title="saucebase.json"
{
    "framework": "vue"
}
```

You cannot switch later: `saucebase:install` refuses to run again once `saucebase.json` names a framework. See [Installation](../getting-started/installation.md) for the full setup.

| Key | Values | What it does |
| --- | --- | --- |
| `framework` | `vue`, `react` | The app's frontend framework. Written by `saucebase:install`. |
| `ssr` | `true` (default), `false` | `false` turns off server rendering for the whole app. See [Server-side rendering](./ssr.md). |

## Where your code lives

After installation, your frontend looks like this:

```text
resources/
├── css/
│   ├── app.css            # Tailwind entry
│   └── theme.css          # Colors, fonts and radius for light and dark mode
├── js/
│   ├── app.ts             # Entry point (app.tsx for React)
│   ├── pages/             # Index, Dashboard, Settings, Terms, Privacy, Error
│   ├── layouts/           # AppLayout, SiteLayout, CardLayout
│   ├── components/        # Header, Footer, ThemeSelector, ...
│   │   └── ui/            # shadcn components, plus Saucebase's own in ui/saucebase/
│   ├── composables/       # Vue only (React: hooks/)
│   ├── lib/
│   ├── types/
│   └── .storybook/
└── views/
    └── app.blade.php      # The root HTML page
```

Use these import aliases instead of long relative paths:

| Alias | Points to | Use it for |
| --- | --- | --- |
| `@/` | `resources/js/` | Your own pages, layouts and components |
| `@saucebase/core/` | `vendor/saucebase/core/resources/js/` | Helpers for both frameworks, such as `lib/dates` and `lib/translations` |
| `@saucebase/vue/` or `@saucebase/react/` | `vendor/saucebase/core/resources/js/<framework>/` | Composables (Vue) or hooks (React), navigation and page helpers |
| `@modules/` | `modules/` | Code from another module (it breaks when that module is not installed) |

In your frontend code, never import a `vendor/` path directly; only `vite.config.js` does. Only the alias for your own framework exists.

Core ships these composables (Vue, from `@saucebase/vue/composables/<name>`) and hooks (React, from `@saucebase/react/hooks/<name>`): `useAuth`, `useDialog`, `useHttp`, `useLocalization`, `useModules`, `useSettings` and `useSettingsModal`.

### The Vite config

The build is one Vite plugin from core. It adds Tailwind, the Laravel and Inertia plugins, icons and the aliases above. You do not need to change it when you add a module: core finds each module's pages and entry file by itself. A new app's `vite.config.js` looks like this (shortened):

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```js title="vite.config.js"
import { saucebase } from './vendor/saucebase/core/resources/js/vue/vite.ts';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [saucebase()],
});
```

</TabItem>
<TabItem value="react" label="React">

```js title="vite.config.js"
import { saucebase } from './vendor/saucebase/core/resources/js/react/vite.ts';
import { defineConfig } from 'vite';

export default defineConfig({
    plugins: [saucebase()],
});
```

</TabItem>
</Tabs>

Run the dev server with `npm run dev`. `npm run build` builds the browser bundle and the server-rendering bundle.

## Pages

A controller returns a page by name. A plain name is one of the app's pages. A name with `::` is a module's page: the part before `::` is the module, written in TitleCase.

```php
return Inertia::render('Dashboard');     // resources/js/pages/Dashboard.vue (or .tsx)
return Inertia::render('Blog::Index');   // modules/blog/resources/js/pages/Index.vue
return Inertia::render('AiChat::Index'); // modules/ai-chat/resources/js/pages/Index.vue
```

The module name becomes its folder in kebab case: `AiChat` is `modules/ai-chat`. A name with slashes points into subfolders of `pages/`.

:::note
A module's own repository keeps each framework in its own folder: `resources/js/vue/pages` and `resources/js/react/pages`. When you install the module, the files for your framework are copied up one level, so in your app they sit in `resources/js/pages`. See [Building modules](./building-modules.md).
:::

### The welcome page

`pages/Index` is a starting point, meant to be replaced. It lists Saucebase's modules from the public catalog, `https://catalog.saucebase.dev/v1.json`, which the visitor's browser fetches after the page loads. Replace `Index` with your own page and that request goes with it.

## Layouts

Wrap a page in one of the starter layouts:

| Layout | Use it for | Props |
| --- | --- | --- |
| `AppLayout` | The signed-in area: sidebar, header with [breadcrumbs](./breadcrumbs.md) | `title`, `breadcrumbs`, `resizable`, `collapseSidebar` |
| `SiteLayout` | Public pages: header, footer and SEO tags | `title`, `description`, `image`, `canonical`, `type` |
| `CardLayout` | A centred card, such as a sign-in form | `title`, `description`, `cardClass`, `widthClass` |

A signed-in page for a module could look like this:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue title="modules/roadmap/resources/js/pages/Stats.vue"
<script setup lang="ts">
import AppLayout from '@/layouts/AppLayout.vue';

defineProps<{ votes: number }>();
</script>

<template>
    <AppLayout :title="$t('Roadmap stats')">
        <div class="p-6">{{ votes }}</div>
    </AppLayout>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/roadmap/resources/js/pages/Stats.tsx"
import AppLayout from '@/layouts/AppLayout';
import { useT } from '@saucebase/react/i18n';

export default function Stats({ votes }: { votes: number }) {
    const t = useT();

    return (
        <AppLayout title={t('Roadmap stats')}>
            <div className="p-6">{votes}</div>
        </AppLayout>
    );
}
```

</TabItem>
</Tabs>

## Slots

A slot is a named place in a layout where a module adds a component, so nobody edits the layout. For example, the Announcements module adds its banner above every page. Register a component for a slot in `setup()` of the `app` entry, of your app or of a module:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts title="modules/changelog/resources/js/app.ts"
import { registerGlobalComponent } from '@saucebase/vue/lib/globalComponents';
import WhatsNew from './components/WhatsNew.vue';

export function setup() {
    registerGlobalComponent('dashboard::content.before', WhatsNew, { order: 20 });
}
```

</TabItem>
<TabItem value="react" label="React">

```tsx title="modules/changelog/resources/js/app.tsx"
import { registerGlobalComponent } from '@saucebase/react/lib/globalComponents';
import { WhatsNew } from './components/WhatsNew';

export function setup() {
    registerGlobalComponent('dashboard::content.before', WhatsNew, { order: 20 });
}
```

</TabItem>
</Tabs>

Components in the same slot are sorted by `order`, lowest first. The default is `100`.

| Slot | Where it is |
| --- | --- |
| `app::page.before`, `app::page.after` | Every page, outside the layouts |
| `app::corner.top-left`, `app::corner.top-right`, `app::corner.bottom-left`, `app::corner.bottom-right` | The four corners of the window, on every page (see below) |
| `site::header.before`, `site::header.after` | Around the header of `SiteLayout` |
| `site::content.before`, `site::content.after` | Around the page content of `SiteLayout` |
| `site::footer.before`, `site::footer.after` | Around the footer of `SiteLayout` |
| `home::content.before`, `home::content.after` | The start and end of the home page (`pages/Index`) |
| `dashboard::header.before`, `dashboard::header.after` | Around the header of `AppLayout` |
| `dashboard::content.before`, `dashboard::content.after` | Around the page content of `AppLayout` |
| `dashboard::sidebar.start`, `dashboard::sidebar.content`, `dashboard::sidebar.end` | Inside the sidebar of `AppLayout` |
| `dashboard::sidebar.brand` | Replaces the brand above the sidebar navigation |
| `dashboard::user-menu.subtitle` | Replaces the email in the user menu |

### The corners of the window

Use an `app::corner.*` slot for something that floats over the page, such as a help bubble or an alert. The Auth module's impersonation badge and the [Get Started](../modules/get-started.md) bubble both sit in `app::corner.bottom-right`.

A component in a corner slot must not position itself: leave out `fixed`, `absolute` and the like. The slot places it, and stacks the components out from the corner, the lowest `order` nearest the corner. Two modules then never overlap, and neither needs to know about the other.

```ts title="modules/changelog/resources/js/app.ts"
registerGlobalComponent('app::corner.bottom-right', WhatsNewBubble, { order: 300 });
```

The app's entry file turns the corners on with `registerCorners()`. An app installed before core 3.7 does not have that line, so add it to `resources/js/app.ts` (`app.tsx` on React):

```ts
import { registerCorners } from '@saucebase/vue/lib/corners';

registerCorners();
```

On React, import it from `@saucebase/react/lib/corners`. Without it, a module that registers in a corner slot shows nothing there.

Only `app::corner.bottom-right` is used today. The other three are empty, ready for your own components.

## Components

`resources/js/components/ui` holds the [shadcn](https://ui.shadcn.com) components: shadcn-vue for Vue, shadcn/ui for React. `components.json` at the root of the app is set up for your framework, so you add a component with the shadcn CLI:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```bash
npx shadcn-vue@latest add tabs
```

</TabItem>
<TabItem value="react" label="React">

```bash
npx shadcn@latest add tabs
```

</TabItem>
</Tabs>

The shadcn components take their data as props, so they work anywhere, Storybook included. Saucebase's own building blocks sit next to them in `ui/saucebase/`: `CopyField`, `DangerZone`, `EmptyState`, `ModuleCard`, `ModuleModal` and `PageHero`.

For icons, use Lucide (`@lucide/vue` or `lucide-react`) or any icon from the installed Iconify sets through `~icons/<set>/<name>`, such as `~icons/heroicons/newspaper`. The installed sets are `lucide`, `heroicons`, `fluent`, `simple-icons` and `circle-flags`.

## Light and dark mode

Every user can choose **Light**, **Dark** or **Device** (follow the operating system). Dark mode adds the `dark` class to `<html>`, and Tailwind's `dark:` variant styles it:

```html
<div class="bg-white text-gray-900 dark:bg-gray-900 dark:text-white">...</div>
```

Most of the time you do not need `dark:` at all. The colors are CSS variables in `resources/css/theme.css`, with one set under `:root` and one under `.dark`. Classes like `bg-background`, `text-foreground` and `bg-primary` switch by themselves. To change the colors visually, use the [Themes module](../modules/themes.md).

The theme also has colors for status and links, in both modes: `success`, `warning`, `info` and `destructive` (each with a `-foreground` for text on it), `link` for links in text, and `border-strong` for a border that must stand out more than `border`. Use them through their classes, such as `text-success`, `bg-warning/10`, `text-link` or `border-border-strong`, instead of fixed colors like `text-green-600`. Headings `h1` to `h3` use the heading font, `--font-heading`. Give other text the same font with the `font-heading` class.

The choice is saved in the browser's local storage and in a cookie, both named `appearance`. When the choice is Dark, the server reads the cookie and renders `<html class="dark">` straight away. For Device, a small script in the page head checks the operating system before the page draws. Either way the page does not flash light before it turns dark.

### The theme selector

`ThemeSelector` is the menu that switches the mode. The starter UI shows it in the public header and in the user menu. To put it somewhere else, such as a settings page, use it inline:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import ThemeSelector from '@/components/ThemeSelector.vue';
</script>

<template>
    <ThemeSelector inline full-width />
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import ThemeSelector from '@/components/ThemeSelector';

export function AppearanceSetting() {
    return <ThemeSelector inline fullWidth />;
}
```

</TabItem>
</Tabs>

| Prop | Default | What it does |
| --- | --- | --- |
| `mode` | `standalone` | `standalone`: a button with its own menu. `submenu`: a submenu inside another dropdown menu. |
| `inline` | `false` | Shows the options as a row of buttons instead of a menu |
| `fullWidth` | `false` | With `inline`, makes the row fill its container |
| `hideDevice` | `false` | Hides the **Device** option |
| `disableAnimation` | `false` | Switches without the circular reveal animation |
| `triggerClass` | Built-in classes | Classes for the button, in `standalone` mode |

### Reading the mode in code

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

Use VueUse's `useColorMode` with the `appearance` storage key. Save the cookie too, so the next page is rendered with the right mode. On a [server-rendered](./ssr.md) page, show `auto` until the component is mounted, as `ThemeSelector` does, or the first browser render will not match the server's HTML:

```ts
import { setCookie } from '@/lib/utils';
import { useColorMode, useMounted } from '@vueuse/core';
import { computed } from 'vue';

const mode = useColorMode({ storageKey: 'appearance', emitAuto: true });
const mounted = useMounted();

// 'light', 'dark' or 'auto'
const shownMode = computed(() => (mounted.value ? mode.value : 'auto'));

function switchToDark() {
    mode.value = 'dark';
    setCookie('appearance', 'dark');
}
```

</TabItem>
<TabItem value="react" label="React">

Use the `useTheme` hook. `setTheme` saves the cookie for you. The second argument is where the reveal animation starts. During server rendering `theme` is `auto`, and the saved value takes over once the page loads in the browser:

```tsx
import { useTheme } from '@/hooks/useTheme';
import { revealOrigin } from '@saucebase/core/lib/themeReveal';

export function DarkButton() {
    const { theme, setTheme } = useTheme(); // theme: 'light', 'dark' or 'auto'

    return (
        <button onClick={(event) => setTheme('dark', revealOrigin(event.currentTarget))}>
            Dark ({theme})
        </button>
    );
}
```

</TabItem>
</Tabs>

## Storybook

The starter components come with Storybook stories, and a design system section for colors, typography, shape and brand. Stories sit next to their component: `Header.stories.ts` (Vue) or `Header.stories.tsx` (React).

| Command | What it does |
| --- | --- |
| `npm run storybook` | Starts Storybook at `http://localhost:6006` |
| `npm run storybook:build` | Builds a static Storybook into `storage/storybook` |
| `npm run test:stories` | Runs every story as a test: it must render, and its `play` function must pass |

Story tests run in a real browser. Before the first run, download it with `npx playwright install chromium`.

Storybook also finds the stories of every installed module and lists them under **Modules**. A module's story sets `title: 'Blog/PostCard'`, and Storybook shows it as `Modules/Blog/PostCard`.

:::tip
Storybook serves your components, their props and their stories to AI coding agents at `/mcp`, so an agent can reuse a component instead of writing a new one.
:::

## TypeScript types

### Types from PHP

Mark a module's PHP data class or enum with `#[TypeScript]`, and Saucebase writes a matching TypeScript type for the frontend:

```php title="modules/blog/src/Data/CategoryData.php"
namespace Modules\Blog\Data;

use Spatie\LaravelData\Data;
use Spatie\TypeScriptTransformer\Attributes\TypeScript;

#[TypeScript]
class CategoryData extends Data
{
    public function __construct(
        public string $name,
        public string $slug,
    ) {}
}
```

The types go to `modules/<module>/resources/js/types/generated.d.ts`, named after the PHP namespace. You use them without an import:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts
defineProps<{ categories: Modules.Blog.Data.CategoryData[] }>();
```

</TabItem>
<TabItem value="react" label="React">

```tsx
type Props = { categories: Modules.Blog.Data.CategoryData[] };
```

</TabItem>
</Tabs>

The types are generated again after every `composer install`, `composer update` and `composer dump-autoload`. To generate them by hand:

```bash
php artisan module:generate-types blog
php artisan module:generate-types --all
```

For `#[TypeScript]` classes in your app's own `app/` folder, run Spatie's command. It writes `resources/js/types/generated.d.ts`:

```bash
php artisan typescript:transform
```

Never edit a `generated.d.ts` file: the next run overwrites it. Core's own types live under `Saucebase.Core`, such as `Saucebase.Core.Data.ToastData`.

### Shared page props

Core shares these props with every page. Read them with `usePage().props`:

| Prop | What it holds |
| --- | --- |
| `locale` | The current language code |
| `modules` | The installed modules, by name |
| `navigation` | The [navigation](./navigation.md) items, by group |
| `breadcrumbs` | The current page's [breadcrumbs](./breadcrumbs.md) |
| `toast` | A [toast](./toasts-and-dialogs.md) saved in the session for a full-page visit |
| `settings.general` | The site name, tagline, description and logos |
| `settings.sections` | The sections of the user's settings modal |
| `ziggy` | The routes for `route()` |

A module that shares its own props adds their types in `resources/js/types/page-props.d.ts`. The file is picked up as soon as the module is installed:

```ts title="modules/announcements/resources/js/types/page-props.d.ts"
import type { Announcement } from '.';

declare module '@inertiajs/core' {
    interface PageProps {
        announcement?: Announcement | null;
    }
}

export {};
```
