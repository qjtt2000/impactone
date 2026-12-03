(() => {
  const RAW = 'daily/';
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const dot = issue => `${issue.y}.${issue.m}.${issue.d}`;

  async function focusPreview(issue, issueDoc) {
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

  async function renderEditionIndex(list, issueDoc, label) {
    const card = document.querySelector('[data-daily-latest]');
    const archive = document.querySelector('[data-daily-archive]');
    if (!card || !archive || !list.length) return;

    const [latest, ...backIssues] = list;
    const link = card.querySelector('[data-latest-link]');
    const date = card.querySelector('[data-latest-date]');
    const focusLine = card.querySelector('[data-latest-focus]');
    const more = document.querySelector('[data-more-editions]');
    const latestHref = RAW + latest.name;
    if (link.getAttribute('href') !== latestHref) {
      link.href = latestHref;
      date.dateTime = latest.name.slice(0, 10);
      date.textContent = dot(latest);
      focusLine.hidden = true;
    }
    const latestPreview = focusPreview(latest, issueDoc).then(preview => {
      if (preview.title) {
        focusLine.textContent = '本期焦点 · ' + preview.title;
        focusLine.hidden = false;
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
          <div class="archive-content">
            <span class="archive-year">${issue.y}</span>
            <time class="archive-mobile-date" datetime="${issue.name.slice(0, 10)}">${dot(issue)}</time>
            <h3>${label}</h3>
          </div>
          <span class="archive-arrow" aria-hidden="true">→</span>`;
        archive.appendChild(item);
        return item;
      });
      await Promise.allSettled(batch.map(async (issue, index) => {
        const preview = await focusPreview(issue, issueDoc);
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


  window.impactoneRenderEditionIndex = renderEditionIndex;
})();
