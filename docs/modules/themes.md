---
title: Themes
description: A visual theme editor for your app's colors, fonts, radius, and shadows, baked into CSS, plus a theme for the admin panel.
---

import { Screenshot } from '@site/src/components/Screenshot';
import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Themes

## Introduction

The Themes module gives you a visual editor for your app's look: colors, fonts, corner radius, and shadows, in light and dark mode. You design a theme in the browser, then bake it into `resources/css/theme.css` and commit it. Your users get plain CSS. Your app's theme needs no database and adds no runtime cost.

What you get:

- **A theme editor**: a side panel on every page, with a live preview
- **Built-in themes** to use as they are or to start from
- **Light and dark mode** in every theme
- **Color picker** with the Tailwind palette, and an eyedropper in browsers that support it
- **Google Fonts**, loaded on demand while you edit
- **Shadow and radius scales** computed from a few base values
- **Raised buttons**: solid and outline buttons stand on an edge, set per theme
- **Your own themes**, saved as JSON files
- **Set as default**: bake a theme into `theme.css` from the editor or the command line
- **Admin theme**: colors, font, and radius for the admin panel
- **Vue and React**

The editor is a tool for you, the developer. It is not meant for your end users.

<Screenshot src="modules/themes/theme-editor-home" alt="The theme editor open on the home page" />

