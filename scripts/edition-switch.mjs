import { readdir, readFile, writeFile } from 'node:fs/promises';

const names = (await readdir('daily')).sort();
const editions = [
  { key: 'global', label: '全球', pattern: /^\d{4}-\d{2}-\d{2}\.html$/ },
  { key: 'ny', label: '纽约', pattern: /^\d{4}-\d{2}-\d{2}-ny\.html$/ },
  { key: 'boston', label: '波士顿', pattern: /^\d{4}-\d{2}-\d{2}-boston\.html$/, landing: '/daily-boston.html' },
  { key: 'dc', label: '华盛顿特区', pattern: /^\d{4}-\d{2}-\d{2}-dc\.html$/, landing: '/daily-dc.html' },
  { key: 'voices', label: '亚裔之声', pattern: /^\d{4}-\d{2}-\d{2}-ny-special\.html$/ }
];
for (const edition of editions) {
  const latest = names.filter(name => edition.pattern.test(name)).at(-1);
  edition.href = latest ? '/daily/' + latest : edition.landing;
}

// Translation proxies rewrite ordinary links, including the link back to Chinese.
function languageNavigation() {
  const menu = document.currentScript.previousElementSibling.querySelector('.io-language-tabs');
  const original = new URL(menu.dataset.article, 'https://www.impactone.news');
  const current = new URLSearchParams(location.search).get('_x_tr_tl') || 'zh-CN';
  // Keep the original artwork for Chinese and Spanish readers.
  if (current === 'en' && /-ny(?:-special)?\.html$/.test(original.pathname)) {
    const voices = original.pathname.endsWith('-ny-special.html');
    const header = document.querySelector('header.brand-block');
    const artwork = header?.querySelector('.brand-lockup-wrap');
    if (artwork) {
      const title = voices ? 'Asian Voices' : 'Influence - Must Read Today';
      const tagline = voices ? 'Global news. A clearer view of world trends.' : 'Essential New York news and the pulse of the city.';
      const block = document.createElement('div');
      block.translate = false;
      block.className = 'notranslate';
      block.style.cssText = 'position:relative;z-index:2;container-type:inline-size;color:white;text-align:left;background:#001b40';
      for (const [label, style] of [
        ['IMPACTONE', 'padding-top:9%;font:300 4.2cqw/1.2 Arial,sans-serif;letter-spacing:.22em'],
        [title, 'padding-top:2%;font:italic bold 7.6cqw/1.16 Georgia,serif'],
        [tagline, 'padding:3.5% 0 5%;color:#d4b458;font:bold max(12px,3.1cqw)/1.4 Arial,sans-serif']
      ]) {
        const line = document.createElement('div');
        line.style.cssText = 'margin:0 7% 0 9%;white-space:normal;text-wrap:balance;' + style;
        line.textContent = label;
        block.append(line);
      }
      if (!voices) {
        const edition = document.createElement('div');
        edition.style.cssText = 'margin:0 7% 0 9%;padding-bottom:2%;font:bold max(12px,2.7cqw)/1.4 Georgia,serif';
        edition.textContent = 'New York Edition';
        block.append(edition);
      }
      artwork.replaceWith(block);
      header.setAttribute('aria-label', 'IMPACTONE | ' + title);
    }
    header?.querySelector('.issue-tagline')?.remove();
    menu.setAttribute('aria-label', 'Reading language');
    menu.querySelector('a[hreflang="zh-CN"]').textContent = 'Chinese';
    const credit = menu.querySelector('small');
    if (credit) credit.textContent = 'Google Translate';
    const tabs = menu.previousElementSibling;
    tabs.setAttribute('aria-label', 'Editions');
    const labels = ['Global', 'New York', 'Boston', 'Asian Voices'];
    if (tabs.children.length === labels.length) {
      tabs.translate = false;
      Array.from(tabs.children).forEach((link, i) => { link.textContent = labels[i]; });
    }
    window.addEventListener('load', () => {
      const audio = document.getElementById('daily-audio-toggle');
      if (audio?.textContent.trim() === '听新闻') audio.textContent = 'Listen';
    });
  }
  if (current === 'en' || current === 'es') {
    document.addEventListener('DOMContentLoaded', () => {
      for (const banner of document.querySelectorAll('.fixed-section-banner-0917')) {
        const focus = banner.hasAttribute('data-focus-heading') || banner.innerHTML.includes('middle-focus-');
        if (!focus && !banner.innerHTML.includes('middle-scan-')) continue;
        const count = banner.closest('section')?.querySelectorAll(focus ? '.story' : '.scan-item').length;
        if (!count) continue;
        const english = current === 'en';
        const heading = document.createElement('strong');
        const summary = document.createElement('span');
        heading.textContent = focus
          ? (english ? 'Daily Focus' : 'Temas del día')
          : (english ? 'Daily Briefs' : 'Noticias breves');
        summary.textContent = focus
          ? (english ? count + ' stories shaping today’s news' : count + ' noticias clave de hoy')
          : (english ? count + ' updates at a glance' : count + ' noticias de un vistazo');
        banner.classList.add('notranslate');
        banner.setAttribute('translate', 'no');
        banner.style.cssText = 'background:#001b40;color:white;padding:7% 9% !important;box-sizing:border-box;text-align:left';
        heading.style.cssText = 'display:block;font:bold clamp(25px,6vw,42px)/1.2 Georgia,serif;color:#fff';
        summary.style.cssText = 'display:block;margin-top:9px;color:#e2c87a;font:500 clamp(14px,3vw,19px)/1.4 system-ui,sans-serif';
        banner.replaceChildren(heading, summary);
      }
    });
  }
  for (const link of menu.querySelectorAll('a[hreflang]')) {
    const lang = link.hreflang;
    const destination = new URL(original);
    if (lang !== 'zh-CN') {
      destination.hostname = 'www-impactone-news.translate.goog';
      destination.search = new URLSearchParams({ _x_tr_sl: 'zh-CN', _x_tr_tl: lang, _x_tr_hl: lang });
    }
    if (lang === current) link.setAttribute('aria-current', 'page');
    link.href = destination.href;
    link.addEventListener('click', event => {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.location.assign(destination.href);
    }, true);
  }
}

