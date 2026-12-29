#!/usr/bin/env node
// 실시간 공동 편집 서버 (의존성 없음, Node 18+)
// - 브라우저: http://localhost:4777  → 용사메모장 편집 화면. 다른 편집자의 변경이 바로 반영된다.
// - 에이전트: http://localhost:4777/api/...  → 페이지 단위로 읽고, 잠그고, 고친다 (AGENTS.md 참고).
// - 변경은 deck/*.memo.json 에 바로 저장되고, 저장할 때마다 HTML 사본도 다시 만든다.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, def) => { const i = process.argv.indexOf('--' + name); return i > 0 ? process.argv[i + 1] : def; };
const PORT = Number(arg('port', process.env.LIVE_PORT || 4788));
const HOST = arg('host', '127.0.0.1');
const DATA = path.resolve(ROOT, arg('data', 'deck/AI시대-선택받는-창업아이디어.memo.json'));
const APP = path.resolve(ROOT, arg('app', 'tools/슬라이드-메모장.html'));
const HTML_OUT = DATA.replace(/\.memo\.json$/, '.html');
const CLIENT_PATH = path.join(ROOT, 'live/client.js'); // 요청마다 읽어서, client.js 를 고치면 새로고침만으로 반영된다
const W = 960, H = 540, KINDS = ['text', 'code', 'markdown', 'image', 'html', 'video', 'link', 'shape'];
const CLAIM_MS = 3 * 60 * 1000;

let state = JSON.parse(fs.readFileSync(DATA, 'utf8'));     // {version, savedAt, document, assets}
if (!state.assets) state.assets = {};
let rev = 1;
const slideRev = new Map(state.document.slides.map(s => [s.id, rev]));
const claims = new Map();                                 // slideId -> {agent, until, note}
const activity = [];                                      // 최근 변경 기록
const clients = new Set();
const HUMAN = '사용자';                                   // 브라우저에서 사람이 고칠 때의 이름. 사람의 편집은 항상 이긴다
const HISTORY = path.join(ROOT, 'live/history.jsonl');    // 페이지별 변경 전·후 기록 (되살리기용, 커밋하지 않음)
function record(by, before, after, what) {
  try { fs.appendFileSync(HISTORY, JSON.stringify({ at: new Date().toISOString(), rev, by, what, id: (after || before)?.id, before: before || null, after: after || null }) + '\n'); } catch (e) { console.error('기록 실패', e.message); }
}

const uid = () => crypto.randomUUID();
function log(by, what) { activity.unshift({ at: new Date().toISOString(), rev, by, what }); activity.length = Math.min(activity.length, 200); console.log(`[r${rev}] ${by}: ${what}`); }
function titleOf(s) { const t = s.items.find(i => i.kind === 'text' && String(i.text || '').trim()); return t ? String(t.text).split('\n')[0].slice(0, 60) : '(제목 없음)'; }
function liveClaims() { const now = Date.now(); for (const [k, c] of claims) if (c.until < now) claims.delete(k); return claims; }
function summary() {
  liveClaims();
  return state.document.slides.map((s, i) => ({ page: i + 1, id: s.id, rev: slideRev.get(s.id) || 0, title: titleOf(s), items: s.items.length, claimedBy: claims.get(s.id)?.agent || null, claimNote: claims.get(s.id)?.note || '' }));
}

// ---- 저장 ----
let saveTimer = null;
function saveNowSync() { clearTimeout(saveTimer); state.savedAt = Date.now(); fs.writeFileSync(DATA + '.tmp', JSON.stringify(state, null, 1)); fs.renameSync(DATA + '.tmp', DATA); }
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { try { saveNowSync(); console.log('종료 전 저장 완료'); } finally { process.exit(0); } });
function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    state.savedAt = Date.now();
    fs.writeFileSync(DATA + '.tmp', JSON.stringify(state, null, 1)); fs.renameSync(DATA + '.tmp', DATA);
    try { fs.writeFileSync(HTML_OUT, standaloneHTML()); } catch (e) { console.error('HTML 저장 실패', e.message); }
  }, 400);
}

