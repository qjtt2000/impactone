import { put } from '@vercel/blob';
const dayFormat = new Intl.DateTimeFormat('en-CA',{ timeZone:'America/New_York', year:'numeric', month:'2-digit', day:'2-digit' });
export default async function handler(req,res) {
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).end();
  if(req.headers.origin!=='https://www.impactone.news') return res.status(403).end();
  const ua=req.headers['user-agent']||'';
  if(!ua || /bot\b|spider|crawler|facebookexternalhit|headless|preview/i.test(ua) || req.headers.dnt==='1'||req.headers['sec-gpc']==='1') return res.status(204).end();
  const {issue,visitor,event,source,group,facebook}=req.body||{};
  if(typeof issue!=='string'|| !/^\d{4}-\d\d-\d\d(?:-ny-special|-ny|-boston)?$/.test(issue) ||
     ![visitor,event].every(x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)) ||
     !['wecom','wechat','facebook','untagged'].includes(source) ||
     !(group==='none'||source==='wecom'&&typeof group==='string'&&/^biz\d{1,4}$/.test(group))) return res.status(400).end();
  const app=/wxwork|wecom/i.test(ua)?'wecom':/MicroMessenger/i.test(ua)?'wechat':/FBAN|FBAV|FB_IAB/i.test(ua)||facebook===true?'facebook':'other';
  const key=['daily-reads',dayFormat.format(new Date()),issue,app,source,group,visitor,event+'.txt'].join('/');
  try {
    await put(key,'1',{access:'private',addRandomSuffix:false,allowOverwrite:true});
    return res.status(204).end();
  } catch { return res.status(503).end(); }
}