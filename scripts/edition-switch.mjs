import { newYorkDate } from './latest-international.mjs';
import { readdir, readFile, writeFile } from 'node:fs/promises';

const names = (await readdir('daily')).sort();
const editions = [
  { key: 'global', label: '全球', pattern: /^\d{4}-\d{2}-\d{2}\.html$/ },
  { key: 'ny', label: '纽约', pattern: /^\d{4}-\d{2}-\d{2}-ny\.html$/ },
  { key: 'boston', label: '波士顿', pattern: /^\d{4}-\d{2}-\d{2}-boston\.html$/, landing: '/daily-boston.html' },
  { key: 'dc', label: '华盛顿特区', pattern: /^\d{4}-\d{2}-\d{2}-dc\.html$/, landing: '/daily-dc.html' },
  { key: 'voices', label: '亚裔之声', pattern: /^\d{4}-\d{2}-\d{2}-ny-special\.html$/ }
];
const directories = {global:'/daily.html',ny:'/daily-ny.html',boston:'/daily-boston.html',voices:'/daily-voices.html'};
const today = newYorkDate();
for (const edition of editions) {
  edition.href = directories[edition.key] || edition.landing;
  const newest = names.findLast(name => edition.pattern.test(name) && name.slice(0,10) <= today);
  edition.latest = newest ? '/daily/' + newest : null;
}

