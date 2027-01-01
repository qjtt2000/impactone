(() => {
  const OWNER = 'qjtt2000';
  const REPO = 'impactone';
  const BRANCH = 'main';

  const API =
    `https://api.github.com/repos/${OWNER}/${REPO}/contents/daily?ref=${BRANCH}`;

  const RAW = 'daily/';

  /*
   * 只识别纽约版：
   *
   * 2026-09-24-ny.html
   * 2026-09-25-ny.html
   * 2026-09-26-ny.html
   *
   * 不会识别国际版：
   * 2026-09-26.html
   */
  const ISSUE_RE =
    /^(\d{4})-(\d{2})-(\d{2})-ny\.html$/;


  const esc = s =>
    String(s || '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[c]);


  const clean = s =>
    String(s || '')
      .replace(/\s+/g, ' ')
      .trim();


  const dot = i =>
    `${i.y}.${i.m}.${i.d}`;


  /*
   * 从 GitHub daily 文件夹读取
   * 所有纽约版日报。
   */
  async function issues() {
    return ["2027-01-01-ny.html","2026-12-31-ny.html","2026-12-30-ny.html","2026-12-29-ny.html","2026-12-28-ny.html","2026-12-27-ny.html","2026-12-26-ny.html","2026-12-25-ny.html","2026-12-24-ny.html","2026-12-23-ny.html","2026-12-22-ny.html","2026-12-21-ny.html","2026-12-20-ny.html","2026-12-19-ny.html","2026-12-18-ny.html","2026-12-17-ny.html","2026-12-16-ny.html","2026-12-15-ny.html","2026-12-14-ny.html","2026-12-13-ny.html","2026-12-12-ny.html","2026-12-11-ny.html","2026-12-10-ny.html","2026-12-09-ny.html","2026-12-08-ny.html","2026-12-07-ny.html","2026-12-06-ny.html","2026-12-05-ny.html","2026-12-04-ny.html","2026-12-03-ny.html","2026-12-02-ny.html","2026-12-01-ny.html","2026-11-30-ny.html","2026-11-29-ny.html","2026-11-28-ny.html","2026-11-27-ny.html","2026-11-26-ny.html","2026-11-25-ny.html","2026-11-24-ny.html","2026-11-23-ny.html","2026-11-22-ny.html","2026-11-21-ny.html","2026-11-20-ny.html","2026-11-19-ny.html","2026-11-18-ny.html","2026-11-17-ny.html","2026-11-16-ny.html","2026-11-15-ny.html","2026-11-14-ny.html","2026-11-13-ny.html","2026-11-12-ny.html","2026-11-11-ny.html","2026-10-06-ny.html","2026-10-05-ny.html","2026-10-02-ny.html","2026-10-01-ny.html","2026-09-30-ny.html","2026-09-29-ny.html","2026-09-28-ny.html","2026-09-27-ny.html","2026-09-26-ny.html","2026-09-25-ny.html","2026-09-24-ny.html"].map(name => {
      const m = ISSUE_RE.exec(name);
      return {name, y:m[1], m:m[2], d:m[3]};
    }).sort((a,b)=>b.name.localeCompare(a.name));
  }


  /*
   * 读取某一期纽约日报。
   */
  async function issueDoc(i) {
    const r = await fetch(
      RAW + i.name,
      {
        cache: 'no-store'
      }
    );

    if (!r.ok) {
      throw new Error(
        `Issue ${r.status}`
      );
    }

    return new DOMParser()
      .parseFromString(
        await r.text(),
        'text/html'
      );
  }


  /*
   * 如果以后首页加入纽约日报自动摘要，
   * 这里可以自动读取最新一期4条焦点。
   *
   * 只有页面存在 #daily-ny-auto
   * 才会运行，因此不会影响当前首页。
   */
  async function renderHome(list) {
    const root =
      document.querySelector(
        '#daily-ny-auto'
      );

    if (
      !root ||
      !list.length
    ) {
      return;
    }

    const latest =
      list[0];

    const doc =
      await issueDoc(latest);


    const latestDate =
      root.querySelector(
        '[data-latest-date]'
      );

    if (latestDate) {
      latestDate.textContent =
        dot(latest);
    }


    const target =
      root.querySelector(
        '[data-latest-stories]'
      );

    if (target) {
      target.innerHTML = '';

      [...doc.querySelectorAll('.story')]
        .slice(0, 4)
        .forEach(
          (story, idx) => {

            const title =
              clean(
                story
                  .querySelector('h3')
                  ?.textContent
              );


            const p =
              [
                ...story.querySelectorAll(
                  'p'
                )
              ].find(el =>
                !el.classList.contains(
                  'analysis'
                ) &&
                !/^\s*来源[｜|]/.test(
                  el.textContent
                )
              );


            const summary =
              clean(
                p?.textContent
              );


            let analysis =
              clean(
                story
                  .querySelector(
                    '.analysis'
                  )
                  ?.textContent
              );


            analysis =
              analysis.replace(
                /^观察[｜|]\s*/,
                ''
              );


            const article =
              document.createElement(
                'article'
              );

            article.className =
              'brief';


            article.innerHTML = `
              <span class="number">
                ${String(idx + 1)
                  .padStart(2, '0')}
              </span>

              <div>

                <h3>
                  ${esc(title)}
                </h3>

                <p>
                  ${esc(summary)}
                </p>

                ${
                  analysis
                    ? `
                      <small>
                        <b>观察：</b>
                        ${esc(analysis)}
                      </small>
                    `
                    : ''
                }

              </div>
            `;


            target.appendChild(
              article
            );
          }
        );
    }


    const a =
      root.querySelector(
        '[data-latest-link]'
      );


    if (a) {
      a.href =
        `daily/${latest.name}`;

      a.textContent =
        `阅读${Number(latest.m)}月${Number(latest.d)}日完整纽约日报 →`;
    }
  }


  /*
   * 渲染纽约日报目录页：
   *
   * 最新一期
   * +
   * 往期纽约日报
   */
  /*
   * 初始化
   */
  async function init() {
    try {

      const list =
        await issues();


      /*
       * 如果以后首页加入纽约版自动摘要，
       * 自动读取。
       */
      await renderHome(list);


      /*
       * 渲染 daily-ny.html
       */
      await window.impactoneRenderEditionIndex?.(list, issueDoc, '影响力·每日必读·纽约');

    } catch (err) {

      console.error(
        'IMPACTONE New York daily auto update failed:',
        err
      );

    }
  }


  if (
    document.readyState ===
    'loading'
  ) {

    document.addEventListener(
      'DOMContentLoaded',
      init
    );

  } else {

    init();

  }

})();
