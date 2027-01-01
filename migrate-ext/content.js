/* Jin_K 위프→크랙 이관 도우미
   - 모으기: 지금 화면의 입력칸(제목·본문·키워드북 등)을 읽어 '캐릭터 묶음'에 쌓아요. 아무것도 바꾸지 않아요.
   - 보관함으로: 묶음을 프롬프트 보관함 '백업 · 불러오기'에 붙여 넣을 JSON으로 복사해요.
   - 채우기: 크랙 제작 화면에서 칸을 먼저 누르고 [넣기]를 누르면 그 칸에 글이 들어가요. 저장·공개는 직접 눌러요. */
(() => {
  if (window.__jinkMig) return; window.__jinkMig = 1;
  const LIM = { name: 30, line: 30, situ: 1000, stName: 10, stLv: 100, main: 7000, about: 1000, kb: 400, stRule: 500, enName: 20, enJudge: 500, enEpi: 1000 };
  const KINDS = [['main', '메인 프롬프트'], ['about', '소개'], ['kbk', '키워드북 키워드'], ['kbt', '키워드북 내용'], ['intro', '도입부'], ['ui', '상태창'], ['cmd', '명령어'], ['name', '캐릭터 이름'], ['etc', '기타'], ['skip', '빼기']];
  const KL = Object.fromEntries(KINDS);
  const st = { get: k => new Promise(r => chrome.storage.local.get(k, o => r(o[k]))), set: (k, v) => new Promise(r => chrome.storage.local.set({ [k]: v }, r)) };
  const len = s => [...String(s || '')].length;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const UU = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
  const uuOf = s => [...new Set((String(s || '').match(UU) || []).map(x => x.toLowerCase()))];
  const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  /* ---------- 칸 읽기 ---------- */
  const host = document.createElement('div'); host.id = 'jink-mig';
  const isOurs = el => host.contains(el) || el === host;
  function fieldValue(el) { return el.isContentEditable ? el.innerText : el.value; }
  function txt(n) { return (n && (n.innerText || n.textContent) || '').replace(/\s+/g, ' ').trim(); }
  function labelOf(el) {
    const a = el.getAttribute('aria-label'); if (a) return a.trim();
    const lb = el.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(/\s+/).map(id => txt(document.getElementById(id))).join(' ').trim(); if (t) return t; }
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l && txt(l)) return txt(l); }
    const pl = el.closest('label'); if (pl) { const t = txt(pl).replace(fieldValue(el) || '', '').trim(); if (t) return t.slice(0, 60); }
    /* 위쪽으로 올라가며 가까운 짧은 글(제목·라벨) 찾기 */
    let n = el;
    for (let up = 0; up < 5 && n; up++) {
      let p = n.previousElementSibling;
      for (let k = 0; k < 4 && p; k++, p = p.previousElementSibling) {
        if (p.querySelector && p.querySelector('textarea,input,[contenteditable="true"]')) break;
        const t = txt(p); if (t && t.length <= 60) return t;
      }
      n = n.parentElement;
    }
    return el.getAttribute('placeholder') || el.getAttribute('name') || '(이름 없는 칸)';
  }
  function guess(label, value) {
    const l = label.replace(/\s/g, '');
    if (/키워드|트리거|태그/.test(l) && len(value) <= 120 && !/내용|설명/.test(l)) return 'kbk';
    if (/키워드북|로어|lore/i.test(l)) return 'kbt';
    if (/프롬프트|설정|캐릭터정보|시스템|prompt/i.test(l) && len(value) > 120) return 'main';
    if (/소개|설명|코멘트|description/i.test(l)) return 'about';
    if (/도입|첫메시지|인사말|시작|오프닝|greeting/i.test(l)) return 'intro';
    if (/상태창|스테이터스|status/i.test(l)) return 'ui';
    if (/명령어|커맨드|command/i.test(l)) return 'cmd';
    if (/^(이름|캐릭터명|캐릭터이름|name)$/i.test(l) && len(value) <= 40) return 'name';
    return len(value) > 300 ? 'main' : 'etc';
  }
  function scan(withEmpty) {
    const els = [...document.querySelectorAll('textarea, input, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !isOurs(el) && !el.closest('#jink-mig'))
      .filter(el => el.tagName !== 'INPUT' || /^(text|search|url|number|)$/i.test(el.type || ''))
      .filter(el => !(el.isContentEditable && el.parentElement && el.parentElement.closest('[contenteditable="true"]')));
    const seen = new Set(), out = [];
    for (const el of els) {
      const v = (fieldValue(el) || '').trim(); if (!v && !withEmpty) continue;
      const lab = labelOf(el), key = lab + '\u0000' + v; if (seen.has(key)) continue; seen.add(key);
      out.push({ label: lab, value: v, kind: guess(lab, v), url: location.href.split('?')[0], at: Date.now() });
    }
    return out;
  }

  /* ---------- 넣기 (React·Vue 칸에도 들어가게) ---------- */
  let target = null;
  document.addEventListener('focusin', e => { const el = e.target; if (isOurs(el)) return; if (el.matches && el.matches('textarea, input, [contenteditable="true"], [contenteditable=""]')) { target = el; paint(); } }, true);
  function put(el, text) {
    if (!el || !document.contains(el)) return false;
    el.focus();
    if (el.isContentEditable) {
      const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      if (!document.execCommand('insertText', false, text)) { el.textContent = text; el.dispatchEvent(new InputEvent('input', { bubbles: true, data: text, inputType: 'insertText' })); }
      return true;
    }
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, text);
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  /* ---------- 묶음 → 보관함 항목 ---------- */
  function toVault(b) {
    const by = k => b.fields.filter(f => f.kind === k).map(f => f.value);
    const kb = []; let pend = null;
    for (const f of b.fields) {
      if (f.kind === 'kbk') { if (pend) kb.push(pend); pend = { k: f.value, t: '' }; }
      else if (f.kind === 'kbt') { if (pend && !pend.t) { pend.t = f.value; kb.push(pend); pend = null; } else kb.push({ k: '', t: f.value }); }
    }
    if (pend) kb.push(pend);
    const main = by('main').join('\n\n'), about = by('about').join('\n\n');
    const name = by('name')[0] || b.name;
    return {
      from: 'whif', uuids: [...new Set([...uuOf(b.src), ...b.fields.flatMap(f => uuOf(f.url))])], id: b.vid || (b.vid = uid()), name, world: b.world || '', tags: '', status: '업로드됨', platforms: ['위프'],
      links: b.src && /whif\.io/.test(b.src) ? '위프 ' + b.src : '', comp: main, full: '', about, kb: kb.slice(0, 15),
      chapters: by('intro').map((x, i) => ({ t: '도입부 ' + (i + 1), x })).slice(0, 10), ui: by('ui').join('\n\n'),
      cmds: b.fields.filter(f => f.kind === 'cmd').map(f => ({ name: f.label, rule: f.value, code: '' })),
      memo: '위프에서 이관 도우미로 가져옴 (' + new Date().toLocaleDateString('ko-KR') + ')\n\n' + b.fields.filter(f => f.kind === 'etc').map(f => `[${f.label}]\n${f.value}`).join('\n\n'),
      crack: { stage: '이식 예정', name: (name || '').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim(), main, about, kb: kb.slice(0, 20), starts: (by('intro').length ? by('intro').slice(0, 3) : ['']).map((x, i) => ({ name: x ? '도입부 ' + (i + 1) : '', situ: '', pro: x, guide: '', rec: ['', '', ''], stats: [], endings: [] })) }, updated: Date.now()
    };
  }
  /* 보관함 항목 → 넣을 조각 목록 */
  function pieces(it) {
    const c = it.crack || {}, P = [];
    const starts = c.starts && c.starts.length ? c.starts : [{ stats: c.stats || [], endings: c.endings || [] }];
    const add = (label, text, lim) => { if (text != null && String(text).trim()) P.push({ label, text: String(text), lim }); };
    add('크랙 이름', c.name || it.name, LIM.name);
    add('한 줄 소개', c.line, LIM.line);
    add('소개 설명', c.about || it.about, LIM.about);
    add('메인 프롬프트', c.main || it.full || it.comp, LIM.main);
    starts.forEach((s, i) => {
      const h = `시작 ${i + 1}`;
      add(`${h} · 이름`, s.name); add(`${h} · 시작 상황`, s.situ, LIM.situ); add(`${h} · 첫 인사말`, s.pro); add(`${h} · 플레이 가이드`, s.guide);
      (s.rec || []).forEach((r, k) => add(`${h} · 추천 답변 ${k + 1}`, r));
      if (c.useEvent) return;
      (s.stats || []).forEach((t, k) => { const n = `${h} · 스탯 ${k + 1}`; add(n + ' 이름', t.name, LIM.stName); add(n + ' 최소', t.min); add(n + ' 최대', t.max); add(n + ' 시작값', t.def); add(n + ' 단위', t.unit, 3); add(n + ' 변동 규칙', t.rule, LIM.stRule); (t.levels || []).forEach((l, m) => { add(`${n} Lv${m + 1} 구간`, l.r); add(`${n} Lv${m + 1} 전개`, l.t, LIM.stLv); }); });
      (s.endings || []).forEach((n, k) => { const e = `${h} · 엔딩 ${k + 1}${n.grade ? ' [' + n.grade + ']' : ''}`; add(e + ' 이름', n.name, LIM.enName); add(e + ' 턴 조건', n.turn); add(e + ' 스탯 조건', n.stat); add(e + ' 판정 프롬프트', n.judge, LIM.enJudge); add(e + ' 에필로그', n.epi, LIM.enEpi); add(e + ' 힌트', n.hint); });
    });
    if (c.useEvent) (c.events || []).forEach((v, i) => { const h = `이벤트 ${i + 1}`; add(h + ' 이름', v.name, 20); add(h + ' 발생 조건', v.cond, 200); add(h + ' 힌트', v.hint, 30); add(h + ' 연출', v.scene, 1000); add(h + ' 미디어 설명', v.media, 1000); add(h + ' 프롬프트', v.prompt, 500); });
    (c.kb && c.kb.some(x => x.t) ? c.kb : it.kb || []).forEach((x, i) => { if (x.t || x.k) { add(`키워드북 ${i + 1} · 키워드`, x.k); add(`키워드북 ${i + 1} · 내용`, x.t, LIM.kb); } });
    (c.wiki || []).forEach((w, i) => { add(`위키 ${i ? '하위 ' + i : '본문'} · 이름`, w.t); add(`위키 ${i ? '하위 ' + i : '본문'} · 내용`, w.x, 60000); });
    (c.shorts || []).forEach((s, i) => { add(`단축어 ${i + 1} · 이름`, s.n, 10); add(`단축어 ${i + 1} · 설정`, s.d, 30); add(`단축어 ${i + 1} · 프롬프트`, s.t, 400); });
    (it.chapters || []).forEach((ch, i) => { if (!starts.some(s => s.pro === ch.x)) add(`도입부 ${i + 1}${ch.t && ch.t !== '도입부 ' + (i + 1) ? ' · ' + ch.t : ''}`, ch.x); });
    add('상태창 규칙', it.uiRule); add('상태창 코드', it.ui);
    (it.cmds || []).forEach(m => { add(`명령어 ${m.name} · 규칙`, m.rule); add(`명령어 ${m.name} · 코드`, m.code); });
    return P;
  }

  /* ---------- 화면 ---------- */
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
  :host{all:initial}*{box-sizing:border-box;font-family:Pretendard,"Noto Sans KR",system-ui,sans-serif}
  .fab{position:fixed;right:18px;bottom:18px;z-index:2147483646;width:52px;height:52px;border-radius:50%;border:0;background:#5b3ea8;color:#fff;font-size:22px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}
  .pn{position:fixed;right:18px;bottom:80px;z-index:2147483647;width:min(400px,calc(100vw - 24px));max-height:min(78vh,720px);display:none;flex-direction:column;background:#fff;color:#2b2233;border:1px solid #ddd3ef;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.22);font-size:14px;line-height:1.5}
  .pn.on{display:flex}.hd{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid #eee;font-weight:700}.hd span{flex:1}
  .tabs{display:flex;gap:4px;padding:8px 10px 0}.tabs button{flex:1;padding:7px;border:1px solid #ddd3ef;border-bottom:0;border-radius:8px 8px 0 0;background:#f6f3fc;cursor:pointer;font-weight:600;color:#5b3ea8}.tabs button[aria-pressed=true]{background:#5b3ea8;color:#fff}
  .bd{padding:10px 12px;overflow:auto;border-top:1px solid #ddd3ef}
  button.b{padding:6px 10px;border:1px solid #cdbfe9;border-radius:8px;background:#fff;color:#4b2f99;cursor:pointer;font-size:13px;font-weight:600}button.b.p{background:#5b3ea8;color:#fff;border-color:#5b3ea8}
  input,select,textarea{width:100%;padding:6px 8px;border:1px solid #ddd;border-radius:7px;font-size:13px;color:#222;background:#fff}
  .row{display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap}.row>*{flex:0 0 auto}.row .g{flex:1 1 140px}
  .it{border:1px solid #eee;border-radius:9px;padding:7px 8px;margin:6px 0}.it .lb{font-weight:700;font-size:13px;color:#4b2f99;word-break:break-all}.it .pv{color:#666;font-size:12.5px;max-height:3.1em;overflow:hidden;white-space:pre-wrap;word-break:break-all;margin:2px 0 4px}
  .n{font-size:12px;color:#888}.over{color:#c0392b;font-weight:700}.hint{font-size:12.5px;color:#6b6178;margin:4px 0 8px}.tg{font-size:12.5px;padding:6px 8px;border-radius:8px;background:#f6f3fc;color:#4b2f99;margin-bottom:8px}
  .ok{color:#1e8449}</style>
  <button class="fab" title="위프→크랙 이관 도우미" aria-label="이관 도우미 열기">⇄</button>
  <div class="pn" role="dialog" aria-label="이관 도우미"><div class="hd"><span>⇄ 칸 모으기 · 크랙에 채우기</span><button class="b" data-a="close" aria-label="닫기">✕</button></div>
  <div class="tabs"><button data-t="get" aria-pressed="true">① 모으기</button><button data-t="bun" aria-pressed="false">② 묶음</button><button data-t="fill" aria-pressed="false">③ 채우기</button></div>
  <div class="bd"></div></div>`;
  (document.body || document.documentElement).appendChild(host);
  const $ = s => root.querySelector(s), bd = $('.bd');
  let tab = 'get', scanRes = [], fillSrc = null, msg = '';
  async function bundles() { return (await st.get('bundles')) || []; }
  async function saveB(list) { await st.set('bundles', list); }
  /* 주소에 같은 캐릭터 번호가 있으면 탭이 달라도 같은 묶음으로 */
  const same = B => { const u = uuOf(location.href); return u.length ? B.find(b => [...uuOf(b.src), ...b.fields.flatMap(f => uuOf(f.url))].includes(u[u.length - 1])) : null; };
  const onWhif = /whif\.io$/.test(location.hostname);

  async function paint() {
    if (!$('.pn').classList.contains('on')) return;
    root.querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab));
    const B = await bundles();
    if (tab === 'get') {
      bd.innerHTML = `<p class="hint">${onWhif ? '위프 제작(수정) 화면에서 눌러요. 프롬프트·키워드북처럼 탭이 나뉘어 있으면 탭마다 한 번씩 모아서 같은 묶음에 쌓으면 돼요.' : '지금 화면의 입력칸을 읽어요.'} 화면 내용은 바꾸지 않아요.</p>
      <div class="row"><button class="b p" data-a="scan">이 화면의 칸 모으기</button><label class="n"><input type="checkbox" id="emp" style="width:auto"> 빈 칸도</label></div>
      ${scanRes.length ? `<div class="row"><input class="g" id="bname" list="bl" placeholder="캐릭터 묶음 이름" value="${esc((same(B) || {}).name || (scanRes.find(f => f.kind === 'name') || {}).value || '')}"><datalist id="bl">${B.map(b => `<option value="${esc(b.name)}">`).join('')}</datalist><button class="b p" data-a="keep">묶음에 담기</button></div>
      <p class="hint">칸마다 분류를 확인해 주세요. 키워드북은 ‘키워드’ 다음 ‘내용’ 순서로 짝지어져요.</p>
      ${scanRes.map((f, i) => `<div class="it"><div class="row"><span class="lb g">${esc(f.label)}</span><select data-k="${i}" style="width:auto">${KINDS.map(([k, l]) => `<option value="${k}"${f.kind === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div><div class="pv">${esc(f.value.slice(0, 200))}</div><span class="n">${len(f.value).toLocaleString()}자</span></div>`).join('')}` : ''}
      <p class="hint">${esc(msg)}</p>`;
    } else if (tab === 'bun') {
      bd.innerHTML = B.length ? `<div class="row"><button class="b p g" data-a="vaultall">묶음 ${B.length}개 모두 복사 (보관함용)</button></div>` + B.map((b, i) => { const v = toVault(b); return `<div class="it"><div class="lb">${esc(b.name)}</div><div class="n">칸 ${b.fields.length}개 · 메인 ${len(v.crack.main).toLocaleString()}자${len(v.crack.main) > LIM.main ? ' <span class="over">(크랙 7,000 넘음)</span>' : ''} · 키워드북 ${v.crack.kb.length}개 · 도입부 ${v.chapters.length}개</div>
        <div class="row"><button class="b p" data-a="vault" data-i="${i}">보관함 JSON 복사</button><button class="b" data-a="usefill" data-i="${i}">채우기에 쓰기</button><button class="b" data-a="txt" data-i="${i}">글로 복사</button><button class="b" data-a="del" data-i="${i}">지우기</button></div></div>`; }).join('') + `<p class="hint">‘모두 복사’ → 프롬프트 보관함 <b>대시보드 · 위프 → 보관함 옮기기</b>에 붙여 넣어요. 이미 있는 캐릭터 카드에 합쳐지고, 글이 있는 칸은 덮어쓰지 않아요.</p><p class="hint">${esc(msg)}</p>`
        : `<p class="hint">아직 묶음이 없어요. ① 모으기에서 위프 화면의 칸을 모아 담아 주세요.</p>`;
    } else {
      const P = fillSrc ? pieces(fillSrc) : [];
      bd.innerHTML = `<p class="hint">프롬프트 보관함 캐릭터 화면 크랙 칸의 <b>‘이관 도우미용 복사’</b>로 복사한 JSON을 붙여 넣거나, ② 묶음에서 ‘채우기에 쓰기’를 눌러요.</p>
      <textarea id="src" rows="3" placeholder="보관함에서 복사한 캐릭터 JSON 붙여넣기"></textarea><div class="row"><button class="b p" data-a="load">불러오기</button>${fillSrc ? `<span class="n">${esc(fillSrc.name || '')} · 조각 ${P.length}개</span>` : ''}</div>
      <div class="tg">${target && document.contains(target) ? `넣을 칸: <b>${esc(labelOf(target).slice(0, 40))}</b> <span class="ok">✓ 선택됨</span>` : '크랙 화면에서 <b>넣을 칸을 먼저 눌러</b> 주세요. 그다음 아래 [넣기]를 누르면 그 칸 내용이 바뀌어요.'}</div>
      ${P.map((x, i) => `<div class="it"><div class="lb">${esc(x.label)}</div><div class="pv">${esc(x.text.slice(0, 160))}</div><div class="row"><span class="n g ${x.lim && len(x.text) > x.lim ? 'over' : ''}">${len(x.text).toLocaleString()}자${x.lim ? ' / ' + x.lim.toLocaleString() : ''}</span><button class="b" data-a="cp" data-i="${i}">복사</button><button class="b p" data-a="put" data-i="${i}">넣기</button></div></div>`).join('')}
      <p class="hint">${esc(msg)}</p><p class="hint">저장·공개·등록 버튼은 도우미가 누르지 않아요. 다 넣은 뒤 직접 확인하고 눌러 주세요.</p>`;
      P.forEach((x, i) => { const b = root.querySelector(`[data-a="put"][data-i="${i}"]`); if (b) b._t = x.text; const c = root.querySelector(`[data-a="cp"][data-i="${i}"]`); if (c) c._t = x.text; });
    }
  }
  async function copyText(t, btn) { try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; root.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); } const o = btn.textContent; btn.textContent = '복사됨'; setTimeout(() => btn.textContent = o, 1200); }
  root.addEventListener('mousedown', e => { if (e.target.closest('[data-a="put"]')) e.preventDefault(); });
  root.addEventListener('change', e => { const s = e.target.closest('[data-k]'); if (s) scanRes[+s.dataset.k].kind = s.value; });
  root.addEventListener('click', async e => {
    const fab = e.target.closest('.fab'); if (fab) { $('.pn').classList.toggle('on'); return paint(); }
    const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; msg = ''; return paint(); }
    const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i;
    if (a === 'close') { $('.pn').classList.remove('on'); return; }
    if (a === 'scan') { scanRes = scan($('#emp') && $('#emp').checked); msg = scanRes.length ? `${scanRes.length}칸을 찾았어요.` : '글이 든 입력칸을 못 찾았어요. 제작(수정) 화면인지, 탭을 열었는지 확인해 주세요.'; return paint(); }
    if (a === 'keep') {
      const nm = ($('#bname').value || '').trim() || document.title.slice(0, 30) || '이름 없음';
      const B = await bundles(); let bn = B.find(x => x.name === nm); if (!bn) { bn = { name: nm, fields: [], src: location.href.split('?')[0] }; B.push(bn); }
      const keep = scanRes.filter(f => f.kind !== 'skip'); const have = new Set(bn.fields.map(f => f.label + '\u0000' + f.value));
      let n = 0; for (const f of keep) { if (have.has(f.label + '\u0000' + f.value)) continue; bn.fields.push(f); n++; }
      await saveB(B); scanRes = []; msg = `‘${nm}’ 묶음에 ${n}칸 담았어요 (겹치는 칸은 뺐어요).`; tab = 'bun'; return paint();
    }
    const B = await bundles();
    if (a === 'vaultall') { await copyText(JSON.stringify(B.map(toVault), null, 1), b); await saveB(B); return; }
    if (a === 'vault') { await saveB(B); await copyText(JSON.stringify([toVault(B[i])], null, 1), b); await saveB(B); msg = '복사했어요. 보관함 대시보드의 ‘위프 → 보관함 옮기기’에 붙여 넣어요.'; return; }
    if (a === 'txt') return copyText(B[i].fields.map(f => `■ ${f.label} (${KL[f.kind]})\n${f.value}`).join('\n\n'), b);
    if (a === 'del') { if (!confirm(`‘${B[i].name}’ 묶음을 지울까요?`)) return; B.splice(i, 1); await saveB(B); return paint(); }
    if (a === 'usefill') { fillSrc = toVault(B[i]); await saveB(B); tab = 'fill'; msg = ''; return paint(); }
    if (a === 'load') { try { let o = JSON.parse($('#src').value); if (Array.isArray(o)) o = o[0]; if (!o || typeof o !== 'object') throw 0; fillSrc = o; await st.set('fillSrc', o); msg = ''; } catch (err) { msg = 'JSON 형식이 아니에요. 보관함에서 다시 복사해 주세요.'; } return paint(); }
    if (a === 'cp') return copyText(b._t || '', b);
    if (a === 'put') { if (!target || !document.contains(target)) { msg = '먼저 크랙 화면에서 넣을 칸을 눌러 주세요.'; return paint(); } const ok = put(target, b._t || ''); b.textContent = ok ? '넣었어요' : '실패'; setTimeout(() => b.textContent = '넣기', 1200); return; }
  });
  st.get('fillSrc').then(o => { if (o) fillSrc = o; });
})();
