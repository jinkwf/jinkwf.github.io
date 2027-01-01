/* 프롬프트 보관함 (위프·크랙) — 크롬 확장 안에서도, 사이트에 올려서도 똑같이 돌아가요.
   글은 이 브라우저(IndexedDB)에 저장되고, 깃허브를 연결하면 내 비공개 저장소에도 저장돼요. */
(() => {
  const { len, has, esc, num, WHIF_CHAR, WHIF_WORLD, CRACK, filled, text, pieces, check, ready } = WC;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const EXT = typeof chrome !== 'undefined' && !!(chrome.runtime && chrome.runtime.id && chrome.storage);
  const clone = o => JSON.parse(JSON.stringify(o)), sleep = ms => new Promise(r => setTimeout(r, ms));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- 저장 ---------- */
  let _db; const db = () => _db || (_db = new Promise((ok, no) => { const r = indexedDB.open('wc-vault', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const kv = { async get(k) { const d = await db(); return new Promise((ok, no) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); }, async set(k, v) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = ok; t.onerror = () => no(t.error); }); } };
  let items = {}, meta = { base: {}, pend: {}, gone: {} }, saveT = null;
  function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
  async function saveNow() { clearTimeout(saveT); try { await kv.set('items', JSON.stringify(items)); await kv.set('meta', JSON.stringify(meta)); } catch (e) { toast('이 브라우저 저장 공간에 쓰지 못했어요. 메뉴에서 백업 파일을 받아 두세요.'); } }
  function touch(c) { c.updated = Date.now(); items[c.id] = c; meta.pend[c.id] = 1; delete meta.gone[c.id]; save(); syncSoon(); }
  addEventListener('pagehide', () => { if (saveT) saveNow(); });

  /* ---------- 화면 상태 ---------- */
  let tab = 'char', sel = null, part = 'whif', q = '', fw = '', inbox = [];
  const open = new Set();
  const live = t => Object.values(items).filter(c => c.type === t && !c.trashed).sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ko'));
  const trash = () => Object.values(items).filter(c => c.trashed).sort((a, b) => b.trashed - a.trashed);
  const worldOf = c => live('world').find(w => c.whif && c.whif.uni && w.whif && w.whif.id === c.whif.uni) || live('world').find(w => has(c.world) && w.name.trim() === c.world.trim());
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
  async function copy(t, b) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } if (b) { const o = b.textContent; b.textContent = '복사했어요'; setTimeout(() => b.textContent = o, 1300); } }
  function down(name, data) { const u = URL.createObjectURL(new Blob([data], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }

  /* ---------- 왼쪽 목록 ---------- */
  function drawList() {
    const C = live('char'), W = live('world'), T = trash();
    $$('[data-tab]').forEach(b => { b.textContent = { char: `캐릭터 ${C.length}`, world: `세계관 ${W.length}`, trash: `휴지통 ${T.length}` }[b.dataset.tab]; b.setAttribute('aria-selected', b.dataset.tab === tab); });
    const ws = [...new Set(C.map(c => c.world).filter(has))].sort((a, b) => a.localeCompare(b, 'ko')); if (fw && !ws.includes(fw)) fw = '';
    $('#fw').classList.toggle('hide', tab !== 'char' || !ws.length); $('#fw').innerHTML = `<option value="">모든 세계관</option>` + ws.map(w => `<option${w === fw ? ' selected' : ''}>${esc(w)}</option>`).join('');
    const k = q.trim().toLowerCase(), hit = c => !k || (c.name + ' ' + (c.world || '')).toLowerCase().includes(k) || (k.length > 1 && JSON.stringify([c.whif, c.crack, c.memo]).toLowerCase().includes(k));
    const L = (tab === 'char' ? C.filter(c => !fw || c.world === fw) : tab === 'world' ? W : T).filter(hit);
    $('#list').innerHTML = L.map(c => `<button class="li" data-id="${esc(c.id)}"${c.id === sel ? ' aria-current="true"' : ''}><b>${esc(c.name || '이름 없음')}</b><small>${c.type === 'world' ? `캐릭터 ${C.filter(x => worldOf(x) === c).length}명` : `<span class="dots" title="크랙 준비 ${ready(c.crack).filter(r => r[1]).length}/6">${ready(c.crack).map(r => `<i${r[1] ? ' class="y"' : ''}></i>`).join('')}</span>${esc(c.world || '세계관 없음')}`}</small></button>`).join('') || `<p class="empty">${k || fw ? '찾는 카드가 없어요.' : tab === 'trash' ? '휴지통이 비어 있어요.' : '아직 카드가 없어요.'}</p>`;
  }

  /* ---------- 칸 그리기 ---------- */
  const rowsOf = v => Math.min(22, Math.max(2, String(v || '').split('\n').reduce((n, l) => n + 1 + Math.floor(len(l) / 60), 0)));
  const cntOf = (d, v) => { const n = len(v); return `<span class="n${d.lim && n > d.lim ? ' over' : ''}" data-n>${num(n)}자${d.lim ? ` / ${num(d.lim)}` : ''}</span>`; };
  function field(d, v, p, edit) {
    if (d.list) return listHTML(d, v || [], p, edit);
    if (d.links) return (v || []).map(x => `<div class="lk"><b>${esc(x.t || '제목 없음')}</b>${/^https?:/.test(x.u) ? `<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer">${esc(x.u)}</a>` : esc(x.u)}</div>`).join('');
    if (d.imgs) return `<div class="gr">${(v || []).filter(x => /^https:/.test(x.u)).map(x => `<a href="${esc(x.u)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" src="${esc(x.u)}" alt="${esc(x.n || '상황 이미지')}"></a>`).join('')}</div>`;
    if (d.tags) return `<input data-p="${p}" data-tags value="${esc((v || []).join(', '))}" aria-label="태그">`;
    if (d.strs) return `<div class="f"><div class="fl"><span>${d.l}</span></div>${(v || []).map((s, i) => `<textarea data-p="${p}.${i}" rows="${rowsOf(s)}" style="margin-bottom:6px">${esc(s)}</textarea>`).join('')}</div>`;
    if (d.pick) return `<div class="f"><div class="fl"><span>${d.l}</span></div><select data-p="${p}">${d.pick.map(o => `<option${(v || d.pick[0]) === o ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`;
    const id = 'f' + p.replace(/\W/g, '_');
    return `<div class="f${d.s ? ' sf' : ''}"><div class="fl"><label for="${id}">${d.l}</label><span>${d.s ? '' : cntOf(d, v)}${d.one || d.top ? '' : ` <button class="sm" data-cp="${p}">복사</button>`}</span></div>${d.one ? `<input id="${id}" data-p="${p}"${d.lim ? ` data-lim="${d.lim}"` : ''} value="${esc(v ?? '')}" placeholder="${esc(d.ph || '')}">` : `<textarea id="${id}" data-p="${p}"${d.lim ? ` data-lim="${d.lim}"` : ''} rows="${rowsOf(v)}" placeholder="${esc(d.ph || '')}">${esc(v ?? '')}</textarea>`}</div>`;
  }
  function listHTML(d, v, p, edit) {
    return (d.tip ? `<p class="small mute">${d.tip}</p>` : '') + v.map((it, i) => `<div class="it"><h3><span>${i + 1}. ${esc(it[d.head] || (d.alt && it[d.alt]) || '이름 없음')}</span>${edit ? `<button class="sm" data-del="${p}.${i}" aria-label="${i + 1}번 지우기">지우기</button>` : ''}</h3>${d.list.filter(f => !f.hide || filled(f, it[f.k])).map(f => f.list ? `<p class="sub">${f.l} ${(it[f.k] || []).length}/${f.max}</p>${listHTML(f, it[f.k] || [], `${p}.${i}.${f.k}`, edit)}` : field(f, it[f.k], `${p}.${i}.${f.k}`, edit)).join('')}</div>`).join('') + (edit && (!d.max || v.length < d.max) ? `<button data-add="${p}">+ ${d.l} 추가</button>` : '');
  }
  function row(area, d, v, edit) {
    const id = area + '.' + d.k, ok = filled(d, v), n = d.list || d.links || d.imgs || d.tags ? `${(v || []).length}${d.max ? '/' + d.max : ''}${d.imgs ? '장' : '개'}` : `${num(len(v))}자${d.lim ? ' / ' + num(d.lim) : ''}`, over = d.lim && len(v) > d.lim;
    return `<details class="r${ok ? '' : ' none'}" data-r="${id}"${open.has(id) ? ' open' : ''}><summary><b>${d.l}</b><span class="n${over ? ' over' : ''}">${ok ? n : '비어 있음'}</span>${ok ? `<button class="sm" data-cr="${id}">복사</button>` : ''}</summary><div>${open.has(id) ? field({ ...d, top: 1 }, v, id, edit) : ''}</div></details>`;
  }
  const defsOf = (c, area) => area === 'crack' ? CRACK : c.type === 'world' ? WHIF_WORLD : WHIF_CHAR;

  /* ---------- 카드 ---------- */
  function crackSay(o) {
    const bad = check(o), left = ready(o).filter(r => !r[1]).map(r => r[0]);
    return bad.length ? `<div class="fix"><b>고칠 것 ${bad.length}개</b><ul>${bad.slice(0, 8).map(b => `<li>${esc(b)}</li>`).join('')}${bad.length > 8 ? `<li>그 밖에 ${bad.length - 8}개</li>` : ''}</ul></div>` : left.length ? `<p class="empty">아직 빈칸: ${left.join(', ')}</p>` : `<div class="good">필수 칸이 모두 찼고 글자 수도 맞아요.</div>`;
  }
  function drawCard() {
    const c = items[sel]; if (!c) return drawHome(); document.body.classList.add('card');
    const w = c.whif || {}, isW = c.type === 'world', link = w.id ? `https://www.whif.io/${isW ? 'universes' : 'characters'}/${w.id}` : '';
    if (isW && part === 'crack') part = 'whif'; const wl = worldOf(c);
    let h = `<button class="back" data-a="back">← 목록</button>`;
    if (c.trashed) h += `<div class="fix">휴지통에 있는 카드예요. 30일이 지나면 지워져요. <span class="row" style="margin-top:8px"><button data-a="restore">되살리기</button><button data-a="purge">지금 완전히 지우기</button></span></div>`;
    h += `<div class="hd"><input class="nm" data-p="name" value="${esc(c.name || '')}" placeholder="이름" aria-label="이름"><div class="row small mute">${link ? `<span class="tag w">위프 ${w.pub ? '공개' : '비공개'}</span><a href="${link}" target="_blank" rel="noopener noreferrer">위프에서 보기</a>` : ''}${w.at ? `<span>${new Date(w.at).toLocaleDateString('ko-KR')}에 가져옴</span>` : ''}${!isW && wl ? `<button class="sm" data-go="${esc(wl.id)}">세계관 ‘${esc(wl.name)}’ 열기</button>` : ''}</div>
      ${isW ? '' : `<label class="f" style="margin:0"><span class="fl">세계관</span><input data-p="world" list="wl" value="${esc(c.world || '')}"><datalist id="wl">${live('world').map(x => `<option value="${esc(x.name)}">`).join('')}</datalist></label>`}</div>
      <div class="sect" role="tablist"><button class="w" data-part="whif" role="tab" aria-selected="${part === 'whif'}">위프</button>${isW ? '' : `<button class="c" data-part="crack" role="tab" aria-selected="${part === 'crack'}">크랙</button>`}<button data-part="memo" role="tab" aria-selected="${part === 'memo'}">메모${isW ? ' · 캐릭터' : ''}</button></div>`;
    if (part === 'memo') {
      h += `<div class="f"><textarea data-p="memo" rows="8" placeholder="나만 보는 메모" aria-label="메모">${esc(c.memo || '')}</textarea></div>`;
      if (isW) h += `<p class="sub">이 세계관 캐릭터</p><div class="row">${live('char').filter(x => worldOf(x) === c).map(x => `<button data-go="${esc(x.id)}">${esc(x.name)}</button>`).join('') || '<span class="empty">아직 없어요.</span>'}</div>`;
      if (!c.trashed) h += `<p style="margin-top:28px"><button data-a="trash">이 카드를 휴지통으로</button></p>`;
    } else {
      const D = defsOf(c, part), o = c[part] || {}, edit = part === 'crack' || !w.id;
      const F = D.filter(d => edit ? !d.links && !d.imgs : filled(d, o[d.k])), E = edit ? [] : D.filter(d => !filled(d, o[d.k]));
      if (part === 'crack') {
        h += `<div class="row"><button class="ck" data-a="fill">${EXT ? '크랙에 채우기' : '크랙에 채우기용 복사'}</button><button data-a="auto">위프 글로 빈칸 채우기</button><button data-a="copyall">전부 복사</button></div>`;
        h += `<div id="ckst" role="status">${crackSay(o)}</div>`;
      } else h += `<div class="row"><button data-a="openall">모두 펼치기</button><button data-a="copyall">전부 복사</button></div>`;
      h += F.map(d => row(part, d, o[d.k], edit)).join('');
      if (E.length && F.length) h += `<p class="empty">위프에서 비어 있던 칸: ${E.map(d => d.l).join(', ')}</p>`;
    }
    $('#main').innerHTML = h;
  }

  /* ---------- 처음 화면 · 위프에서 온 글 ---------- */
  async function readInbox() { if (!EXT) return; const o = await chrome.storage.local.get(null); inbox = Object.entries(o).filter(([k]) => k.startsWith('in:')).map(([, v]) => v); $('#mOld').classList.toggle('hide', !Object.keys(o).some(k => k.startsWith('old:'))); }
  const sameJ = (a, b) => JSON.stringify(a ?? '') === JSON.stringify(b ?? '');
  function plan() {
    const used = new Set();
    return inbox.slice().sort((a, b) => (b.kind === 'world') - (a.kind === 'world')).map(it => {
      const t = it.kind === 'world' ? 'world' : 'char', L = Object.values(items).filter(c => c.type === t && !used.has(c.id));
      const c = L.find(x => x.whif && x.whif.id === it.whif.id) || L.find(x => !x.trashed && !(x.whif && x.whif.id) && x.name.trim() === it.name.trim()); if (c) used.add(c.id);
      const D = t === 'world' ? WHIF_WORLD : WHIF_CHAR, diff = c ? D.filter(d => filled(d, it.whif[d.k]) && !sameJ(it.whif[d.k], (c.whif || {})[d.k])) : [];
      return { it, c, diff, blank: diff.filter(d => !filled(d, (c.whif || {})[d.k])) };
    });
  }
  function drawHome() {
    sel = null; document.body.classList.remove('card'); const n = live('char').length + live('world').length; let h = '';
    if (inbox.length) {
      const P = plan(), nw = P.filter(p => !p.c), ch = P.filter(p => p.c && p.diff.length), eq = P.filter(p => p.c && !p.diff.length);
      h += `<div class="panel"><h1>위프에서 모은 글 ${inbox.length}개</h1><p>${[nw.length && `새 카드 <b>${nw.length}</b>개`, ch.length && `내용이 달라진 카드 <b>${ch.length}</b>개`, eq.length && `그대로인 카드 ${eq.length}개`].filter(Boolean).join(', ')}</p>
      <div class="il">${[...nw, ...ch, ...eq].map(p => `<div><b>${esc(p.it.name)}</b>${p.it.kind === 'world' ? '<span class="tag">세계관</span>' : ''}<span>${!p.c ? '새 카드' : p.diff.length ? '달라진 칸: ' + p.diff.map(d => d.l).join(', ') : '그대로'}</span></div>`).join('')}</div>
      ${ch.length ? `<label class="chk"><input type="checkbox" id="over"><span>이미 있는 카드의 위프 칸도 새 내용으로 바꾸기<br><small class="mute">끄면 빈칸만 채워요. 크랙 칸과 메모는 어느 쪽이든 그대로예요.</small></span></label>` : ''}
      <div class="row"><button class="wf" data-a="take">보관함에 넣기</button><button data-a="drop">넣지 않고 비우기</button></div></div>`;
    }
    if (!n && !inbox.length) h += `<h1>위프에 쓴 글을 모아 두고, 크랙으로 옮겨요</h1><p class="mute">글은 이 브라우저에만 저장돼요. 깃허브를 연결하면 내 비공개 저장소에도 저장돼서 다른 기기에서도 볼 수 있어요.</p>`;
    else if (!inbox.length) { const C = live('char'), R = C.filter(c => ready(c.crack).every(r => r[1]) && !check(c.crack).length); h += `<h1>캐릭터 ${C.length}명, 세계관 ${live('world').length}개</h1><p class="mute">크랙에 올릴 준비가 끝난 캐릭터 ${R.length}명. 왼쪽 목록에서 카드를 고르세요.</p>`; }
    h += `<div class="steps">
      <section class="step"><div><h2>위프 글 모으기</h2><p>${EXT ? '위프에 로그인한 뒤 누르면 세계관과 캐릭터 글을 차례로 읽어 와요.' : '크롬 확장에서 모은 글을 백업 파일로 받아 여기서 불러오거나, 깃허브로 이어서 써요.'}</p></div>${EXT ? '<button class="wf" data-a="whif">위프에서 시작</button>' : '<button data-m="load">파일 불러오기</button>'}</section>
      <section class="step"><div><h2>크랙에 채우기</h2><p>카드의 ‘크랙’에서 빈칸을 채우고 글자 수를 맞춘 다음, 크랙 제작 화면에 한 칸씩 넣어요.</p></div>${n ? '' : '<button class="ck" data-m="newc">새 카드로 시작</button>'}</section>
      <section class="step"><div><h2>깃허브 연결 (선택)</h2><p>${cfg() ? `연결됨: ${esc(cfg().owner)}/${esc(cfg().repo)}` : '컴퓨터가 바뀌어도 글이 남도록 내 비공개 저장소에 저장해요.'}</p></div><button data-m="git">${cfg() ? '연결 보기' : '연결하기'}</button></section></div>`;
    if (undoInfo) h += `<p class="row"><button data-a="undo">방금 넣은 것 되돌리기</button><span class="small mute">${undoInfo.n}개 카드를 넣기 전으로 돌려요.</span></p>`;
    h += `<p class="row"><button data-m="guide">사용설명서</button><span class="small mute" style="margin-left:auto">제작 Jin_K</span></p>`; $('#main').innerHTML = h;
  }
  let undoInfo = null;
  async function take(over) {
    const P = plan(), un = { at: Date.now(), before: {}, made: [], n: 0 };
    for (const { it, c } of P) {
      const t = it.kind === 'world' ? 'world' : 'char', D = t === 'world' ? WHIF_WORLD : WHIF_CHAR; let x = c;
      if (x) un.before[x.id] = clone(x); else { x = { id: uid(t === 'world' ? 'w' : 'c'), type: t, name: it.name, world: '', memo: '', whif: {}, ...(t === 'char' ? { crack: {} } : {}), created: Date.now() }; un.made.push(x.id); }
      const w = x.whif = x.whif || {}; let hit = !c;
      for (const d of D) if (filled(d, it.whif[d.k]) && (!filled(d, w[d.k]) || (over && !sameJ(w[d.k], it.whif[d.k])))) { w[d.k] = clone(it.whif[d.k]); hit = true; }
      for (const k of ['id', 'uni', 'pub', 'at']) if (it.whif[k] !== undefined) w[k] = it.whif[k];
      if (t === 'char' && !has(x.world)) { const ow = Object.values(items).find(y => y.type === 'world' && !y.trashed && y.whif && y.whif.id === w.uni); x.world = ow ? ow.name : it.world || ''; }
      if (c && c.trashed && hit) delete x.trashed; if (hit) { un.n++; touch(x); } else items[x.id] = x;
    }
    await kv.set('undo', JSON.stringify(un)); undoInfo = un; await saveNow(); await clearInbox(); tab = 'char'; drawList(); drawHome(); toast(`${un.n}개 카드에 넣었어요.`);
  }
  async function clearInbox() { if (EXT) { const ks = Object.keys(await chrome.storage.local.get(null)).filter(k => k.startsWith('in:')); await chrome.storage.local.remove(ks); } inbox = []; }

  /* ---------- 위프 글 → 크랙 빈칸 ---------- */
  function autofill(c) {
    const w = c.whif || {}, wd = worldOf(c), ww = (wd && wd.whif) || {}, k = c.crack = c.crack || {}, done = [];
    const put = (key, v, lab) => { if (has(v) && !has(k[key])) { k[key] = v; done.push(lab); } };
    put('name', [...(c.name || '')].filter(x => /[\p{L}\p{N}\s]/u.test(x)).join('').replace(/\s+/g, ' ').trim(), '이름'); put('about', w.about, '소개'); put('main', [ww.prompt, w.prompt].filter(has).join('\n\n'), '메인');
    if (!filled(CRACK.find(d => d.k === 'kb'), k.kb)) { const L = [...(w.kb || []), ...(ww.kb || [])].filter(b => has(b.t)).slice(0, 20).map(b => ({ k: b.k || '', t: b.t })); if (L.length) { k.kb = L; done.push(`키워드북 ${L.length}개`); } }
    if (!filled(CRACK.find(d => d.k === 'starts'), k.starts)) { const L = (w.ch || []).filter(h => has(h.x)).slice(0, 3).map(h => ({ name: h.t || '', situ: h.p || '', pro: h.x })); if (L.length) { k.starts = L; done.push(`시작 설정 ${L.length}개`); } }
    if (!filled(CRACK.find(d => d.k === 'shorts'), k.shorts)) { const L = (w.cmds || []).filter(m => has(m.r)).slice(0, 20).map(m => ({ n: '/' + String(m.n).replace(/^[!/]+/, ''), d: m.d || '', t: m.r })); if (L.length) { k.shorts = L; done.push(`단축어 ${L.length}개`); } }
    return done;
  }

  /* ---------- 깃허브 (내 비공개 저장소의 cards/ 폴더) ---------- */
  const CF = 'wc-vault-github', cfg = () => { try { const c = JSON.parse(localStorage.getItem(CF)); return c && c.token ? c : null; } catch (e) { return null; } };
  let syncing = false, again = false, syncT = null, state = '', lastSync = 0;
  const pill = (t, c) => { state = t; const p = $('#ghPill'); p.textContent = t; p.className = 'pill ' + (c || ''); };
  async function gh(path, opt = {}, c = cfg()) {
    let r; try { r = await fetch(`https://api.github.com/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}${path}`, { cache: 'no-store', ...opt, headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.body ? { 'Content-Type': 'application/json' } : {}) } }); } catch (e) { const x = new Error('인터넷 연결을 확인해 주세요.'); x.status = 0; throw x; }
    if (!r.ok) { const x = new Error({ 401: '토큰이 맞지 않거나 기간이 끝났어요.', 403: '토큰에 이 저장소의 쓰기 권한이 없어요. Contents를 Read and write로 주세요.', 404: '저장소를 찾지 못했어요. 아이디·저장소 이름과, 토큰에서 이 저장소를 골랐는지 확인해 주세요.' }[r.status] || `깃허브 오류 (${r.status})`); x.status = r.status; throw x; }
    return r.status === 204 ? null : r.json();
  }
  const b64 = s => { const b = new TextEncoder().encode(s); let o = ''; for (let i = 0; i < b.length; i += 32768) o += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(o); };
  const unb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));
  async function blobSha(s) { const b = new TextEncoder().encode(s), h = new TextEncoder().encode(`blob ${b.length}\0`), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length); return [...new Uint8Array(await crypto.subtle.digest('SHA-1', a))].map(x => x.toString(16).padStart(2, '0')).join(''); }
  const fileOf = c => JSON.stringify(c, null, 1);
  const core = c => { const x = clone(c); delete x.updated; return JSON.stringify(x); };
  async function remote() {
    const c = cfg(); let ref;
    try { ref = await gh(`/git/ref/heads/${encodeURIComponent(c.branch)}`); } catch (e) {
      if (e.status !== 404 && e.status !== 409) throw e;
      await gh('/contents/README.md', { method: 'PUT', body: JSON.stringify({ message: '보관함 시작', content: b64('# 프롬프트 보관함 데이터\n\n비공개로 유지하세요. `cards/` 안의 파일은 보관함이 자동으로 관리해요.\n') }) });
      for (let i = 0; i < 6 && !ref; i++) { await sleep(700); ref = await gh(`/git/ref/heads/${encodeURIComponent(c.branch)}`).catch(() => null); } if (!ref) throw new Error('빈 저장소를 준비하지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    }
    const head = ref.object.sha, tree = (await gh('/git/commits/' + head)).tree.sha, T = await gh(`/git/trees/${tree}?recursive=1`), map = {};
    for (const f of T.tree) { const m = f.type === 'blob' && f.path.match(/^cards\/([\w-]+)\.json$/); if (m) map[m[1]] = f.sha; } return { head, tree, map };
  }
  async function sync(byHand) {
    if (!cfg()) return pill('깃허브 연결 안 함'); if (syncing) { again = true; return; } syncing = true; clearTimeout(syncT); pill('동기화 중…', 'busy'); let changed = false;
    try {
      for (let tryN = 0; ; tryN++) {
        const R = await remote();
        /* 받기 */
        const need = Object.keys(R.map).filter(id => meta.base[id] !== R.map[id]); let i = 0;
        await Promise.all([...Array(6)].map(async () => { while (i < need.length) { const id = need[i++]; if (meta.gone[id] && !items[id]) continue; let c; try { c = JSON.parse(unb64((await gh('/git/blobs/' + R.map[id])).content)); } catch (e) { if (e.status !== undefined) throw e; continue; } if (!c || c.id !== id) continue;
          const mine = items[id]; if (mine && meta.pend[id] && core(mine) !== core(c)) { const d = clone(mine); d.id = uid(mine.type === 'world' ? 'w' : 'c'); d.name = (mine.name || '') + ' (이 기기에서 고친 사본)'; items[d.id] = d; meta.pend[d.id] = 1; if (sel === id) sel = d.id; toast(`‘${mine.name}’을 다른 기기에서도 고쳐서, 이 기기 것은 사본으로 남겼어요.`); }
          items[id] = c; meta.base[id] = R.map[id]; delete meta.pend[id]; changed = true; } }));
        for (const id of Object.keys(meta.base)) if (!R.map[id]) { delete meta.base[id]; if (items[id] && !meta.pend[id]) { delete items[id]; changed = true; } delete meta.gone[id]; }
        for (const id of Object.keys(items)) if (!R.map[id]) meta.pend[id] = 1;
        /* 올리기: 카드 여러 장을 한 번에 */
        const ids = Object.keys(meta.pend).filter(id => items[id]), gone = Object.keys(meta.gone).filter(id => R.map[id]); if (!ids.length && !gone.length) break;
        const tree = [], snap = {}; let size = 0; for (const id of ids) { if (size > 3e6) break; const s = fileOf(items[id]); snap[id] = s; size += s.length * 2; tree.push({ path: `cards/${id}.json`, mode: '100644', type: 'blob', content: s }); } for (const id of gone) tree.push({ path: `cards/${id}.json`, mode: '100644', type: 'blob', sha: null });
        const nt = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: R.tree, tree }) }), n1 = ids.length && items[ids[0]].name, cm = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message: ids.length === 1 ? `저장: ${n1}` : `저장: 카드 ${Object.keys(snap).length}장`, tree: nt.sha, parents: [R.head] }) });
        try { await gh(`/git/refs/heads/${encodeURIComponent(cfg().branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: cm.sha }) }); } catch (e) { if ((e.status === 422 || e.status === 409) && tryN < 4) { await sleep(800); continue; } throw e; }
        for (const id in snap) { meta.base[id] = await blobSha(snap[id]); if (items[id] && fileOf(items[id]) === snap[id]) delete meta.pend[id]; } gone.forEach(id => { delete meta.gone[id]; delete meta.base[id]; }); if (tryN > 30) break;
      }
      lastSync = Date.now(); await saveNow(); pill('깃허브에 저장됨', 'on'); if (byHand) toast('깃허브와 맞췄어요.');
    } catch (e) { await saveNow(); pill(e.status === 0 ? '오프라인' : '깃허브 확인 필요', 'err'); state = e.message; if (byHand) toast(e.message); if (e.status === 0 || e.status >= 500) syncT = setTimeout(sync, 30000); }
    syncing = false; if (changed) { drawList(); const a = document.activeElement; if (!(a && $('#main').contains(a) && /INPUT|TEXTAREA/.test(a.tagName))) sel && items[sel] ? drawCard() : sel ? drawHome() : drawHome(); } if (again) { again = false; syncSoon(); }
  }
  function syncSoon() { if (!cfg()) return; clearTimeout(syncT); pill('곧 저장해요', 'busy'); syncT = setTimeout(sync, 6000); }
  addEventListener('focus', () => { if (cfg() && Date.now() - lastSync > 60000) sync(); });
  function gitDlg() {
    const c = cfg() || {}, d = $('#dlg'), tk = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('프롬프트 보관함') + '&description=' + encodeURIComponent('프롬프트 보관함이 내 비공개 저장소에 글을 저장할 때 써요') + '&contents=write&expires_in=365';
    d.innerHTML = `<h1>깃허브 연결</h1><p class="mute">깃허브(github.com) 계정이 있으면 5분이면 돼요. 무료예요.</p><ol>
      <li><a href="https://github.com/new?name=prompt-vault&visibility=private&description=${encodeURIComponent('프롬프트 보관함 데이터')}" target="_blank" rel="noopener">비공개 저장소 만들기 ↗</a><br><span class="small mute">이름과 Private이 미리 채워져 있어요. 아래 Create repository만 누르세요.</span></li>
      <li><a href="${tk}" target="_blank" rel="noopener">토큰 만들기 ↗</a><br><span class="small mute">Repository access에서 <b>Only select repositories</b>를 누르고 방금 만든 저장소 하나만 고르세요. Permissions의 Contents가 <b>Read and write</b>인지 확인하고 Generate token을 누르면 나오는 글자를 복사해요.</span></li>
      <li>아래에 적고 연결하기를 눌러요.</li></ol>
      <div class="f"><label for="go">깃허브 아이디</label><input id="go" autocomplete="off" spellcheck="false" value="${esc(c.owner || '')}"></div><div class="f"><label for="gr">저장소 이름</label><input id="gr" autocomplete="off" spellcheck="false" value="${esc(c.repo || 'prompt-vault')}"></div><div class="f"><label for="gt">토큰</label><input id="gt" type="password" autocomplete="off" placeholder="${c.token ? '저장돼 있어요. 바꿀 때만 새로 넣으세요' : 'github_pat_…'}"></div>
      <p class="small mute">토큰은 비밀번호와 같아요. 이 브라우저에만 저장되고 깃허브에만 보내요. 채팅방이나 AI 대화창에는 붙여 넣지 마세요.</p><p id="gm" role="status" class="small"></p>
      <div class="row"><button class="main" data-g="on">연결하기</button>${cfg() ? '<button data-g="now">지금 맞추기</button><button data-g="off">연결 끊기</button>' : ''}<button data-g="x">닫기</button></div>`;
    if (cfg() && $('#ghPill').classList.contains('err')) $('#gm').innerHTML = `<span class="over">${esc(state)}</span>`; d.showModal();
  }
  async function connect(b) {
    const old = cfg() || {}, c = { owner: $('#go').value.trim().replace(/^@/, '').replace(/^https?:\/\/github\.com\//, '').split('/')[0], repo: $('#gr').value.trim().split('/').pop(), token: $('#gt').value.trim() || old.token || '' }, m = $('#gm');
    if (!c.owner || !c.repo || !c.token) { m.textContent = '세 칸을 모두 채워 주세요.'; return; } b.disabled = true; m.textContent = '확인하는 중…';
    try {
      const r = await gh('', {}, c); if (!r.private && !confirm('이 저장소는 공개 저장소예요. 프롬프트를 누구나 볼 수 있게 돼요.\n그래도 연결할까요? (비공개 저장소를 쓰는 것을 권해요)')) { m.textContent = '연결하지 않았어요. 비공개 저장소를 만들어 주세요.'; b.disabled = false; return; }
      c.branch = r.default_branch || 'main'; if (old.owner !== c.owner || old.repo !== c.repo) { meta.base = {}; meta.gone = {}; for (const id in items) meta.pend[id] = 1; }
      localStorage.setItem(CF, JSON.stringify(c)); m.textContent = '연결했어요. 글을 맞추는 중…'; await sync(); if ($('#ghPill').classList.contains('err')) { m.innerHTML = `<span class="over">${esc(state)}</span>`; b.disabled = false; return; } $('#dlg').close(); toast('깃허브에 연결했어요.'); drawHome(); drawList();
    } catch (e) { m.innerHTML = `<span class="over">${esc(e.message)}</span>`; b.disabled = false; }
  }

  /* ---------- 누르기 ---------- */
  const at = (c, p) => p.split('.').reduce((o, k) => o == null ? o : o[k], c);
  const defAt = (c, p) => { const ks = p.split('.'); let D = defsOf(c, ks[0]), d = null; for (const k of ks.slice(1)) if (!/^\d+$/.test(k)) { d = D.find(x => x.k === k); D = d && d.list; } return d; };
  const all = c => defsOf(c, part).filter(d => !d.imgs && filled(d, (c[part] || {})[d.k])).map(d => `■ ${d.l}\n${text(d, c[part][d.k])}`).join('\n\n────────\n\n');
  const go = id => { sel = id; part = items[id].type === 'world' && part === 'crack' ? 'whif' : part; drawList(); drawCard(); scrollTo(0, 0); $('#main').focus({ preventScroll: true }); };
  const openGuide = () => EXT ? chrome.tabs.create({ url: chrome.runtime.getURL('guide.html') }) : toast('함께 받은 ‘사용설명서.html’을 열어 주세요.');
  async function whifGo() { await chrome.storage.local.set({ autostart: Date.now() }); chrome.tabs.create({ url: 'https://www.whif.io/studio' }); }
  async function act(a, b) {
    const c = items[sel];
    if (a === 'whif') return whifGo(); if (a === 'take') return take(!!($('#over') && $('#over').checked));
    if (a === 'drop') { if (confirm('모은 글을 보관함에 넣지 않고 비울까요? 위프에는 아무 영향이 없어요.')) { await clearInbox(); drawHome(); } return; }
    if (a === 'undo') { const u = undoInfo; if (!u) return; for (const id in u.before) { items[id] = u.before[id]; touch(items[id]); } for (const id of u.made) if (items[id]) { delete items[id]; delete meta.pend[id]; if (meta.base[id]) meta.gone[id] = 1; } undoInfo = null; await kv.set('undo', ''); await saveNow(); syncSoon(); drawList(); drawHome(); return toast('넣기 전으로 되돌렸어요.'); }
    if (!c) return;
    if (a === 'back') { sel = null; drawList(); drawHome(); scrollTo(0, 0); }
    if (a === 'copyall') copy(all(c), b);
    if (a === 'openall') { const R = $$('#main .r'), o = !R.every(r => r.open); R.forEach(r => r.open = o); b.textContent = o ? '모두 접기' : '모두 펼치기'; }
    if (a === 'auto') { const d = autofill(c); if (d.length) touch(c); drawCard(); drawList(); toast(d.length ? `채웠어요: ${d.join(', ')}` : '채울 빈칸이 없거나 위프 글이 없어요.'); }
    if (a === 'fill') { const P = pieces(c.crack || {}); if (!P.length) return toast('크랙 칸이 비어 있어요. 먼저 ‘위프 글로 빈칸 채우기’를 눌러 보세요.'); const f = { name: c.name, at: Date.now(), pieces: P }; if (EXT) { await chrome.storage.local.set({ fill: f, fillDone: [] }); chrome.tabs.create({ url: 'https://crack.wrtn.ai/' }); } else { await copy(JSON.stringify(f), b); toast('복사했어요. 크랙 화면의 도우미 패널에 붙여 넣으세요.'); } }
    if (a === 'trash') { c.trashed = Date.now(); touch(c); sel = null; drawList(); drawHome(); toast('휴지통으로 옮겼어요. 30일 안에 되살릴 수 있어요.'); }
    if (a === 'restore') { delete c.trashed; touch(c); tab = c.type; drawList(); drawCard(); }
    if (a === 'purge') { if (!confirm(`‘${c.name}’ 카드를 완전히 지울까요? 되돌릴 수 없어요.`)) return; purge(c.id); sel = null; await saveNow(); syncSoon(); drawList(); drawHome(); }
  }
  function purge(id) { delete items[id]; delete meta.pend[id]; if (meta.base[id]) meta.gone[id] = 1; }
  function menu(m) {
    $('#menu').classList.add('hide'); $('#btnMenu').setAttribute('aria-expanded', 'false');
    if (m === 'newc' || m === 'neww') { const t = m === 'neww' ? 'world' : 'char', c = { id: uid(t === 'world' ? 'w' : 'c'), type: t, name: '', world: '', memo: '', whif: {}, ...(t === 'char' ? { crack: {} } : {}), created: Date.now() }; touch(c); tab = t; part = t === 'char' ? 'crack' : 'whif'; go(c.id); $('.nm').focus(); }
    if (m === 'save') down(`프롬프트보관함_백업_${new Date().toLocaleDateString('sv')}.json`, JSON.stringify({ app: 'wc-vault', v: 1, at: Date.now(), items }, null, 1));
    if (m === 'old') chrome.storage.local.get(null).then(o => down('위프_예전임시저장본.json', JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => k.startsWith('old:'))), null, 1)));
    if (m === 'load') $('#file').click(); if (m === 'git') gitDlg(); if (m === 'guide') openGuide();
    if (m === 'whif') { sel = null; readInbox().then(() => { drawList(); drawHome(); if (!inbox.length) toast('모은 글이 없어요. ‘위프에서 시작’을 눌러 먼저 모아 주세요.'); }); }
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) { if (!e.target.closest('#menu')) $('#menu').classList.add('hide'); return; } const D = b.dataset;
    if (b.id === 'btnMenu') { const h = $('#menu').classList.toggle('hide'); b.setAttribute('aria-expanded', !h); return; }
    if (b.id === 'goHome') { sel = null; readInbox().then(() => { drawList(); drawHome(); }); return; } if (b.id === 'ghPill') return gitDlg();
    if (D.g) { if (D.g === 'x') $('#dlg').close(); if (D.g === 'on') connect(b); if (D.g === 'now') { $('#dlg').close(); sync(true); } if (D.g === 'off' && confirm('연결을 끊을까요? 이 브라우저의 글과 깃허브의 글은 모두 그대로 있어요.')) { localStorage.removeItem(CF); pill('깃허브 연결 안 함'); $('#dlg').close(); drawHome(); } return; }
    if (D.m) return menu(D.m); if (D.tab) { tab = D.tab; return drawList(); } if (D.id) return go(D.id); if (D.go) { tab = items[D.go].type; return go(D.go); } if (D.part) { part = D.part; return drawCard(); } if (D.a) return act(D.a, b);
    const c = items[sel]; if (!c) return;
    if (D.cr) { e.preventDefault(); return copy(text(defAt(c, D.cr), at(c, D.cr)), b); } if (D.cp) return copy(String(at(c, D.cp) ?? ''), b);
    if (D.add) { const ks = D.add.split('.'), k = ks.pop(), o = ks.reduce((x, y) => x[y] = x[y] || {}, c); (o[k] = o[k] || []).push({}); touch(c); drawCard(); drawList(); }
    if (D.del) { const ks = D.del.split('.'), i = +ks.pop(), L = at(c, ks.join('.')); if (Object.values(L[i]).some(v => has(v) || Array.isArray(v) && v.length) && !confirm('이 칸을 지울까요?')) return; L.splice(i, 1); touch(c); drawCard(); drawList(); }
  });
  $('#main').addEventListener('toggle', e => { const d = e.target; if (!d.dataset || !d.dataset.r) return; const id = d.dataset.r, c = items[sel]; if (d.open) { open.add(id); const x = d.lastElementChild; if (!x.innerHTML && c) x.innerHTML = field({ ...defAt(c, id), top: 1 }, at(c, id), id, id.startsWith('crack') || !(c.whif && c.whif.id)); } else open.delete(id); }, true);
  let nameOld = null;
  $('#main').addEventListener('focusin', e => { if (e.target.dataset.p === 'name') nameOld = items[sel] && items[sel].name; });
  $('#main').addEventListener('input', e => {
    const t = e.target, c = items[sel], p = t.dataset.p; if (!p || !c) return; const ks = p.split('.'), k = ks.pop(), o = ks.reduce((x, y) => x[y] = x[y] || {}, c); o[k] = t.hasAttribute('data-tags') ? t.value.split(/[,，#\n]/).map(s => s.trim()).filter(Boolean) : t.value; touch(c);
    const n = len(t.value), lim = +t.dataset.lim || 0, el = t.closest('.f') && t.closest('.f').querySelector('[data-n]'); if (el) { el.textContent = `${num(n)}자${lim ? ' / ' + num(lim) : ''}`; el.classList.toggle('over', !!lim && n > lim); }
    const r = t.closest('.r'); if (r && ks.length === 1) { const s = r.querySelector('summary .n'); if (s && !t.hasAttribute('data-tags')) { s.textContent = `${num(n)}자${lim ? ' / ' + num(lim) : ''}`; s.classList.toggle('over', !!lim && n > lim); } } if (p === 'name' || p === 'world') drawList();
  });
  $('#main').addEventListener('change', e => { const t = e.target, c = items[sel]; if (!c || !t.dataset.p) return;
    if (t.dataset.p === 'name' && c.type === 'world' && nameOld && nameOld !== c.name) { for (const x of live('char')) if ((x.world || '').trim() === nameOld.trim()) { x.world = c.name; touch(x); } nameOld = c.name; drawList(); }
    /* 칸에서 나오면서 누른 버튼이 씹히지 않게, 안내만 잠시 뒤에 바꿔요 */
    if (t.dataset.p.startsWith('crack')) setTimeout(() => { const s = $('#ckst'); if (s && items[sel] === c) s.innerHTML = crackSay(c.crack || {}); drawList(); }, 250); });
  $('#q').addEventListener('input', e => { q = e.target.value; drawList(); }); $('#fw').addEventListener('change', e => { fw = e.target.value; drawList(); });
  /* 백업 파일 또는 확장에서 받은 파일 */
  $('#file').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; let o; try { o = JSON.parse(await f.text()); } catch (x) { return toast('보관함 백업 파일이 아니에요.'); }
    if (Array.isArray(o) && o.length && o.every(x => x && x.whif && x.name !== undefined)) { inbox = o; sel = null; drawList(); return drawHome(); }
    if (!o || o.app !== 'wc-vault' || !o.items) return toast('보관함 백업 파일이 아니에요.'); let n = 0; for (const c of Object.values(o.items)) { if (!c || !/^[\w-]+$/.test(c.id || '') || !['char', 'world'].includes(c.type)) continue; const m = items[c.id]; if (!m || (c.updated || 0) > (m.updated || 0)) { const u = c.updated; touch(c); c.updated = u || Date.now(); n++; } } await saveNow(); drawList(); drawHome(); toast(n ? `${n}개 카드를 불러왔어요.` : '이미 모두 들어 있어요.'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#menu').classList.add('hide'); if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); saveNow().then(() => cfg() ? sync(true) : toast('이 브라우저에 저장했어요.')); } });
  if (EXT) chrome.storage.onChanged.addListener((ch, ar) => { if (ar === 'local' && Object.keys(ch).some(k => k.startsWith('in:')) && !sel) { clearTimeout(readInbox.t); readInbox.t = setTimeout(() => readInbox().then(drawHome), 400); } });

  (async () => {
    try { items = JSON.parse(await kv.get('items') || '{}'); meta = Object.assign(meta, JSON.parse(await kv.get('meta') || '{}')); undoInfo = JSON.parse(await kv.get('undo') || 'null'); } catch (e) { toast('이 브라우저에 저장된 글을 읽지 못했어요.'); }
    for (const c of trash()) if (Date.now() - c.trashed > 30 * 864e5) purge(c.id);
    await readInbox(); drawList(); drawHome(); cfg() ? sync() : pill('깃허브 연결 안 함');
  })();
})();
