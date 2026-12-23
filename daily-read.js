(() => {
  const path = location.pathname;
  if (location.hostname !== 'www.impactone.news' || window.top !== window ||
      navigator.webdriver || navigator.globalPrivacyControl || navigator.doNotTrack === '1' ||
      !/^\/daily\/\d{4}-\d\d-\d\d(?:-ny-special|-ny|-boston)?\.html$/.test(path)) return;
  function record() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange', record);
    const id = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x=>x.toString(16).padStart(2,'0')).join('');
    const day = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    let visitor = id();
    try {
      const key = 'ioDailyVisitor';
      const [date, token] = (localStorage.getItem(key)||'').split('/');
      if (date===day && /^[a-f0-9]{32}$/.test(token)) visitor=token;
      else localStorage.setItem(key,day+'/'+visitor);
    } catch {}
    const q = new URLSearchParams(location.search);
    let source = (q.get('utm_source')||'').toLowerCase();
    if (!['wecom','wechat','facebook'].includes(source)) source='untagged';
    const group = q.get('utm_content')||'';
    let facebook = false;
    try { facebook = /(^|\.)facebook\.com$/.test(new URL(document.referrer).hostname); } catch {}
    const body = JSON.stringify({issue:path.slice(7,-5),visitor,event:id(),source,
      group:source==='wecom' && /^biz[0-9]{1,4}$/.test(group) ? group : 'none',facebook});
    const send = () => fetch('/api/daily-read',{method:'POST',headers:{'Content-Type':'application/json'},body,keepalive:true,referrerPolicy:'origin'});
    send().then(r=>{if(r.status>=500)return send()}).catch(()=>{});
  }
  document.addEventListener('visibilitychange',record);
  record();
})();