/* ⚡ 한 번에 옮기기 — 위프 화면의 안내판. 엔진(whif-engine.js)과 postMessage로만 이야기해요. */
(() => {
  if (!/(^|\.)whif\.io$/.test(location.hostname) || window.__jinkAuto) return; window.__jinkAuto = 1;
  const TAG = 'jink-mig', VAULT = 'https://jinkwf.github.io/promptvault/#whif';
  const st = { get: k => new Promise(r => chrome.storage.local.get(k, o => r(o[k]))), set: (k, v) => new Promise(r => chrome.storage.local.set({ [k]: v }, r)), del: k => new Promise(r => chrome.storage.local.remove(k, r)) };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (type, data) => window.postMessage({ tag: TAG, from: 'panel', type, ...data }, location.origin);
  let list = null, sel = new Set(), only = 'KR', kind = '', q = '', running = false, log = [], items = {}, now = '', msg = '', mode = 'always', bak = {}, loading = false;
  const host = document.createElement('div'); host.id = 'jink-auto'; const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>:host{all:initial}*{box-sizing:border-box;font-family:Pretendard,"Noto Sans KR",system-ui,sans-serif}
  .fab{position:fixed;right:18px;bottom:78px;z-index:2147483646;height:44px;padding:0 16px;border-radius:22px;border:0;background:#1f9d6b;color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
  .pn{position:fixed;right:18px;bottom:130px;z-index:2147483647;width:min(440px,calc(100vw - 24px));max-height:min(76vh,720px);display:none;flex-direction:column;background:#fff;color:#22302a;border:1px solid #cfe6db;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:14px;line-height:1.5}
  .pn.on{display:flex}.hd{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid #e6efe9;font-weight:700}.hd span{flex:1}.bd{padding:10px 12px;overflow:auto}
  button.b{padding:7px 11px;border:1px solid #bfe0d0;border-radius:8px;background:#fff;color:#157a51;cursor:pointer;font-size:13px;font-weight:600}button.b.p{background:#1f9d6b;color:#fff;border-color:#1f9d6b}button.b:disabled{opacity:.5;cursor:default}
  .row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}.g{flex:1 1 120px}input[type=text],select{padding:6px 8px;border:1px solid #d5ddd9;border-radius:7px;font-size:13px;color:#222;background:#fff}
  .ls{border:1px solid #e6efe9;border-radius:9px;max-height:260px;overflow:auto;margin:6px 0}.ls label{display:flex;gap:8px;align-items:flex-start;padding:7px 9px;border-bottom:1px solid #f0f5f2;cursor:pointer}.ls small{display:block;color:#7a8780;font-size:12px}
  .hint{font-size:12.5px;color:#5d6b64;margin:4px 0 8px}.bar{height:8px;border-radius:5px;background:#e6efe9;overflow:hidden;margin:6px 0}.bar i{display:block;height:100%;background:#1f9d6b}.lg{font-size:12.5px;max-height:170px;overflow:auto}.lg div{padding:3px 0;border-bottom:1px solid #f3f6f4}.er{color:#c0392b}.ok{color:#157a51}.wa{color:#a15c00}</style>
  <button class="fab">⚡ 보관함으로 한 번에</button>
  <div class="pn" role="dialog" aria-label="위프에서 보관함으로 한 번에 옮기기"><div class="hd"><span>⚡ 위프 → 프롬프트 보관함</span><button class="b" data-a="close" aria-label="닫기">✕</button></div><div class="bd"></div></div>`;
  (document.body || document.documentElement).appendChild(host);
  const $ = s => root.querySelector(s), bd = $('.bd');
  const shown = () => (list || []).filter(x => (only === 'all' || (only === 'KR' ? x.cc === 'KR' : x.cc !== 'KR')) && (!kind || (kind === 'world') === (x.kind === 'world')) && (!q || (x.name + ' ' + x.world).toLowerCase().includes(q.toLowerCase())));
  function paint() {
    if (!$('.pn').classList.contains('on')) return;
    const got = Object.values(items), sc = ($('.ls') || {}).scrollTop || 0, done = log.length;
    let h = '';
    if (running) h = `<p class="hint">작품마다 수정 화면 → 임시저장 → 복사 → 뒤로가기를 해요. 끝날 때까지 <b>이 탭을 화면에 켜 둔 채로</b> 두세요 (다른 탭으로 가면 느려져요).</p><div class="row"><b class="g">${done} / ${sel.size} · ${esc(now)}</b><button class="b" data-a="stop">멈추기</button></div><div class="bar"><i style="width:${sel.size ? done / sel.size * 100 : 0}%"></i></div>`;
    else if (!list) h = `<p class="hint">위프에 로그인한 상태에서 눌러요. <b>세계관</b>(소개·프롬프트·키워드북)과 <b>캐릭터</b>(소개·프롬프트·키워드북·챕터·명령어·작가 코멘트·관련 콘텐츠·페르소나·태그)를 읽어 보관함으로 보내요.<br><b>위프 글은 고치지 않고, 저장·수정·공개 버튼은 누르지 않아요.</b></p><button class="b p" data-a="list"${loading ? ' disabled' : ''}>${loading ? '불러오는 중…' : '내 작품 불러오기'}</button>`;
    else {
      const S = shown();
      h = `<div class="row"><select data-f="only"><option value="KR"${only === 'KR' ? ' selected' : ''}>한국어 작품</option><option value="etc"${only === 'etc' ? ' selected' : ''}>외국어판</option><option value="all"${only === 'all' ? ' selected' : ''}>전부</option></select><select data-f="kind"><option value="">세계관 + 캐릭터</option><option value="world"${kind === 'world' ? ' selected' : ''}>세계관만</option><option value="char"${kind === 'char' ? ' selected' : ''}>캐릭터만</option></select><input class="g" type="text" data-f="q" placeholder="이름·세계관 찾기" value="${esc(q)}"></div>
      <div class="row"><button class="b" data-a="all">보이는 ${S.length}개 모두 고르기</button><button class="b" data-a="none">모두 빼기</button><span class="hint" style="margin:0">고른 작품 <b>${sel.size}</b>개</span></div>
      <div class="ls">${S.map(x => `<label><input type="checkbox" data-id="${x.id}"${sel.has(x.id) ? ' checked' : ''}><span>${x.kind === 'world' ? '🌐 ' : ''}${esc(x.name)}${items[x.id] ? ' <b class="ok">✓ 모음</b>' : ''}<small>${x.kind === 'world' ? '세계관' : `${esc(x.world || '세계관 없음')} · ${x.pub ? '공개' : '비공개'} · 프롬프트 ${x.len.toLocaleString()}자 · 키워드북 ${x.kb}`}</small></span></label>`).join('') || '<p class="hint" style="padding:8px">찾는 작품이 없어요.</p>'}</div>
      <div class="row"><span>임시저장</span><select class="g" data-f="mode"><option value="always"${mode === 'always' ? ' selected' : ''}>복사 전에 항상 누르기 (예전 것은 백업)</option><option value="same"${mode === 'same' ? ' selected' : ''}>지금 내용과 같을 때만 누르기</option><option value="none"${mode === 'none' ? ' selected' : ''}>누르지 않고 복사만</option></select></div>
      <p class="hint">위프는 작품마다 임시저장본이 <b>하나</b>라서, 누르면 예전 임시저장본이 지금 내용으로 바뀌어요. 내용이 달랐던 임시저장본은 이 확장에 백업한 뒤에 눌러요.</p>
      <div class="row"><button class="b p" data-a="run"${sel.size ? '' : ' disabled'}>고른 ${sel.size}개 모으기 시작</button></div>`;
    }
    if (got.length && !running) h += `<div style="border-top:1px dashed #cfe6db;margin-top:8px;padding-top:8px"><b>모아 둔 작품 ${got.length}개</b><div class="row"><button class="b p" data-a="send">보관함으로 보내기 →</button><button class="b" data-a="file">JSON 파일로 받기</button><button class="b" data-a="clear">비우기</button></div></div>`;
    const nb = Object.keys(bak).length; if (nb && !running) h += `<div class="row"><span class="g hint" style="margin:0">백업해 둔 예전 임시저장본 ${nb}개</span><button class="b" data-a="bakfile">파일로 받기</button></div>`;
    if (msg) h += `<p class="hint" role="status"><b>${esc(msg)}</b></p>`;
    if (log.length) h += `<div class="lg">${log.slice().reverse().map(x => `<div class="${x.c}">${esc(x.t)}</div>`).join('')}</div>`;
    bd.innerHTML = h; const l = $('.ls'); if (l) l.scrollTop = sc;
  }
  window.addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin) return; const m = e.data; if (!m || m.tag !== TAG || m.from !== 'engine') return;
    if (m.type === 'list') { list = m.list; loading = false; msg = ''; }
    if (m.type === 'listfail') { loading = false; msg = m.why; }
    if (m.type === 'step') now = m.name;
    if (m.type === 'olddraft') { bak[m.id] = [...(bak[m.id] || []), ...m.old]; await st.set('draftBak', bak); if (((await st.get('draftBak')) || {})[m.id]) say('ack', { id: m.id }); return; }
    if (m.type === 'item') { items[(m.item.kind === 'world' ? 'u:' : '') + m.item.uuids[0]] = m.item; await st.set('auto', items); log.push({ c: m.hold.length || m.over ? 'wa' : 'ok', t: `✓ ${m.name} · ${m.saved ? '임시저장 후 복사' + (m.backed ? ' (예전 임시저장본 백업함)' : '') : m.hold.length ? '임시저장본과 달라(' + m.hold.join('·') + ') 복사만' : m.over ? '프롬프트가 3,000자를 넘어 복사만' : '복사만'}` }); }
    if (m.type === 'fail') log.push({ c: 'er', t: `✗ ${m.name} · ${m.why}` });
    if (m.type === 'halt') msg = m.why;
    if (m.type === 'end') { running = false; now = ''; if (!msg) msg = m.stopped ? '멈췄어요. 모은 작품은 그대로 있어요.' : '다 모았어요. ‘보관함으로 보내기’를 눌러 주세요.'; }
    paint();
  });
  root.addEventListener('input', e => { if (e.target.dataset.f === 'q') { q = e.target.value; const p = e.target.selectionStart; paint(); const i = $('[data-f=q]'); if (i) { i.focus(); i.setSelectionRange(p, p); } } });
  root.addEventListener('change', e => { const d = e.target.dataset; if (d.id) { e.target.checked ? sel.add(d.id) : sel.delete(d.id); paint(); } if (d.f === 'only') { only = e.target.value; paint(); } if (d.f === 'kind') { kind = e.target.value; paint(); } if (d.f === 'mode') mode = e.target.value; });
  root.addEventListener('click', async e => {
    if (e.target.closest('.fab')) { $('.pn').classList.toggle('on'); return paint(); }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'close') return $('.pn').classList.remove('on');
    if (a === 'list') { loading = true; msg = ''; say('list'); }
    if (a === 'all') shown().forEach(x => sel.add(x.id));
    if (a === 'none') sel.clear();
    if (a === 'run') { running = true; log = []; msg = ''; say('run', { ids: [...sel], mode }); }
    if (a === 'stop') { say('stop'); msg = '지금 작품까지 하고 멈출게요.'; }
    if (a === 'send') { await st.set('toVault', { at: Date.now(), items: Object.values(items) }); window.open(VAULT, '_blank'); msg = '보관함을 열었어요. 어느 카드에 들어갈지 확인하고 ‘합치기’를 눌러 주세요.'; }
    if (a === 'file' || a === 'bakfile') { const u = URL.createObjectURL(new Blob([JSON.stringify(a === 'file' ? Object.values(items) : bak, null, 1)], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = a === 'file' ? '위프_작품모음.json' : '위프_예전임시저장본.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    if (a === 'clear') { if (!confirm('모아 둔 작품을 비울까요? 위프와 보관함에는 영향이 없어요.')) return; items = {}; log = []; msg = ''; await st.del('auto'); }
    paint();
  });
  st.get('auto').then(o => { if (o) items = o; }); st.get('draftBak').then(o => { if (o) bak = o; });
})();
