const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const rawLine of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (key && process.env[key] === undefined) process.env[key] = val;
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const PORT = process.env.PORT || 3000;
const PASS = process.env.ADMIN_PASSWORD;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = SUPABASE_URL && SUPABASE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

const STATUSES = ['New', 'Scheduled', 'Completed', 'Cancelled'];
const FILES = {
  '/': 'index.html',
  '/index.html': 'index.html',
  '/admin': 'admin.html',
  '/admin.html': 'admin.html',
  '/style.css': 'style.css',
  '/logo.jpg': 'logo.jpg',
  '/supabase-config.js': 'supabase-config.js',
};
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
};
const VISIT_COLS = 'id, name, phone, email, address, property, bill, date, message, status, created_at';

const send = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

const isAdmin = req => {
  const a = Buffer.from(req.headers['x-admin-password'] || '');
  const b = Buffer.from(PASS || '');
  return !!PASS && a.length === b.length && crypto.timingSafeEqual(a, b);
};

const readBody = req => new Promise((ok, fail) => {
  let s = '';
  req.on('data', c => {
    s += c;
    if (s.length > 10000) req.destroy();
  });
  req.on('end', () => {
    try { ok(JSON.parse(s) || {}); } catch (e) { fail(e); }
  });
});

const clean = v => String(v || '').trim().slice(0, 300);

http.createServer(async (req, res) => {
  try {
    const url = req.url.split('?')[0];
    if (req.method === 'GET' && FILES[url]) {
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(FILES[url])] });
      return res.end(fs.readFileSync(path.join(__dirname, 'public', FILES[url])));
    }

    if (url.startsWith('/api/visits') && !supabase) {
      return send(res, 503, { error: 'Database is not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.' });
    }

    if (url === '/api/visits' && req.method === 'POST') {
      const b = await readBody(req);
      const v = {};
      for (const k of ['name', 'phone', 'email', 'address', 'property', 'bill', 'date', 'message']) {
        v[k] = clean(b[k]);
      }
      if (!v.name || !/^[+\d][\d\s-]{7,}$/.test(v.phone) || !v.address || !/^\d{4}-\d{2}-\d{2}$/.test(v.date)) {
        return send(res, 400, { error: 'Enter your name, a valid phone number, address and visit date.' });
      }
      const { error } = await supabase.from('visits').insert([{ ...v, status: 'New' }]);
      if (error) {
        console.error('Supabase insert error:', error.message);
        return send(res, 500, { error: 'Could not save visit request.' });
      }
      return send(res, 201, { ok: true });
    }

    if (url.startsWith('/api/visits')) {
      if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password.' });

      if (req.method === 'GET') {
        const { data, error } = await supabase
          .from('visits')
          .select(VISIT_COLS)
          .order('date', { ascending: true });
        if (error) {
          console.error('Supabase select error:', error.message);
          return send(res, 500, { error: 'Could not load visits.' });
        }
        return send(res, 200, data);
      }

      if (req.method === 'PATCH') {
        const id = url.split('/')[3] || '';
        const b = await readBody(req);
        if (!/^\d+$/.test(id) || !STATUSES.includes(b.status)) {
          return send(res, 400, { error: 'Invalid update.' });
        }
        const { data, error } = await supabase
          .from('visits')
          .update({ status: b.status })
          .eq('id', Number(id))
          .select(VISIT_COLS)
          .maybeSingle();
        if (error) {
          console.error('Supabase update error:', error.message);
          return send(res, 500, { error: 'Could not update visit.' });
        }
        if (!data) return send(res, 404, { error: 'Visit not found.' });
        return send(res, 200, data);
      }

      if (req.method === 'DELETE') {
        const id = url.split('/')[3] || '';
        if (!/^\d+$/.test(id)) {
          return send(res, 400, { error: 'Invalid visit id.' });
        }
        const { data, error } = await supabase
          .from('visits')
          .delete()
          .eq('id', Number(id))
          .select('id')
          .maybeSingle();
        if (error) {
          console.error('Supabase delete error:', error.message);
          return send(res, 500, { error: 'Could not delete visit.' });
        }
        if (!data) return send(res, 404, { error: 'Visit not found.' });
        return send(res, 200, { ok: true, id: data.id });
      }
    }

    send(res, 404, { error: 'Not found' });
  } catch {
    send(res, 400, { error: 'Bad request' });
  }
}).listen(PORT, () => {
  const warnings = [];
  if (!PASS) warnings.push('set ADMIN_PASSWORD to enable admin');
  if (!supabase) warnings.push('set SUPABASE_URL and SUPABASE_SECRET_KEY in .env');
  console.log(`http://localhost:${PORT}` + (warnings.length ? ` (${warnings.join('; ')})` : ''));
});