const homeButton = "<div class=\"io-directory-home\"><a href=\"/\" aria-label=\"返回 IMPACTONE 首页\"><svg aria-hidden=\"true\" focusable=\"false\" width=\"19\" height=\"19\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#a78732\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9\"/></svg>首页</a></div>";
const homeStyle = "<style>.io-directory-home{display:flex;align-items:center;padding:0 3%;background:#fff}.io-directory-home a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 5px;color:#001b40;text-decoration:none;font:600 14px/1.4 system-ui,sans-serif}.io-directory-home a:focus-visible{outline:2px solid #987526;outline-offset:-2px}</style>";
const escapeText = value => value.replace(/&(?!(?:#\d+|#x[\da-f]+|amp|quot|apos|lt|gt);)/gi,'&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function issueInfo(name) {
  const html = await readFile('daily/' + name,'utf8');
  const meta = key => (html.match(/<meta\b[^>]+>/gi)||[]).find(tag=>tag.includes('"og:'+key+'"'))?.match(/content="([^"]*)"/i)?.[1] || '';
  const date = name.slice(0,10);
  const title = meta('title') || html.match(/<title>([^<]*)/i)?.[1] || date;
  const photo = meta('image');
  const src = photo && new URL(photo,'https://www.impactone.news/daily/'+name);
  return {name,date,title:escapeText(title.replace(/^(?:影响力[·.]?)?(?:亚裔之声|每日必读|波士顿版)[｜|·]\s*/,'')),
    summary:escapeText(meta('description')),image:src && /^https?:$/.test(src.protocol) ? escapeText(src.href) : ''};
}
async function makeDirectory(edition) {
  const voices = edition.key === 'voices';
  const label = voices ? '亚裔之声' : '每日必读·波士顿';
  const [latest,...past] = await Promise.all(names.filter(n=>edition.pattern.test(n)).reverse().map(issueInfo));
  const rows = past.map(({name,date,title,summary,image}) =>
    '<a class="daily-archive-item" href="daily/'+name+'"><span class="archive-date">'+date.slice(5).replace('-','.')+'</span>'+
    '<div class="archive-content"><span class="archive-year">'+date.slice(0,4)+'</span><time class="archive-mobile-date" datetime="'+date+'">'+date.replaceAll('-','.')+'</time>'+
    '<h3>'+title+'</h3><p>'+summary+'</p></div><span class="archive-arrow" aria-hidden="true">→</span>'+
    (image ? '<img class="archive-thumb" loading="lazy" alt="" src="'+image+'">' : '')+'</a>').join('');
  const entry = latest ? '<a class="latest-read" data-latest-link href="daily/'+latest.name+'">阅读最新一期 →</a>'+
    '<time data-latest-date datetime="'+latest.date+'">'+latest.date.replaceAll('-','.')+'</time><p class="latest-focus-line">'+latest.title+'</p>' :
    '<h2>'+edition.label+'首期筹备中</h2><p>首期发布后，可从这里进入阅读。</p>';
  const template = await readFile('daily.html','utf8');
  const skyline = voices ? '' : (await readFile('daily-boston.html','utf8')).match(/<svg aria-hidden="true" viewBox="0 0 1264 250"[\s\S]*?<\/svg>/)?.[0] || '';
  const banner = voices ? '影响力·亚裔之声' : '影响力·每日必读';
  const intro = voices ? '记录亚裔社区的声音与行动。' : '波士顿版';
  const page = template.replaceAll('每日必读·国际｜IMPACTONE',label+'｜IMPACTONE')
    .replace(/<meta\s+name="description"[^>]*>/,'<meta name="description" content="'+label+'最新一期与往期目录">')
    .replace('每天5分钟，看懂真正重要的变化。',label+'最新一期与往期目录')
    .replaceAll('href="daily.html" class="active"','href="daily.html"')
    .replace('每日必读国际版',label).replace('<h1>影响力·每日必读</h1>','<h1>'+banner+'</h1>')
    .replace('筛选全球资讯，把握天下大势。',intro)
    .replace('<div class="daily-masthead-copy">',skyline.replace('<svg ','<svg style="position:absolute;bottom:0;right:0;width:44%;pointer-events:none" ')+'<div class="daily-masthead-copy">')
    .replace(/<section class="latest-entry[\s\S]*?<!-- =========================\s+NEWSLETTER/,()=> 
      '<section class="latest-entry latest-launch"><div class="wrap narrow"><div data-daily-latest>'+entry+'</div></div></section>'+
      (latest ? '<section class="section soft edition-archive"><div class="wrap narrow"><h2>往期'+label+'</h2><div class="daily-archive">'+(rows||'<p>暂无往期。</p>')+'</div></div></section>' : '')+
      '<!-- =========================\n     NEWSLETTER')
    .replace(/<script src="(?:edition-index|daily-auto)\.js[^>]*><\/script>/g,'');
  if (!page.includes(entry) || page.includes('data-daily-archive')) throw Error('Invalid directory '+label);
  await writeFile(edition.href.slice(1), page);
}
for (const e of editions.filter(e=>['voices','boston'].includes(e.key))) await makeDirectory(e);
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
    const labels = ['Global', 'New York', 'Boston', ...(tabs.children.length === 5 ? ['DC'] : []), 'Asian Voices'];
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
  const reading = path.startsWith('daily/');
  const tabs = editions.filter(e => e.key !== 'dc' || current === 'dc' || (reading && e.latest)).map(e =>
    '<a href="' + ((reading && e.latest) || e.href) + '"' + (e.key === current ? ' aria-current="page"' : '') + '>' + (e.key === 'dc' ? '华盛顿' : e.label) + '</a>'
  ).join('');
  const languages = [['zh-CN','中文'],['en','English'],['es','Español']].map(([lang,label]) => {
    const url = lang === 'zh-CN' ? source : 'https://translate.google.com/translate?sl=zh-CN&amp;tl=' + lang + '&amp;u=' + encodeURIComponent(source);
    return '<a href="' + url + '" lang="' + lang + '" hreflang="' + lang + '"' + (lang === 'zh-CN' ? '' : ' title="Google 网页翻译"') + '>' + label + '</a>';
  }).join('');
  return '<!--edition-switch--><div class="io-editions"><nav class="io-edition-tabs" aria-label="全球与地区">' + tabs + '</nav><nav class="io-language-tabs notranslate" translate="no" data-article="' + new URL(source).pathname + '" aria-label="阅读语言">' + languages + (world ? fontTool : '<small>外语版 · Google 翻译</small>') + '</nav></div><script>(' + languageNavigation.toString() + ')();</script><!--/edition-switch-->';
}
async function insert(path, current, anchor) {
  let html = await readFile(path, 'utf8');
  if (['boston','voices'].includes(current) && !/class="(?:io-home-row|io-directory-home)"/.test(html)) {
    html = html.replace('</head>', homeStyle+'</head>');
    html = path.startsWith('daily/') ? html.replace(/<main\b[^>]*>/i, match => match+homeButton) : html.replace(/<main\b/i,homeButton+'<main');
  }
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
      '<div class="world-title">影响力·每日必读</div><div class="world-line">筛选全球资讯，把握天下大势。</div>' +
      '<div class="world-date">' + date + '</div></header>';
    html = html.replace(/<header class="brand-block">[\s\S]*?<\/header>/, mast + tools);
    anchor = /<header class="io-world-mast">[\s\S]*?<\/header>/;
  }
  if (current === 'dc' || (path.startsWith('daily/') && editions.some(e=>e.key==='dc' && e.latest))) {
    html = html.replace('</head>', '<style>.io-editions .io-edition-tabs a{flex:1 0 auto!important;padding-inline:4px!important;font-size:clamp(13px,3.5vw,20px)!important}</style></head>');
  }
  const menu = controls(path, current, world, fontTool);
  let updated = marker.test(html) ? html.replace(marker, menu) : html.replace(anchor, '$&' + menu);
  if (!updated.includes(menu)) throw new Error('Missing edition menu anchor: ' + path);
  if (!updated.includes('href="/edition-switch.css"')) updated = updated.replace('</head>', '<link rel="stylesheet" href="/edition-switch.css?v=world3"></head>');
  await writeFile(path, updated);
}
await insert('index.html', '', /<main\b[^>]*>/i);
await insert('daily-dc.html', 'dc', /<\/header>/i);
await insert('daily-boston.html', 'boston', /<main\b[^>]*>/i);
await insert('daily-voices.html', 'voices', /<main\b[^>]*>/i);
for (const edition of editions) {
  for (const name of names.filter(n => edition.pattern.test(n))) {
    const path = 'daily/' + name;
    const html = await readFile(path, 'utf8');
    if (/<header\b[^>]*class=["']brand-block["']/i.test(html)) {
      await insert(path, edition.key, /<header\b[^>]*class=["']brand-block["'][^>]*>[\s\S]*?<\/header>/i);
    } else if (/<main\b/i.test(html)) {
      await insert(path, edition.key, html.includes(homeButton) ? /<div class="io-directory-home">[\s\S]*?<\/div>/ : /<main\b[^>]*>/i);
    }
  }
}

await insert('daily.html', 'global', /<main\b[^>]*>/i);

await insert('daily-ny.html', 'ny', /<main\b[^>]*>/i);

// Keep the existing global and NY archive renderers in sync with published files.
for (const edition of editions.slice(0,2)) {
  const file = edition.key === 'ny' ? 'daily-ny-auto.js' : 'daily-auto.js';
  const script = await readFile(file,'utf8');
  const issues = names.filter(n=>edition.pattern.test(n)).reverse();
  const updated = script.replace(/return \["\d{4}-[^\]]+\](?=\.map\(name =>)/,()=> 'return '+JSON.stringify(issues));
  await writeFile(file,updated);
  const path = edition.href.slice(1);
  const page = await readFile(path,'utf8');
  await writeFile(path,page.replace(new RegExp(file+'[?][^"]*','g'),file+'?v=archive-'+issues[0]+'-'+issues.length));
}
