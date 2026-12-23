import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const directory = 'daily';
const names = await readdir(directory);
const regularIssue = /^(\d{4}-\d{2}-\d{2})(-ny)?\.html$/;
const navPattern = /<nav\b[^>]*\bclass=["'](?:issue-navigation|issue-links)["'][^>]*>[\s\S]*?<\/nav>/i;

// Check the text-based Chinese global Focus banner before generating production files.
function validateGlobalFocus(html, name) {
  const section = html.match(/<section\b[^>]*>\s*<header\b[^>]*\bdata-focus-heading(?=[\s=>])[^>]*>[\s\S]*?<\/section>/i)?.[0];
  if (!section) throw new Error(`Missing Chinese Focus section in ${name}`);
  const header = section.slice(0, section.indexOf('</header>'));
  const expected = header.match(/(\d+)\s*件事/);
  if (!expected) throw new Error(`Missing Focus count in ${name}`);
  const actual = [...section.matchAll(/<article\b[^>]*\bclass\s*=\s*(["'])([^"']*)\1/gi)]
    .filter(match => match[2].split(/\s+/).includes('story')).length;
  if (!actual || Number(expected[1]) !== actual) {
    throw new Error(`Focus count mismatch in ${name}: banner ${expected[1]}, actual ${actual}`);
  }
}

// Older archived editions used a different, image-based banner; don't block them.
for (const name of names.filter(name => /^\d{4}-\d{2}-\d{2}\.html$/.test(name) && name >= '2026-12-14.html').sort()) {
  validateGlobalFocus(await readFile(join(directory, name), 'utf8'), name);
}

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

for (const name of names.filter(n=>/^\d{4}-\d\d-\d\d(?:-ny-special|-ny|-boston)?\.html$/.test(n))) {
  const path=join(directory,name);
  const html=await readFile(path,'utf8');
  if(!html.includes('/daily-read.js')) await writeFile(path,html.replace(/<\/head>/i,'<script defer src="/daily-read.js?v=1"></script></head>'));
}
