// 실시간 편집 클라이언트: server.mjs 가 메모장 HTML 끝에 붙여 넣는다.
// 메모장 스크립트의 전역 바인딩(deck, assets, selected, render, changed, toast)을 그대로 쓴다.
(() => {
  const me = 'b-' + Math.random().toString(36).slice(2, 8);
  // base: 서버에서 마지막으로 확인한 각 페이지의 JSON. 화면의 페이지가 base 와 다르면 "아직 안 보낸 내 편집"이다.
  const base = new Map(); let baseOrder = '', baseTitle = '';
  let applying = false, pushTimer = null, pushing = null, lastPresence = null, synced = false;
  const J = x => JSON.stringify(x);
  const dirty = s => !base.has(s.id) || base.get(s.id) !== J(s);

  const panel = document.createElement('div');
  panel.id = 'live-panel';
  panel.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:99999;width:260px;max-height:46vh;overflow:auto;background:#22302aee;color:#f4f1ea;font:12px/1.45 -apple-system,"Apple SD Gothic Neo",sans-serif;border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px #0004';
  panel.innerHTML = '<b>● 실시간 편집</b> <span id="live-conn" style="opacity:.7">연결 중…</span><div id="live-claims" style="margin-top:6px"></div><div id="live-log" style="margin-top:6px;opacity:.75"></div>';
  document.body.append(panel);
  const conn = t => { document.getElementById('live-conn').textContent = t; };

  function editingSlideId() {
    const a = document.activeElement;
    const typing = a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)) && $('canvas')?.contains(a);
    return typing ? deck.activeId : null;
  }

  // 서버 → 화면. 내가 고치고 있거나 아직 보내지 않은 페이지는 절대 덮지 않는다.
  function merge(msg, initial) {
    applying = true;
    try {
      if (msg.assetsAdded) Object.assign(assets, msg.assetsAdded);
      const incoming = new Map(msg.slides.map(x => [x.slide.id, x.slide]));
      if (initial) deck.slides = []; // 첫 연결: 화면 문서는 버리고 서버 문서를 그대로 쓴다 (메모장이 불러올 때 id를 새로 만들기 때문)
      const local = new Map(deck.slides.map(s => [s.id, s]));
      const editingId = editingSlideId();
      let currentChanged = false;
      const keep = id => !initial && (id === editingId || (local.has(id) && dirty(local.get(id))));
      // 페이지 내용
      for (const [id, s] of incoming) {
        if (keep(id)) { base.set(id, J(s)); continue; } // 서버 버전을 기준으로 기억하되 화면은 내 것을 유지 → 다음 동기화 때 내 것이 이긴다
        base.set(id, J(s));
        if (!local.has(id) || J(local.get(id)) !== J(s)) { local.set(id, s); if (id === deck.activeId) currentChanged = true; }
      }
      // 서버에서 사라진 페이지: 내가 손대지 않은 것만 지운다
      for (const id of [...local.keys()]) if (!incoming.has(id) && base.has(id) && !keep(id)) { local.delete(id); base.delete(id); if (id === deck.activeId) currentChanged = true; }
      // 순서: 서버 순서를 따르고, 아직 서버에 없는 내 새 페이지는 원래 자리 근처에 둔다
      const order = msg.order.filter(id => local.has(id));
      const mine = deck.slides.filter(s => local.has(s.id) && !incoming.has(s.id));
      const next = order.map(id => local.get(id));
      for (const s of mine) { const at = deck.slides.indexOf(s); next.splice(Math.min(at, next.length), 0, s); }
      const orderChanged = next.map(s => s.id).join() !== deck.slides.map(s => s.id).join();
      deck.slides = next; baseOrder = msg.order.join(); baseTitle = msg.title;
      if (initial || !editingId) deck.title = msg.title;
      if (initial && !deck.slides.some(s => s.id === deck.activeId)) deck.activeId = (msg.activeId && deck.slides.some(s => s.id === msg.activeId)) ? msg.activeId : deck.slides[0].id;
      if (!deck.slides.some(s => s.id === deck.activeId)) { deck.activeId = deck.slides[0].id; currentChanged = true; }
      const cur = deck.slides.find(s => s.id === deck.activeId);
      if (selected && !cur.items.some(i => i.id === selected)) selected = null;
      if (initial) render();
      else if (currentChanged) { renderCanvas(); renderThumbs(); }
      else if (orderChanged || msg.slides.length) renderThumbs();
    } finally { applying = false; }
    decorate();
  }

  // 화면 → 서버. 바뀐 페이지만 보낸다.
  async function push() {
    if (!synced) return;
    if (pushing) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 300); return; }
    const put = deck.slides.filter(dirty).map(s => ({ slide: s }));
    const ids = new Set(deck.slides.map(s => s.id));
    const deleted = [...base.keys()].filter(id => !ids.has(id));
    const order = deck.slides.map(s => s.id);
    const orderChanged = order.join() !== baseOrder, titleChanged = deck.title !== baseTitle;
    if (!put.length && !deleted.length && !orderChanged && !titleChanged) return;
    const used = {}; for (const x of put) for (const it of x.slide.items) if (it.assetId && assets[it.assetId]) used[it.assetId] = assets[it.assetId];
    const sent = put.map(x => [x.slide.id, J(x.slide)]);
    pushing = fetch('/api/sync', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client: me, put, deleted, order: orderChanged ? order : undefined, title: titleChanged ? deck.title : undefined, assets: used }) })
      .then(async r => {
        if (!r.ok) { const e = await r.json().catch(() => ({})); toast('서버 저장 실패: ' + (e.error || r.status)); return; }
        for (const [id, j] of sent) base.set(id, j);
        for (const id of deleted) base.delete(id);
        baseOrder = order.join(); baseTitle = deck.title;
      })
      .catch(() => conn('끊김 · 다시 연결 중'))
      .finally(() => { pushing = null; if (deck.slides.some(dirty)) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 400); } });
  }
  const origChanged = changed;
  changed = function (...a) { const r = origChanged.apply(this, a); if (!applying) { clearTimeout(pushTimer); pushTimer = setTimeout(push, 350); holdCurrent(); } return r; };

  // 사람이 만지는 페이지는 "사용자" 이름으로 잠가서 에이전트가 못 건드리게 한다.
  let held = null, lastTouch = 0;
  async function holdCurrent() {
    lastTouch = Date.now();
    const id = deck.activeId;
    if (held === id) return;
    if (held) fetch(`/api/slides/${held}/claim?agent=${encodeURIComponent('사용자')}`, { method: 'DELETE' }).catch(() => {});
    held = id;
    fetch(`/api/slides/${id}/claim?agent=${encodeURIComponent('사용자')}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ note: '직접 편집 중', seconds: 120, force: true }) }).catch(() => {});
  }
  for (const ev of ['pointerdown', 'keydown', 'input']) document.addEventListener(ev, e => { if (e.isTrusted && (e.target.closest?.('#canvas') || ev !== 'pointerdown')) holdCurrent(); }, true);
  setInterval(() => {
    if (!held) return;
    if (Date.now() - lastTouch > 90000) { fetch(`/api/slides/${held}/claim?agent=${encodeURIComponent('사용자')}`, { method: 'DELETE' }).catch(() => {}); held = null; return; }
    fetch(`/api/slides/${held}/claim?agent=${encodeURIComponent('사용자')}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ note: '직접 편집 중', seconds: 120, force: true }) }).catch(() => {});
    if (deck.activeId !== held && Date.now() - lastTouch < 5000) holdCurrent();
  }, 20000);
  addEventListener('pagehide', () => { if (held) navigator.sendBeacon?.(`/api/slides/${held}/claim/release?agent=${encodeURIComponent('사용자')}`); });

  // 에이전트가 고치는 페이지 표시: 썸네일에 배지, 지금 보는 페이지면 캔버스 위에 띠
  const deco = document.createElement('style');
  deco.textContent = `
    .live-badge{position:absolute;right:6px;top:6px;z-index:3;background:#b64e24;color:#fff;font:600 11px/1 -apple-system,"Apple SD Gothic Neo",sans-serif;padding:4px 7px;border-radius:999px;display:flex;gap:5px;align-items:center;pointer-events:none;box-shadow:0 2px 6px #0003}
    .live-badge i,.live-banner i{width:7px;height:7px;border-radius:50%;background:#fff;animation:livePulse 1s ease-in-out infinite}
    .live-busy{outline:3px solid #b64e24!important;outline-offset:-1px;border-radius:8px}
    .live-busy .thumb-preview{opacity:.55}
    .live-banner{position:absolute;left:0;right:0;top:-38px;height:30px;display:flex;align-items:center;gap:8px;padding:0 12px;background:#b64e24;color:#fff;font:600 13px -apple-system,"Apple SD Gothic Neo",sans-serif;border-radius:8px;z-index:20;pointer-events:none}
    #canvas.live-busy-canvas{outline:4px solid #b64e24;outline-offset:2px;animation:liveGlow 1.6s ease-in-out infinite}
    @keyframes livePulse{50%{opacity:.25}}
    @keyframes liveGlow{50%{outline-color:#b64e2455}}`;
  document.head.append(deco);
  function decorate() {
    const p = lastPresence; if (!p || !deck) return;
    const byId = new Map(p.claims.filter(c => c.agent !== '사용자').map(c => [c.id, c])); // 내 잠금은 표시하지 않는다
    document.querySelectorAll('.thumb-preview').forEach((el, i) => {
      const s = deck.slides[i]; const c = s && byId.get(s.id); const row = el.parentElement;
      row.classList.toggle('live-busy', !!c);
      if (getComputedStyle(row).position === 'static') row.style.position = 'relative';
      let badge = row.querySelector(':scope > .live-badge');
      if (c) {
        if (!badge) { badge = document.createElement('div'); badge.className = 'live-badge'; row.append(badge); }
        const label = `${c.agent} 고치는 중`;
        if (badge.dataset.label !== label) { badge.dataset.label = label; badge.innerHTML = '<i></i>' + esc(label); }
        row.title = `${c.agent}${c.note ? ' · ' + c.note : ''}`;
      } else if (badge) { badge.remove(); row.title = ''; }
    });
    const canvas = $('canvas'); if (!canvas) return;
    const cur = deck.slides.find(s => s.id === deck.activeId), cc = cur && byId.get(cur.id);
    canvas.classList.toggle('live-busy-canvas', !!cc);
    const host = canvas.parentElement; if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    let banner = host.querySelector(':scope > .live-banner');
    if (cc) {
      if (!banner) { banner = document.createElement('div'); banner.className = 'live-banner'; host.append(banner); }
      const r = canvas.getBoundingClientRect(), hr = host.getBoundingClientRect();
      banner.style.left = (r.left - hr.left) + 'px'; banner.style.width = r.width + 'px'; banner.style.right = 'auto'; banner.style.top = (r.top - hr.top - 38) + 'px';
      const label = `${cc.agent}가 이 페이지를 고치는 중이에요${cc.note ? ' · ' + cc.note : ''} — 지금 고치시면 사용자 편집이 우선이에요`;
      if (banner.dataset.label !== label) { banner.dataset.label = label; banner.innerHTML = '<i></i>' + esc(label); }
    } else if (banner) banner.remove();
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
    es.addEventListener('deck', e => { // 처음 연결(또는 재연결) 때 서버 문서 전체
      const d = JSON.parse(e.data);
      merge({ slides: d.document.slides.map(slide => ({ slide })), order: d.document.slides.map(s => s.id), title: d.document.title, activeId: d.document.activeId, assetsAdded: d.assets }, !synced);
      synced = true; push();
    });
    es.addEventListener('patch', e => {
      const d = JSON.parse(e.data);
      if (d.client === me) { for (const x of d.slides) if (!deck.slides.some(s => s.id === x.slide.id && dirty(s))) base.set(x.slide.id, J(x.slide)); baseOrder = d.order.join(); return; }
      merge(d, false);
      if (d.by && d.by !== '사용자') try { toast(d.by + ' 님의 수정이 반영됐어요'); } catch {}
    });
    es.addEventListener('presence', e => showPresence(JSON.parse(e.data)));
    es.onerror = () => conn('끊김 · 다시 연결 중');
    setInterval(decorate, 700);
  }

  // ---- 우클릭 Claude: 슬라이드 위에서 우클릭(또는 ⌘K)하면 그 자리에 입력창이 뜬다 ----
  const qc = document.createElement('div');
  qc.id = 'quick-claude'; qc.hidden = true;
  qc.innerHTML = `<style>
    #quick-claude{position:fixed;z-index:100000;width:360px;background:#fffefa;border:1px solid #d6dace;border-radius:14px;box-shadow:0 12px 40px #0003;padding:10px;font:13px/1.4 -apple-system,"Apple SD Gothic Neo",sans-serif;color:#303b34}
    #quick-claude .qc-target{font-size:11px;color:#747d6b;margin:0 2px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #quick-claude textarea{width:100%;box-sizing:border-box;min-height:44px;max-height:160px;resize:none;border:1px solid #d6dace;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;outline:none;background:#fff}
    #quick-claude textarea:focus{border-color:#b64e24}
    #quick-claude .qc-chips{display:flex;flex-wrap:wrap;gap:5px;margin-top:7px}
    #quick-claude .qc-chips button{border:1px solid #e3dccf;background:#f6efe4;border-radius:999px;padding:3px 9px;font:inherit;font-size:12px;cursor:pointer;color:#303b34}
    #quick-claude .qc-chips button:hover{border-color:#b64e24}
    #quick-claude .qc-foot{display:flex;justify-content:space-between;align-items:center;margin-top:7px;font-size:11px;color:#747d6b}
    #quick-claude .qc-warn{color:#b64e24;font-size:12px;margin-top:6px}
    #quick-claude input{width:110px;border:1px solid #d6dace;border-radius:6px;padding:2px 6px;font:inherit}
    #qc-status{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:100000;background:#22302a;color:#fffefa;border-radius:999px;padding:7px 14px;font:13px -apple-system,"Apple SD Gothic Neo",sans-serif;box-shadow:0 6px 20px #0003}
  </style>
  <div class="qc-target"></div>
  <textarea placeholder="무엇을 바꿀까요?  Enter 보내기 · Esc 닫기"></textarea>
  <div class="qc-chips"></div>
  <div class="qc-warn" hidden></div>
  <div class="qc-foot"><span class="qc-token" hidden>연결 코드 <input placeholder="예: 5d85aaef" autocomplete="off" spellcheck="false"></span><span>⌘K로도 열 수 있어요</span></div>`;
  document.body.append(qc);
  const qcText = qc.querySelector('textarea'), qcTarget = qc.querySelector('.qc-target'), qcWarn = qc.querySelector('.qc-warn'), qcTok = qc.querySelector('.qc-token'), qcTokIn = qcTok.querySelector('input');
  const status = document.createElement('div'); status.id = 'qc-status'; status.hidden = true; document.body.append(status);
  const CHIPS_ITEM = ['더 짧게', '말하듯이 쉽게', '크게 키워서 강조', '다른 표현 3개 중 하나로'];
  const CHIPS_PAGE = ['글을 절반으로', '여백 넉넉하게 다시 배치', '대본을 말하듯이', '이 페이지 핵심을 한 문장으로'];
  let qcItem = null;

  function itemLabel(it) {
    if (!it) return '';
    const t = String(it.text || it.name || '').replace(/\s+/g, ' ').trim();
    return { text: '글상자', shape: '도형', markdown: '마크다운', code: '코드', image: '이미지', link: '링크', video: '영상', html: 'HTML' }[it.kind] + (t ? ` “${t.slice(0, 40)}${t.length > 40 ? '…' : ''}”` : '');
  }
  function openQuick(x, y, itemId) {
    if (typeof ready === 'undefined' || !ready || presenting) return;
    const slide = current(), n = deck.slides.indexOf(slide) + 1;
    qcItem = itemId ? slide.items.find(i => i.id === itemId) || null : null;
    if (qcItem && selected !== qcItem.id) { selected = qcItem.id; renderCanvas(); }
    qcTarget.textContent = `${n}쪽 · ` + (qcItem ? itemLabel(qcItem) : '페이지 전체');
    const chips = qc.querySelector('.qc-chips'); chips.replaceChildren();
    for (const c of (qcItem ? CHIPS_ITEM : CHIPS_PAGE)) { const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.onclick = () => { qcText.value = c; submitQuick(); }; chips.append(b); }
    const claim = lastPresence?.claims.find(c => c.id === slide.id);
    qcWarn.hidden = !claim; if (claim) qcWarn.textContent = `${claim.agent} 가 이 페이지를 편집 중이라 결과가 덮어써질 수 있어요.`;
    if (claudeJob) { qcWarn.hidden = false; qcWarn.textContent = 'Claude가 다른 요청을 처리 중이에요. 끝나면 다시 시도해 주세요.'; }
    qcTok.hidden = !!claudeToken();
    qc.hidden = false;
    const r = qc.getBoundingClientRect();
    qc.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
    qc.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
    qcText.value = ''; setTimeout(() => qcText.focus(), 0);
  }
  const closeQuick = () => { qc.hidden = true; };
  function submitQuick() {
    const req = qcText.value.trim(); if (!req || claudeJob) return;
    const target = qcItem ? `[대상: 이 페이지의 ${itemLabel(qcItem)} (id ${qcItem.id}). 이 항목 위주로 고치고 나머지는 그대로 둔다] ` : '';
    $('claude-request').value = target + req;
    if (qcTokIn.value.trim()) $('claude-token').value = qcTokIn.value.trim();
    closeQuick();
    const page = deck.slides.indexOf(current()) + 1;
    status.textContent = `Claude가 ${page}쪽을 고치는 중… “${req.slice(0, 30)}”`; status.hidden = false;
    sendClaude().finally(() => {
      status.hidden = true;
      if ($('claude-error').textContent) { toast($('claude-error').textContent); if (/연결 코드/.test($('claude-error').textContent)) { const c = $('canvas').getBoundingClientRect(); openQuick(c.left + 40, c.top + 40, null); } }
      if ($('claude-dialog').open) $('claude-dialog').close();
    });
  }
  qcText.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submitQuick(); }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeQuick(); }
  });
  qcText.addEventListener('input', () => { qcText.style.height = 'auto'; qcText.style.height = Math.min(160, qcText.scrollHeight) + 'px'; });
  let focusBeforeRight = null; // 우클릭이 글상자에 포커스를 주기 전, 이미 글을 쓰던 중이었는지
  document.addEventListener('pointerdown', e => { if (e.button === 2) focusBeforeRight = document.activeElement; }, true);
  document.addEventListener('contextmenu', e => {
    const canvas = $('canvas'); if (!canvas || !canvas.contains(e.target)) return;
    const ed = e.target.closest('[contenteditable]'); if (ed && ed.isContentEditable && focusBeforeRight && ed.contains(focusBeforeRight)) return; // 글을 쓰는 중이면 기본 메뉴(맞춤법 등)를 둔다
    e.preventDefault();
    openQuick(e.clientX + 4, e.clientY + 4, e.target.closest('.item')?.dataset.id || null);
  });
  document.addEventListener('mousedown', e => { if (!qc.hidden && !qc.contains(e.target)) closeQuick(); });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const el = selected && document.querySelector(`#canvas .item[data-id="${selected}"]`);
      const r = (el || $('canvas')).getBoundingClientRect();
      openQuick(r.left + Math.min(40, r.width / 2), r.bottom + 6 > innerHeight - 200 ? r.top + 20 : r.bottom + 6, selected || null);
    }
  }, true);

  window.__live = { get deck() { return deck; }, edit(fn) { fn(deck); changed(); }, base }; // 디버그·테스트용
  start();
})();
