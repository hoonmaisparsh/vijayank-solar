const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const PORT = process.env.PORT || 3000, PASS = process.env.ADMIN_PASSWORD;
const DB = path.join(__dirname, 'data', 'visits.json');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const USE_SUPABASE = !!(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const STATUSES = ['New', 'Scheduled', 'Completed', 'Cancelled'];
const FILES = { '/': 'index.html', '/admin': 'admin.html', '/style.css': 'style.css', '/logo.jpg': 'logo.jpg' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.jpg': 'image/jpeg' };

const load = () => fs.existsSync(DB) ? JSON.parse(fs.readFileSync(DB, 'utf8')) : [];
const save = v => { fs.mkdirSync(path.dirname(DB), { recursive: true }); fs.writeFileSync(DB, JSON.stringify(v, null, 2)); };
const supabaseRequest = async (pathname, options = {}) => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${pathname}`, {
    ...options,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${await r.text()}`);
  const text = await r.text();
  return text ? JSON.parse(text) : null;
};
const listVisits = () => USE_SUPABASE
  ? supabaseRequest('visits?select=*&order=created.desc')
  : Promise.resolve(load());
const createVisit = visit => USE_SUPABASE
  ? supabaseRequest('visits', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(visit) })
  : Promise.resolve(save([...load(), visit]));
const updateVisit = async (id, status) => {
  if (!USE_SUPABASE) {
    const all = load(), visit = all.find(x => x.id === id);
    if (!visit) return null;
    visit.status = status;
    save(all);
    return visit;
  }
  const rows = await supabaseRequest(`visits?id=eq.${encodeURIComponent(id)}&select=*`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: JSON.stringify({ status })
  });
  return rows[0] || null;
};
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)); };
const isAdmin = req => {
  const a = Buffer.from(req.headers['x-admin-password'] || ''), b = Buffer.from(PASS || '');
  return !!PASS && a.length === b.length && crypto.timingSafeEqual(a, b);
};
const readBody = req => new Promise((ok, fail) => {
  let s = '';
  req.on('data', c => { s += c; if (s.length > 10000) req.destroy(); });
  req.on('end', () => { try { ok(JSON.parse(s) || {}); } catch (e) { fail(e); } });
});
const clean = v => String(v || '').trim().slice(0, 300);

http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];
    if (req.method === 'GET' && FILES[url]) {
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(FILES[url])] });
      return res.end(fs.readFileSync(path.join(__dirname, 'public', FILES[url])));
    }
    if (url === '/api/visits' && req.method === 'POST') {
      const b = await readBody(req), v = {};
      for (const k of ['name', 'phone', 'email', 'address', 'property', 'bill', 'date', 'message']) v[k] = clean(b[k]);
      if (!v.name || !/^[+\d][\d\s-]{7,}$/.test(v.phone) || !v.address || !/^\d{4}-\d{2}-\d{2}$/.test(v.date))
        return send(res, 400, { error: 'Enter your name, a valid phone number, address and visit date.' });
      await createVisit({ id: crypto.randomUUID(), ...v, status: 'New', created: new Date().toISOString() });
      return send(res, 201, { ok: true });
    }
    if (url.startsWith('/api/visits')) {
      if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password.' });
      if (req.method === 'GET') return send(res, 200, await listVisits());
      if (req.method === 'PATCH') {
        const b = await readBody(req);
        if (!STATUSES.includes(b.status)) return send(res, 400, { error: 'Invalid update.' });
        const visit = await updateVisit(url.split('/')[3], b.status);
        if (!visit) return send(res, 400, { error: 'Invalid update.' });
        return send(res, 200, visit);
      }
    }
    send(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error(error);
    send(res, 400, { error: 'Bad request' });
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT} (${USE_SUPABASE ? 'Supabase' : 'local JSON'} storage)` + (PASS ? '' : ' - set ADMIN_PASSWORD to enable admin')));