// ---- 검증 (서버를 거치는 모든 슬라이드) ----
const num = (n, a, b, d) => Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d;
function cleanSlide(s, keepId) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.items)) throw new Error('slide.items 배열이 필요합니다');
  if (s.items.length > 200) throw new Error('한 페이지 항목은 200개까지입니다');
  const out = { ...s, id: keepId || (typeof s.id === 'string' && s.id ? s.id : uid()), bg: /^#[0-9a-f]{6}$/i.test(s.bg) ? s.bg : '#fffefa', speakerNotes: typeof s.speakerNotes === 'string' ? s.speakerNotes.slice(0, 100000) : '' };
  out.items = s.items.map((it, k) => {
    if (!it || !KINDS.includes(it.kind)) throw new Error(`items[${k}].kind 는 ${KINDS.join('/')} 중 하나여야 합니다`);
    if (['image', 'html'].includes(it.kind) || (it.kind === 'video' && it.assetId)) { if (!state.assets[it.assetId]) throw new Error(`items[${k}] 의 assetId 가 없습니다 (이미지·HTML은 브라우저에서 넣어 주세요)`); }
    const x = num(it.x, 0, W - 30, 72), y = num(it.y, 0, H - 25, 72);
    const o = { ...it, id: typeof it.id === 'string' && it.id ? it.id : uid(), x, y, w: num(it.w, 4, W - x, Math.min(400, W - x)), h: num(it.h, 4, H - y, Math.min(100, H - y)) };
    if (['text', 'code', 'markdown'].includes(it.kind)) o.text = String(it.text ?? '');
    if (it.kind === 'text') { o.size ??= 24; o.color ??= '#303b34'; o.align ??= 'left'; o.font ??= 'sans'; o.bold = !!o.bold; }
    return o;
  });
  return out;
}

// ---- 브로드캐스트 ----
function broadcast(event, data) { const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const c of clients) c.res.write(msg); }
let sentAssets = new Set(Object.keys(state.assets));
function pushDeck(by, client = null) {
  const assetsAdded = {}; for (const [k, v] of Object.entries(state.assets)) if (!sentAssets.has(k)) { assetsAdded[k] = v; sentAssets.add(k); }
  broadcast('patch', { rev, by, client, title: state.document.title, order: state.document.slides.map(s => s.id), slides: state.document.slides.map(s => ({ slide: s, rev: slideRev.get(s.id) || 0 })), assetsAdded });
  broadcast('presence', presence());
}
function presence() { return { claims: summary().filter(s => s.claimedBy).map(s => ({ page: s.page, id: s.id, agent: s.claimedBy, note: s.claimNote })), activity: activity.slice(0, 8), viewers: clients.size }; }

// ---- 페이지 찾기: 번호(1부터) 또는 id ----
function findSlide(key) {
  const slides = state.document.slides;
  const i = /^\d+$/.test(key) ? Number(key) - 1 : slides.findIndex(s => s.id === key);
  if (i < 0 || i >= slides.length) { const e = new Error(`페이지 ${key} 를 찾을 수 없습니다 (1~${slides.length})`); e.status = 404; throw e; }
  return { i, slide: slides[i] };
}
function checkClaim(slide, agent, force) {
  const c = liveClaims().get(slide.id);
  if (c && c.agent !== agent && (!force || c.agent === HUMAN)) { const e = new Error(`${c.agent} 가 이 페이지를 편집 중입니다 (${Math.ceil((c.until - Date.now()) / 1000)}초 남음). 다른 페이지를 고르거나 잠시 뒤 다시 시도하세요.`); e.status = 423; e.extra = { claimedBy: c.agent, humanEditing: c.agent === HUMAN }; throw e; }
}
function checkRev(slide, baseRev) {
  const cur = slideRev.get(slide.id) || 0;
  if (baseRev !== undefined && baseRev !== null && Number(baseRev) !== cur) { const e = new Error(`페이지가 그 사이 바뀌었습니다 (baseRev ${baseRev}, 현재 ${cur}). 다시 읽고 고치세요.`); e.status = 409; e.extra = { rev: cur, slide }; throw e; }
}

