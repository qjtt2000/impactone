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
    return ["2027-01-01.html","2026-12-31.html","2026-12-30.html","2026-12-29.html","2026-12-28.html","2026-12-27.html","2026-12-26.html","2026-12-25.html","2026-12-24.html","2026-12-23.html","2026-12-22.html","2026-12-21.html","2026-12-20.html","2026-12-19.html","2026-12-18.html","2026-12-17.html","2026-12-16.html","2026-12-15.html","2026-12-14.html","2026-12-13.html","2026-12-12.html","2026-12-11.html","2026-12-10.html","2026-12-09.html","2026-12-08.html","2026-12-07.html","2026-12-06.html","2026-12-05.html","2026-12-04.html","2026-12-03.html","2026-12-02.html","2026-12-01.html","2026-11-30.html","2026-11-29.html","2026-11-28.html","2026-11-27.html","2026-11-26.html","2026-11-25.html","2026-11-24.html","2026-11-23.html","2026-11-22.html","2026-11-21.html","2026-11-20.html","2026-11-19.html","2026-11-18.html","2026-11-17.html","2026-11-16.html","2026-11-15.html","2026-11-14.html","2026-11-13.html","2026-11-12.html","2026-11-11.html","2026-09-24.html","2026-09-25.html","2026-09-26.html","2026-09-27.html","2026-09-28.html","2026-09-29.html","2026-09-30.html","2026-10-01.html","2026-10-02.html","2026-10-05.html","2026-10-06.html"].map(name => {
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

  const homeBriefPhotos = [
    { title: /巴菲特/, url: '/images/daily/2026-12-01-buffett-left.jpg' },
    { title: /(?:黄仁勋|英伟达).*芯片|芯片.*(?:黄仁勋|英伟达)/, url: '/images/insights/ai-chip.webp' },
    { title: /美股|纽约证券交易所/, url: '/images/insights/us-stocks.webp' }
  ];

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
      .slice(0, 5)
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

        const issueUrl = new URL(RAW + latest.name, document.baseURI);
        const storyImages = [...story.querySelectorAll('img[src]')];
        const leftImage = storyImages.find(img =>
          /(?:^|[-_/])(?:left|share)(?=[-_.\/]|$)/i.test(img.getAttribute('src'))
        );
        const shareImage = idx === 0
          ? doc.querySelector('meta[property="og:image"]')?.getAttribute('content')
          : null;
        const source = story.getAttribute('data-home-image') || leftImage?.getAttribute('src') || shareImage ||
          storyImages[0]?.getAttribute('src');
        const relatedPhoto = homeBriefPhotos.find(photo => photo.title.test(title));


        const figure = document.createElement('figure');
        figure.className = 'brief-media';
        const anchor = document.createElement('a');
        anchor.href = issueUrl.href;
        anchor.setAttribute('aria-label', '阅读：' + title);
        const image = document.createElement('img');
        image.className = 'brief-image';
        image.alt = '';
        image.width = 144;
        image.height = 144;
        image.loading = 'lazy';
        image.decoding = 'async';

        const usePhoto = photo => {
          if (photo) image.src = photo.url;
          else figure.remove();
        };

        let issueImage;
        if (source) {
          try {
            const url = new URL(source, issueUrl);
            if (['http:', 'https:'].includes(url.protocol)) issueImage = { url: url.href };
          } catch {
            // Use a related photo if the issue contains an invalid image URL.
          }
        }
        image.addEventListener('error', () => {
          if (issueImage && image.src === issueImage.url && relatedPhoto) {
            usePhoto(relatedPhoto);
          } else if (!image.classList.contains('brief-image-fallback')) {
            usePhoto();
          }
        });
        anchor.append(image);
        figure.append(anchor);
        if (issueImage || relatedPhoto) {
          article.querySelector('div').prepend(figure);
          usePhoto(issueImage || relatedPhoto);
        }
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

  async function init() {
    try {
      const list = await issues();

      await renderHome(list);

      await window.impactoneRenderEditionIndex?.(list, issueDoc, '影响力·每日必读·国际');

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
