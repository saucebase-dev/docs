---
title: Cookie Consent
description: A cookie banner with categories, one consent check for your scripts on the server and in the browser, and Google Consent Mode.
---

# Cookie Consent

## Introduction

The Cookie Consent module asks visitors before your app uses optional cookies. Use it when your app runs analytics or marketing scripts, or when you want to tell visitors which cookies you use.

What you get:

- **A banner** with Accept all, Reject all and Preferences, in a corner or in a bar along the bottom
- **A simple notice** with one button, for an app with only necessary cookies
- **Blocked scripts**: a script you mark runs only after its category is accepted
- **Categories** you set in config: necessary, analytics and marketing to start with
- **An admin page** to turn it on or off, and for the categories in use, the banner's position and how long an answer lasts
- **A "Cookie settings" link** in the public footer, so visitors can change their mind
- **One check** on the server and in the browser for any script that needs permission
- **Google Consent Mode**, for Google Analytics, Tag Manager and Ads
- **Vue and React**

:::warning
The module doesn't find trackers by itself. Mark every script that needs permission, as shown in [Blocking a script until consent](#blocking-a-script-until-consent), or start it from your code. A tracker you don't mark runs before the visitor answers.
:::

For a quick look with screenshots, see the [Cookie Consent module](https://saucebase.dev/modules/saucebase/cookie-consent) on saucebase.dev.

## Installation

```bash
saucebase add cookie-consent   # or: php artisan saucebase:module-install cookie-consent
npm install && npm run build
```

The footer link needs a footer that renders the `site::footer.links` slot, as new apps have. In an older app, or anywhere else, add the link yourself:

```html
<a href="#cookie-settings">Cookie settings</a>
```

A plain anchor with exactly that address opens the settings on any page of the app, signed in or not. Don't use Inertia's `Link` for it.

## Configuration

### In the admin panel

Open **Settings > Cookie consent**. You need the `manage settings` permission, which the `admin` role has.

| Setting | Default | What it does |
| --- | --- | --- |
| Show the cookie banner | On | Turns the whole feature on or off. See [Turning it off](#turning-it-off) |
| Ask visitors about | analytics, marketing | The optional categories in use. A category you leave out is off for everyone |
| Banner position | Bottom left | A corner, or a bar along the bottom |
| Always dark | Off | A dark banner on a light page, so it stands out. On a dark page it is dark either way |
| Days before asking again | 180 | How long a new answer lasts, up to 400 days |

Leave out the categories your app doesn't use. With none left, the banner becomes a notice with one Accept button, and the footer link goes away because there is nothing to choose.

Try the position on your signed-in pages too. Bottom-right covers AI Chat's Send button until the visitor answers, and the bar covers the user menu.

When your cookie policy changes, click **Ask everyone again**. Every visitor sees the banner again, and nothing optional is allowed until they answer.

In code, read the same values from `Modules\CookieConsent\Settings\CookieConsentSettings`.

### Turning it off

While **Show the cookie banner** is off:

- Nobody is asked, and the footer link is hidden.
- Only necessary cookies are allowed, so marked scripts stay blocked. This includes visitors who agreed before, because they can't change their mind while the link is hidden.
- Answers already given are kept, and count again when you turn it back on.

### In config

The categories and the Google signals are in `modules/cookie-consent/config/config.php`, because your code depends on their names:

| Key | Description |
| --- | --- |
| `categories` | What visitors can agree to |
| `google` | Which category allows each Google signal |

Each category has a `label`, a `description` and, when visitors can't turn it off, `'required' => true`. A category you add, or turn on in the admin panel, asks every visitor again by itself.

To translate a category, add its label and description to `lang/<locale>.json`. `translatable:export` doesn't find them, because they live in config.

## Usage

### Blocking a script until consent

Services such as the Meta Pixel or Hotjar give you a script to paste in your page. Paste it in `resources/views/app.blade.php` and add two attributes, `type="text/plain"` and `data-cookie-category`:

```html title="resources/views/app.blade.php"
<script type="text/plain" data-cookie-category="marketing" src="https://example.com/pixel.js"></script>

<script type="text/plain" data-cookie-category="marketing">
    // The code the service gave you
</script>
```

The browser doesn't download or run a script marked this way. It runs once the visitor accepts the category, and on every page load after that.

- Marked scripts run in page order. One with a `src` finishes loading before the next one runs, unless it is `async`.
- If the script already has a `type`, replace it. A script with `type="module"` can't be marked, because it would run as a classic script: start it [from your code](#in-your-own-code) instead.
- For a script that serves more than one category, separate them with a space: `data-cookie-category="analytics marketing"`. Any of them allows it.
- A category that doesn't exist, or is turned off in the admin panel, never runs.
- Remove any `<noscript>` image that came with the script. It can't be blocked, so it would track visitors without JavaScript.

When a visitor takes a category back, the page reloads, because a script that already ran can't be stopped. The same happens in their other open tabs, and when you click **Ask everyone again**, so visitors who accepted can lose what they typed in a form. Cookies the script already set stay in the browser until they expire or your code deletes them.

### On the server

```php
use Modules\CookieConsent\Consent;

if (app(Consent::class)->has('analytics')) {
    // ...
}
```

It reads the current request's cookie, so check before you dispatch a job: a queue worker has no visitor.

### In a component

Every Inertia page carries the `cookieConsent` prop, and it updates when the visitor changes their answer. Use it for what a page shows:

```ts
page.props.cookieConsent?.granted.analytics === true;
```

| Field | Description |
| --- | --- |
| `answered` | Whether the visitor answered the current version, even with "Reject all" |
| `granted` | Every category in use and whether it is allowed. A category that is turned off isn't in it |
| `categories` | The categories as the settings show them |

### In your own code

`hasConsent()` reads the answer from the visitor's cookie, and the `cookie-consent:change` event on `window` says when to look again. Start in `afterMount()`, which runs only in the browser:

```ts
import { hasConsent } from '@modules/cookie-consent/resources/js/lib/consent';

export function afterMount() {
    const update = () => (hasConsent('analytics') ? start() : stop());

    window.addEventListener('cookie-consent:change', update);
    update();
}
```

`stop()` must also remove the cookies the tracker set: the module doesn't know their names.

Use this, not the prop, to start and stop a tracker. After the Back button, a page can carry an old answer for a moment before the module corrects it.

In a module that should also build without this one, load the file with a glob, which is empty when the module isn't installed. Write the type yourself, because importing it would fail without the module:

```ts
const [consent] = Object.values(
    import.meta.glob<{ hasConsent(category: string): boolean }>(
        '/modules/cookie-consent/resources/js/lib/consent.ts',
        { eager: true },
    ),
);
```

The event's `detail` holds the granted categories, for a script that can't import `hasConsent()`.

### Google Consent Mode

Google's tags also want to know the answer. Include this view in the `<head>` of `resources/views/app.blade.php`, above the tag, and mark the tag as blocked:

```blade title="resources/views/app.blade.php"
@include('cookie-consent::google')
<script type="text/plain" data-cookie-category="analytics marketing" async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"></script>
<script type="text/plain" data-cookie-category="analytics marketing">
    gtag('js', new Date());
    gtag('config', 'G-XXXXXXX');
</script>
```

Nothing loads from Google until the visitor accepts analytics or marketing. Then the tag starts, and it already knows which of the two they accepted. The view defines `gtag()`, so remove that line from Google's snippet.

The `google` config key maps Google's signals: analytics allows `analytics_storage`; marketing allows `ad_storage`, `ad_user_data` and `ad_personalization`.

Google calls this [basic consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode). In its advanced mode, the tag loads before the answer and sends measurements without cookies. To use that, leave the two attributes out. Check with your lawyer first, because Google then receives data from visitors who haven't agreed.

### Keeping a record of answers

The answer lives only in the visitor's browser, in the `cookie_consent` cookie. To keep proof of consent, listen to `Modules\CookieConsent\Events\ConsentUpdated`. Its `choices` hold the optional categories, accepted or not.

## GDPR and LGPD

The module helps you follow the cookie rules in Europe (GDPR and ePrivacy) and Brazil (LGPD), but installing it doesn't make your app compliant.

| The module does | You do |
| --- | --- |
| Keeps optional categories off until the visitor accepts | Mark every script that needs permission |
| Makes refusing as easy as accepting | List your cookies in your privacy policy: what each one is for, and how long it lasts |
| Lets visitors change their answer at any time | Delete the cookies a tracker set, when its category is taken back |
| Asks again when your policy changes | [Keep a record of answers](#keeping-a-record-of-answers), if you need proof |

Rules differ by country, so ask a lawyer about yours.

## Testing

The banner stays until the visitor answers, in your browser tests too. A test that clicks something under it has to answer first:

```ts
await page.getByTestId('cookie-reject').click();
```
