import type { SidebarsConfig } from '@docusaurus/plugin-content-docs';

const doc = (id: string, label: string, icon: string) => ({
  type: 'doc' as const,
  id,
  label,
  customProps: { icon: `lucide:${icon}` },
});

const category = (label: string, icon: string, items: ReturnType<typeof doc>[], collapsed = true) => ({
  type: 'category' as const,
  label,
  collapsed,
  customProps: { icon: `lucide:${icon}` },
  items,
});

const sidebars: SidebarsConfig = {
  docs: [
    category('Getting Started', 'rocket', [
      doc('index', 'Introduction', 'home'),
      doc('getting-started/installation', 'Installation', 'download'),
      doc('getting-started/configuration', 'Configuration', 'settings'),
      doc('getting-started/directory-structure', 'Directory Structure', 'folder-tree'),
    ], false),
    category('Core', 'cpu', [
      doc('core/modules', 'Modules', 'package'),
      doc('core/building-modules', 'Building Modules', 'hammer'),
      doc('core/templates', 'Templates', 'layout-template'),
      doc('core/frontend', 'Frontend', 'monitor'),
      doc('core/routing', 'Routing', 'route'),
      doc('core/navigation', 'Navigation', 'compass'),
      doc('core/breadcrumbs', 'Breadcrumbs', 'chevrons-right'),
      doc('core/settings', 'Settings', 'sliders-horizontal'),
      doc('core/admin-panel', 'Admin Panel', 'shield'),
      doc('core/authorization', 'Authorization', 'key-round'),
      doc('core/toasts-and-dialogs', 'Toasts & Dialogs', 'bell'),
      doc('core/translations', 'Translations', 'languages'),
      doc('core/ssr', 'SSR', 'server'),
      doc('core/ai-agents', 'AI Agents', 'bot'),
    ], false),
    category('Modules', 'package', [
      doc('modules/index', 'Overview', 'layout-grid'),
      doc('modules/auth', 'Auth', 'lock'),
      doc('modules/billing', 'Billing', 'credit-card'),
      doc('modules/ai-chat', 'AI Chat', 'message-square'),
      doc('modules/announcements', 'Announcements', 'megaphone'),
      doc('modules/blog', 'Blog', 'newspaper'),
      doc('modules/changelog', 'Changelog', 'sparkles'),
      doc('modules/roadmap', 'Roadmap', 'map'),
      doc('modules/coming-soon', 'Coming Soon', 'hourglass'),
      doc('modules/cookie-consent', 'Cookie Consent', 'cookie'),
      doc('modules/get-started', 'Get Started', 'list-checks'),
      doc('modules/newsletter', 'Newsletter', 'mail'),
      doc('modules/themes', 'Themes', 'palette'),
    ]),
    category('Templates', 'layout-template', [
      doc('templates/chat', 'Chat', 'messages-square'),
    ]),
    category('Development', 'code-2', [
      doc('development/testing', 'Testing', 'flask-conical'),
      doc('development/taskfile', 'Taskfile', 'list-checks'),
      doc('development/contributing', 'Contributing', 'git-branch'),
    ]),
    category('Reference', 'book-open', [
      doc('reference/commands', 'Commands', 'terminal'),
      doc('reference/troubleshooting', 'Troubleshooting', 'wrench'),
    ]),
  ],
};

export default sidebars;
