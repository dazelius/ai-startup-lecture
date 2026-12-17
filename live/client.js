// 실시간 편집 클라이언트: server.mjs 가 메모장 HTML 끝에 붙여 넣는다.
// 메모장 스크립트의 전역 바인딩(deck, assets, selected, render, changed, toast)을 그대로 쓴다.
(() => {
  const me = 'b-' + Math.random().toString(36).slice(2, 8);
  let serverJSON = '', applying = false, pending = null, pushTimer = null, lastPresence = null;
  const docJSON = d => JSON.stringify({ title: d.title, slides: d.slides });

  const panel = document.createElement('div');
  panel.id = 'live-panel';
  panel.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:99999;width:260px;max-height:46vh;overflow:auto;background:#22302aee;color:#f4f1ea;font:12px/1.45 -apple-system,"Apple SD Gothic Neo",sans-serif;border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px #0004';
  panel.innerHTML = '<b>● 실시간 편집</b> <span id="live-conn" style="opacity:.7">연결 중…</span><div id="live-claims" style="margin-top:6px"></div><div id="live-log" style="margin-top:6px;opacity:.75"></div>';
  document.body.append(panel);
  const conn = t => { document.getElementById('live-conn').textContent = t; };

  function editing() {
    const a = document.activeElement;
    return !!(a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) && a.id !== 'paste-target') || document.querySelector('dialog[open]');
  }
  function apply(data) {
    applying = true;
    try {
      const keepActive = deck?.activeId, keepSel = selected;
      deck = { ...data.document, slides: data.document.slides };
      if (keepActive && deck.slides.some(s => s.id === keepActive)) deck.activeId = keepActive;
      else if (!deck.slides.some(s => s.id === deck.activeId)) deck.activeId = deck.slides[0].id;
      assets = data.assets || {};
      const cur = deck.slides.find(s => s.id === deck.activeId);
      selected = cur && cur.items.some(i => i.id === keepSel) ? keepSel : null;
      serverJSON = docJSON(deck);
      render();
    } finally { applying = false; }
    decorate();
  }
  function tryPending() {
    if (!pending) return;
    if (editing()) return setTimeout(tryPending, 800);
    const d = pending; pending = null; apply(d);
    if (d.by && d.by !== 'server') try { toast(d.by + ' 님의 수정이 반영됐어요'); } catch {}
  }
  async function push() {
    if (typeof deck === 'undefined' || !deck) return;
    const j = docJSON(deck);
    if (j === serverJSON) return;           // 페이지 이동처럼 내용이 그대로면 보내지 않는다
    serverJSON = j;
    try {
      const used = {}; for (const s of deck.slides) for (const it of s.items) if (it.assetId && assets[it.assetId]) used[it.assetId] = assets[it.assetId];
      const r = await fetch('/api/deck', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ document: deck, assets: used, client: me, by: '브라우저' }) });
      if (!r.ok) { const e = await r.json().catch(() => ({})); toast('서버 저장 실패: ' + (e.error || r.status)); }
    } catch { conn('끊김 · 다시 연결 중'); }
  }
  const origChanged = changed;
  changed = function (...a) { const r = origChanged.apply(this, a); if (!applying) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 500); } return r; };

  function decorate() {
    const p = lastPresence; if (!p) return;
    const byId = new Map(p.claims.map(c => [c.id, c]));
    document.querySelectorAll('.thumb-preview').forEach((el, i) => {
      const s = deck.slides[i]; const c = s && byId.get(s.id); const row = el.parentElement;
      row.style.outline = c ? '3px solid #e07b39' : ''; row.style.borderRadius = c ? '8px' : '';
      row.title = c ? `${c.agent} 편집 중${c.note ? ' · ' + c.note : ''}` : '';
    });
    const cur = deck.slides.find(s => s.id === deck.activeId), cc = cur && byId.get(cur.id);
    const canvas = document.getElementById('canvas'); if (canvas) canvas.style.outline = cc ? '4px solid #e07b39' : '';
  }
  function showPresence(p) {
    lastPresence = p;
    document.getElementById('live-claims').innerHTML = p.claims.length
      ? p.claims.map(c => `<div>✎ <b>${esc(c.agent)}</b> · ${c.page}p${c.note ? ' · ' + esc(c.note) : ''}</div>`).join('')
      : '<div style="opacity:.6">지금 편집 중인 에이전트 없음</div>';
    document.getElementById('live-log').innerHTML = p.activity.map(a => `<div>${a.at.slice(11, 19)} ${esc(a.by)} · ${esc(a.what)}</div>`).join('');
    conn(`보는 사람 ${p.viewers}`);
    decorate();
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function start() {
    if (typeof ready === 'undefined' || !ready) return setTimeout(start, 100);
    const es = new EventSource('/events');
    es.addEventListener('deck', e => {
      const d = JSON.parse(e.data);
      if (d.client === me) return;
      if (docJSON(d.document) === docJSON(deck) && !d.initial) { serverJSON = docJSON(deck); return; }
      if (editing() && !d.initial) { pending = d; return tryPending(); }
      apply(d);
      if (!d.initial && d.by) try { toast(d.by + ' 님의 수정이 반영됐어요'); } catch {}
    });
    es.addEventListener('presence', e => showPresence(JSON.parse(e.data)));
    es.onerror = () => conn('끊김 · 다시 연결 중');
    setInterval(decorate, 1500);
  }
  window.__live = { get deck() { return deck; }, edit(fn) { fn(deck); changed(); } }; // 디버그·테스트용
  start();
})();
