import { themes as prismThemes, type PrismTheme } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

// The stock code themes, with the colors too faint to read (under 4.5:1) replaced.
const withColors = (theme: PrismTheme, colors: Record<string, string>): PrismTheme => ({
  ...theme,
  styles: theme.styles.map(({ types, style }) => ({
    types,
    style: { ...style, color: colors[style.color ?? ''] ?? style.color },
  })),
});

const config: Config = {
  title: 'Saucebase',
  tagline: 'Modular Laravel SaaS Starter Kit',
  favicon: 'img/favicon.ico',

  headTags: [
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/img/favicon-32x32.png',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        href: '/img/favicon-16x16.png',
      },
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/img/apple-touch-icon.png',
      },
    },
  ],

  // Set the production url of your site here
  url: 'https://docs.saucebase.dev',
  // Set the /<baseUrl>/ pathname under which your site is served
  // Served at the root of docs.saucebase.dev (Laravel Cloud static site)
  baseUrl: '/',
  // GitHub Pages serves each page with the slash and redirects the address without it,
  // so links, canonicals and the sitemap name the one it serves.
  trailingSlash: true,

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  organizationName: 'sauce-base', // Usually your GitHub org/user name.
  projectName: 'docs', // Usually your repo name.

  onBrokenLinks: 'throw',

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  markdown: {
    hooks: {
      onBrokenMarkdownLinks: 'warn',
    },
  },

  plugins: [
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        language: ['en'],
        indexDocs: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: '/',
      },
    ],
    [
      '@docusaurus/plugin-client-redirects',
      {
        // Pages moved in the 2026-12 rewrite. Old links (and apps built from
        // older core stubs) still point at these paths.
        redirects: [
          { from: '/architecture/overview', to: '/getting-started/directory-structure' },
          { from: '/architecture/philosophy', to: '/' },
          { from: '/architecture/module-system', to: '/core/modules' },
          { from: '/architecture/backend', to: '/core/building-modules' },
          { from: '/architecture/frontend', to: '/core/frontend' },
          { from: '/development/ai', to: '/core/ai-agents' },
          { from: '/development/commands', to: '/reference/commands' },
          { from: '/development/git-workflow', to: '/development/contributing' },
          { from: '/development/testing-guide', to: '/development/testing' },
          { from: '/fundamentals/breadcrumbs', to: '/core/breadcrumbs' },
          { from: '/fundamentals/dialogs', to: '/core/toasts-and-dialogs' },
          { from: '/fundamentals/impersonation', to: '/modules/auth' },
          { from: '/fundamentals/modules', to: '/core/modules' },
          { from: '/fundamentals/navigation', to: '/core/navigation' },
          { from: '/fundamentals/routing', to: '/core/routing' },
          { from: '/fundamentals/ssr', to: '/core/ssr' },
          { from: '/fundamentals/templates', to: '/core/templates' },
          { from: '/fundamentals/theme-mode', to: '/modules/themes' },
          { from: '/fundamentals/translations', to: '/core/translations' },
          { from: '/guidelines', to: '/development/contributing' },
          { from: '/guidelines/javascript', to: '/development/contributing' },
          { from: '/guidelines/laravel', to: '/development/contributing' },
          { from: '/what-is-saucebase', to: '/' },
          { from: '/reference/glossary', to: '/' },
        ],
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          routeBasePath: '/', // Serve docs at the site root
          sidebarPath: './sidebars.ts',
          // Please change this to your repo.
          // Remove this to remove the "edit this page" links.
          editUrl: 'https://github.com/saucebase-dev/docs/tree/main/',
        },
        blog: false, // Disable blog
        sitemap: {
          // The last commit's date, so the build needs the full git history.
          lastmod: 'date',
          ignorePatterns: ['/search/**'],
        },
        theme: {
          customCss: './src/css/custom.css',
        },
        googleTagManager:{
          containerId: 'GTM-P3TGLZNT',
        }
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    // Replace with your project's social card
    image: 'img/social-card.png',
    navbar: {
      title: 'Saucebase',
      logo: {
        alt: 'Saucebase Logo',
        src: 'img/logo.svg',
      },
      items: [
        {
          type: 'docSidebar',
          sidebarId: 'docs',
          position: 'left',
          label: 'Docs',
        },
        {
          href: 'https://saucebase.dev/',
          label: 'Saucebase',
          position: 'right',
        },
        {
          href: 'https://github.com/saucebase-dev/saucebase',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'light',
      links: [
        {
          title: 'Docs',
          items: [
            {
              label: 'Getting Started',
              to: '/',
            },
            {
              label: 'Installation',
              to: '/getting-started/installation',
            },
            {
              label: 'Modules',
              to: '/core/modules',
            },
          ],
        },
        {
          title: 'Community',
          items: [
            {
              label: 'GitHub',
              href: 'https://github.com/saucebase-dev/saucebase',
            },
            {
              label: 'Issues',
              href: 'https://github.com/saucebase-dev/saucebase/issues',
            },
          ],
        },
        {
          title: 'More',
          items: [
            {
              label: 'Main Repository',
              href: 'https://github.com/saucebase-dev/saucebase',
            },
            {
              label: 'Documentation Source',
              href: 'https://github.com/saucebase-dev/docs',
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Sauce Base. Built with Docusaurus.`,
    },
    prism: {
      theme: withColors(prismThemes.github, {
        '#999988': '#6a737d',
        '#e3116c': '#c50f5d',
        '#36acaa': '#1f7a78',
        '#00a4db': '#0077a3',
        '#d73a49': '#c9303f',
      }),
      darkTheme: withColors(prismThemes.dracula, { 'rgb(98, 114, 164)': '#8b9bd0' }),
      additionalLanguages: ['php', 'bash', 'typescript', 'json', 'yaml', 'markdown', 'diff'],
    },
    colorMode: {
      defaultMode: 'dark',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    algolia: undefined, // We'll add local search instead
  } satisfies Preset.ThemeConfig,
};

export default config;
