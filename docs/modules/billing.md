---
title: Billing
description: Stripe checkout, subscriptions, trials, plan limits, promotions, invoices and a revenue dashboard for your Saucebase app.
---

import { Screenshot } from '@site/src/components/Screenshot';

# Billing

## Introduction

The Billing module sells your product with Stripe. You define plans, and the module handles the pricing page, checkout, subscriptions and the limits each plan grants. It needs the [Auth module](./auth.md). You get:

- **A pricing page** at `/pricing`, built from your plans
- **Stripe Checkout**, straight to Stripe or through your own checkout page first
- **Plan kinds**: free, subscription, lifetime and one-off
- **Entitlements**: each plan turns features on and sets limits that your code checks
- **Subscriptions** that cancel at the end of the period and can be resumed
- **Free trials**, one per customer, with or without a card up front
- **A grace period** after a failed payment, with emails at each step
- **Promotions**: a launch or seasonal price on the pricing page, applied at checkout
- **A Billing section** in the user's settings: current plan, invoices, saved card and the Stripe customer portal
- **Catalog sync** with Stripe, both ways
- **Webhooks** that are safe to retry and handle events out of order
- **Emails** for every subscription and payment change
- **An admin area** for products, promotions, subscriptions and customers, with a revenue dashboard

<Screenshot src="modules/billing/pricing" alt="The pricing page" />

