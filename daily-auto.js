(() => {
  const OWNER = 'qjtt2000';
  const REPO = 'impactone';
  const BRANCH = 'main';

  const API =
    `https://api.github.com/repos/${OWNER}/${REPO}/contents/daily?ref=${BRANCH}`;

  const RAW = 'daily/';

  const ISSUE_RE =
    /^(\d{4})-(\d{2})-(\d{2})\.html$/;

  const esc = s =>
    String(s || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);

  const clean = s =>
    String(s || '').replace(/\s+/g, ' ').trim();

  const dot = i =>
    `${i.y}.${i.m}.${i.d}`;

  async function issues() {
    return ["2026-12-02.html","2026-12-01.html","2026-11-30.html","2026-11-29.html","2026-11-28.html","2026-11-27.html","2026-11-26.html","2026-11-25.html","2026-11-24.html","2026-11-23.html","2026-11-22.html","2026-11-21.html","2026-11-20.html","2026-11-19.html","2026-11-18.html","2026-11-17.html","2026-11-16.html","2026-11-15.html","2026-11-14.html","2026-11-13.html","2026-11-12.html","2026-11-11.html","2026-09-24.html","2026-09-25.html","2026-09-26.html","2026-09-27.html","2026-09-28.html","2026-09-29.html","2026-09-30.html","2026-10-01.html","2026-10-02.html","2026-10-05.html","2026-10-06.html"].map(name => {
      const m = ISSUE_RE.exec(name);
      return {name, y:m[1], m:m[2], d:m[3]};
    }).sort((a,b) => b.name.localeCompare(a.name));
  }

  async function issueDoc(i) {
    const r = await fetch(
      RAW + i.name,
      { cache: 'no-store' }
    );

    if (!r.ok) {
      throw new Error(`Issue ${r.status}`);
    }

    return new DOMParser().parseFromString(
      await r.text(),
      'text/html'
    );
  }

  async function renderHome(list) {
    const root =
      document.querySelector('#daily-auto');

    if (!root || !list.length) return;

    const latest = list[0];
    const doc = await issueDoc(latest);

    root
      .querySelector('[data-latest-date]')
      .textContent = dot(latest);

    const target =
      root.querySelector('[data-latest-stories]');

    target.innerHTML = '';

    [...doc.querySelectorAll('.story')]
      .slice(0, 4)
      .forEach((story, idx) => {

        const title = clean(
          story.querySelector('h3')?.textContent
        );

        const p =
          [...story.querySelectorAll('p')]
            .find(el =>
              !el.classList.contains('analysis') &&
              !/^\s*来源[｜|]/.test(el.textContent)
            );

        const summary =
          clean(p?.textContent);

        let analysis =
          clean(
            story.querySelector('.analysis')
              ?.textContent
          );

        analysis =
          analysis.replace(
            /^观察[｜|]\s*/,
            ''
          );

        const article =
          document.createElement('article');

        article.className = 'brief';

        article.innerHTML = `
          <span class="number">
            ${String(idx + 1).padStart(2, '0')}
          </span>

          <div>
            <h3>${esc(title)}</h3>

            <p>${esc(summary)}</p>

            ${
              analysis
                ? `<small>
                     <b>观察：</b>
                     ${esc(analysis)}
                   </small>`
                : ''
            }
          </div>
        `;

        target.appendChild(article);
      });

    const a =
      root.querySelector(
        '[data-latest-link]'
      );

    a.href =
      `daily/${latest.name}`;

    a.textContent =
      `阅读${Number(latest.m)}月${Number(latest.d)}日完整国际日报 →`;
  }

  async function focusPreview(issue) {
    const doc = await issueDoc(issue);
    const story = doc.querySelector('article.story, article.focus-item, .focus-item, .story');
    const title = clean(story?.querySelector('h3, h2')?.textContent);
    const summary = clean([...story?.querySelectorAll('p') || []].find(p =>
      !p.classList.contains('analysis') && !/^来源[｜|：:]/.test(clean(p.textContent))
    )?.textContent);
    const firstSentence = summary.match(/^[^。！？]+[。！？]/)?.[0] || summary;
    const source = story?.querySelector('figure img, img')?.getAttribute('src');
    const photo = source && new URL(source, new URL(RAW + issue.name, document.baseURI));
    return {
      title,
      summary: firstSentence.length > 84 ? firstSentence.slice(0, 83) + '…' : firstSentence,
      photo: photo && /^https?:$/.test(photo.protocol) ? photo.href : null
    };
  }

  async function renderDaily(list) {
    const card = document.querySelector('[data-daily-latest]');
    const archive = document.querySelector('[data-daily-archive]');
    if (!card || !archive || !list.length) return;

    const [latest, ...backIssues] = list;
    const link = card.querySelector('[data-latest-link]');
    const date = card.querySelector('[data-latest-date]');
    const headline = card.querySelector('[data-latest-headline]');
    const summary = card.querySelector('[data-latest-summary]');
    const thumb = card.querySelector('.latest-thumb');
    const more = document.querySelector('[data-more-editions]');
    const latestHref = RAW + latest.name;
    if (link.getAttribute('href') !== latestHref) {
      link.href = latestHref;
      date.dateTime = latest.name.slice(0, 10);
      date.textContent = dot(latest);
      headline.textContent = '影响力·每日必读·国际';
      summary.textContent = '';
      thumb.hidden = true;
    }
    thumb.addEventListener('error', () => { thumb.hidden = true; });
    const latestPreview = focusPreview(latest).then(preview => {
      if (preview.title) headline.textContent = preview.title;
      if (preview.summary) summary.textContent = preview.summary;
      if (preview.photo) {
        thumb.src = preview.photo;
        thumb.hidden = false;
      }
    }).catch(() => {});

    archive.replaceChildren();
    let shown = 0;
    async function showMore() {
      const batch = backIssues.slice(shown, shown + 6);
      shown += batch.length;
      more.hidden = shown >= backIssues.length;
      if (!batch.length) return;
      more.disabled = true;
      const entries = batch.map(issue => {
        const item = document.createElement('a');
        item.className = 'daily-archive-item';
        item.href = RAW + issue.name;
        item.innerHTML = `
          <span class="archive-date">${issue.m}.${issue.d}</span>
          <div class="archive-content"><span>${issue.y}</span><h3>影响力·每日必读·国际</h3></div>
          <span class="archive-arrow" aria-hidden="true">→</span>`;
        archive.appendChild(item);
        return item;
      });
      await Promise.allSettled(batch.map(async (issue, index) => {
        const preview = await focusPreview(issue);
        const item = entries[index];
        const copy = item.querySelector('.archive-content');
        if (preview.title) copy.querySelector('h3').textContent = preview.title;
        if (preview.summary) {
          const p = document.createElement('p');
          p.textContent = preview.summary;
          copy.append(p);
        }
        if (preview.photo) {
          const img = document.createElement('img');
          img.className = 'archive-thumb';
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          img.addEventListener('error', () => img.remove(), { once: true });
          img.src = preview.photo;
          item.append(img);
        }
      }));
      more.disabled = false;
    }
    more.addEventListener('click', showMore);
    await Promise.all([latestPreview, showMore()]);
  }

  async function init() {
    try {
      const list = await issues();

      await renderHome(list);

      await renderDaily(list);

    } catch (err) {
      console.error(
        'IMPACTONE daily auto update failed:',
        err
      );
    }
  }

  if (
    document.readyState === 'loading'
  ) {
    document.addEventListener(
      'DOMContentLoaded',
      init
    );
  } else {
    init();
  }
})();







