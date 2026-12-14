import { readdir, readFile, writeFile } from 'node:fs/promises';

const names = (await readdir('daily')).sort();
const editions = [
  { key: 'global', label: '全球', pattern: /^\d{4}-\d{2}-\d{2}\.html$/ },
  { key: 'ny', label: '纽约', pattern: /^\d{4}-\d{2}-\d{2}-ny\.html$/ },
  { key: 'boston', label: '波士顿', pattern: /^\d{4}-\d{2}-\d{2}-boston\.html$/, landing: '/daily-boston.html' },
  { key: 'voices', label: '亚裔之声', pattern: /^\d{4}-\d{2}-\d{2}-ny-special\.html$/ }
];
for (const edition of editions) {
  const latest = names.filter(name => edition.pattern.test(name)).at(-1);
  edition.href = latest ? '/daily/' + latest : edition.landing;
}

function controls(path, current) {
  const source = 'https://www.impactone.news/' + (path === 'index.html' ? '' : path);
  const tabs = editions.filter(e => e.href).map(e =>
    '<a href="' + e.href + '"' + (e.key === current ? ' aria-current="page"' : '') + '>' + e.label + '</a>'
  ).join('');
  const languages = [['zh-CN','中文'],['en','English'],['es','Español']].map(([lang,label]) => {
    const url = lang === 'zh-CN' ? source : 'https://translate.google.com/translate?sl=zh-CN&amp;tl=' + lang + '&amp;u=' + encodeURIComponent(source);
    return '<a href="' + url + '" lang="' + lang + '" hreflang="' + lang + '"' + (lang === 'zh-CN' ? '' : ' title="Google 网页翻译"') + '>' + label + '</a>';
  }).join('');
  return '<!--edition-switch--><div class="io-editions"><nav class="io-edition-tabs" aria-label="全球与地区">' + tabs + '</nav><nav class="io-language-tabs" aria-label="阅读语言">' + languages + '<small>外语版 · Google 翻译</small></nav></div><!--/edition-switch-->';
}
async function insert(path, current, anchor) {
  const html = await readFile(path, 'utf8');
  const marker = /<!--edition-switch-->[\s\S]*?<!--\/edition-switch-->/;
  const menu = controls(path, current);
  let updated = marker.test(html) ? html.replace(marker, menu) : html.replace(anchor, '$&' + menu);
  if (!updated.includes(menu)) throw new Error('Missing edition menu anchor: ' + path);
  if (!updated.includes('href="/edition-switch.css"')) updated = updated.replace('</head>', '<link rel="stylesheet" href="/edition-switch.css"></head>');
  await writeFile(path, updated);
}
await insert('index.html', '', /<main\b[^>]*>/i);
await insert('daily-boston.html', 'boston', /<\/header>/i);
for (const edition of editions) {
  for (const name of names.filter(n => edition.pattern.test(n))) {
    const path = 'daily/' + name;
    const html = await readFile(path, 'utf8');
    if (/<header\b[^>]*class=["']brand-block["']/i.test(html)) {
      await insert(path, edition.key, /<header\b[^>]*class=["']brand-block["'][^>]*>[\s\S]*?<\/header>/i);
    } else if (/<main\b/i.test(html)) {
      await insert(path, edition.key, /<main\b[^>]*>/i);
    }
  }
}

await insert('daily.html', 'global', /<main\b[^>]*>/i);

await insert('daily-ny.html', 'ny', /<main\b[^>]*>/i);
