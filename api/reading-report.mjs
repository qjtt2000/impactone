import { timingSafeEqual, createHash } from 'node:crypto';
import { list } from '@vercel/blob';

const digest = (value) => createHash('sha256').update(value).digest();
const dayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
});

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).end();
  }
  const password = process.env.DAILY_LISTEN_REPORT_PASSWORD;
  if (!password) return res.status(503).send('阅读来源暂不可用。');

  const authorization = req.headers.authorization || '';
  const supplied = authorization.startsWith('Basic ')
    ? Buffer.from(authorization.slice(6), 'base64').toString('utf8')
    : '';
  if (!timingSafeEqual(digest(supplied), digest('impactone:' + password))) {
    res.setHeader('WWW-Authenticate', 'Basic realm="IMPACTONE Listening", charset="UTF-8"');
    return res.status(401).send('请登录查看阅读来源。');
  }

  const today=dayFormat.format(new Date());
  const q=new URL(req.url,'https://www.impactone.news').searchParams;
  const day=/^\d{4}-\d\d-\d\d$/.test(q.get('day'))?q.get('day'):today;
  const editions={all:'全部版别',global:'全球',ny:'纽约',boston:'波士顿','ny-special':'亚裔之声'};
  const edition=Object.hasOwn(editions,q.get('edition')||'')?q.get('edition'):'all';
  const date=/^\d{4}-\d\d-\d\d$/.test(q.get('issue'))?q.get('issue'):'';
  const group=/^\d{1,4}$/.test(q.get('group'))?q.get('group'):'01';
  const labels={wecom:'企业微信',wechat:'个人微信',facebook:'Facebook',other:'其他浏览器或未知',untagged:'未标记'};
  const all=new Set(), apps=new Map(), sources=new Map(), issues=new Map(), groups=new Map(), links=new Map();
  const add=(map,label,id)=>{
    if(!map.has(label)) map.set(label,{pv:0,uv:new Set()});
    if(id){const r=map.get(label);r.pv++;r.uv.add(id)}
  };
  for(const k of ['wecom','wechat','facebook','other'])add(apps,labels[k]);
  let total=0,cursor;
  try {
    do {
      const page=await list({prefix:'daily-reads/'+day+'/',limit:1000,cursor});
      for(const blob of page.blobs){
        const [, ,issue,app,source,biz,id]=blob.pathname.split('/');
        if(!/^\d{4}-\d\d-\d\d(?:-ny-special|-ny|-boston)?$/.test(issue)||!Object.hasOwn(labels,app)||!Object.hasOwn(labels,source)||! /^(none|biz\d{1,4})$/.test(biz))continue;
        const key=issue.slice(11)||'global';
        if((edition!=='all'&&edition!==key)||(date&&issue.slice(0,10)!==date))continue;
        total++;all.add(id);add(apps,labels[app],id);add(sources,labels[source],id);
        add(issues,issue.slice(0,10)+' · '+editions[key],id);
        if(biz!=='none')add(groups,'业务'+biz.slice(3)+' · '+labels[app],id);
        if(source!=='untagged')add(links,labels[source]+' → '+labels[app],id);
      }
      if(!page.hasMore)break;
      if(!page.cursor||page.cursor===cursor)throw Error();
      cursor=page.cursor;
    }while(cursor);
  }catch{return res.status(503).send('暂时无法读取记录，请稍后刷新。')}
  const table=(title,map)=>'<h2>'+title+'</h2><table><tr><th>分类</th><th>浏览</th><th>访客</th><th>浏览占比</th></tr>'+
    ([...map].sort((a,b)=>b[1].pv-a[1].pv).map(([k,r])=>'<tr><td>'+k+'</td><td>'+r.pv+'</td><td>'+r.uv.size+'</td><td>'+(100*r.pv/(total||1)).toFixed(1)+'%</td></tr>').join('')||'<tr><td colspan="4">暂无记录</td></tr>')+'</table>';
  const path='https://www.impactone.news/daily/'+(date||day)+(edition==='global'?'':'-'+edition)+'.html?utm_source=';
  res.setHeader('Content-Type','text/html; charset=utf-8');
  return res.status(200).send(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>IMPACTONE · 阅读来源</title><style>body{background:#f4f6fa;color:#092345;font:15px/1.55 system-ui;margin:0}main{max-width:780px;margin:auto;padding:16px}header{background:#031e42;color:white;padding:20px;border-bottom:4px solid #c7a355}header a{color:#eed391}h1{margin:8px 0;font-size:26px}h2{font-size:19px;margin:24px 0 8px}form{display:flex;flex-wrap:wrap;align-items:end;gap:10px;margin:16px 0}input,select,button{font:inherit;padding:7px;border:1px solid #bdc9d8;border-radius:4px;display:block;min-width:0}button{background:#09396a;color:white}table{background:white;width:100%;border-collapse:collapse}td,th{padding:10px 6px;border-bottom:1px solid #dde4ef;text-align:right}td:first-child,th:first-child{text-align:left}th{background:#e4ebf5}small{display:block;color:#48607a;margin-top:10px}input[readonly]{width:100%;box-sizing:border-box}b{font-size:22px}</style>
<main><header>IMPACTONE　<a href="/api/listening-report">收听汇总</a><h1>阅读来源</h1>${day}　纽约时间</header>
<form><label>阅读日期<input type="date" name="day" value="${day}"></label><label>版别<select name="edition">${Object.entries(editions).map(([k,v])=>'<option value="'+k+'" '+(k===edition?'selected':'')+'>'+v+'</option>').join('')}</select></label><label>刊期（可留空）<input type="date" name="issue" value="${date}"></label><label>分享群编号<input name="group" size="5" maxlength="4" pattern="[0-9]{1,4}" value="${group}"></label><button>查询并生成链接</button></form>
<b>${total}</b> 次浏览　<b>${all.size}</b> 位估算访客
${table('打开环境',apps)}${table('各期浏览',issues)}${table('分享链接来源',sources)}${table('分享渠道 → 打开环境',links)}${table('业务群链接 · 打开环境',groups)}
<small>自 2026-12-23 上线时开始。按页面打开计次，刷新也计入。访客按当天浏览器随机标识估算，分组可能重叠。企业微信按客户端特征识别，Facebook 包括来源网站。链接标记可能随转发保留或丢失，无法确认转发次数。占比按筛选后总浏览计算。</small>
<h2>专属分享链接</h2>${edition==='all'?'<p>选择具体版别和已发布的刊期，输入群编号后点击查询。</p>':'<p>仅分享已发布的刊期，未指定刊期时使用阅读日期。不同群使用不同编号。</p>'+['wecom','wechat','facebook'].map(k=>'<label>'+labels[k]+'<input readonly value="'+path+k+(k==='wecom'?'&amp;utm_content=biz'+group:'')+'"></label>').join('')}
</main></html>`);
}
