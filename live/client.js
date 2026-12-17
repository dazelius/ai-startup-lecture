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

  window.__live = { get deck() { return deck; }, edit(fn) { fn(deck); changed(); } }; // 디버그·테스트용
  start();
})();
