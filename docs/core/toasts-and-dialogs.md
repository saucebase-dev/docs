---
title: Toasts and dialogs
description: Show a toast from a PHP controller or from the frontend, and ask the user to confirm an action with a dialog.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Toasts and dialogs

## Introduction

A toast is a short message in the corner of the screen, such as "Profile updated". A confirmation dialog asks the user a yes-or-no question before an action, such as "Log out?". Saucebase sets up both for you: the toast area and one shared dialog are already on every page, so you only call them.

Toasts use [Sonner](https://sonner.emilkowal.ski) (`vue-sonner` for Vue, `sonner` for React). The dialog uses the shadcn `AlertDialog` component.

## Showing a toast from PHP

Call `Saucebase\Core\Toast` in a controller, then return a redirect or a page as usual. The toast shows on the next page the user sees:

```php title="modules/auth/src/Http/Controllers/ProfileController.php"
use Saucebase\Core\Toast;

public function updateInfo(UpdateProfileInfoRequest $request): RedirectResponse
{
    // ... save the changes

    Toast::success(__('Profile updated successfully!'));

    return back();
}
```

There is one method for each style:

```php
Toast::default('Welcome back, Ana');
Toast::success('Post published');
Toast::error('The payment failed');
Toast::info('You are now impersonating Ana');
Toast::warning('Your trial ends tomorrow');
Toast::loading('Importing your data...');
```

:::warning
A `loading` toast does not close by itself, even with a `duration`, and PHP cannot close it later. The user has to swipe it away. Use it from the frontend, where you can replace it when the work is done.
:::

It works for every kind of request. For an Inertia visit, such as a form post, the toast travels with the response as Inertia flash data. For a full page redirect, such as the return from a social login, it is kept in the session and shared with the next page as the `toast` prop.

:::note
The React starter UI shows only the toasts of full page loads (the `toast` prop). It does not listen to Inertia flash data yet, so a toast sent during an Inertia visit does not show. The Vue starter UI shows both.
:::

### Description, duration and position

Every method takes the same named arguments after the message:

```php
Toast::info(
    message: __('You are now impersonating: :name', ['name' => $user->name]),
    description: $user->email,
    duration: 8000,
    position: Toast::POSITION_BOTTOM_CENTER,
);
```

| Argument | Type | Default | What it does |
| --- | --- | --- | --- |
| `message` | `string` | | The main text |
| `description` | `?string` | `null` | A second, smaller line |
| `action` | `?array` | `null` | A button in the toast (see below) |
| `duration` | `?int` | 4 seconds (Sonner's default) | How long the toast stays, in milliseconds |
| `position` | `?string` | `bottom-right` | `top-left`, `top-center`, `top-right`, `bottom-left`, `bottom-center` or `bottom-right` |

Use the constants on `Toast` for positions (`Toast::POSITION_TOP_RIGHT`, ...) and types (`Toast::TYPE_SUCCESS`, ...). An unknown type shows the `default` style, and an unknown position shows `bottom-right`, instead of failing the request.

To pick the style at runtime, use `Toast::show()`. Its second argument is the type, and it defaults to `success`:

```php
Toast::show($message, $failed ? Toast::TYPE_ERROR : Toast::TYPE_SUCCESS);
```

### Adding a button

Pass an `action` to put a button in the toast. `onClick` is a route name, a URL or an external URL, depending on `type`:

```php
Toast::success(
    message: __('Your plan was upgraded'),
    action: ['label' => __('View invoices'), 'type' => 'route', 'onClick' => 'settings.billing'],
);
```

| `type` | `onClick` holds | What the button does |
| --- | --- | --- |
| `route` (default) | A route name without parameters | Visits `route(onClick)` with Inertia |
| `url` | A path in your app | Visits the path with Inertia. Use it for a route with parameters: `'onClick' => route('roadmap.show', $item)` |
| `external_url` | A full URL | Loads the URL in the browser |

:::note
The Vue starter UI shows the action button. The React starter UI shows the toast without it.
:::

## Showing a toast from the frontend

For something that happens only in the browser, such as a failed request or a copied link, call Sonner's `toast` directly. The toast area is already on the page:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts
import { trans } from 'laravel-vue-i18n';
import { toast } from 'vue-sonner';

form.post(route('roadmap.comments.store', item.slug), {
    onError: () => toast.error(trans('Your comment was not posted.')),
});
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useT } from '@saucebase/react/i18n';
import { toast } from 'sonner';

const t = useT();

form.post(route('roadmap.comments.store', item.slug), {
    onError: () => toast.error(t('Your comment was not posted.')),
});
```

</TabItem>
</Tabs>

`toast()`, `toast.success()`, `toast.error()`, `toast.info()`, `toast.warning()` and `toast.loading()` all take a message and an options object (`description`, `duration`, `position`, `action`). See the Sonner docs for every option.

:::tip
Core's `useHttp` (`@saucebase/vue/composables/useHttp` or `@saucebase/react/hooks/useHttp`) wraps Inertia's `useHttp`. When a request fails with a server error, an expired session or no connection, it shows an error toast for you.
:::

## Asking for confirmation

`useDialog().confirm()` opens the shared dialog and returns a promise. In Vue, `useDialog()` works anywhere. In React it is a hook, so use it in components and the plain `confirm` export elsewhere. It resolves to `true` when the user confirms and `false` when they cancel. You do not render a dialog yourself.

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts
import { useDialog } from '@saucebase/vue/composables/useDialog';
import { router } from '@inertiajs/vue3';

const { confirm } = useDialog();

async function cancelSubscription() {
    if (await confirm({ title: 'Cancel your subscription?' })) {
        router.post(route('billing.subscription.cancel'));
    }
}
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useDialog } from '@saucebase/react/hooks/useDialog';
import { router } from '@inertiajs/react';

export function CancelButton() {
    const { confirm } = useDialog();

    async function cancelSubscription() {
        if (await confirm({ title: 'Cancel your subscription?' })) {
            router.post(route('billing.subscription.cancel'));
        }
    }

    return <button onClick={cancelSubscription}>Cancel subscription</button>;
}
```

</TabItem>
</Tabs>

Clicking outside the dialog or pressing Escape does not close it, so the user has to choose.

### A destructive action

For an action with real consequences, such as deleting something or logging out, set `variant: 'destructive'` to make the confirm button red, and add an icon. This is how the Auth module confirms logging out, from a navigation action:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```ts title="modules/auth/resources/js/app.ts"
import { router } from '@inertiajs/vue3';
import { LogOut } from '@lucide/vue';
import { useDialog } from '@saucebase/vue/composables/useDialog';
import { registerAction } from '@saucebase/vue/lib/navigation';
import { trans } from 'laravel-vue-i18n';

registerAction('logout', async (event: MouseEvent) => {
    event.preventDefault();

    const { confirm } = useDialog();
    if (
        await confirm({
            title: trans('Log out'),
            description: trans('Are you sure you want to log out? You will need to sign in again.'),
            confirmLabel: trans('Log out'),
            cancelLabel: trans('Cancel'),
            variant: 'destructive',
            icon: LogOut,
            align: 'left',
        })
    ) {
        router.post(route('logout'));
    }
});
```

</TabItem>
<TabItem value="react" label="React">

Outside a component, import the plain `confirm` function instead of the hook:

```tsx title="modules/auth/resources/js/app.tsx"
import { router } from '@inertiajs/react';
import { confirm } from '@saucebase/react/hooks/useDialog';
import { trans } from '@saucebase/react/i18n';
import { registerAction } from '@saucebase/react/lib/navigation';
import { LogOut } from 'lucide-react';

registerAction('logout', async (event: MouseEvent) => {
    event.preventDefault();

    const confirmed = await confirm({
        title: trans('Log out'),
        description: trans('Are you sure you want to log out? You will need to sign in again.'),
        confirmLabel: trans('Log out'),
        cancelLabel: trans('Cancel'),
        variant: 'destructive',
        icon: LogOut,
        align: 'left',
    });

    if (confirmed) {
        router.post(route('logout'));
    }
});
```

</TabItem>
</Tabs>

### Options

| Option | Type | Default | What it does |
| --- | --- | --- | --- |
| `title` | `string` | | The question. Required. |
| `description` | `string` | | A line of text under the title |
| `confirmLabel` | `string` | `Confirm` | The confirm button's text |
| `cancelLabel` | `string` | `Cancel` | The cancel button's text |
| `variant` | `'default'` or `'destructive'` | `'default'` | `destructive` makes the confirm button red |
| `icon` | component | | An icon shown in a colored square, such as one from Lucide |
| `align` | `'center'` or `'left'` | `'center'` | With an `icon`: `center` puts it above the title, `left` beside the text |

Use the shared dialog for every yes-or-no question, so they all look and behave the same. Build your own dialog with `@/components/ui/dialog` only when it holds a form or other content.

## Testing

The shared dialog has test IDs for end-to-end tests:

| Element | `data-testid` |
| --- | --- |
| The dialog | `confirm-dialog` |
| The confirm button | `confirm-dialog-confirm` |
| The cancel button | `confirm-dialog-cancel` |

```ts
await page.getByTestId('confirm-dialog-confirm').click();
await expect(page.getByTestId('confirm-dialog')).not.toBeVisible();
```

In a PHP feature test, assert the toast an Inertia request flashed with Inertia's `assertInertiaFlash`:

```php
$this->actingAs($user)
    ->withHeader('X-Inertia', 'true')
    ->patch(route('settings.profile.update-info'), ['name' => 'Ana', 'email' => $user->email])
    ->assertInertiaFlash('toast.message', 'Profile updated successfully!');
```

For a request without the `X-Inertia` header, the toast is in the session: `->assertSessionHas('toast.message', 'Profile updated successfully!')`.
