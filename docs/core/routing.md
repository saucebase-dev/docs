---
title: Routing
description: Module routes, the routes core adds, where a signed-in user lands, the sitemap, and the capabilities catalog.
---

# Routing

## Introduction

Saucebase routes are normal Laravel routes. Your app keeps its own in `routes/web.php`, and each module keeps its own in `modules/<name>/routes/web.php`. Pages are rendered with [Inertia](https://inertiajs.com), and the frontend can build the URL of any named route with `route('blog.index')` (see [Frontend](frontend.md)).

Core adds a few routes of its own, decides where a signed-in user lands, and builds `/sitemap.xml` from what your app and modules add to it.

## Module routes

Every `routes/*.php` file in an installed module is loaded: `web.php` for routes, and also `navigation.php` ([Navigation](navigation.md)), `breadcrumbs.php` ([Breadcrumbs](breadcrumbs.md)) and `capabilities.php` (below). Wrap the routes in `web.php` in the `web` middleware group yourself, because module route files are not loaded inside it:

```php title="modules/blog/routes/web.php"
use Illuminate\Support\Facades\Route;
use Modules\Blog\Http\Controllers\BlogController;

Route::middleware('web')->group(function (): void {
    Route::get('/blog', [BlogController::class, 'index'])->name('blog.index');
    Route::get('/blog/{slug}', [BlogController::class, 'show'])->name('blog.show');
});
```

Prefix route names with the module name (`blog.index`), so two modules never clash. For routes only signed-in users may use, nest a group with `auth`, as the billing module does:

```php title="modules/billing/routes/web.php"
Route::middleware('web')->group(function (): void {
    Route::get('/pricing', BillingPlansController::class)->name('billing.plans');

    Route::middleware('auth')->group(function (): void {
        Route::get('/billing/portal', BillingPortalController::class)->name('billing.portal');
    });
});
```

Add `verified` too when the user must have confirmed their email address first.

A controller renders a module's page with the `Module::Page` name. `Inertia::render('Blog::Index')` renders the `Index` page of the blog module (see [Frontend](frontend.md)).

## Routes core adds

| Method | URI               | Name      | What it does                                                                 |
| ------ | ----------------- | --------- | ---------------------------------------------------------------------------- |
| GET    | `/home`           | `home`    | Sends a signed-in, verified user to their home page (see below).             |
| GET    | `/settings`       | `settings`| Renders the settings modal for a signed-in, verified user. Links open it with `#settings` or `#settings/<section>` (see [Settings](settings.md#the-user-settings-modal)). |
| POST   | `/locale/{locale}`| `locale`  | Switches the visitor's language (see [Translations](translations.md)).       |
| GET    | `/sitemap.xml`    | `sitemap` | The sitemap, when turned on in the SEO settings.                             |
| GET    | `/robots.txt`     | `robots`  | The robots rules, when turned on in the SEO settings.                        |

Your app's routes load after core's, so a route in your app with the same URI wins.

## Where a signed-in user lands

After sign-in, sign-up or email verification, Saucebase sends the user to their home page. By default that is the `dashboard` route. Your app can choose another place with `Home::using()`. Add it to the `boot()` method of a service provider, next to what is already there:

```php title="app/Providers/AppServiceProvider.php"
use Illuminate\Http\Request;
use Saucebase\Core\Facades\Home;
use Saucebase\Core\Sitemap\SitemapRegistry;

public function boot(SitemapRegistry $sitemap): void
{
    // ...

    Home::using(function (Request $request, string $reason): ?string {
        if ($reason === Home::REGISTERED) {
            return route('onboarding');
        }

        return route('dashboard');
    });
}
```

The `$reason` says why the user is sent home, so a new account can go somewhere a returning one does not:

| Constant           | When                                  |
| ------------------ | ------------------------------------- |
| `Home::VISIT`      | A plain visit to `/home` (the default) |
| `Home::LOGIN`      | After signing in                      |
| `Home::REGISTERED` | After creating an account             |
| `Home::VERIFIED`   | After verifying the email address     |

Return `null` to send the user to the site's front page (the `index` route). This suits an app with no dashboard.

Home is the fallback. When the user was sent to sign in from a page that needed it, they go back to that page instead, as in any Laravel app (`redirect()->intended()`). So `Home::REGISTERED` does not promise onboarding: a page that must run first should check for itself, for example with a middleware.

### Sending users home from a module

A module never links to `route('dashboard')`, because the app may not use it as the home page. Use the app's choice instead:

```php
use Saucebase\Core\Facades\Home;

// Redirect after an action, with a reason
return redirect()->intended(Home::url($request, Home::LOGIN));

// Link in an email or a page
$url = route('home');
```

`route('home')` asks again each time it is visited, and keeps the query string, so `/home?checkout=success` arrives with `?checkout=success`.

## Adding pages to the sitemap

Core serves `/sitemap.xml` with [spatie/laravel-sitemap](https://github.com/spatie/laravel-sitemap). Your app and each module add their URLs from a service provider's `boot()` method. A blog adds its index and every published post:

```php title="modules/blog/src/Providers/BlogServiceProvider.php"
use Modules\Blog\Models\Post;
use Saucebase\Core\Sitemap\SitemapRegistry;
use Spatie\Sitemap\Sitemap;

public function boot(): void
{
    parent::boot();

    $this->app->make(SitemapRegistry::class)->add(fn (Sitemap $sitemap) => $sitemap
        ->add(route('blog.index'))
        ->add(Post::published()->get()));
}
```

The callback runs only when someone requests `/sitemap.xml`, so its queries cost nothing on other pages. You can add URLs as strings, as `Spatie\Sitemap\Tags\Url` objects, or as models that implement `Spatie\Sitemap\Contracts\Sitemapable`.

Your app adds its own pages the same way. The default `AppServiceProvider` adds the front page, privacy and terms:

```php title="app/Providers/AppServiceProvider.php"
use Saucebase\Core\Sitemap\SitemapRegistry;
use Spatie\Sitemap\Sitemap;

public function boot(SitemapRegistry $sitemap): void
{
    $sitemap->add(fn (Sitemap $sitemap) => $sitemap
        ->add(route('index'))
        ->add(route('privacy'))
        ->add(route('terms')));
}
```

Admins can turn the sitemap off in **Settings → SEO**. Then `/sitemap.xml` returns 404, and `/robots.txt` no longer points to it.

## Capabilities

Some modules let another module say what it offers. Core keeps one list for this, grouped by who reads it. It is on this page because, like routes, each entry lives in a file in `routes/`. Today the billing module reads the `billing` group: each entry becomes an entitlement a product can include, such as a monthly limit.

Add entries in a `routes/capabilities.php` file in your app or module. Only installed modules' files are loaded, so an uninstalled module offers nothing. The AI chat module offers two monthly limits:

```php title="modules/ai-chat/routes/capabilities.php"
use Saucebase\Core\Facades\Capabilities;

Capabilities::add('billing', [
    'ai_chat_messages' => [
        'label' => 'AI chat messages per month',
        'description' => 'How many messages a user can send the assistant each month.',
        'type' => 'limit',
    ],
    'ai_chat_images' => [
        'label' => 'AI images per month',
        'description' => 'How many images the assistant can generate for a user each month.',
        'type' => 'limit',
    ],
]);
```

Each entry has a key, a `label` and a `description` (both translated when read). Other keys, such as `type`, pass through to the reader. A key may appear only once per group. To build the list from data, pass a closure: `Capabilities::add('billing', fn (): array => [...])`. It runs only when the group is read. See [Billing](../modules/billing.md) for how products use these entries.
