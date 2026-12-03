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

  const homeBriefPhotos = [
    {
      title: /巴菲特/,
      url: 'https://upload.wikimedia.org/wikipedia/commons/d/d4/Warren_Buffett_at_the_2015_SelectUSA_Investment_Summit_%28cropped%29.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Warren_Buffett_at_the_2015_SelectUSA_Investment_Summit_(cropped).jpg',
      credit: '美国国际贸易管理局，2015 年资料照'
    },
    {
      title: /(?:黄仁勋|英伟达).*芯片|芯片.*(?:黄仁勋|英伟达)/,
      url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/03/NVIDIA_GPU.jpg/330px-NVIDIA_GPU.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:NVIDIA_GPU.jpg',
      credit: '英伟达 GPU 资料照，Mickael Courtiade，CC BY 2.0，裁切显示'
    },
    {
      title: /美股|纽约证券交易所/,
      url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/71/Sign_of_the_New_York_Stock_Exchange%2C_Broad_Street.jpg/330px-Sign_of_the_New_York_Stock_Exchange%2C_Broad_Street.jpg',
      page: 'https://commons.wikimedia.org/wiki/File:Sign_of_the_New_York_Stock_Exchange,_Broad_Street.jpg',
      credit: '纽约证券交易所资料照，Billie Grace Ward，CC0'
    }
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

        const issueUrl = new URL(RAW + latest.name, document.baseURI);
        const source = story.querySelector('figure img, img')?.getAttribute('src');
        const relatedPhoto = homeBriefPhotos.find(photo => photo.title.test(title));
        const fallback = 'images/brand/impactone-navy-logo.png';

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
          image.src = photo?.url || fallback;
          image.classList.toggle('brief-image-fallback', !photo);
          figure.querySelector('figcaption')?.remove();
          if (photo?.credit) {
            const caption = document.createElement('figcaption');
            const credit = document.createElement('a');
            credit.href = photo.page;
            credit.textContent = '配图来源';
            credit.setAttribute('aria-label', photo.credit);
            credit.title = photo.credit;
            caption.append(credit);
            figure.append(caption);
          }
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
        usePhoto(issueImage || relatedPhoto);
        article.querySelector('div').prepend(figure);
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







