---
title: Auth
description: Login, registration, social login, passkeys, magic links, email verification, password reset, impersonation and user admin.
---

import { Screenshot } from '@site/src/components/Screenshot';

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Auth

## Introduction

The Auth module signs people in and manages who they are. Most other modules need it. You get:

- **Login and registration**, as a page or as a modal over the current page
- **Social login** with Google and GitHub, and any other [Laravel Socialite](https://laravel.com/docs/socialite) provider you add
- **Passkeys**: sign in with a fingerprint, face or screen lock
- **Magic links**: sign in from a link sent by email, with no password
- **Password reset** and **email verification**
- **Profile and Security** sections in the settings modal: name, email, avatar, password, connected accounts and passkeys
- **Login alerts**: an email each time someone signs in to the account
- **User admin** and **impersonation** in the admin panel

<Screenshot src="modules/auth/auth-login" alt="The sign-in page" />

For a quick look with screenshots, see the [Auth module](https://saucebase.dev/modules/saucebase/auth) on saucebase.dev.

## Installation

```bash
saucebase add auth   # or: php artisan saucebase:module-install auth
npm install && npm run build
```

[Installing a module](../core/modules.md) explains what this command does. Then make your own account an admin. Register in the app first, then run:

```bash
php artisan auth:make-admin you@example.com
```

Without an email, the command asks for one. The user must exist already. The command replaces the user's roles with `admin`.

:::note
Password reset, magic links, verification and login alerts send email. Set up mail in `.env` before you test them. In local development, a mail catcher such as Mailpit shows every message.
:::

### The user model

The install applies `patches/user.patch` to `app/Models/User.php`. If the patch does not apply, because you changed that file, make the change by hand:

```php title="app/Models/User.php"
use Laravel\Passkeys\Contracts\PasskeyUser;
use Laravel\Passkeys\PasskeyAuthenticatable;
use Modules\Auth\Traits\Sociable;

class User extends Authenticatable implements PasskeyUser
{
    use PasskeyAuthenticatable;
    use Sociable;
}
```

`Sociable` adds the user's social accounts (`$user->socialAccounts`). `PasskeyAuthenticatable` adds their passkeys.

### Choosing settings at install

Four settings can be set during the install with `--set`. For example, an invite-only app:

```bash
saucebase add auth --set=auth.registration_enabled=false
```

The keys are `auth.registration_enabled`, `auth.modal_enabled`, `auth.magic_link_enabled` and `auth.passkeys_enabled`. You can change all of them later in the admin panel.

### Demo data

```bash
php artisan modules:seed --module=auth --state=showcase
```

This adds an admin, `chef@saucebase.dev`, and a support account, `support@saucebase.dev`, that only sees user admin and impersonation. Both use the `DEMO_PASSWORD` from `.env`. If it is not set, the command makes one, saves it in `.env` and prints it.

## Configuration

### Admin settings

Most options live in the admin panel, under **Settings → Authentication**:

| Setting | Default | What it does |
| --- | --- | --- |
| Registration | on | Lets people create an account. When off, the register page returns 404 and a new social sign-up shows an error. Existing users can still sign in. |
| Modal | on | Opens sign-in and sign-up in a modal over the current page, from the header buttons. The `/auth/login` and `/auth/register` pages work either way. |
| Social providers | none | Which providers from `socialite_providers` (see below) show on the login and register pages. |
| Magic links | off | Shows a **Login with magic link** link on the login page. |
| Link expiry | 15 minutes | How long a magic link works. |
| Passkeys | on | Lets users add passkeys and sign in with them. |
| Login alerts | off | Emails the user each time someone signs in to their account. |

### Social login

Get keys from [Google](https://console.cloud.google.com/apis/credentials) or [GitHub](https://github.com/settings/developers) and add them to `.env`:

```env
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
```

In each provider's dashboard, register its redirect URL:

```text
https://your-app.com/auth/socialite/google/callback
https://your-app.com/auth/socialite/github/callback
```

To use another path, set `GOOGLE_CLIENT_REDIRECT_URI` or `GITHUB_CLIENT_REDIRECT_URI`. Then turn the provider on in **Settings → Authentication**. A provider shows on the login page only when it is listed in `socialite_providers` **and** turned on there, so set its keys before you turn it on.

### Passkeys

Passkeys are tied to the host in `APP_URL`, and they work only over HTTPS or on `localhost`.

- If you change the app's domain, every passkey stops working. Users must add new ones.
- If you serve the app on several subdomains, publish the package config with `php artisan vendor:publish --tag=passkeys-config`. Set `relying_party_id` to the parent domain and list every origin in `allowed_origins`.
- Passkeys use `APP_KEY` to build a user handle. Set `PASSKEYS_USER_HANDLE_SECRET` to the current key before you rotate `APP_KEY`.

### Requiring a verified email

Email verification is not enforced by default: new users can use the app before they click the link. To require it, implement Laravel's `MustVerifyEmail` contract on the user model. In `app/Models/User.php`, uncomment the `use Illuminate\Contracts\Auth\MustVerifyEmail;` import and the `// , MustVerifyEmail` line in the `implements` list.

Laravel then sends the verification email on registration, and routes with the `verified` middleware send unverified users to `/auth/verify-email`. Social sign-ups are not marked as verified, so they must verify too.

## Usage

### Pages and routes

| URL | Route name | What it is |
| --- | --- | --- |
| `/auth/login` | `login` | Sign in with password, passkey, social provider or magic link |
| `/auth/register` | `register` | Create an account |
| `/auth/forgot-password` | `password.request` | Ask for a reset link |
| `/auth/reset-password/{token}` | `password.reset` | Set a new password |
| `/auth/magic-link` | `magic-link.create` | Ask for a sign-in link |
| `/auth/verify-email` | `verification.notice` | "Check your inbox" page, with a resend button |
| `/auth/socialite/{provider}` | `auth.socialite.redirect` | Start a social sign-in, or connect a provider |
| `/auth/logout` (POST) | `logout` | Sign out |

After any sign-in, registration or verification, the user goes to the page they wanted, or to the app's home. [Routing](../core/routing.md) explains how to send new accounts somewhere else, such as onboarding.

### Login and registration

New users get the `user` role and a welcome email. Login allows 5 failed attempts per email and IP address, then locks out for a short time. Every sign-in method except registration fires `Modules\Auth\Events\ReturningUserAuthenticated`, which sends the login alert when it is turned on.

When the modal setting is on, the **Sign in** and **Get started** buttons in the site header open the modal. Any other link to `/auth/login` opens the full page. To open the modal from your own button, use `login` or `signup` from core's `useAuth()`. They fall back to the full page when the modal setting is off:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { useAuth } from '@saucebase/vue/composables/useAuth';

const { signup } = useAuth();
</script>

<template>
    <a :href="route('register')" @click="signup">Start free</a>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useAuth } from '@saucebase/react/hooks/useAuth';

export function StartFree() {
    const { signup } = useAuth();

    return <a href={route('register')} onClick={signup}>Start free</a>;
}
```

</TabItem>
</Tabs>

### Social login

A guest who signs in with a provider gets an account, or is signed in to the account linked to that provider. A signed-in user can connect more providers under **Settings → Security**.

- A social sign-up has no password. Users can set one later in **Settings → Security**, without a current password.
- A user cannot disconnect their only provider while they have no password, so they cannot lock themselves out.
- A social sign-in never links to an existing account whose email is not verified. That user signs in another way and connects the provider from Settings.

### Magic links

With magic links on, users enter their email and get a one-time link. The link works once and expires after the configured time. The page answers the same way for unknown emails, so nobody can learn which emails have accounts.

### Passkeys

Users add passkeys under **Settings → Security**, and sign in with the passkey button under the login form. Adding or removing a passkey, or changing the email, asks the user to confirm with their password or a passkey first. The user gets an email each time a passkey is added.

When you turn passkeys off, users can still remove the passkeys they have.

### Profile and security settings

The module adds two sections to the settings modal (see [Settings](../core/settings.md)):

- **Profile**: name, email and avatar (JPEG, PNG, GIF or WebP, up to 2 MB). Changing the email clears its verification.
- **Security**: password, connected social accounts and passkeys. Changing the password signs the user out on every other device.

`route('settings.profile')` opens the modal on the Profile section, so you can link to it from emails.

### Shared page data

Every page receives these props, which you can read with `usePage()`:

| Prop | Value |
| --- | --- |
| `auth.user` | The signed-in user, or `null` |
| `auth.socialite_providers` | The enabled providers, as `{name, label}` |
| `auth.last_social_provider` | The provider this browser last signed in with, or `null` |
| `auth.registration_enabled`, `auth.modal_enabled`, `auth.magic_link_enabled`, `auth.passkeys_enabled` | The admin settings |
| `impersonation` | Who you are impersonating, or `null` (see below) |

## Customizing

The module's code is yours. Its pages, forms and layout are in `modules/auth/resources/js/` (`pages/Login`, `components/LoginForm`, `layouts/AuthCardLayout`, and so on); edit them like any other page in your app. An installed module keeps only your stack's files, so these paths have no `vue/` or `react/` folder.

### Adding a social provider

Any Socialite driver works, including the community ones at [Socialite Providers](https://socialiteproviders.com). For example, to add GitLab:

1. Install the driver if it needs one, and add its keys to `.env`.
2. In `modules/auth/config/services.php`, add its credentials next to `google` and `github`, and add it to `socialite_providers`:

   ```php title="modules/auth/config/services.php"
   'gitlab' => [
       'client_id' => env('GITLAB_CLIENT_ID'),
       'client_secret' => env('GITLAB_CLIENT_SECRET'),
       'redirect' => env('GITLAB_CLIENT_REDIRECT_URI', '/auth/socialite/gitlab/callback'),
   ],

   'socialite_providers' => [
       ['name' => 'google', 'label' => 'Google'],
       ['name' => 'github', 'label' => 'GitHub'],
       ['name' => 'gitlab', 'label' => 'GitLab'],
   ],
   ```

3. Add its icon to `modules/auth/resources/js/components/providerIcons.ts`, keyed by the provider's name (for example `gitlab`).
4. Turn it on in **Settings → Authentication**.

### Reacting to sign-ins

Listen to Laravel's `Registered` and `Login` events, or to `Modules\Auth\Events\ReturningUserAuthenticated` for sign-ins by existing users. The emails are notifications in `modules/auth/src/Notifications/` (`WelcomeNotification`, `LoginNotification`, `MagicLinkNotification`, `PasskeyAddedNotification`, `PasswordChangedNotification`).

## Admin panel

### Users

<Screenshot src="modules/auth/admin-users" alt="Users in the admin panel" />

The **Users** page lists, creates, views and edits users, with their role and last login. It needs the `access admin panel` permission (to open the panel) and `manage users`; impersonation also needs `impersonate users`. The install creates the last two and gives them to nobody, and the `admin` role passes every check. See [Authorization](../core/authorization.md) to grant them to a role.

Staff who are not admins manage customers only. An account that can open the admin panel, through a role or a permission of its own, is staff: only an admin can edit, delete or impersonate it. Staff can still edit their own account.

These rules keep at least one admin:

- Only admins see the role field, and an admin cannot change their own roles.
- Nobody can delete their own account from the admin panel.

### Impersonation

Impersonation lets you use the app as another user, without their password. It is useful for support and for testing permissions.

Start it from the **Impersonate** action on the Users table, or from the header of a user's view or edit page.

![Users table with the impersonate action](</screenshot/impersonation/user-list-impersonation-button.jpeg>)

While you impersonate, a badge with the user's avatar shows in the bottom-right corner of every page. Click it to see who you are, stop impersonating, or switch to one of the last 3 users you impersonated.

![Expanded impersonation card with the stop button and recent users](</screenshot/impersonation/impersonation-alert-open.jpeg>)

- **Stop Impersonation** takes you back to your own account.
- While you impersonate, you cannot add a passkey or connect a social login to the user's account.
- The recent list lives in the session, so it clears when you sign out.

In your own frontend code, the shared `impersonation` prop holds `user`, `route` (the URL that stops impersonation), `label` and `recent`.

## Testing

```bash
php artisan test --testsuite=Modules --filter='^Modules\\Auth\\Tests'
npx playwright test --project="@auth*"
```

The passkey browser tests use Chromium's virtual authenticator, so they run in Chromium only. See [Testing](../development/testing.md).
