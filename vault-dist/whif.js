/* 위프 화면: 시작 · 중지 · 하나씩 고르기. 실제로 읽는 일은 engine.js가 해요.
   위프 글은 고치지 않아요. 저장·수정·공개·등록 버튼도 누르지 않아요. */
(() => {
  if (window.__wcvPanel) return; window.__wcvPanel = 1;
  const TAG = 'wcv', S = chrome.storage.local, esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (type, data) => window.postMessage({ tag: TAG, from: 'panel', type, ...data }, location.origin);
  let list = null, sel = new Set(), q = '', st = { run: false }, log = [], got = {}, n = 0, opts = { kind: '', cc: 'KR', draft: 'always', redo: false }, want = null, beat = null, pick = false;
  const put = o => { st = { ...st, ...o, at: Date.now() }; S.set({ state: st }).catch(() => {}); draw(); };

  const host = document.createElement('div'); host.id = 'wcv-whif'; const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>:host{all:initial;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}*{box-sizing:border-box;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}
  .fab{position:fixed;right:18px;bottom:84px;z-index:2147483646;height:44px;padding:0 17px;border-radius:22px;border:0;background:#5b3fd6;color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px #0004}
  .pn{position:fixed;right:18px;bottom:138px;z-index:2147483647;width:min(400px,calc(100vw - 24px));max-height:min(74vh,680px);display:none;flex-direction:column;background:#fff;color:#1b1e2b;border-radius:16px;box-shadow:0 12px 36px #0005;font-size:14px;line-height:1.6;word-break:keep-all}.pn.on{display:flex}
  .hd{display:flex;align-items:center;padding:12px 10px 8px 16px;font-weight:700;font-size:16px}.hd span{flex:1}.bd{padding:0 16px 16px;overflow:auto}
  button{font:inherit;cursor:pointer;border:1px solid #dfe2eb;border-radius:10px;background:#fff;color:#1b1e2b;min-height:38px;padding:0 12px;font-weight:600}button:disabled{opacity:.45;cursor:default}button:focus-visible{outline:2px solid #5b3fd6;outline-offset:2px}
  .go{display:grid;grid-template-columns:1fr 1fr;gap:8px}.go button{min-height:52px;font-size:16px;border-color:transparent}.s{background:#5b3fd6;color:#fff}.x{background:#c0261c;color:#fff}.x:disabled{background:#eceef5;color:#666c80;opacity:1}
  .in{width:100%;background:#1b1e2b;color:#fff;border-color:#1b1e2b;margin-top:10px}.m{margin:10px 0;color:#444a5e}.er{color:#c0261c}.bar{height:8px;border-radius:5px;background:#eceef5;overflow:hidden;margin:8px 0}.bar i{display:block;height:100%;background:#5b3fd6}
  .lk{border:0;padding:0;min-height:34px;color:#666c80;text-decoration:underline;font-weight:400;background:none}.r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}input[type=text],select{font:inherit;padding:7px 9px;border:1px solid #dfe2eb;border-radius:8px;color:#1b1e2b;background:#fff;flex:1;min-width:0}
  .ls{border:1px solid #dfe2eb;border-radius:10px;max-height:230px;overflow:auto}.ls label{display:flex;gap:9px;padding:8px 10px;border-bottom:1px solid #eceef5;cursor:pointer}.ls small{display:block;color:#666c80;font-size:12.5px}.ls input{margin-top:4px}
  .lg{font-size:13px;max-height:120px;overflow:auto;margin-top:8px;color:#666c80}</style>
  <button class="fab">보관함</button><div class="pn" role="dialog" aria-label="위프 글 모으기"><div class="hd"><span>위프 글 모으기</span><button data-a="close" aria-label="닫기">닫기</button></div><div class="bd"></div></div>`;
  (document.body || document.documentElement).append(host);
  const $ = s => root.querySelector(s);
  const seen = x => !!x.updated && got[x.id] === x.updated;
  const inKind = x => !opts.kind || (opts.kind === 'world') === (x.kind === 'world'), inCc = x => !opts.cc || (opts.cc === 'KR' ? x.cc === 'KR' : x.cc !== 'KR');
  const shown = () => (list || []).filter(x => inKind(x) && inCc(x) && (!q || (x.name + ' ' + x.world).toLowerCase().includes(q.toLowerCase())));
  function draw() {
    $('.fab').textContent = st.run ? `${st.done || 0} / ${st.total || '…'} 모으는 중` : n ? `모은 글 ${n}개` : '보관함'; if (!$('.pn').classList.contains('on')) return;
    const y = ($('.ls') || {}).scrollTop || 0; let h = `<div class="go"><button class="s" data-a="start"${st.run ? ' disabled' : ''}>${pick && sel.size ? `▶ 고른 ${sel.size}개 시작` : st.left && !st.run ? '▶ 이어서 시작' : '▶ 시작'}</button><button class="x" data-a="stop"${st.run && !st.stopping ? '' : ' disabled'}>■ 중지</button></div>`;
    if (st.run) h += `<div class="bar"><i style="width:${st.total ? st.done / st.total * 100 : 0}%"></i></div><p class="m">${st.total ? `${st.done} / ${st.total} · ${esc(st.now)}` : '작품 목록을 읽는 중…'}<br>${st.stopping ? '지금 작품까지 하고 멈출게요.' : '이 탭을 화면에 켜 두세요. 다른 탭으로 가면 느려져요.'}</p>`;
    else h += `<p class="m${st.bad ? ' er' : ''}">${esc(st.msg || (opts.draft === 'always' ? '시작을 누르면 작품마다 임시저장을 먼저 누르고 글을 복사해요. 내용이 달랐던 예전 임시저장본은 백업해 둬요.' : '시작을 누르면 세계관과 캐릭터 글을 차례로 읽어요. 위프 글은 고치지 않아요.'))}</p>`;
    if (n && !st.run) h += `<button class="in" data-a="vault">모은 글 ${n}개 보관함에 넣기</button>`;
    if (!st.run) {
      h += `<button class="lk" data-a="pick">${pick ? '전부 가져오기로' : '하나씩 고르기'}</button>`;
      if (pick) h += !list ? '<p class="m">작품 목록을 읽는 중…</p>' : `<div class="r"><input type="text" data-q placeholder="이름·세계관 찾기" value="${esc(q)}"><button data-a="all">모두</button><button data-a="none">빼기</button></div><div class="ls">${shown().map(x => `<label><input type="checkbox" data-id="${esc(x.id)}"${sel.has(x.id) ? ' checked' : ''}><span>${esc(x.name)}<small>${x.kind === 'world' ? '세계관' : esc(x.world || '세계관 없음')}${seen(x) ? ' · 모은 적 있음' : ''}</small></span></label>`).join('') || '<p class="m" style="padding:0 10px">작품이 없어요.</p>'}</div>`;
    }
    if (log.length) h += `<div class="lg">${log.slice(-40).reverse().map(l => `<div class="${l[0]}">${esc(l[1])}</div>`).join('')}</div>`;
    $('.bd').innerHTML = h; const l = $('.ls'); if (l) l.scrollTop = y;
  }
  async function count() { n = Object.keys(await S.get(null)).filter(k => k.startsWith('in:')).length; draw(); }
  async function start(ids) {
    if (st.run) return; const o = await S.get(['opts', 'got']); opts = { ...opts, ...o.opts }; got = o.got || {}; log = []; want = { ids };
    put({ run: true, stopping: false, done: 0, total: 0, now: '', msg: '', bad: false, left: 0, fail: 0 }); clearInterval(beat); beat = setInterval(() => put({}), 5000); say('list');
  }
  function begin() {
    const ids = want.ids || list.filter(x => inKind(x) && inCc(x) && (opts.redo || !seen(x))).map(x => x.id); want = null;
    if (!ids.length) return end(list.length ? '새로 모을 것이 없어요. 바뀐 작품이 없네요.' : '내 작품이 없어요. 위프에 로그인돼 있는지 확인해 주세요.'); put({ total: ids.length }); say('run', { ids, mode: opts.draft });
  }
  function end(msg, bad, left) { clearInterval(beat); put({ run: false, stopping: false, now: '', msg, bad: !!bad, left: left || 0 }); count(); }
  addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin) return; const m = e.data; if (!m || m.tag !== TAG || m.from !== 'engine') return;
    if (m.type === 'list') { list = m.list; if (want) begin(); else draw(); }
    if (m.type === 'listfail') { if (want) { want = null; end(m.why, true); } else { log.push(['er', m.why]); draw(); } }
    if (m.type === 'step') put({ now: m.name, done: m.i });
    if (m.type === 'olddraft') { const k = 'old:' + m.id + ':' + Date.now(); await S.set({ [k]: m.old }); if ((await S.get(k))[k]) say('ack', { id: m.id }); return; }
    if (m.type === 'item') { const key = (m.item.kind === 'world' ? 'u:' : '') + m.item.whif.id; got[key] = (list.find(x => x.id === key) || {}).updated || m.item.upd; await S.set({ ['in:' + key]: m.item, got }); log.push(['', `${m.name} · ${m.saved ? '임시저장하고 모았어요' + (m.backed ? ' (예전 것 백업)' : '') : m.over ? '3,000자가 넘어 복사만 했어요' : '모았어요'}`]); n++; put({ done: m.i + 1 }); }
    if (m.type === 'fail') { log.push(['er', `${m.name} · ${m.why}`]); put({ done: m.i + 1, fail: (st.fail || 0) + 1 }); }
    if (m.type === 'halt') st.why = m.why;
    if (m.type === 'end') { const why = st.why; st.why = ''; const left = st.total - st.done; if (why) end(why, true, left || 1); else if (m.stopped && left > 0) end(`멈췄어요. ${st.done - (st.fail || 0)}개를 모았고 ${left}개 남았어요.`, false, left); else end(`다 모았어요.${st.fail ? ` 못 읽은 것 ${st.fail}개는 다시 시작하면 이어서 해요.` : ''}`, false, st.fail || 0); }
  });
  const stop = () => { if (st.run) { if (want) { want = null; return end('멈췄어요.'); } say('stop'); put({ stopping: true }); } };
  chrome.runtime.onMessage.addListener(m => { if (m.t === 'start') { $('.pn').classList.add('on'); start(); } if (m.t === 'stop') stop(); });
  root.addEventListener('input', e => { if (e.target.hasAttribute('data-q')) { q = e.target.value; const p = e.target.selectionStart; draw(); const i = $('[data-q]'); i.focus(); i.setSelectionRange(p, p); } });
  root.addEventListener('change', e => { const id = e.target.dataset.id; if (id) { e.target.checked ? sel.add(id) : sel.delete(id); draw(); } });
  root.addEventListener('click', e => {
    if (e.target.closest('.fab')) { $('.pn').classList.toggle('on'); return count(); } const a = (e.target.closest('[data-a]') || { dataset: {} }).dataset.a; if (!a) return;
    if (a === 'close') $('.pn').classList.remove('on'); if (a === 'start') start(pick && sel.size ? [...sel] : null); if (a === 'stop') stop(); if (a === 'vault') chrome.runtime.sendMessage({ t: 'open', page: 'vault.html' });
    if (a === 'pick') { pick = !pick; if (pick && !list) say('list'); draw(); } if (a === 'all') { shown().forEach(x => sel.add(x.id)); draw(); } if (a === 'none') { sel.clear(); draw(); }
  });
  chrome.storage.onChanged.addListener((c, ar) => { if (ar !== 'local') return; if (c.opts) { opts = { ...opts, ...c.opts.newValue }; draw(); } if (Object.keys(c).some(k => k.startsWith('in:') && !c[k].newValue)) count(); });
  (async () => { const o = await S.get(['opts', 'got', 'state', 'autostart']); opts = { ...opts, ...o.opts }; got = o.got || {}; if (o.state && !o.state.run) st = o.state; await count(); if (o.autostart && Date.now() - o.autostart < 120000) { await S.remove('autostart'); $('.pn').classList.add('on'); setTimeout(() => start(), 1500); } })();
})();
