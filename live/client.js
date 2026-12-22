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
    if (presenting || (typeof presenterMode !== 'undefined' && presenterMode)) return; // 발표 중 넘기기는 편집이 아니다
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

  // ---- 빠른 Claude: ⌘K(Ctrl+K)를 누르면 선택한 항목 옆에 입력창이 뜬다. 우클릭은 브라우저 기본 메뉴(붙여넣기 등)에 맡긴다 ----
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
  document.addEventListener('mousedown', e => { if (!qc.hidden && !qc.contains(e.target)) closeQuick(); });
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const el = selected && document.querySelector(`#canvas .item[data-id="${selected}"]`);
      const r = (el || $('canvas')).getBoundingClientRect();
      openQuick(r.left + Math.min(40, r.width / 2), r.bottom + 6 > innerHeight - 200 ? r.top + 20 : r.bottom + 6, selected || null);
    }
  }, true);


  // =====================================================================
  // 발표 효과 (FX): 클릭 빌드, 페이지 전환·매직 무브, 이미지 연출, 배경
  //   item.fx  = { build:1.., effect:'fade|rise|zoom|left|right|type|count|blur', dur:ms,
  //                fit:'cover|contain', radius, shadow, filter:'gray|dark|warm|blur', slowZoom, key }
  //   slide.fx = { transition:'none|fade|push|zoom|magic', gradient:[c1,c2,deg], bgAsset, overlay:0~0.8 }
  // =====================================================================
  const FX_EFFECTS = { fade: '페이드', rise: '떠오르기', zoom: '확대', left: '왼쪽에서', right: '오른쪽에서', blur: '흐림→선명', type: '타이핑', count: '숫자 카운트업' };
  const FX_TRANS = { none: '없음', fade: '페이드', push: '밀기', zoom: '확대', magic: '매직 무브' };
  const fxCss = document.createElement('style');
  fxCss.textContent = `
    #canvas .fx-bg{position:absolute;inset:0;z-index:0;pointer-events:none;background-size:cover;background-position:center}
    #canvas .fx-bg::after{content:"";position:absolute;inset:0;background:#000;opacity:var(--ov,0)}
    #canvas > .item{z-index:1}
    #canvas .item.fx-img{overflow:hidden}
    #canvas .item.fx-img img{width:100%;height:100%;display:block}
    #canvas .item.fx-hidden{opacity:0!important;pointer-events:none}
    #canvas .fx-order{position:absolute;left:-10px;top:-10px;z-index:30;width:22px;height:22px;border-radius:50%;background:#b64e24;color:#fff;font:700 12px/22px -apple-system,sans-serif;text-align:center;pointer-events:none;box-shadow:0 1px 4px #0004}
    .presenting #canvas .fx-order{display:none}
    @keyframes fxSlowZoom{from{transform:scale(1)}to{transform:scale(1.12)}}
    .presenting #canvas .item.fx-slowzoom img{animation:fxSlowZoom 14s ease-out forwards}
    #fx-panel{position:fixed;z-index:99990;top:178px;right:14px;width:236px;background:#fffefa;border:1px solid #d6dace;border-radius:14px;box-shadow:0 8px 28px #0002;padding:10px 12px;font:12px/1.4 -apple-system,"Apple SD Gothic Neo",sans-serif;color:#303b34}
    #fx-panel h4{margin:6px 0 5px;font-size:11px;color:#747d6b;font-weight:600}
    #fx-panel h4:first-child{margin-top:0}
    #fx-panel select,#fx-panel input[type=color]{font:inherit;border:1px solid #d6dace;border-radius:7px;padding:3px 5px;background:#fff}
    #fx-panel select{width:100%}
    #fx-panel .row{display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:5px}
    #fx-panel button{font:inherit;border:1px solid #e3dccf;background:#f6efe4;border-radius:999px;padding:3px 9px;cursor:pointer;color:#303b34}
    #fx-panel button.on{background:#b64e24;border-color:#b64e24;color:#fff}
    #fx-panel .x{position:absolute;right:8px;top:6px;border:0;background:none;padding:2px 6px;font-size:14px;color:#747d6b}
    .presenting #fx-panel,.presenter-mode #fx-panel,.presenting #live-panel,.presenting #quick-claude{display:none!important}
    #fx-panel.min > :not(.x):not(h4:first-child){display:none}`;
  document.head.append(fxCss);

  const fxOf = it => it.fx || (it.fx = {});
  const sfx = s => s.fx || {};
  const items = () => current().items;

  // ---- 꾸미기: 편집·발표 공통 ----
  function decorateSlide(canvasEl, slide, list) {
    const f = sfx(slide);
    canvasEl.querySelector(':scope > .fx-bg')?.remove();
    if (f.gradient || f.bgAsset || f.overlay) {
      const bg = document.createElement('div'); bg.className = 'fx-bg';
      const layers = [];
      if (f.bgAsset && assets[f.bgAsset]) layers.push(`url("${assets[f.bgAsset].data}") center/cover no-repeat`);
      if (f.gradient) layers.push(`linear-gradient(${f.gradient[2] ?? 135}deg, ${f.gradient[0]}, ${f.gradient[1]})`);
      bg.style.background = layers.join(',');
      bg.style.setProperty('--ov', f.overlay || 0);
      canvasEl.prepend(bg);
    }
    list.forEach(([el, it]) => {
      const x = it.fx; if (!x) return;
      if (it.kind === 'image') {
        el.classList.add('fx-img');
        const im = el.querySelector('img'); if (im) { im.style.objectFit = x.fit || ''; im.style.filter = { gray: 'grayscale(1)', dark: 'brightness(.55)', warm: 'sepia(.35) saturate(1.2)', blur: 'blur(4px)' }[x.filter] || ''; }
        el.classList.toggle('fx-slowzoom', !!x.slowZoom);
      }
      if (x.radius) { el.style.borderRadius = x.radius + 'px'; if (it.kind !== 'text') el.style.overflow = 'hidden'; }
      if (x.shadow === true) el.style.boxShadow = '0 18px 40px rgba(0,0,0,.28)';
      if (x.textShadow) el.style.textShadow = '0 2px 12px rgba(0,0,0,.55)';
    });
    polishSlide(canvasEl, slide, list);
  }
  function canvasPairs() { const s = current(); return [...$('canvas').querySelectorAll(':scope > .item[data-id]')].map(el => [el, s.items.find(i => i.id === el.dataset.id)]).filter(p => p[1]); }


  // =====================================================================
  // 디자인 엔진: 글꼴·타이포 자동 보정 + 카드·그라디언트 글자·이미지 액자·질감
  //   item.fx  += { weight:300~900, tracking:em, gradientText:[c1,c2], card:'glass|elevated|tint|outline|dark',
  //                 shadow:'soft|deep|glow', opacity, rotate, mask:'bottom|right|left|edge', frame:'browser|phone|polaroid',
  //                 gradient:[c1,c2,deg] (도형 채우기) }
  //   slide.fx += { grain:true, glow:[색, x%, y%], vignette:true }
  // =====================================================================
  const fontLink = document.createElement('link'); fontLink.rel = 'stylesheet'; fontLink.href = '/fonts/fonts.css';
  fontLink.onerror = () => { // 서버가 예전 버전이라 /fonts 가 없으면 공개 CDN 에서 같은 글꼴을 받는다
    for (const href of ['https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css', 'https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@700&display=swap']) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.append(l); }
  };
  document.head.append(fontLink);
  const SANS = '"Pretendard","Pretendard Variable",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif';
  const SERIF = '"Noto Serif KR","Pretendard",Georgia,serif';
  const GRAIN = `url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>')}")`;
  const polishCss = document.createElement('style');
  polishCss.textContent = `
    #canvas .item .text-content,#canvas .item.text-item,.thumb-item{word-break:keep-all;font-kerning:normal;font-feature-settings:"ss01","tnum" 0}
    #canvas .fx-tex{position:absolute;inset:0;pointer-events:none;z-index:0}
    .thumb-inner .fx-tex{position:absolute;inset:0;pointer-events:none}
    #canvas .item.fx-card-glass,.thumb-item.fx-card-glass{background:rgba(255,255,255,.10)!important;backdrop-filter:blur(14px) saturate(1.2);border:1px solid rgba(255,255,255,.22)!important}
    #canvas .item.fx-card-elevated,.thumb-item.fx-card-elevated{background:#fffefa!important;box-shadow:0 1px 2px rgba(48,59,52,.06),0 18px 44px -12px rgba(48,59,52,.22)!important;border:1px solid rgba(48,59,52,.06)!important}
    #canvas .item.fx-card-tint,.thumb-item.fx-card-tint{background:#f6efe4!important;border:0!important}
    #canvas .item.fx-card-outline,.thumb-item.fx-card-outline{background:transparent!important;border:1.5px solid rgba(48,59,52,.22)!important}
    #canvas .item.fx-card-dark,.thumb-item.fx-card-dark{background:#22302a!important;border:0!important}
    #canvas .item.fx-card-accent,.thumb-item.fx-card-accent{background:#b64e24!important;border:0!important}
    #canvas .item.fx-frame-browser,.thumb-item.fx-frame-browser{background:#1b221e!important;padding-top:24px!important;border-radius:12px!important;overflow:hidden;box-shadow:0 24px 50px -16px rgba(0,0,0,.45)}
    .fx-frame-browser::before{content:"";position:absolute;left:12px;top:8px;width:8px;height:8px;border-radius:50%;background:#e2725b;box-shadow:14px 0 #e8b54d,28px 0 #7fb069;z-index:2}
    #canvas .item.fx-frame-browser img,.thumb-item.fx-frame-browser img{height:100%!important}
    #canvas .item.fx-frame-phone,.thumb-item.fx-frame-phone{background:#111!important;padding:10px!important;border-radius:34px!important;overflow:hidden;box-shadow:0 24px 50px -14px rgba(0,0,0,.5)}
    #canvas .item.fx-frame-phone img,.thumb-item.fx-frame-phone img{border-radius:24px;object-fit:cover!important}
    .fx-frame-polaroid img{object-fit:cover!important}
    #canvas .item.fx-frame-polaroid,.thumb-item.fx-frame-polaroid{background:#fff!important;padding:12px 12px 44px!important;box-shadow:0 18px 40px -12px rgba(0,0,0,.35);transform:rotate(var(--rot,-2deg))}
    .fx-gradtext,.fx-gradtext *{-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent!important}`;
  document.head.append(polishCss);

  function typeStyle(item, f) {
    const s = item.size || 24, b = !!item.bold;
    let w, ls, lh;
    if (s >= 56) { w = b ? 760 : 560; ls = -0.035; lh = 1.16; }
    else if (s >= 40) { w = b ? 740 : 520; ls = -0.03; lh = 1.2; }
    else if (s >= 28) { w = b ? 720 : 480; ls = -0.022; lh = 1.3; }
    else if (s >= 20) { w = b ? 650 : 420; ls = -0.012; lh = 1.48; }
    else { w = b ? 650 : 450; ls = 0; lh = 1.45; }
    if (item.font === 'serif') { w = 700; ls = Math.min(ls, -0.02); }
    if (f?.weight) w = f.weight;
    if (Number.isFinite(f?.tracking)) ls = f.tracking;
    return { fontFamily: item.font === 'serif' ? SERIF : SANS, fontWeight: String(w), letterSpacing: ls + 'em', lineHeight: String(lh), textWrap: s >= 28 ? 'balance' : 'pretty' };
  }
  function polishSlide(canvasEl, slide, list) {
    const f = sfx(slide);
    canvasEl.querySelector(':scope > .fx-tex')?.remove();
    if (f.grain || f.glow || f.vignette) {
      const t = document.createElement('div'); t.className = 'fx-tex'; const layers = [];
      if (f.vignette) layers.push('radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.38) 100%)');
      if (f.glow) { const [c, gx, gy] = Array.isArray(f.glow) ? f.glow : ['#b64e24', 78, 22]; layers.push(`radial-gradient(circle at ${gx ?? 78}% ${gy ?? 22}%, ${c}66 0, ${c}22 22%, transparent 48%)`); }
      if (f.grain) layers.push(GRAIN);
      t.style.background = layers.join(','); if (f.grain) t.style.backgroundSize = layers.slice(0, -1).map(() => 'auto').concat('220px 220px').join(',');
      t.style.mixBlendMode = 'normal'; t.style.opacity = f.grain && !f.glow && !f.vignette ? '.5' : '1';
      const bg = canvasEl.querySelector(':scope > .fx-bg'); bg ? bg.after(t) : canvasEl.prepend(t);
    }
    list.forEach(([el, it]) => {
      const x = it.fx || {};
      if (it.kind === 'text') {
        const st = typeStyle(it, x), tc = el.querySelector('.text-content') || el;
        for (const t of new Set([el, tc])) Object.assign(t.style, st);
        // 강조 run(굵게)도 같은 굵기 체계로
        tc.querySelectorAll('b,strong,[style*="font-weight: 700"],[style*="font-weight:700"]').forEach(r => { r.style.fontWeight = String(Math.min(900, Number(st.fontWeight) + 80)); });
        if (x.gradientText) { tc.classList.add('fx-gradtext'); tc.style.backgroundImage = `linear-gradient(${x.gradientText[2] ?? 100}deg, ${x.gradientText[0]}, ${x.gradientText[1]})`; }
      }
      if (x.card) { el.classList.add('fx-card-' + x.card); el.style.borderRadius = (x.radius || 20) + 'px'; if (it.kind === 'text' && !Number.isFinite(it.pad)) { (el.querySelector('.text-content') || el).style.padding = '18px 24px'; } }
      if (x.frame && it.kind === 'image') { el.classList.add('fx-frame-' + x.frame); if (x.rotate) el.style.setProperty('--rot', x.rotate + 'deg'); }
      if (x.shadow === 'soft') el.style.boxShadow = '0 14px 34px -14px rgba(48,59,52,.35)';
      if (x.shadow === 'deep') el.style.boxShadow = '0 30px 60px -18px rgba(0,0,0,.55)';
      if (x.shadow === 'glow') el.style.filter = 'drop-shadow(0 0 22px rgba(182,78,36,.55))';
      if (Number.isFinite(x.opacity)) el.style.opacity = x.opacity;
      if (x.rotate && !x.frame) el.style.transform = `rotate(${x.rotate}deg)`;
      if (x.mask) {
        const m = { bottom: 'linear-gradient(to bottom, #000 55%, transparent)', right: 'linear-gradient(to right, #000 55%, transparent)', left: 'linear-gradient(to left, #000 55%, transparent)', edge: 'radial-gradient(ellipse at center, #000 50%, transparent 78%)' }[x.mask];
        if (m) { el.style.webkitMaskImage = m; el.style.maskImage = m; }
      }
      if (it.kind === 'shape' && Array.isArray(x.gradient)) {
        const svg = el.querySelector('svg'); const shp = svg?.querySelector('rect,ellipse,polygon,path');
        if (svg && shp) {
          const gid = 'g' + it.id.replace(/[^a-z0-9]/gi, '').slice(0, 12) + (canvasEl.id || 't');
          const a = ((x.gradient[2] ?? 135) - 90) * Math.PI / 180, cx = Math.cos(a) / 2, cy = Math.sin(a) / 2;
          svg.insertAdjacentHTML('afterbegin', `<defs><linearGradient id="${gid}" x1="${.5 - cx}" y1="${.5 - cy}" x2="${.5 + cx}" y2="${.5 + cy}"><stop offset="0" stop-color="${x.gradient[0]}"/><stop offset="1" stop-color="${x.gradient[1]}"/></linearGradient></defs>`);
          shp.setAttribute('fill', `url(#${gid})`);
        }
      }
    });
  }

  // ---- 빌드 상태 ----
  let step = 0, stepSlide = null;
  const maxBuild = s => Math.max(0, ...s.items.map(i => i.fx?.build || 0));
  function applyBuild(animateStep) {
    const pairs = canvasPairs();
    for (const [el, it] of pairs) {
      const b = it.fx?.build || 0;
      el.querySelector(':scope > .fx-order')?.remove();
      if (!presenting) { el.classList.remove('fx-hidden'); if (b) { const o = document.createElement('div'); o.className = 'fx-order'; o.textContent = b; el.append(o); } continue; }
      el.classList.toggle('fx-hidden', b > step);
      if (animateStep && b === step && b > 0) animateIn(el, it);
    }
  }
  function animateIn(el, it) {
    const e = it.fx?.effect || 'fade', d = it.fx?.dur || 650, ease = 'cubic-bezier(.2,.8,.2,1)';
    const K = {
      fade: [{ opacity: 0 }, { opacity: 1 }],
      rise: [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }],
      zoom: [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.04)', offset: .7 }, { opacity: 1, transform: 'none' }],
      left: [{ opacity: 0, transform: 'translateX(-120px)' }, { opacity: 1, transform: 'none' }],
      right: [{ opacity: 0, transform: 'translateX(120px)' }, { opacity: 1, transform: 'none' }],
      blur: [{ opacity: 0, filter: 'blur(18px)' }, { opacity: 1, filter: 'blur(0)' }],
      type: [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }],
      count: [{ opacity: 0 }, { opacity: 1 }]
    }[e] || [{ opacity: 0 }, { opacity: 1 }];
    el.animate(K, { duration: e === 'type' ? Math.max(d, 1200) : d, easing: e === 'type' ? `steps(${Math.min(40, (it.text || '').length || 20)})` : ease, fill: 'both' });
    if (e === 'count') countUp(el, d * 2);
  }
  function countUp(el, dur) {
    const spans = [...el.querySelectorAll('.text-content span, .text-content')].filter(n => n.childNodes.length === 1 && n.firstChild.nodeType === 3 && /\d/.test(n.textContent));
    for (const n of spans) {
      const orig = n.textContent, m = orig.match(/[\d,]+(\.\d+)?/); if (!m) continue;
      const target = Number(m[0].replace(/,/g, '')), dec = (m[1] || '').length - (m[1] ? 1 : 0), t0 = performance.now();
      const tick = t => { const k = Math.min(1, (t - t0) / dur), v = target * (1 - Math.pow(1 - k, 3)); n.textContent = orig.replace(m[0], v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })); if (k < 1) requestAnimationFrame(tick); else n.textContent = orig; };
      requestAnimationFrame(tick);
    }
  }

  // ---- renderCanvas / renderThumbs 뒤에 꾸미기 ----
  const origRenderCanvas = renderCanvas;
  renderCanvas = function (...a) {
    const r = origRenderCanvas.apply(this, a);
    const s = current();
    if (stepSlide !== s.id) { stepSlide = s.id; step = fxEnteringBack ? maxBuild(s) : 0; }
    decorateSlide($('canvas'), s, canvasPairs()); applyBuild(false);
    return r;
  };
  const origRenderThumbs = renderThumbs;
  renderThumbs = function (...a) {
    const r = origRenderThumbs.apply(this, a);
    document.querySelectorAll('.thumb-preview').forEach((pv, i) => {
      const s = deck.slides[i], inner = pv.firstElementChild; if (!s || !inner) return;
      const els = [...inner.children].filter(c => c.classList.contains('thumb-item'));
      decorateSlide(inner, s, els.map((el, k) => [el, s.items[k]]).filter(p => p[1]));
    });
    return r;
  };

  // ---- 발표 중 넘기기: 빌드가 남았으면 하나씩, 다 나오면 다음 페이지 (전환 효과 포함) ----
  let fxEnteringBack = false;
  const origPageStep = pageStep;
  pageStep = function (delta) {
    const s = current();
    if (presenting && delta > 0 && step < maxBuild(s)) { step++; applyBuild(true); return; }
    if (presenting && delta < 0 && step > 0) { step--; applyBuild(false); return; }
    if (!presenting) return origPageStep(delta);
    const i = deck.slides.indexOf(s), next = deck.slides[i + delta]; if (!next) return;
    const tr = sfx(next).transition || (delta > 0 ? 'fade' : 'none');
    const before = tr === 'magic' ? snapshotRects() : null;
    fxEnteringBack = delta < 0;
    origPageStep(delta);
    fxEnteringBack = false;
    playTransition(tr, delta, before);
  };
  function keyOf(it) { return it.fx?.key || (it.kind === 'image' ? 'img:' + it.assetId : it.kind === 'text' ? 'txt:' + (it.text || '').trim() : null); }
  function snapshotRects() {
    const m = new Map(), cr = $('canvas').getBoundingClientRect();
    for (const [el, it] of canvasPairs()) { const k = keyOf(it); if (k && !el.classList.contains('fx-hidden')) m.set(k, { x: it.x, y: it.y, w: it.w, h: it.h, html: el.outerHTML }); }
    return m;
  }
  function playTransition(tr, delta, before) {
    const c = $('canvas'), ease = 'cubic-bezier(.2,.8,.2,1)';
    if (tr === 'fade') c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
    if (tr === 'push') { const base = c.style.transform; c.animate([{ transform: base + ` translateX(${delta > 0 ? 960 : -960}px)` }, { transform: base }], { duration: 550, easing: ease }); }
    if (tr === 'zoom') { const base = c.style.transform; c.animate([{ opacity: 0, transform: base + ' scale(.85)' }, { opacity: 1, transform: base }], { duration: 550, easing: ease }); }
    if (tr === 'magic' && before) {
      let matched = 0;
      for (const [el, it] of canvasPairs()) {
        const k = keyOf(it), b = k && before.get(k);
        if (b) { matched++; const dx = b.x - it.x, dy = b.y - it.y, sx = b.w / it.w, sy = b.h / it.h; el.style.transformOrigin = '0 0'; el.animate([{ transform: `translate(${dx}px,${dy}px) scale(${sx},${sy})` }, { transform: 'none' }], { duration: 800, easing: ease }); }
        else if (!el.classList.contains('fx-hidden')) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 250, easing: 'ease-out', fill: 'backwards' });
      }
      if (!matched) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
    }
  }
  // 발표 보기에 들어갈 때 첫 페이지 빌드 상태 초기화
  const origPresentation = presentation;
  presentation = function (on) { step = 0; stepSlide = null; return origPresentation(on); };

  // ---- 편집 패널 ----
  const fp = document.createElement('div'); fp.id = 'fx-panel'; document.body.append(fp);
  function setItem(fn) { const it = currentItem(); if (!it) return; checkpoint(); fn(fxOf(it)); if (!Object.keys(it.fx).length) delete it.fx; renderCanvas(); renderThumbs(); changed(); drawPanel(); }
  function setSlide(fn) { const s = current(); checkpoint(); s.fx = s.fx || {}; fn(s.fx); if (!Object.keys(s.fx).length) delete s.fx; renderCanvas(); renderThumbs(); changed(); drawPanel(); }
  function btn(label, on, fn) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (on) b.className = 'on'; b.onclick = fn; return b; }
  function sel(map, val, fn, none) { const s = document.createElement('select'); for (const [k, v] of Object.entries(none ? { '': none, ...map } : map)) { const o = document.createElement('option'); o.value = k; o.textContent = v; if (k === (val || '')) o.selected = true; s.append(o); } s.onchange = () => fn(s.value); return s; }
  const row = (...kids) => { const d = document.createElement('div'); d.className = 'row'; d.append(...kids); return d; };
  const h = t => { const e = document.createElement('h4'); e.textContent = t; return e; };
  let panelMin = false, panelKey = '';
  function drawPanel() {
    if (typeof ready === 'undefined' || !ready) return;
    const s = current(), it = currentItem();
    const key = JSON.stringify([s.id, s.fx, it?.id, it?.fx, panelMin, maxBuild(s)]);
    if (key === panelKey) return; panelKey = key;
    fp.replaceChildren(); fp.classList.toggle('min', panelMin);
    const x = document.createElement('button'); x.className = 'x'; x.textContent = panelMin ? '▾' : '▴'; x.title = '접기/펴기'; x.onclick = () => { panelMin = !panelMin; drawPanel(); }; fp.append(x);
    fp.append(h('효과 · 이 페이지'));
    fp.append(row(sel(FX_TRANS, sfx(s).transition || '', v => setSlide(f => { if (v) f.transition = v; else delete f.transition; }), '들어올 때 전환: 기본')));
    const g = sfx(s).gradient;
    const grads = [['없음', null], ['밤', ['#22302a', '#0f1512', 160]], ['노을', ['#b64e24', '#f2b16b', 135]], ['종이', ['#fffefa', '#efe6d6', 180]], ['바다', ['#16324f', '#3d7ea6', 135]]];
    fp.append(row(...grads.map(([n, v]) => btn(n, JSON.stringify(g || null) === JSON.stringify(v), () => setSlide(f => { if (v) f.gradient = v; else delete f.gradient; })))));
    fp.append(row(btn('필름 질감', !!sfx(s).grain, () => setSlide(f => { if (f.grain) delete f.grain; else f.grain = true; })), btn('주황 빛', !!sfx(s).glow, () => setSlide(f => { if (f.glow) delete f.glow; else f.glow = ['#b64e24', 80, 20]; })), btn('비네트', !!sfx(s).vignette, () => setSlide(f => { if (f.vignette) delete f.vignette; else f.vignette = true; }))));
    if (sfx(s).bgAsset || sfx(s).gradient) fp.append(row(document.createTextNode('어둡게'), ...[0, .3, .5, .7].map(v => btn(v ? Math.round(v * 100) + '%' : '0', (sfx(s).overlay || 0) === v, () => setSlide(f => { if (v) f.overlay = v; else delete f.overlay; })))));
    if (sfx(s).bgAsset) fp.append(row(btn('배경 이미지 빼기', false, () => setSlide(f => { delete f.bgAsset; }))));
    if (!it) { fp.append(h('요소를 고르면 등장 효과를 정할 수 있어요')); return; }
    fp.append(h('선택한 요소 · 발표 때 등장'));
    const fxv = it.fx || {};
    fp.append(row(sel(FX_EFFECTS, fxv.build ? (fxv.effect || 'fade') : '', v => setItem(f => { if (!v) { delete f.build; delete f.effect; } else { f.effect = v; if (!f.build) f.build = maxBuild(s) + 1; } }), '처음부터 보임')));
    if (fxv.build) fp.append(row(document.createTextNode(`${fxv.build}번째 클릭`), btn('앞으로', false, () => setItem(f => { f.build = Math.max(1, f.build - 1); })), btn('뒤로', false, () => setItem(f => { f.build++; })), btn('빠르게', fxv.dur === 350, () => setItem(f => { f.dur = f.dur === 350 ? undefined : 350; if (!f.dur) delete f.dur; })), btn('천천히', fxv.dur === 1200, () => setItem(f => { f.dur = f.dur === 1200 ? undefined : 1200; if (!f.dur) delete f.dur; }))));
    if (it.kind === 'image') {
      fp.append(h('이미지 연출'));
      fp.append(row(btn('꽉 채우기', fxv.fit === 'cover', () => setItem(f => { f.fit = f.fit === 'cover' ? undefined : 'cover'; if (!f.fit) delete f.fit; })), btn('둥글게', !!fxv.radius, () => setItem(f => { if (f.radius) delete f.radius; else f.radius = 18; })), btn('그림자', !!fxv.shadow, () => setItem(f => { if (f.shadow) delete f.shadow; else f.shadow = true; })), btn('천천히 확대', !!fxv.slowZoom, () => setItem(f => { if (f.slowZoom) delete f.slowZoom; else f.slowZoom = true; }))));
      fp.append(row(...[['원본', ''], ['흑백', 'gray'], ['어둡게', 'dark'], ['따뜻하게', 'warm'], ['흐리게', 'blur']].map(([n, v]) => btn(n, (fxv.filter || '') === v, () => setItem(f => { if (v) f.filter = v; else delete f.filter; })))));
      fp.append(row(btn('이 이미지를 페이지 배경으로', false, () => { const id = it.assetId; checkpoint(); const sl = current(); sl.items = sl.items.filter(i => i !== it); sl.fx = { ...(sl.fx || {}), bgAsset: id, overlay: sl.fx?.overlay ?? .3 }; selected = null; renderCanvas(); renderThumbs(); changed(); drawPanel(); })));
    } else {
      fp.append(row(btn('둥글게', !!fxv.radius, () => setItem(f => { if (f.radius) delete f.radius; else f.radius = 16; })), btn('그림자', !!(fxv.shadow || fxv.textShadow), () => setItem(f => { if (it.kind === 'text') { if (f.textShadow) delete f.textShadow; else f.textShadow = true; } else { if (f.shadow) delete f.shadow; else f.shadow = true; } }))));
    }
    fp.append(h('스타일'));
    if (it.kind === 'text' || it.kind === 'markdown') {
      fp.append(row(...[['카드 없음', ''], ['떠 있는 카드', 'elevated'], ['베이지', 'tint'], ['테두리', 'outline'], ['어두운', 'dark'], ['주황', 'accent'], ['유리', 'glass']].map(([n, v]) => btn(n, (fxv.card || '') === v, () => setItem(f => { if (v) f.card = v; else delete f.card; })))));
      if (it.kind === 'text') fp.append(row(btn('그라디언트 글자', !!fxv.gradientText, () => setItem(f => { if (f.gradientText) delete f.gradientText; else f.gradientText = ['#b64e24', '#e8a15a', 100]; })), btn('더 굵게', fxv.weight === 900, () => setItem(f => { if (f.weight === 900) delete f.weight; else f.weight = 900; })), btn('가늘게', fxv.weight === 300, () => setItem(f => { if (f.weight === 300) delete f.weight; else f.weight = 300; }))));
    }
    if (it.kind === 'image') {
      fp.append(row(...[['액자 없음', ''], ['브라우저', 'browser'], ['휴대폰', 'phone'], ['폴라로이드', 'polaroid']].map(([n, v]) => btn(n, (fxv.frame || '') === v, () => setItem(f => { if (v) f.frame = v; else delete f.frame; })))));
      fp.append(row(...[['가장자리 그대로', ''], ['아래로 흐리게', 'bottom'], ['오른쪽 흐리게', 'right'], ['둥글게 번짐', 'edge']].map(([n, v]) => btn(n, (fxv.mask || '') === v, () => setItem(f => { if (v) f.mask = v; else delete f.mask; })))));
    }
    if (it.kind === 'shape') fp.append(row(...[['단색', null], ['주황 그라디언트', ['#b64e24', '#e8a15a', 135]], ['숲 그라디언트', ['#22302a', '#4b6354', 135]], ['종이 그라디언트', ['#fffefa', '#efe6d6', 180]]].map(([n, v]) => btn(n, JSON.stringify(fxv.gradient || null) === JSON.stringify(v), () => setItem(f => { if (v) f.gradient = v; else delete f.gradient; })))));
    fp.append(row(...[['그림자 없음', ''], ['은은하게', 'soft'], ['깊게', 'deep'], ['빛나게', 'glow']].map(([n, v]) => btn(n, (typeof fxv.shadow === 'string' ? fxv.shadow : '') === v, () => setItem(f => { if (v) f.shadow = v; else delete f.shadow; })))));
    fp.append(row(btn(fxv.key ? `매직 무브 이름: ${fxv.key}` : '매직 무브 이름 붙이기', !!fxv.key, () => setItem(f => { const k = prompt('앞뒤 페이지에서 같은 이름을 붙인 요소가 부드럽게 이어져요. (비우면 해제)', f.key || ''); if (k) f.key = k.slice(0, 40); else delete f.key; }))));
  }
  setInterval(drawPanel, 400);

  window.__live = { get deck() { return deck; }, edit(fn) { fn(deck); changed(); }, base, get step() { return step; }, present: on => presentation(on), next: () => pageStep(1), prev: () => pageStep(-1) }; // 디버그·테스트용
  start();
})();

;(()=>{
 // Page controls are installed by stage.js
 const lib=document.createElement('script');lib.src='/room/canvas';document.head.append(lib)
 let last='',busy=false
 setInterval(async()=>{
 if(busy||!window.html2canvas)return
 const s=presenting?current():null
 const key=s?s.id+'-'+window.__live.step:''
 if(last===key)return
 busy=true
 try{
 let blob=null
 if(s){
 await new Promise(r=>setTimeout(r,550))
 if(!presenting||current()!==s)return
 const shot=await window.html2canvas(document.getElementById('canvas'),{scale:1,width:960,height:540,logging:false,ignoreElements:e=>e.tagName==='IFRAME'||e.tagName==='VIDEO',onclone:d=>{d.getElementById('canvas').style.transform='none'}})
 blob=await new Promise(r=>shot.toBlob(r,'image/jpeg',.83))
 }
 const response=await fetch('/room/frame?slide='+encodeURIComponent(s?.id||'')+'&page='+(s?deck.slides.indexOf(s)+1:0),{method:'POST',headers:{'x-live':'1'},body:blob})
 if(response.ok)last=key
 }finally{busy=false}
 },400)
})()