For a quick look with screenshots, see the [Billing module](https://saucebase.dev/modules/saucebase/billing) on saucebase.dev.

## Installation

```bash
saucebase add billing   # or: php artisan saucebase:module-install billing
npm install && npm run build
```

[Installing a module](../core/modules.md) explains what this command does. Next, add your Stripe keys and webhook (see [Configuration](#configuration)), then [set up your plans](#setting-up-your-plans).

### The user model

The install applies `patches/user.patch`, which makes each user a *billing owner*: someone who can buy and hold plans. If the patch does not apply, because you changed `app/Models/User.php`, make the change by hand:

```php title="app/Models/User.php"
use Modules\Billing\Contracts\BillingOwner;
use Modules\Billing\Traits\Billable;

class User extends Authenticatable implements BillingOwner
{
    use Billable;
}
```

Without it, checkout and every plan check fail.

### Demo data

```bash
php artisan modules:seed --module=billing --state=showcase
```

This adds five sample plans, a launch promotion, 48 customers with a year of payments for the dashboard, and a staff account, `billing@saucebase.dev` (password: `DEMO_PASSWORD` from `.env`), that only sees billing in the admin panel. With Stripe keys set, the plans are also created in Stripe, so you can buy them in test mode.

## Configuration

### Stripe keys

Add your [Stripe API keys](https://dashboard.stripe.com/apikeys) to `.env`. Use the test keys while you develop.

```env
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Webhooks

In Stripe, under **Developers → Webhooks**, add this endpoint:

```text
https://your-app.com/billing/webhooks/stripe
```

Select these events, the exact set the module handles:

```text
checkout.session.completed
checkout.session.async_payment_succeeded
customer.subscription.updated
customer.subscription.deleted
customer.subscription.trial_will_end
invoice.paid
invoice.payment_succeeded
invoice.payment_failed
charge.refunded
payment_method.attached
payment_method.detached
customer.updated
```

Copy the endpoint's signing secret into `STRIPE_WEBHOOK_SECRET`.

:::note
A `503` in Stripe's webhook log is normal. It means an event arrived before the one it depends on, such as an invoice before its checkout. Stripe sends it again, and the retry works.
:::

### Webhooks in local development

Stripe cannot reach your local app, so forward events with the [Stripe CLI](https://docs.stripe.com/stripe-cli):

```bash
stripe listen --all-snapshot --forward-to https://your-app.test/billing/webhooks/stripe --skip-verify
```

The CLI prints a signing secret (`whsec_...`). Put it in `STRIPE_WEBHOOK_SECRET` while you develop. `--skip-verify` accepts a local HTTPS certificate. Without the listener, a test purchase never becomes a subscription.

### Admin settings

Everything a store owner decides is in the admin panel, under **Settings → Billing**:

| Setting | Default | What it does |
| --- | --- | --- |
| Provider | Stripe | The payment provider. The list shows whether its keys are set in `.env`. |
| Currency | EUR | The reporting currency, and the default for new prices. Existing prices keep their own. |
| Go straight to the payment provider | on | When off, buyers see the module's own checkout page first, with an email and promotion code field. |
| After a purchase, open | Billing | The settings section a buyer lands on after paying. |
| Mark abandoned after | 60 minutes | When a started checkout counts as abandoned on the dashboard. |
| Expire after | 1440 minutes | When a started checkout can no longer be completed. Stripe's own session lasts 24 hours. |
| Grace period | 3 days | How long a subscription that failed to pay keeps access. `0` suspends it at once. |
| Require payment details to start a trial | on | When off, a trial starts without a card. Stripe cancels the subscription at the end of the trial if no card was added. |

You can set the "After a purchase" section at install time with the slug of a settings section, for example `--set=billing.after_checkout_section=billing`.

### Scheduled commands and queue

The module schedules three commands. Make sure Laravel's scheduler runs on your server.

| Command | Default schedule | What it does |
| --- | --- | --- |
| `billing:expire-checkout-sessions` | every 30 minutes | Marks old checkouts as abandoned or expired |
| `billing:end-grace-periods` | every hour | Suspends subscriptions whose grace period has ended |
| `billing:sync-catalog` | daily at 02:00 | Pulls products, prices and promotion counts from Stripe |

To change a time, edit `schedule` in `modules/billing/config/config.php`. Remove an entry to stop it; you can still run the command by hand.

Billing emails are queued, so run a queue worker.

## Usage

### Setting up your plans

Each plan is a product in Stripe. Create your products and prices in Stripe, then import them:

```bash
php artisan billing:sync-catalog
```

You can also press **Sync from Stripe** in the admin panel, under **Billing → Products**. New plans arrive **hidden**. Open each one, write its description and feature list, set its kind and entitlements, then turn on **Visible**.

Stripe owns the name, amount, currency, interval and active state: they are read-only in the admin panel, and the next sync updates them. Your app owns the description, features, slug, kind, entitlements, visibility, highlight and order: the sync never changes them. Archiving a product or price in Stripe turns it off here. Nothing is deleted, because subscriptions and payments point at it.

**Drafted your plans in the admin panel first?** Push them to Stripe once:

```bash
php artisan billing:push-catalog
```

Or press **Push new to Stripe**, or **Push to Stripe** on one product. It only *creates* what Stripe does not have yet. From then on, Stripe owns those fields. A price must exist in Stripe before anyone can buy it; until then its card says *Not available*.

### Plan kinds

Every plan has a kind:

| Kind | Sold with | What the buyer gets |
| --- | --- | --- |
| Free | nothing (a $0 price only for display) | Its entitlements, for every user. You can have one Free plan. |
| Subscription | monthly, yearly or other recurring prices | Its entitlements while the subscription is active, or in its grace period |
| Lifetime | a one-time price | Its entitlements forever, unless the payment is fully refunded. It can *replace* a subscription plan. |
| One-off | a one-time price | Nothing by itself: a service, or something another module reads from the payment |

The kind, slug and replaced plan are locked once someone has bought the plan.

### Checkout

When a buyer clicks a plan on the pricing page, they go to Stripe Checkout, where Stripe collects the payment details. When the price has a promotion, Stripe applies it; otherwise Stripe shows a field for a promotion code. A guest is sent to register first, then comes back to the same checkout.

After paying, the buyer lands on the Billing section of their settings, with a confirmation. A customer can have one subscription at a time: to switch, they change plans in Stripe's portal.

### Free trials

Set **Free trial** (in days) on a subscription plan to offer a trial. Each customer gets one trial, ever. A trial can have its own entitlements, such as fewer API requests or one feature off. Leave them empty to give the trial the full plan.

### The Billing settings section

Signed-in users manage billing in the settings modal, under **Billing**. They see their plan, its status, renewal or end date, their saved card, invoices and one-time payments. From there they can:

- **Cancel**: the subscription runs to the end of the period, then stops.
- **Resume** a cancelled subscription before the period ends.
- **Change plan** or **manage payment** in the Stripe customer portal. Which plans the portal offers, and how it bills a switch, is set in Stripe's customer portal settings.

A user without a paid plan also sees an **Upgrade** item in the user menu, and the site header shows a **Pricing** link once a plan is visible.

### Failed payments

When a renewal fails, the subscription becomes *past due*. It keeps access for the grace period, and the user gets an email with the deadline. Stripe keeps retrying the card. If the payment succeeds, access continues. If the grace period ends first, `billing:end-grace-periods` suspends the subscription and the user gets another email. A suspended subscription comes back as soon as Stripe collects the payment.

### Lifetime plans

A Lifetime plan can **replace** a subscription plan (the *Replaces plan* field), for example "Pro Lifetime" replaces "Pro". When a Pro subscriber buys it, their subscription is cancelled at the end of the period, and they keep Pro's entitlements for good.

### Checking a plan's limits in code

Entitlements are how your app decides what each plan can do. A plan has **features** (on or off) and **limits** (a number, or unlimited). You check them on the user; counting usage is your code's job.

For example, a Free plan allows 3 projects and a Pro plan allows unlimited projects and CSV exports.

#### 1. Declare what plans can grant

List your features and limits in `routes/capabilities.php` in your app (or in a module). The admin panel offers them when you edit a plan:

```php title="routes/capabilities.php"
use Saucebase\Core\Facades\Capabilities;

Capabilities::add('billing', [
    'projects' => [
        'label' => 'Projects',
        'description' => 'How many projects a user can create.',
        'type' => 'limit',
    ],
    'exports' => [
        'label' => 'CSV exports',
    ],
]);
```

An entry with `'type' => 'limit'` is a limit; any other entry is a feature. You can also type a key that is not declared: it saves, and the admin panel warns you about it.

#### 2. Set them on each plan

In the admin panel, open the plan and go to the **Plan** tab. Add a row per feature or limit. A limit can be a number or *Unlimited*.

#### 3. Check them

```php title="app/Http/Controllers/ProjectController.php"
public function store(Request $request)
{
    $user = $request->user();
    $limit = $user->planLimit('projects'); // null means unlimited

    if ($limit !== null && $user->projects()->count() >= $limit) {
        return back()->withErrors(['name' => 'Your plan allows '.$limit.' projects. Upgrade for more.']);
    }

    // create the project...
}
```

The other checks are `$user->canUseFeature('exports')` (true or false) and `$user->hasPaidPlan()` (an active subscription or a lifetime plan).

How the values are worked out:

- The user's entitlements combine the Free plan, their active subscription's plan and every lifetime plan they own. A feature is on if any of them turns it on, and the **highest** limit wins.
- A limit that no plan sets is `0`. Set it on the Free plan so every user has a baseline.
- During a trial, the trial's rows change only the features and limits they list. Everything else stays as the plan has it.
- Editing a plan's entitlements changes access for its existing customers at once.

To show the plan in the frontend, every page gets a `billing.plan` prop with the plan's name. Features and limits are not shared with the frontend: check them on the server, or share the values you need yourself.

:::tip
If your app bills a team or workspace instead of the user (see [Billing someone other than the user](#billing-someone-other-than-the-user)), check through the owner: `app(\Modules\Billing\Services\BillingOwners::class)->for($user)?->canUseFeature('exports') ?? false`.
:::

### Promotions

A promotion shows a discount on the pricing page, such as "$149 for the first 50 buyers", and applies it at checkout. The buyer types nothing.

1. In Stripe, create a coupon and a promotion code for it. Set any limit there: number of redemptions, end date, first-time order only, products. Stripe enforces them.
2. In the admin panel, under **Billing → Promotions**, add the code and tick the prices that should show it. The module reads the discount, limit, end date and count from Stripe.

The price card strikes the regular price through and shows the promotional one, how long it lasts on a subscription, how many are left and until when. A price shows one promotion at a time. Each completed checkout counts one use, and `billing:sync-catalog` sets the count back to Stripe's. When the limit is reached or the date passes, the card shows the regular price again. If Stripe has already ended the code, checkout opens at the regular price and says so.

A promotion added in code or a seeder is created in Stripe by `billing:push-catalog`, once all its products are in Stripe. If you push one product and the promotion has others, it waits, and the push names the products still missing.

If the code name is already taken in Stripe with other terms, or for other products, the push warns you to rename yours.

### Emails and events

Each change sends the account owner an email:

| Event | Email |
| --- | --- |
| `SubscriptionCreated` | Welcome to the plan |
| `SubscriptionUpdated` | The subscription will be cancelled |
| `SubscriptionCancelled` | The subscription has ended |
| `SubscriptionResumed` | The subscription continues |
| `TrialEnding` | The trial ends soon |
| `GraceStarted` | A payment failed, with the deadline |
| `AccessSuspended` | Access is paused |
| `PaymentSucceeded` | Payment receipt |

The map lives in `notifications` in `modules/billing/config/config.php`. Remove an entry to stop an email, or point it at your own notification class. Your class gets the event's subscription or payment as its only constructor argument; the easy way is to extend the class you replace.

The events are in `Modules\Billing\Events`. Besides the ones above, `CheckoutCompleted`, `InvoicePaid`, `PaymentFailed` and `PaymentRefunded` fire too, and two that follow what a customer does:

| Event | When | Carries |
| --- | --- | --- |
| `CheckoutStarted` | A buyer is sent to the payment provider, again each time they come back to the same checkout | `$checkoutSession`, `$buyer` |
| `SubscriptionCancellationRequested` | A customer cancels in your app. `SubscriptionCancelled` follows when the subscription ends. | `$subscription` |

Listen to them like any Laravel event, for example to provision something after a purchase.

## Customizing

The module's code is yours. The pricing page, checkout page and Billing settings section are in `modules/billing/resources/js/` (`pages/Plans`, `pages/Checkout`, `pages/SettingsBilling`, `components/ProductCard`, `components/ProductSection`).

Each plan's card also reads optional **metadata**, set on the product's **Display** tab: `badge` (a label on the card), `tagline`, `cta_label` (the button text), `cta_url` (a link instead of checkout, such as `mailto:sales@example.com` for a "Contact sales" plan) and `after_cta` (small text under the button). Drag rows in **Billing → Products** to change the order on the pricing page.

### Showing plans on the home page

The plans live at `/pricing`. To also show them on the home page, render `ProductSection` in core's `home::content.after` slot. It needs the same props the pricing page gets, so share them on the home page only, from `shareInertiaData()` in `modules/billing/src/Providers/BillingServiceProvider.php` (import `Modules\Billing\Models\Product` and `Modules\Billing\Services\PlanActions` at the top):

```php title="modules/billing/src/Providers/BillingServiceProvider.php"
Inertia::share('billing.home', function () {
    if (! request()->routeIs('index')) {
        return null;
    }

    $products = Product::displayable()->get();
    $user = request()->user();

    return [
        'products' => $products,
        ...$this->app->make(PlanActions::class)->for($this->app->make(BillingOwners::class)->for($user), $products, $user),
    ];
});
```

Then add a small `HomePricing` component next to `ProductSection` that passes `usePage().props.billing.home` to it, and register it in `setup()` of the module's `app` entry with `registerGlobalComponent('home::content.after', HomePricing)`, the same way `PlanName` is registered there. Run `npm run build` afterwards.

### Billing someone other than the user

By default each user pays for themselves. To bill a team or workspace instead:

1. On the team model, implement `BillingOwner` and use the `Billable` and `Notifiable` traits. Billing emails go to the owner, so the team needs an `email` attribute or a mail route.
2. Override `canManageBilling()`. `Billable`'s version only allows the owner itself, which for a team is nobody:

   ```php title="app/Models/Team.php"
   use App\Models\User;

   public function canManageBilling(User $user): bool
   {
       return $user->id === $this->owner_id;
   }
   ```

3. Tell the module which owner a user acts for, in `boot()` of a service provider:

   ```php title="app/Providers/AppServiceProvider.php"
   use App\Models\User;
   use Modules\Billing\Services\BillingOwners;

   public function boot(): void
   {
       app(BillingOwners::class)->resolveUsing(fn (User $user) => $user->currentTeam);
   }
   ```

Return only an owner the user is allowed to see. Members then share the owner's plan. Only users that `canManageBilling()` allows can buy, cancel or open the portal; the Billing section is hidden from everyone else.

### Another payment provider

Stripe is the only provider included. The module talks to it through `Modules\Billing\Contracts\PaymentGatewayInterface`. To add another, implement that interface and add a `create<Name>Driver()` method to `Modules\Billing\Services\PaymentGatewayManager`. It then appears in the **Provider** setting.

## Admin panel

The **Billing** group in the admin panel has:

- **Dashboard**: revenue, MRR, new and active subscriptions, ARPU, refunds, failed payments, and charts by period and by plan. The main admin dashboard also shows the key numbers, and a warning while payments are failing.
- **Products**: plans and prices, with **Sync from Stripe** and **Push new to Stripe**. New products use a step-by-step form; the **Guide** button explains each field.
- **Promotions**: the Stripe codes shown on the pricing page, with their uses, limits and end dates.
- **Subscriptions** and **Customers**: read-only lists. A customer's page shows their recent payments and discounts. When a user is deleted, their billing history is kept and shows as *Account deleted*.

<Screenshot src="modules/billing/admin-billing-dashboard" alt="The billing dashboard in the admin panel" />

Billing settings are under **Settings → Billing**. Every billing page needs the `manage billing` permission, which the install creates and gives to nobody; the `admin` role passes every check. See [Authorization](../core/authorization.md).

## Testing

```bash
php artisan test --testsuite=Modules --filter='^Modules\\Billing\\Tests'
npx playwright test --project="@billing*"
```

The tests never call Stripe. See [Testing](../development/testing.md).
