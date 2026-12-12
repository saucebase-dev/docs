---
title: Translations
description: Translate your app and modules with English keys, export the strings for a new language, and turn it on in the admin panel.
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

# Translations

## Introduction

Saucebase uses Laravel's translation system on the server, and the same JSON language files in the browser. You write every text people read in English, wrapped in a translation function. The English sentence is the key. To add a language, you export all the sentences to one file, translate it, and turn the language on in the admin panel.

## Writing translatable text

Wrap text in `__()` in PHP. The English sentence is both the key and the English text, so English needs no file:

```php
return back()->with('status', __('Your profile was saved.'));

__('Welcome back, :name', ['name' => $user->name]);
```

In the frontend, use the translation function of your stack:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { trans } from 'laravel-vue-i18n';
import { computed } from 'vue';

defineProps<{ name: string }>();

const title = computed(() => trans('Roadmap'));
</script>

<template>
    <h1>{{ title }}</h1>
    <p>{{ $t('Welcome back, :name', { name }) }}</p>
</template>
```

`$t()` works in templates, and `trans()` in script code. Wrap `trans()` in `computed()` so the text changes when the user switches language.

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useTranslation } from '@saucebase/react/i18n';

export function Greeting({ name }: { name: string }) {
    const { t } = useTranslation();

    return (
        <>
            <h1>{t('Roadmap')}</h1>
            <p>{t('Welcome back, :name', { name })}</p>
        </>
    );
}
```

Outside a component, import `trans` from `@saucebase/react/i18n` instead.

</TabItem>
</Tabs>

Translate text people read: pages, emails, notifications, validation messages, menu titles. Leave console output and exception messages for developers in plain English.

The layouts translate [navigation](navigation.md) titles for you, so write those in English without `__()`.

The export below does not see navigation titles. Add a title to the language file yourself when no `__()` or `t()` call uses the same text.

## Module translation files

Most module text uses English keys, like the app. For messages the server looks up by a short key, a module keeps PHP files in its `lang/<locale>/` folder. Core loads them under the module's name:

```php title="modules/auth/lang/en/auth.php"
return [
    'failed' => 'These credentials do not match our records.',
];
```

```php
__('auth::auth.failed');
```

## Adding a language

### 1. Export the strings

`translatable:export` finds every string in `__()`, `trans()`, `$t()` and `t()` calls in your app and in every module, and writes them to `lang/<locale>.json`:

```bash
php artisan translatable:export pt_BR
```

Run it again when you add text. It keeps the translations already in the file and adds the new keys.

:::note
The command comes from `kkomelin/laravel-translatable-string-exporter`. Core already configures it to scan `app`, `resources` and `modules`. If your app does not have the package yet, add it:

```bash
composer require --dev kkomelin/laravel-translatable-string-exporter
```
:::

### 2. Translate the file

Open `lang/pt_BR.json` and replace each value with its translation. Keep the keys in English:

```json title="lang/pt_BR.json"
{
    "Roadmap": "Roteiro",
    "Welcome back, :name": "Bem-vindo de volta, :name"
}
```

To translate a module's PHP files, copy its `lang/en/` folder to `lang/pt_BR/` in the same module and translate the values. Do this before you export: until a key such as `auth::auth.failed` has a translation in a PHP file, the export also writes it into the JSON file.

### 3. Turn it on in the admin panel

Saucebase finds a language by its files: a `lang/<locale>.json` file, or a `lang/<locale>/` folder in your app or in a module. Found languages appear in the admin panel under **Settings → Localization**. Check the language there, and pick the default language.

Visitors can only pick languages that are turned on. While only one is on, the language selector is hidden.

To change how a language is named in the selector, publish core's config and add it to `locales`. Write the name in that language:

```bash
php artisan vendor:publish --tag=saucebase-config
```

```php title="config/saucebase.php"
'locales' => [
    'en' => 'English',
    'pt_BR' => 'Português (Brasil)',
],
```

### 4. Rebuild the frontend

The frontend bundles the translation files when it is built. A new language, or a new translation, reaches the browser after a build (or while `npm run dev` runs):

```bash
npm run build
```

## How the language is chosen

On each request, Saucebase uses the signed-in user's saved language. Without one, it uses the language stored in the session. If there is none, or the language is no longer turned on, it uses the default language from the admin panel.

The language selector posts to the `locale` route (`POST /locale/{locale}`). It stores the choice in the session and, for a signed-in user, on their account. Emails and notifications use the account's language too.

To build your own selector, use `useLocalization()`. It gives the current `language`, the turned-on `locales` (code and name), and `setLanguage()`:

<Tabs groupId="stack">
<TabItem value="vue" label="Vue">

```vue
<script setup lang="ts">
import { useLocalization } from '@saucebase/vue/composables/useLocalization';

const { language, locales, setLanguage } = useLocalization();
</script>

<template>
    <select :value="language" @change="setLanguage(($event.target as HTMLSelectElement).value)">
        <option v-for="(name, code) in locales" :key="code" :value="code">{{ name }}</option>
    </select>
</template>
```

</TabItem>
<TabItem value="react" label="React">

```tsx
import { useLocalization } from '@saucebase/react/hooks/useLocalization';

export function LanguagePicker() {
    const { language, locales, setLanguage } = useLocalization();

    return (
        <select value={language} onChange={(event) => setLanguage(event.target.value)}>
            {Object.entries(locales).map(([code, name]) => (
                <option key={code} value={code}>{name}</option>
            ))}
        </select>
    );
}
```

</TabItem>
</Tabs>
