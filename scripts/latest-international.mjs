import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export function newYorkDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const value = type => parts.find(part => part.type === type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function latestInternationalIssue(names, today) {
  return names.filter(name => {
    const match = /^(\d{4}-\d{2}-\d{2})\.html$/.exec(name);
    if (!match || match[1] > today) return false;
    const date = new Date(match[1] + 'T00:00:00Z');
    return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === match[1];
  }).sort().at(-1) || null;
}

export function renderInternationalEntry(issue) {
  if (!/^\d{4}-\d{2}-\d{2}\.html$/.test(issue)) throw new Error('Invalid international issue');
  const target = '/daily/' + issue + '?from=qr';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta http-equiv="Cache-Control" content="no-store">
<title>正在打开国际版｜IMPACTONE</title>
<link rel="canonical" href="https://www.impactone.news${target}">
<script>location.replace(${JSON.stringify(target)});</script>
<meta http-equiv="refresh" content="0;url=${target}">
<style>body{font:18px/1.8 system-ui,sans-serif;background:#fff;color:#001b40;text-align:center;padding:15vh 24px}a{color:#001b40}</style>
</head>
<body><p>正在打开最新国际版……</p><p><a href="${target}">阅读《影响力·每日必读》国际版</a></p></body>
</html>
`;
}

export async function writeLatestInternationalEntry({ root = '.', now = new Date() } = {}) {
  const today = newYorkDate(now);
  const names = await readdir(join(root, 'daily'));
  const issue = latestInternationalIssue(names, today);
  if (!issue) throw new Error('No published international daily issue is available');
  await writeFile(join(root, 'today.html'), renderInternationalEntry(issue), 'utf8');
  console.log('Fixed daily QR entry: today.html -> daily/' + issue);
}
