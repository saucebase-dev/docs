// Checks the built site the way a crawler reads it: `npm run build && npm run check:seo`.
import { existsSync, readFileSync } from 'node:fs';

const origin = 'https://docs.saucebase.dev';
const read = (path) => (existsSync(`build${path}`) ? readFileSync(`build${path}`, 'utf8') : '');
const problems = [];

if (!read('/robots.txt').includes(`Sitemap: ${origin}/sitemap.xml`)) {
  problems.push('robots.txt does not name the sitemap');
}

const entries = [...read('/sitemap.xml').matchAll(/<url>(.*?)<\/url>/gs)].map(([, entry]) => entry);
if (entries.length === 0) problems.push('the sitemap is empty');

for (const entry of entries) {
  const url = entry.match(/<loc>(.*?)<\/loc>/)?.[1] ?? '';
  const path = url.replace(origin, '');
  const canonical = read(`${path}index.html`).match(/<link[^>]*rel="canonical"[^>]*href="([^"]*)"/)?.[1];

  // GitHub Pages redirects a page's address without the slash to the one with it.
  if (!path.endsWith('/')) problems.push(`${url} redirects: no trailing slash`);
  else if (canonical !== url) problems.push(`${url} has the canonical ${canonical}`);
  if (path.startsWith('/search')) problems.push(`${url} is the search page, not content`);
  // Each module and template page leads to its page on the website.
  const [, kind, slug] = path.match(/^\/(modules|templates)\/([^/]+)\/$/) ?? [];
  if (slug && !read(`${path}index.html`).includes(`https://saucebase.dev/${kind}/saucebase/${slug}`)) {
    problems.push(`${url} does not link to its page on saucebase.dev`);
  }
  if (!entry.includes('<lastmod>')) problems.push(`${url} has no lastmod`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`SEO check passed: ${entries.length} pages.`);