function controls(path, current, world, fontTool) {
  const source = 'https://www.impactone.news/' + (path === 'index.html' ? '' : path);
  const tabs = editions.filter(e => e.href && (current === 'dc' ? e.key !== 'voices' : e.key !== 'dc')).map(e =>
    '<a href="' + e.href + '"' + (e.key === current ? ' aria-current="page"' : '') + '>' + e.label + '</a>'
  ).join('');
  const languages = [['zh-CN','中文'],['en','English'],['es','Español']].map(([lang,label]) => {
    const url = lang === 'zh-CN' ? source : 'https://translate.google.com/translate?sl=zh-CN&amp;tl=' + lang + '&amp;u=' + encodeURIComponent(source);
    return '<a href="' + url + '" lang="' + lang + '" hreflang="' + lang + '"' + (lang === 'zh-CN' ? '' : ' title="Google 网页翻译"') + '>' + label + '</a>';
  }).join('');
  return '<!--edition-switch--><div class="io-editions"><nav class="io-edition-tabs" aria-label="全球与地区">' + tabs + '</nav><nav class="io-language-tabs notranslate" translate="no" data-article="' + new URL(source).pathname + '" aria-label="阅读语言">' + languages + (world ? fontTool : '<small>外语版 · Google 翻译</small>') + '</nav></div><script>(' + languageNavigation.toString() + ')();</script><!--/edition-switch-->';
}
async function insert(path, current, anchor) {
  let html = await readFile(path, 'utf8');
  const marker = /<!--edition-switch-->[\s\S]*?<!--\/edition-switch-->/;
  const date = html.match(/<div class="issue-date">([^<]+)<\/div>/)?.[1];
  const world = current === 'global' && html.includes('daily-edition-tools') && date && html.includes('<header class="brand-block">');
  let fontTool = '';
  if (world) {
    fontTool = html.match(/<div class="font-tool"[^>]*>[\s\S]*?<\/div>/)?.[0] || '';
    if (fontTool) html = html.replace(fontTool, '');
    const audio = html.match(/<div class="daily-edition-tools" id="daily-audio">[\s\S]*?<\/div>/)?.[0] || '';
    if (audio) html = html.replace(audio, '');
    const tools = '<div class="io-world-tools">' + audio + '</div>';
    const mast = '<header class="io-world-mast"><div class="world-name" translate="no">IMPACTONE</div>' +
      '<div class="world-title">影响力·今日必读</div><div class="world-line">筛选全球资讯，把握天下大势。</div>' +
      '<div class="world-date">' + date + '</div></header>';
    html = html.replace(/<header class="brand-block">[\s\S]*?<\/header>/, mast + tools);
    anchor = /<header class="io-world-mast">[\s\S]*?<\/header>/;
  }
  const menu = controls(path, current, world, fontTool);
  let updated = marker.test(html) ? html.replace(marker, menu) : html.replace(anchor, '$&' + menu);
  if (!updated.includes(menu)) throw new Error('Missing edition menu anchor: ' + path);
  if (!updated.includes('href="/edition-switch.css"')) updated = updated.replace('</head>', '<link rel="stylesheet" href="/edition-switch.css?v=world3"></head>');
  await writeFile(path, updated);
}
await insert('index.html', '', /<main\b[^>]*>/i);
await insert('daily-dc.html', 'dc', /<\/header>/i);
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