For a quick look with screenshots, see the [Themes module](https://saucebase.dev/modules/saucebase/themes) on saucebase.dev.

## Installation

```bash
saucebase add themes   # or: php artisan saucebase:module-install themes
npm install && npm run build
```

There are no module-specific steps. See [Modules](../core/modules.md) for how installing works.

To add a staff account that only sees the admin theme settings, seed the `showcase` state:

```bash
php artisan modules:seed --module=themes --state=showcase
```

The account is `themes@saucebase.dev`. It signs in with the `DEMO_PASSWORD` from your `.env`.

## Configuration

By default, the editor is on when `APP_ENV` is `local`, and off everywhere else. Two `.env` variables change that:

| Variable | Default | Description |
| --- | --- | --- |
| `THEMES_ENABLED` | `true` in `local`, else `false` | Shows the editor on every page |
| `THEMES_WRITABLE` | `true` in `local`, else `false` | Lets the editor save and delete themes and use **Set as default**. Works only while `THEMES_ENABLED` is on too; otherwise those requests return a 404. |

The config keys are `themes.enabled` and `themes.writable`, in `modules/themes/config/config.php`.

| Where | Typical setting | What the editor can do |
| --- | --- | --- |
| Your machine | defaults | Everything |
| A public demo | `THEMES_ENABLED=true`, `THEMES_WRITABLE=false` | Preview only. Each visitor's chosen theme is remembered in their browser. Save, Delete, and **Set as default** are hidden, and **How to use this theme** shows the `saucebase:theme:apply` command instead. |
| Production | defaults | Hidden. Users see your committed `theme.css`. |

:::danger
The Themes module is a local design tool. Keep `THEMES_WRITABLE` off on any server the public can reach. When both flags are on, anyone can call the save routes and rewrite `theme.css`. The routes do not check who is signed in.
:::

## Usage

### Designing a theme

Open any page of your app and click the palette button on the right edge of the screen. The **Theme customizer** panel opens.

1. **Pick a theme** at the top to start from. The page changes right away.
2. **Edit the fields** in each group: Brand, Surfaces, Semantic, Typography, Borders & Focus, Shape, Shadow, Sidebar, and Chart.
   Semantic holds the status colors (success, warning, info, destructive) and the link color. Typography has a separate font for headings.
3. **Switch between light and dark mode** to edit each one. Click the link icon on a field to keep the same value in both modes.
4. **Save** your work. **Save** updates a theme you created. **Save as** creates a new theme with a name you choose.

The theme you pick is remembered in your browser (`localStorage`). **Reset theme** drops your changes and goes back to the default theme.

You cannot change or delete the built-in themes from the panel (only **Set as default** rewrites the **Default** theme).

Themes you save are JSON files in `storage/app/themes/`, and you can delete them from the panel. **Save as** refuses a name that is already taken, built-in names included.

### Making a theme the default

When you like a theme, click **Set as default** in the panel. The module then:

- writes the theme's CSS variables into `resources/css/theme.css`,
- replaces the editor's **Default** theme (`modules/themes/resources/themes/default.json`) with it,
- keeps the previous default in `storage/app/themes/default.json.backup`.

Commit both files, then build your assets. Every user now gets this theme, with the editor on or off.

Themes you save stay on your machine: Laravel's `storage/app/.gitignore` keeps `storage/app/themes/` out of git. So always set the default locally and commit `theme.css`. Do not apply themes on the server.

You can also set the default from the command line:

```bash
php artisan saucebase:theme:apply ocean
npm run build
```

The argument is the theme's file name without `.json`, which is also its `name`. The command looks in `storage/app/themes/` first, then in `modules/themes/resources/themes/`. Unlike the panel, it only writes `theme.css`, not `default.json`, so the editor's **Default** entry keeps the old theme until you use **Set as default**.

The built-in themes are `default` and six named by their look:

| Theme      | Look                                            | Fonts                  |
| ---------- | ----------------------------------------------- | ---------------------- |
| `graphite` | Black and white, cool and high-contrast         | Geist, Geist Mono      |
| `clay`     | Warm cream, terracotta accent, serif headings   | Inter, Source Serif 4  |
| `ocean`    | Clear blue on cool greys, blue-black dark mode  | Mona Sans              |
| `mint`     | Emerald green on charcoal, made for dark mode   | Inter, Source Code Pro |
| `coral`    | Warm coral accent, rounded and friendly         | DM Sans                |
| `paper`    | Warm off-white and ink, quiet and document-like | Inter, Lora            |

A theme you saved under an older built-in name keeps working: it is your own theme in `storage/app/themes/`.

:::warning Fonts in production
The editor loads Google Fonts while you edit, but `theme.css` only names the font. Your app ships four fonts in `resources/css/app.css`: Inter, Outfit, Source Serif 4, and JetBrains Mono. If your default theme uses another font, add it the same way: install its `@fontsource-variable` package and add an `@font-face` rule like the ones in `app.css`. Otherwise, users see a fallback font.
:::

### Raising buttons

A theme can raise its buttons on an edge, so they look pressable. Set **Button edge** in the **Shape** group: the height of the edge in pixels. The default theme uses `3px`. At `0`, buttons stay flat.

The edge shows under the solid buttons (default, secondary, destructive) and the outline button, in a darker shade of the button's own color. A click pushes the button down onto it. Ghost and link buttons stay flat.

The editor stores the value as `button-edge` in the theme. In CSS it is the `--button-edge` variable, so you can turn the edge off for one button, or for everything inside an element:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<Button class="[--button-edge:0px]">Flat button</Button>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
<Button className="[--button-edge:0px]">Flat button</Button>
```

</TabItem>
</Tabs>

The edge needs no change to your button component: the module styles the `data-slot="button"` and `data-variant` attributes that the button already renders.

### How a theme is stored

Each theme is a JSON file with three groups of CSS variables:

| Group | Holds |
| --- | --- |
| `cssVars.theme` | Everything that is the same in both modes: fonts, spacing, radius, tracking, button edge, shadow size and offset, and their computed scales |
| `cssVars.light` | Colors, `shadow-color`, and `shadow-opacity` for light mode |
| `cssVars.dark` | The same for dark mode, plus the dark shadow scale |

```json title="storage/app/themes/my-brand.json"
{
    "name": "my-brand",
    "title": "My brand",
    "cssVars": {
        "theme": { "font-sans": "Outfit, sans-serif", "radius": "0.75rem" },
        "light": { "primary": "oklch(0.55 0.2 260)", "background": "oklch(1 0 0)" },
        "dark": { "primary": "oklch(0.7 0.15 260)", "background": "oklch(0.15 0 0)" }
    }
}
```

You rarely write this by hand. The editor writes the full file for you, including the shadow, radius, and tracking scales.

## Customizing

The module is yours to change. The panel is added through core's `app::page.before` slot, so you do not edit any layout.

| To change | Edit |
| --- | --- |
| The editor panel | `ThemePanel` in `modules/themes/resources/js/components/` |
| The editable fields, their groups, and limits | `themeFields()` in `modules/themes/resources/js/lib/fields.ts` |
| How shadows, radius, and tracking scales are computed | `modules/themes/resources/js/lib/theme.ts` |
| How the button edge is drawn | `modules/themes/resources/css/app.css` |
| The fonts offered in the font picker | `modules/themes/resources/fonts/sans.json`, `serif.json`, `mono.json` |
| The built-in themes | `modules/themes/resources/themes/*.json` |

The logic in `resources/js/lib/` is plain TypeScript, shared by the Vue and React panels.

## Admin panel

The module also themes the admin panel. Open **Settings → Admin theme**:

| Setting | Description |
| --- | --- |
| Palette | **Neutral** (the admin panel's own colors), one of the built-in themes, or **Custom** |
| Primary, Base, Danger, Warning, Success, Info | Shown when you pick **Custom**. One color each. The module builds the full shade range from it. Empty means the default. |
| Font | A font for the admin panel. Empty means the default (Inter). |
| Corner radius | A CSS length in `px`, `rem`, or `em`, like `0.5rem`. Empty means the default. |

<Screenshot src="modules/themes/admin-theme-settings" alt="Admin panel theme settings" />

**Reset to defaults** clears all of them. The admin theme is stored in the database, separate from `theme.css`, and applies on the next page load, with no build step.

To open this page, a user needs two permissions: `access admin panel` to enter the panel, and `manage themes`. The module creates `manage themes` on install but gives it to nobody. Users with the `admin` role pass every check. To give both permissions to another role, run this in a seeder (or `php artisan tinker`) after `modules:seed` has created the permission:

```php
use Spatie\Permission\Models\Role;

Role::findOrCreate('themes editor')->syncPermissions(['access admin panel', 'manage themes']);
```

The editor on your app's pages does not use this permission: `THEMES_ENABLED` and `THEMES_WRITABLE` control it. See [Authorization](../core/authorization.md).

## Testing notes

```bash
php artisan test modules/themes/tests
npx playwright test --project="@themes*"
```

The theme logic in `resources/js/lib/` has Vitest tests, which run with your app's `npm run test:unit` (see [Running frontend unit tests](../development/testing.md#running-frontend-unit-tests)).
