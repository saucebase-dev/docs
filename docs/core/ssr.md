---
title: Server-side rendering
description: Render public pages on the server for search engines and fast first loads, turn it on per page, and run the SSR server.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Server-side rendering

## Introduction

With server-side rendering (SSR), the server sends a page as finished HTML, so search engines and link previews can read it and the user sees content before the JavaScript loads. In Saucebase, SSR is off for every page until a controller turns it on. Use it for public pages that people find through search, such as the home page, the blog and the pricing page.

## Turning SSR on for a page

Add `->withSSR()` to the Inertia response:

```php title="app/Http/Controllers/IndexController.php"
public function index(): Response
{
    return Inertia::render('Index')->withSSR();
}
```

That is all. Every other page stays rendered in the browser, which suits the signed-in area. If you want to be explicit that a page is not server-rendered, use `->withoutSSR()`.

These pages already use SSR:

| Page | Where |
| --- | --- |
| Home, Terms, Privacy | The app (`app/Http/Controllers/IndexController.php`) |
| Blog index and posts | [Blog module](../modules/blog.md) |
| Roadmap | [Roadmap module](../modules/roadmap.md) |
| Pricing | [Billing module](../modules/billing.md) |
| Coming soon page | [Coming Soon module](../modules/coming-soon.md) |

## Running SSR

### In development

Run `npm run dev` as usual. While the Vite dev server runs, Laravel renders SSR pages through it, so there is no extra process to start.

### In production

`npm run build` builds two bundles: one for the browser and one for the server, in `bootstrap/ssr`. Start the SSR server next to your app and keep it running. It needs Node (or Bun) on the server:

```bash
npm run build
php artisan inertia:start-ssr
```

Run `inertia:start-ssr` under a process manager, such as Supervisor or your host's background process, so it restarts when it stops. After each deploy, stop it so the process manager starts it again with the new bundle:

```bash
php artisan inertia:stop-ssr --graceful
```

`--graceful` makes the command succeed when no SSR server is running yet, such as on the first deploy.

| Command | What it does |
| --- | --- |
| `php artisan inertia:start-ssr` | Starts the SSR server (Node by default, `--runtime=bun` for Bun) |
| `php artisan inertia:stop-ssr` | Stops the SSR server (`--graceful`: no error when it is not running) |
| `php artisan inertia:check-ssr` | Checks that the SSR server is running |

| Env variable | Default | What it does |
| --- | --- | --- |
| `INERTIA_SSR_URL` | `http://127.0.0.1:13714` | Where Laravel finds the SSR server |
| `INERTIA_SSR_RUNTIME` | `node` | The runtime `inertia:start-ssr` uses |
| `INERTIA_SSR_THROW_ON_ERROR` | `false` | `true` makes an SSR error fail the request instead of falling back to the browser, which helps in end-to-end tests |

:::note
When the SSR server is not running, pages still work: Laravel sends them without the HTML and the browser renders them. Only search engines and the first paint lose out. Check the page source to see whether a page was rendered on the server.
:::

## Turning SSR off for the whole app

If your app has no public pages, turn SSR off in `saucebase.json`:

```json title="saucebase.json"
{
    "framework": "vue",
    "ssr": false
}
```

Then `->withSSR()` does nothing, and `npm run build` skips the server bundle, so there is no SSR server to run.

## Writing components that render on the server

A server-rendered page runs your components twice: once on the server, where there is no browser, and once in the browser. The browser's first render must match the server's HTML, or the page breaks or flickers. Follow these rules in every page and component that SSR may render:

- **Use browser APIs only after mount.** `window`, `document`, `localStorage` and cookies do not exist on the server. Read them in `onMounted()` (Vue) or `useEffect()` (React), never while the component renders. In a helper shared with other code, check `typeof window !== 'undefined'` first.
- **Render from page props.** Props are the same on the server and in the browser. Values from the browser, such as the screen width or the saved theme, are not.
- **Teleport or portal to `<body>` only after mount.** The server leaves that content out, so the browser's first render would not match.
- **Keep a module's `setup()` free of browser work.** Each module's `setup()` runs on the server too. Put anything that needs the browser in its `afterMount()`. See [Building modules](./building-modules.md).

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue';

const isWide = ref(false); // The same value on the server and in the first browser render

onMounted(() => {
    isWide.value = window.innerWidth > 1024;
});
</script>

<template>
    <p>{{ isWide ? 'Wide screen' : 'Narrow screen' }}</p>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useEffect, useState } from 'react';

export function ScreenSize() {
    const [isWide, setIsWide] = useState(false); // The same value on the server and in the first browser render

    useEffect(() => {
        setIsWide(window.innerWidth > 1024);
    }, []);

    return <p>{isWide ? 'Wide screen' : 'Narrow screen'}</p>;
}
```

</TabItem>
</Tabs>

Some things already work on the server for you:

- `route()` works on the server too.
- Translations work on the server: `$t()` in Vue, `useT()` from `@saucebase/react/i18n` in React.
- Light and dark mode: the server reads the user's `appearance` cookie and sets the `dark` class on `<html>`, so CSS with `dark:` is right from the first paint. Reading the mode in code needs care: see [Reading the mode in code](./frontend.md#reading-the-mode-in-code).
- Page titles and meta tags from `<Head>`, such as the ones `SiteLayout` sets, are part of the server HTML. Without SSR, the page starts with the site name and description as its title and meta description.
