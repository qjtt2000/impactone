const { randomUUID } = require('node:crypto');
const branch = 'reader-comments';
const git = 'https://api.github.com/repos/qjtt2000/impactone/contents';


const raw = 'https://raw.githubusercontent.com/qjtt2000/impactone/' + branch;
function checked(data) {
  if (!Array.isArray(data)) throw new Error('Invalid comment archive');
  return data;
}

// A public archive read must not depend on a working write credential.
async function readArchive(path, token) {
  const headers = { Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  try {
    const response = await fetch(git + path + '?ref=' + branch, {
      headers, cache: 'no-store', signal: AbortSignal.timeout(4000)
    });
    if (response.ok) {
      const file = await response.json();
      const rows = checked(JSON.parse(Buffer.from(file.content, 'base64').toString('utf8')));
      return { rows, sha: file.sha, writable: !!(token && file.sha) };
    }
    if (response.status === 404 && !token) return { rows: [] };
  } catch (err) {
    console.warn('Comments archive read', err.name);
  }
  const fallback = await fetch(raw + path + '?v=' + Math.floor(Date.now()/30000), {
    cache: 'no-store', signal: AbortSignal.timeout(4000)
  });
  if (fallback.status === 404) return { rows: [], writable: !!token };
  if (!fallback.ok) throw new Error('Public archive unavailable');
  return { rows: checked(await fallback.json()) };
}

// Keep fallback reader submissions separate. Never replace an unread archive.
async function readSupplement(path) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { get } = await import('@vercel/blob');
  const result = await get(path, { access: 'private', useCache: false });
  if (!result) return { rows: [], likes: {} };
  const data = await new Response(result.stream).json();
  checked(data.rows);
  if (!result.blob.etag || !data.likes) throw new Error('Invalid supplement');
  return { ...data, etag: result.blob.etag };
}

async function writeSupplement(path, data, created, likeId) {
  if (likeId) data.likes[likeId] = (data.likes[likeId] || 0) + 1;
  else data.rows.unshift(created);
  const content = JSON.stringify({ rows: data.rows, likes: data.likes });
  if (Buffer.byteLength(content) >= 1000000) throw new Error('Comment limit');
  const { put } = await import('@vercel/blob');
  await put(path, content, {
    access: 'private', addRandomSuffix: false, contentType: 'application/json',
    allowOverwrite: !!data.etag, ...(data.etag ? { ifMatch: data.etag } : {})
  });
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const isPost = req.method === 'POST';
  if (isPost && !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) {
    return res.status(415).json({ error: 'Expected JSON' });
  }
  const body = req.body || {};
  const issue = isPost ? body.issue : req.query.issue;
  if (typeof issue !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:-ny(?:-special)?|\.A)?$/.test(issue)) {
    return res.status(400).json({ error: 'Invalid issue' });
  }

  const isLike = isPost && body.action === 'like';
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  if (isLike && (typeof body.id !== 'string' || !/^[a-f0-9-]{36}$/.test(body.id))) {
    return res.status(400).json({ error: 'Invalid comment ID' });
  }
  if (isPost && !isLike && (!name || !text || name.length > 60 || text.length > 2000)) {
    return res.status(400).json({ error: 'Invalid name or comment' });
  }

  const token = process.env.COMMENTS_GITHUB_TOKEN?.trim();
  const path = '/comments/' + issue + '.json';
  const supplementPath = 'reader-comments/' + issue + '.json';
  const created = { id: randomUUID(), name, text, time: Date.now(), likes: 0, pending: false };
  const success = () => res.status(isLike ? 200 : 201).json(isLike ? { ok: true } : created);
  try {
    for (let attempt = 0; attempt < 4; attempt++) {
      const [archive, extra] = await Promise.allSettled([
        readArchive(path, token), readSupplement(supplementPath)
      ]);
      if (archive.status === 'rejected') throw archive.reason;
      const { rows, sha, writable } = archive.value;
      const supplement = extra.value;
      if (extra.status === 'rejected') {
        console.warn('Comment supplement read', extra.reason.name);
        if (!rows.length) throw extra.reason;
      }
      if (!isPost) {
        const comments = rows.concat(supplement?.rows || []);
        comments.sort((a,b) => b.time - a.time);
        return res.status(200).json(comments.map(c => ({
          ...c, pending: false, likes: Number(c.likes || 0) + (supplement?.likes[c.id] || 0)
        })));
      }
      const target = isLike && rows.find(c => c.id === body.id);
      if (isLike && !target && !supplement?.rows.some(c => c.id === body.id)) {
        return res.status(404).json({ error: 'Comment not found' });
      }
      if (writable && (!isLike || target)) {
        if (target) target.likes = Number(target.likes || 0) + 1;
        else rows.unshift(created);
        const content = Buffer.from(JSON.stringify(rows, null, 2) + '\n', 'utf8');
        if (content.length >= 1000000) return res.status(507).json({ error: 'Issue archive is full' });
        const write = await fetch(git + path, {
          method: 'PUT',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          signal: AbortSignal.timeout(4000),
          body: JSON.stringify({ branch, sha, content: content.toString('base64'),
            message: (isLike ? 'Update comment like for ' : 'Record reader comment for ') + issue })
        });
        if (write.ok) return success();
        if ([409,422].includes(write.status)) continue;
        // Never repeat an ambiguous write to a second store.
        if (![401,403,404].includes(write.status)) throw new Error('Archive write failed');
      }
      if (!supplement) throw new Error('No comment writer available');
      try {
        await writeSupplement(supplementPath, supplement, created, isLike && body.id);
        return success();
      } catch (err) {
        if (['BlobPreconditionFailedError','BlobAlreadyExistsError'].includes(err.name)) continue;
        throw err;
      }
    }
  } catch (err) {
    console.error('Comments unavailable:', err.name);
  }
  return res.status(503).json({ error: 'Comments unavailable' });
};
