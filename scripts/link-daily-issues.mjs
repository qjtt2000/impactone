import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const directory = 'daily';
const names = await readdir(directory);
const regularIssue = /^(\d{4}-\d{2}-\d{2})(-ny)?\.html$/;
const navPattern = /<nav\b[^>]*\bclass=["'](?:issue-navigation|issue-links)["'][^>]*>[\s\S]*?<\/nav>/i;

for (const edition of ['', '-ny']) {
  const issues = names.filter(name => {
    const match = regularIssue.exec(name);
    return match && (match[2] || '') === edition;
  }).sort();

  for (const [index, name] of issues.entries()) {
    const previous = issues[index - 1];
    const next = issues[index + 1];
    const path = join(directory, name);
    const html = await readFile(path, 'utf8');
    const navigation = [
      '<nav class="issue-links" aria-label="刊期导航">',
      previous ? `  <a class="previous-issue" rel="prev" href="${previous}">← 前一期</a>` : '',
      next ? `  <a class="previous-issue next-issue" rel="next" href="${next}">后一期 →</a>` : '',
      '</nav>'
    ].filter(Boolean).join('\n');

    const withNavigation = navPattern.test(html)
      ? html.replace(navPattern, navigation)
      : html.replace(/(?=<div\b[^>]*class=["']product-value["']|<footer\b)/i, navigation + '\n');
    if (!withNavigation.includes(navigation)) {
      throw new Error(`Could not add issue navigation in ${path}`);
    }

    const updated = withNavigation.replace(/(href=["']\.\.\/daily-publication\.css)(?:\?[^"']*)?(["'])/i, '$1?v=20261203-issue-links$2');
    if (updated !== html) await writeFile(path, updated);
  }
}

// Keep the printed daily QR code current on every production deployment.
const { writeLatestInternationalEntry } = await import('./latest-international.mjs');
await writeLatestInternationalEntry();

await import('./edition-switch.mjs');
