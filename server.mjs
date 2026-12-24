// "Don't Wake the Dragon!" onlayn serveri. Ishga tushirish: npm install && npm start  (PORT, ixtiyoriy: ORIGINS, TOP_FILE, MAX_PLAYERS, WAKE_URL, WAKE_MIN)
// Vazifasi: 10 kishilik xonalarga joylash, har kimning holatini xonadoshlariga 10 marta/s yetkazish, dunyo reytingini saqlash.
// Ism: Yandex'ga kirgan bolada Yandex ismi (nm, tozalanadi), mehmonda taxallus raqamlari (n). Chat yo'q.
import http from 'node:http'; import fs from 'node:fs'; import { randomBytes } from 'node:crypto'; import { WebSocketServer } from 'ws';
const PORT = +(process.env.PORT || 8080), SIZE = 10, TICK = 100, MAX = 4096, MAXIP = 60, MAXALL = +(process.env.MAX_PLAYERS || 300), ORIGINS = (process.env.ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean), FILE = process.env.TOP_FILE || '';
const KEYS = new Set(['m', 'b', 'n', 'l', 'q', 'j', 'z', 'e', 'k', 'w', 'h', 'nm']), rooms = new Map(), ips = new Map(); let order = 1;
// ---------- Reyting ----------
const top = new Map(); let topS = '[]', topDirty = false, fileDirty = false; if (FILE) try { for (const [u, r] of JSON.parse(fs.readFileSync(FILE, 'utf8'))) top.set(u, r); } catch { /* birinchi marta */ }
const best = () => [...top.values()].sort((a, b) => b.b - a.b || a.t - b.t).slice(0, 10).map(({ n, nm, b, l }) => ({ n, ...(nm ? { nm } : {}), b, l })); topS = JSON.stringify(best());
// Yandex ismi: faqat harf, son, bo'sh joy va . _ - ; 20 belgigacha
const ism = (s) => (typeof s === 'string' ? s.normalize('NFC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20).trim() : '');
const nickOk = (n) => Array.isArray(n) && n.length === 3 && n.every((x) => Number.isInteger(x) && x >= 0 && x < 100), lookOk = (l) => (l && typeof l === 'object' && !Array.isArray(l) ? Object.fromEntries(Object.entries(l).filter(([k, v]) => /^[a-zA-Z]{2,9}$/.test(k) && Number.isInteger(v) && v >= -1 && v < 40).slice(0, 12)) : {});
function score(r) { if (!r || typeof r.u !== 'string' || !/^[a-z0-9]{12,40}$/.test(r.u) || !nickOk(r.n) || !Number.isInteger(r.b) || r.b < 1 || r.b > 150000) return; const o = top.get(r.u); if (o && o.b > r.b) return; top.set(r.u, { n: r.n, nm: ism(r.nm) || undefined, b: r.b, l: lookOk(r.l), t: o && o.b === r.b ? o.t : Date.now() }); if (top.size > 5000) { const L = [...top].sort((a, b) => a[1].b - b[1].b); for (let i = 0; i < 1000; i++) top.delete(L[i][0]); } topDirty = fileDirty = true; }
function saveTop() { if (!FILE || !fileDirty) return; fileDirty = false; try { fs.writeFileSync(FILE + '.yangi', JSON.stringify([...top])); fs.renameSync(FILE + '.yangi', FILE); } catch (e) { console.error('reyting yozilmadi', e.message); } }
// ---------- Ulanish ----------
const srv = http.createServer((q, a) => { let n = 0; for (const r of rooms.values()) n += r.size; a.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); a.end(JSON.stringify({ ok: true, oyinchi: n, server: rooms.size, uygoq })); });
const wss = new WebSocketServer({ server: srv, maxPayload: MAX, perMessageDeflate: false, verifyClient: ({ origin }) => !ORIGINS.length || ORIGINS.some((o) => origin === o || (o.startsWith('*.') && String(origin).endsWith(o.slice(1)))) });
const place = () => { let n = 1; while (rooms.get(n)?.size >= SIZE) n++; if (!rooms.has(n)) rooms.set(n, new Map()); return n; }, send = (c, s) => { if (c.ws.readyState === 1 && c.ws.bufferedAmount < 262144) c.ws.send(s); };
wss.on('connection', (ws, req) => {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',')[0].trim(); if (wss.clients.size > MAXALL || (ips.get(ip) || 0) >= MAXIP) return ws.close(1013, 'kop'); ips.set(ip, (ips.get(ip) || 0) + 1);
  const n = place(), R = rooms.get(n), c = { ws, id: randomBytes(6).toString('hex'), st: {}, d: null, tok: 40, at: Date.now(), alive: true }; R.set(c.id, c); send(c, JSON.stringify({ t: 'hi', s: n, id: c.id, n: order++, p: Object.fromEntries([...R].filter(([k]) => k !== c.id).map(([k, x]) => [k, x.st])) })); send(c, `{"t":"top","l":${topS}}`);
  ws.on('pong', () => (c.alive = true)); ws.on('error', () => {});
  ws.on('message', (raw) => {
    const now = Date.now(); c.tok = Math.min(40, c.tok + ((now - c.at) / 1000) * 25); c.at = now; if (c.tok < 1) return; c.tok--; let m; try { m = JSON.parse(raw); } catch { return; } if (!m || typeof m !== 'object') return;
    if (m.t === 'top') return score(m.r); if (m.t !== 'p' || !m.p || typeof m.p !== 'object') return;
    for (const k in m.p) { if (!KEYS.has(k)) continue; const v = k === 'nm' ? ism(m.p[k]) || null : m.p[k]; if (k === 'n' && v !== null && !nickOk(v)) continue; if (v === null) delete c.st[k]; else c.st[k] = v; (c.d ||= {})[k] = v; }
  });
  ws.on('close', () => { R.delete(c.id); const k = (ips.get(ip) || 1) - 1; if (k) ips.set(ip, k); else ips.delete(ip); if (!R.size) rooms.delete(n); else { const s = JSON.stringify({ t: 'x', id: c.id }); for (const x of R.values()) send(x, s); } });
});
setInterval(() => { for (const R of rooms.values()) { let p = null; for (const c of R.values()) if (c.d) { (p ||= {})[c.id] = c.d; c.d = null; } if (p && R.size > 1) { const s = JSON.stringify({ t: 'u', p }); for (const c of R.values()) send(c, s); } } }, TICK);
setInterval(() => { if (!topDirty) return; topDirty = false; const s = JSON.stringify(best()); if (s === topS) return; topS = s; for (const R of rooms.values()) for (const c of R.values()) send(c, `{"t":"top","l":${s}}`); }, 2000);
setInterval(() => { for (const R of rooms.values()) for (const c of R.values()) { if (!c.alive) c.ws.terminate(); else { c.alive = false; c.ws.ping(); } } }, 20000);
setInterval(saveTop, 30000); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { saveTop(); process.exit(0); });
// Uyg'otuvchi: bepul hostinglar jim tursa serverni uxlatadi. Shuning uchun server har 10 daqiqada o'zining tashqi manziliga so'rov yuboradi
const TASHQI = process.env.WAKE_URL || process.env.RENDER_EXTERNAL_URL || (process.env.RAILWAY_PUBLIC_DOMAIN ? 'https://' + process.env.RAILWAY_PUBLIC_DOMAIN : ''), HAR = +(process.env.WAKE_MIN || 10); let uygoq = 0;
if (TASHQI && HAR > 0) setInterval(() => fetch(TASHQI, { signal: AbortSignal.timeout(20000) }).then((r) => { uygoq++; if (!r.ok) console.warn("uyg'otish:", r.status); }, (e) => console.warn("uyg'otish:", e.message)), HAR * 60000);
srv.listen(PORT, '0.0.0.0', () => console.log('server tayyor, port', srv.address().port, TASHQI && HAR > 0 ? `, har ${HAR} daqiqada uyg'otiladi` : ''));