// ---- HTML ----
function injectedApp(live) {
  let app = fs.readFileSync(APP, 'utf8');
  const seed = { version: 1, id: state.document.id, savedAt: Date.now() + (live ? 1e12 : 0), document: state.document, assets: state.assets };
  const old = /<script id="boot-data" type="application\/json">[\s\S]*?<\/script>/;
  app = app.replace(old, () => '<script id="boot-data" type="application/json">' + JSON.stringify(seed).replace(/<\//g, '<\\/') + '</script>');
  app = app.replace('const loaded=saved||(seed.document&&seed);', 'const loaded=(seed.document&&saved&&(seed.savedAt||0)>(saved.savedAt||0))?seed:(saved||(seed.document&&seed));');
  if (live) {
    // 메모장 스크립트는 하나의 즉시 실행 함수 안에 있으므로, 그 함수가 닫히기 직전에 넣어야 deck·render 등에 닿는다.
    const end = app.lastIndexOf('\n})();\n</script>');
    if (end < 0) throw new Error('메모장 HTML 구조가 달라 실시간 스크립트를 넣지 못했습니다');
    app = app.slice(0, end) + String.fromCharCode(10) + fs.readFileSync(CLIENT_PATH, 'utf8') + String.fromCharCode(10) + fs.readFileSync(path.join(ROOT,'live/arcade.js'),'utf8') + String.fromCharCode(10) + fs.readFileSync(path.join(ROOT,'live/gold.js'),'utf8') + String.fromCharCode(10) + fs.readFileSync(path.join(ROOT,'live/stage.js'),'utf8') + app.slice(end);
  }
  return app;
}
const standaloneHTML = () => injectedApp(false);

// ---- HTTP ----
function send(res, status, body, type = 'application/json; charset=utf-8') { res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' ? body : JSON.stringify(body, null, 1)); }
async function readBody(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 600 * 1024 * 1024) throw new Error('본문이 너무 큽니다'); } try { return b ? JSON.parse(b) : {}; } catch { const e = new Error('JSON 본문을 읽지 못했습니다'); e.status = 400; throw e; } }

import {room} from "./room.mjs"
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname, m = req.method;
  if (!["127.0.0.1:4788","localhost:4788"].includes(req.headers.host)) return send(res,403,"");
  if(p.startsWith("/room/")) return room(req,res,true,id=>state.document.slides.findIndex(s=>s.id===id)+1);
  let agent = url.searchParams.get('agent') || 'anonymous';
  try { if (req.headers['x-agent']) agent = decodeURIComponent(req.headers['x-agent']); } catch {}
  try {
    const pre = m === 'GET' ? {} : await readBody(req);
    if (typeof pre.agent === 'string' && pre.agent) agent = pre.agent.slice(0, 40);
    const readBodyOnce = async () => pre;
    if (m === 'GET' && (p === '/' || p === '/index.html')) return send(res, 200, injectedApp(true), 'text/html; charset=utf-8');
    if (m === 'GET' && p.startsWith('/fonts/')) { // 슬라이드 글꼴 (Pretendard, Noto Serif KR): 인터넷 없이도 같은 모양
      const dir = path.join(ROOT, 'live/fonts'), f = path.resolve(dir, decodeURIComponent(p.slice(7)));
      if (!f.startsWith(dir + path.sep) || !fs.existsSync(f)) return send(res, 404, { error: 'no font' });
      res.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css; charset=utf-8' : 'font/woff2', 'cache-control': 'public, max-age=86400', 'access-control-allow-origin': '*' });
      return fs.createReadStream(f).pipe(res);
    }
    if (m === 'GET' && p === '/events') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      const c = { res }; clients.add(c); req.on('close', () => { clients.delete(c); broadcast('presence', presence()); });
      res.write(`event: deck\ndata: ${JSON.stringify({ rev, by: 'server', client: null, initial: true, document: state.document, assets: state.assets })}\n\n`);
      broadcast('presence', presence());
      const ping = setInterval(() => res.write(': ping\n\n'), 20000); req.on('close', () => clearInterval(ping));
      return;
    }
    if (m === 'GET' && p === '/api') return send(res, 200, { help: 'AGENTS.md 참고', endpoints: ['GET /api/slides', 'GET /api/slides/:page', 'POST /api/slides/:page/claim', 'DELETE /api/slides/:page/claim', 'PUT /api/slides/:page', 'PATCH /api/slides/:page/items/:itemId', 'POST /api/slides', 'DELETE /api/slides/:page', 'POST /api/slides/:page/move', 'GET /api/activity', 'GET /api/deck', 'POST /api/assets'] });
    if (m === 'GET' && p === '/api/slides') return send(res, 200, { rev, title: state.document.title, pages: summary() });
    if (m === 'GET' && p === '/api/deck') return send(res, 200, { rev, document: state.document });
    if (m === 'GET' && p === '/api/activity') return send(res, 200, { rev, activity });

    // 브라우저(사람)가 바뀐 페이지만 보낸다. 사람의 편집은 잠금과 rev 를 무시하고 항상 반영한다 (덮어쓴 쪽은 history 에 남는다).
    if (m === 'POST' && p === '/api/sync') {
      const body = await readBodyOnce();
      const by = HUMAN, slides = state.document.slides, touched = [];
      for (const raw of body.put || []) {
        const next = cleanSlide(raw.slide);
        const i = slides.findIndex(x => x.id === next.id);
        if (i >= 0 && JSON.stringify(slides[i]) === JSON.stringify(next)) continue;
        record(by, i >= 0 ? slides[i] : null, next, i >= 0 ? 'put' : 'add'); rev++;
        if (i >= 0) slides[i] = next; else slides.push(next);
        slideRev.set(next.id, rev); touched.push(next.id);
      }
      for (const id of body.deleted || []) {
        const i = slides.findIndex(x => x.id === id); if (i < 0 || slides.length <= 1) continue;
        record(by, slides[i], null, 'delete'); rev++; slides.splice(i, 1); claims.delete(id); touched.push(id);
      }
      if (Array.isArray(body.order)) { // 사람의 순서를 따르되, 그 사이 에이전트가 추가한 페이지는 원래 자리 근처에 남긴다
        const pos = new Map(body.order.map((id, k) => [id, k]));
        const known = slides.filter(x => pos.has(x.id)).sort((a, b) => pos.get(a.id) - pos.get(b.id));
        const out = []; let k = 0;
        for (const x of slides) out.push(pos.has(x.id) ? known[k++] : x);
        if (out.map(x => x.id).join() !== slides.map(x => x.id).join()) { rev++; state.document.slides = out; touched.push('order'); }
      }
      if (typeof body.title === 'string' && body.title && body.title !== state.document.title) { rev++; state.document.title = body.title.slice(0, 100); touched.push('title'); }
      if (body.assets && typeof body.assets === 'object') for (const [k, v] of Object.entries(body.assets)) if (!state.assets[k]) { state.assets[k] = v; sentAssets.add(k); }
      if (touched.length) {
        const pages = touched.filter(t => t !== 'order' && t !== 'title').map(id => state.document.slides.findIndex(x => x.id === id) + 1).filter(n => n > 0);
        log(by, pages.length ? `${pages.join(', ')}p 편집` : (touched.includes('order') ? '순서 변경' : '제목 변경')); scheduleSave(); pushDeck(by, body.client || null);
      }
      return send(res, 200, { rev, revs: Object.fromEntries(state.document.slides.map(x => [x.id, slideRev.get(x.id) || 0])) });
    }
    if (m === 'GET' && p === '/api/history') {
      const id = url.searchParams.get('slide'); const lim = Number(url.searchParams.get('limit') || 30);
      let lines = []; try { lines = fs.readFileSync(HISTORY, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)); } catch {}
      if (id) lines = lines.filter(l => l.id === id);
      return send(res, 200, { entries: lines.slice(-lim).reverse() });
    }
    // 브라우저가 문서 전체를 보낸다 (예전 방식, 호환용)
    if (m === 'PUT' && p === '/api/deck') {
      const body = await readBodyOnce();
      if (!body.document || !Array.isArray(body.document.slides)) return send(res, 400, { error: 'document 가 필요합니다' });
      const before = new Map(state.document.slides.map(s => [s.id, JSON.stringify(s)]));
      const slides = body.document.slides.map(s => cleanSlide(s));
      // 잠긴 페이지를 브라우저가 덮어쓰면 서버 쪽을 유지한다
      liveClaims();
      let dropped = 0;
      const merged = slides.map(s => { const c = claims.get(s.id); if (c && before.has(s.id) && JSON.stringify(s) !== before.get(s.id)) { dropped++; return state.document.slides.find(x => x.id === s.id); } return s; });
      rev++;
      for (const s of merged) if (before.get(s.id) !== JSON.stringify(s)) slideRev.set(s.id, rev);
      state.document = { ...state.document, title: String(body.document.title || state.document.title), slides: merged };
      if (body.assets && typeof body.assets === 'object') state.assets = { ...state.assets, ...body.assets };
      log(body.by || '브라우저', dropped ? `문서 편집 (에이전트가 편집 중인 ${dropped}개 페이지는 유지)` : '문서 편집'); scheduleSave();
      pushDeck(body.by || '브라우저', dropped ? null : (body.client || null)); // 막힌 변경이 있으면 보낸 창에도 서버 상태를 돌려준다
      return send(res, 200, { rev, dropped });
    }

    let mm;
    if ((mm = p.match(/^\/api\/slides\/([^/]+)$/))) {
      const { i, slide } = findSlide(decodeURIComponent(mm[1]));
      if (m === 'GET') return send(res, 200, { page: i + 1, rev: slideRev.get(slide.id) || 0, claimedBy: liveClaims().get(slide.id)?.agent || null, slide });
      if (m === 'PUT') {
        const body = await readBodyOnce();
        checkClaim(slide, agent, body.force); checkRev(slide, body.baseRev);
        const next = cleanSlide(body.slide, slide.id);
        record(agent, slide, next, 'put'); rev++; state.document.slides[i] = next; slideRev.set(next.id, rev);
        log(agent, `${i + 1}p 수정${body.note ? ' · ' + body.note : ''}`); scheduleSave(); pushDeck(agent);
        return send(res, 200, { page: i + 1, rev, slide: next });
      }
      if (m === 'DELETE') {
        const body = await readBodyOnce();
        checkClaim(slide, agent, body.force); checkRev(slide, body.baseRev ?? url.searchParams.get('baseRev'));
        if (state.document.slides.length <= 1) return send(res, 400, { error: '마지막 페이지는 지울 수 없습니다' });
        record(agent, slide, null, 'delete'); rev++; state.document.slides.splice(i, 1); claims.delete(slide.id);
        if (state.document.activeId === slide.id) state.document.activeId = state.document.slides[0].id;
        log(agent, `${i + 1}p 삭제 (${titleOf(slide)})`); scheduleSave(); pushDeck(agent);
        return send(res, 200, { rev, pages: summary() });
      }
    }
    if ((mm = p.match(/^\/api\/slides\/([^/]+)\/claim$/))) {
      const { i, slide } = findSlide(decodeURIComponent(mm[1]));
      if (m === 'POST') {
        const body = await readBodyOnce(); checkClaim(slide, agent, body.force);
        claims.set(slide.id, { agent, note: String(body.note || '').slice(0, 80), until: Date.now() + num(Number(body.seconds) * 1000, 10000, 15 * 60000, CLAIM_MS) });
        broadcast('presence', presence()); log(agent, `${i + 1}p 편집 시작${body.note ? ' · ' + body.note : ''}`);
        return send(res, 200, { page: i + 1, id: slide.id, rev: slideRev.get(slide.id) || 0, until: claims.get(slide.id).until, slide });
      }
      if (m === 'DELETE') { const c = claims.get(slide.id); if (c && c.agent === agent) claims.delete(slide.id); broadcast('presence', presence()); return send(res, 200, { ok: true }); }
    }
    if ((mm = p.match(/^\/api\/slides\/([^/]+)\/claim\/release$/)) && m === 'POST') { // 브라우저 창을 닫을 때 (sendBeacon)
      try { const { slide } = findSlide(decodeURIComponent(mm[1])); const c = claims.get(slide.id); if (c && c.agent === agent) claims.delete(slide.id); broadcast('presence', presence()); } catch {}
      return send(res, 200, { ok: true });
    }
    if ((mm = p.match(/^\/api\/slides\/([^/]+)\/items\/([^/]+)$/)) && m === 'PATCH') {
      const { i, slide } = findSlide(decodeURIComponent(mm[1]));
      const body = await readBodyOnce(); checkClaim(slide, agent, body.force);
      const k = slide.items.findIndex(it => it.id === decodeURIComponent(mm[2]));
      if (k < 0) return send(res, 404, { error: '항목을 찾을 수 없습니다' });
      const patch = { ...body.set }; delete patch.id;
      if (typeof patch.text === 'string' && !body.set.richText) delete slide.items[k].richText; // 글을 바꾸면 이전 서식은 버린다
      const next = cleanSlide({ ...slide, items: slide.items.map((it, j) => j === k ? { ...it, ...patch } : it) }, slide.id);
      record(agent, slide, next, 'patch'); rev++; state.document.slides[i] = next; slideRev.set(next.id, rev);
      log(agent, `${i + 1}p 항목 수정${body.note ? ' · ' + body.note : ''}`); scheduleSave(); pushDeck(agent);
      return send(res, 200, { page: i + 1, rev, item: next.items[k] });
    }
    if ((mm = p.match(/^\/api\/slides\/([^/]+)\/move$/)) && m === 'POST') {
      const { i, slide } = findSlide(decodeURIComponent(mm[1]));
      const body = await readBodyOnce(); const to = num(Number(body.to), 1, state.document.slides.length, i + 1) - 1;
      rev++; state.document.slides.splice(i, 1); state.document.slides.splice(to, 0, slide);
      log(agent, `${i + 1}p → ${to + 1}p 이동`); scheduleSave(); pushDeck(agent);
      return send(res, 200, { rev, pages: summary() });
    }
    // 이미지·HTML 리소스 올리기 → assetId 를 받아 image/html 항목에 쓴다
    if (m === 'POST' && p === '/api/assets') {
      const body = await readBodyOnce();
      let asset;
      if (body.kind === 'html') {
        if (typeof body.code !== 'string' || !body.code.trim()) return send(res, 400, { error: 'code(HTML 전체)가 필요합니다' });
        if (Buffer.byteLength(body.code) > 40 * 1024 * 1024) return send(res, 400, { error: 'HTML은 40MB 이하' });
        asset = { kind: 'html', code: body.code, name: String(body.name || 'HTML').slice(0, 150) };
      } else {
        let data = body.data;
        if (!data && body.path) { // 서버와 같은 컴퓨터의 파일 경로로도 받는다
          const buf = fs.readFileSync(path.resolve(ROOT, body.path));
          const ext = path.extname(body.path).slice(1).toLowerCase().replace('jpg', 'jpeg');
          data = `data:image/${ext};base64,${buf.toString('base64')}`;
        }
        if (typeof data !== 'string' || !/^data:image\/(png|jpeg|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/.test(data)) return send(res, 400, { error: 'data 는 data:image/(png|jpeg|webp|gif|avif);base64,… 형식이거나 path 로 파일을 주세요' });
        if (data.length > 23 * 1024 * 1024) return send(res, 400, { error: '이미지는 16MB 이하' });
        asset = { data, width: num(Number(body.width), 1, 100000, 1600), height: num(Number(body.height), 1, 100000, 900), name: String(body.name || '이미지').slice(0, 150) };
      }
      const id = uid(); rev++; state.assets[id] = asset;
      log(agent, `리소스 추가 · ${asset.name}`); scheduleSave(); pushDeck(agent);
      return send(res, 201, { assetId: id, rev });
    }
    if (m === 'POST' && p === '/api/slides') {
      const body = await readBodyOnce();
      const after = body.after === undefined ? state.document.slides.length : num(Number(body.after), 0, state.document.slides.length, state.document.slides.length);
      if (state.document.slides.length >= 300) return send(res, 400, { error: '최대 300페이지' });
      const next = cleanSlide(body.slide, uid());
      record(agent, null, next, 'add'); rev++; state.document.slides.splice(after, 0, next); slideRev.set(next.id, rev);
      if (body.claim !== false) claims.set(next.id, { agent, note: String(body.note || ''), until: Date.now() + CLAIM_MS });
      log(agent, `${after + 1}p 추가 (${titleOf(next)})`); scheduleSave(); pushDeck(agent);
      return send(res, 201, { page: after + 1, id: next.id, rev, slide: next });
    }
    send(res, 404, { error: '없는 경로입니다. GET /api 를 보세요.' });
  } catch (e) {
    send(res, e.status || 400, { error: e.message, ...(e.extra || {}) });
  }
});
server.listen(PORT, HOST, () => {
  console.log(`실시간 편집 서버: http://localhost:${PORT}  (API: http://localhost:${PORT}/api)`);
  console.log(`문서: ${path.relative(ROOT, DATA)} · ${state.document.slides.length}페이지`);
});
