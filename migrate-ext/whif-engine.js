/* 위프 화면 안에서 도는 엔진 (MAIN world)
   내 작품 목록을 읽고, 작품마다 수정 화면 → 임시저장 → 내용 읽기 → 뒤로가기 순서로 모아요.
   글을 고치지 않고, 저장·수정·공개·등록 버튼은 누르지 않아요. */
(() => {
  if (window.__jinkEngine) return; window.__jinkEngine = 1;
  const TAG = 'jink-mig';
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const waitFor = async (fn, ms, step = 150) => { const t = Date.now(); for (;;) { let v; try { v = fn(); } catch (e) { } if (v) return v; if (Date.now() - t > ms) return null; await sleep(step); } };
  const vis = b => b.getClientRects().length > 0;
  const clone = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'bigint' ? String(v) : v));
  const L = s => String(s || '').trim().length;
  let stop = false, running = false;

  /* ---------- React 안에서 데이터 창고(query client)와 길잡이(router) 찾기 ---------- */
  let qc = null, hist = null;
  function findCore() {
    if (qc && hist) return true;
    const hosts = [document.getElementById('root'), ...document.body.children].filter(Boolean);
    for (const h of hosts) {
      const key = Object.keys(h).find(k => k.startsWith('__reactContainer') || k.startsWith('__reactFiber')); if (!key) continue;
      let root = h[key]; if (root.stateNode && root.stateNode.current) root = root.stateNode.current;
      const q = [root]; let n = 0;
      while (q.length && n++ < 60000 && !(qc && hist)) {
        const f = q.pop(), p = f.memoizedProps;
        if (p && typeof p === 'object') {
          for (const v of [p.client, p.value]) if (!qc && v && typeof v === 'object' && typeof v.getQueryCache === 'function') qc = v;
          for (const v of [p.navigator, p.value && p.value.navigator]) if (!hist && v && typeof v.push === 'function' && typeof v.go === 'function') hist = v;
        }
        if (f.sibling) q.push(f.sibling); if (f.child) q.push(f.child);
      }
      if (qc && hist) return true;
    }
    return !!(qc && hist);
  }
  const list = () => { const d = qc.getQueryData(['characters', 'my']); return Array.isArray(d) ? d : null; };
  const drafts = () => { const d = qc.getQueryData(['character-drafts', 'list']); return Array.isArray(d) ? d : null; };
  const uniList = () => { const m = new Map(); for (const q of qc.getQueryCache().getAll()) if (JSON.stringify(q.queryKey).includes('"universe","myOwned"') && Array.isArray(q.state.data)) for (const u of q.state.data) m.set(u.id, u); return [...m.values()]; };
  const universes = () => Object.fromEntries(uniList().map(u => [u.id, u.name]));
  const saveBtn = () => [...document.querySelectorAll('button')].find(b => (b.innerText || '').trim() === '임시저장' && vis(b));
  const descEl = () => document.querySelector('textarea[name="data.description"]');

  async function getList() {
    if (!await waitFor(findCore, 15000)) throw new Error('위프 화면 구조를 읽지 못했어요. 위프가 바뀌었을 수 있어요.');
    if (!list()) { hist.push('/studio'); if (!await waitFor(list, 25000)) throw new Error('내 작품 목록을 못 읽었어요. 위프에 로그인돼 있는지 확인해 주세요.'); }
    await waitFor(() => uniList().length, 10000);
    const U = universes(), me = (list()[0] || {}).user_id;
    /* 세계관은 내가 만든 것만 (합작에서 다른 분이 만든 세계관은 수정 화면을 볼 수 없어요) */
    const W = uniList().filter(u => !me || u.created_by === me).map(u => ({ id: 'u:' + u.id, kind: 'world', name: String(u.name || '').trim(), world: '', cc: u.country_code || '', pub: !!u.is_public, len: 0, kb: 0, ch: 0, updated: u.updated_at }));
    return W.concat(list().map(c => ({ id: c.id, name: c.name, world: U[c.universe_id] || '', cc: c.country_code || '', pub: !!c.is_public, len: L(c.data && c.data.description), kb: ((c.lorebook || {}).lores || []).length, ch: ((c.data || {}).first_messages || []).length, updated: c.updated_at })));
  }

  /* 위프는 작품마다 임시저장본이 하나라, 임시저장을 누르면 예전 임시저장본이 지금 내용으로 바뀌어요.
     지금 내용과 다른 칸 이름을 돌려줘요. 'always'면 예전 임시저장본을 백업한 뒤 누르고, 'same'이면 누르지 않아요. */
  function draftDiff(c, D) {
    const T = s => (s || '').trim(), J = JSON.stringify, d0 = c.data || {};
    const live = [T(d0.description), T(c.introduction), T(c.note), J((d0.first_messages || []).map(f => [T(f.title), T(f.text), T(f.prompt)])), J(((c.lorebook || {}).lores || []).map(k => [T(k.name), T(k.content), [...(k.trigger_strings || [])].sort()])), J((c.commands || []).map(k => [T(k.keyword), T(k.execution_prompt), T(k.description)])), J((c.images || []).map(i => i.image_url).sort())];
    for (const d of D.filter(d => d.data && d.data._sourceCharacterId === c.id)) {
      const x = d.data, y = x.data || {};
      const dv = [T(y.description), T(x.introduction), T(x.note), J((y.first_messages || []).map(f => [T(f.title), T(f.text), T(f.prompt)])), J((x.keywordBooks || []).map(k => [T(k.title), T(k.content), [...(k.keywords || [])].sort()])), J((x._commands || []).map(k => [T(k.keyword), T(k.executionPrompt), T(k.description)])), J((x.images || []).map(i => i.image_url).sort())];
      const bad = ['프롬프트', '소개', '작가의 말', '챕터', '키워드북', '명령어', '이미지'].filter((_, i) => dv[i] !== live[i]);
      if (bad.length) return bad;
    }
    return null;
  }

  const nameEl = () => document.querySelector('input[name="name"]');
  const uniEl = () => [...document.querySelectorAll('input[name="name"]')].find(vis);
  /* 앞 작품 화면이 완전히 닫힌 뒤에만 다음 작품을 열어요 (앞 작품 글이 남은 채로 임시저장되는 사고 방지) */
  async function leave() {
    for (let k = 0; k < 3; k++) {
      if (!/\/edit$/.test(location.pathname) && !descEl() && !uniEl()) return true;
      const back = [...document.querySelectorAll('button[aria-label="뒤로 가기"]')].filter(vis).pop();
      if (back && /\/edit$/.test(location.pathname)) back.click(); else hist.push('/studio');
      if (await waitFor(() => !/\/edit$/.test(location.pathname) && !descEl() && !uniEl(), 8000)) return true;
    }
    return false;
  }
  /* ---------- 세계관 하나: 수정 화면 → 임시저장 → 소개·프롬프트·키워드북 읽기 → 뒤로가기 ---------- */
  const uniDiff = (u, x) => { const kb = l => JSON.stringify((l || []).map(k => k.content || '')); return [['소개', (x.description || '') === (u.description || '')], ['프롬프트', (x.hidden_description || '') === (u.hidden_description || '')], ['키워드북', kb(x.keywordBooks) === kb((u.lorebook || {}).lores)], ['이름', (x.name || '') === (u.name || '')]].filter(a => !a[1]).map(a => a[0]); };
  async function oneUni(id, mode) {
    if (!await leave()) { const e = new Error('앞 화면이 안 닫혀서 멈췄어요. 위프를 새로고침한 뒤 다시 눌러 주세요.'); e.fatal = true; throw e; }
    await sleep(400); const path = '/universes/' + id + '/edit', got = k => { const s = qc.getQueryState(k); return s && s.status === 'success' && s.fetchStatus === 'idle' ? { v: s.data } : null; }; hist.push(path);
    const d = await waitFor(() => got(['bff', 'universe', 'detail', id, 'forEdit']), 20000); if (!d || !d.v) throw new Error('세계관 수정 화면이 안 열렸어요');
    const ds = await waitFor(() => got(['drafts', 'universe', 'edit', id]), 10000); if (!ds) throw new Error('임시저장 목록을 못 읽었어요');
    const u = clone(d.v), D = clone(ds.v || []), nz = t => String(t || '').replace(/[^\p{L}\p{N}]/gu, '');
    const key = nz((u.description || '').replace(/^\s*(\d+[.)]|[-*+])\s+/gm, '').replace(/!\[[^\]]*\]\([^)]*\)|https?:\S+|\{\{[^}]*\}\}/g, '')).slice(0, 14);
    const fits = () => { const i = [...document.querySelectorAll('input[name="name"]')].filter(vis), c = [...document.querySelectorAll('[contenteditable="true"]')].filter(vis); return location.pathname === path && i.length === 1 && i[0].value === (u.name || '') && c.length === 1 && nz(c[0].textContent).includes(key); };
    if (!await waitFor(fits, 12000)) throw new Error('화면의 글이 이 세계관과 달라서 건너뛰었어요'); await sleep(700);
    const hold = D.length ? uniDiff(u, D[0].data || {}) : []; let saved = false, backed = false;
    if (mode !== 'none' && (!hold.length || mode === 'always') && fits()) {
      if (hold.length) { if (!await keep('u:' + id, D)) throw new Error('예전 임시저장본을 백업하지 못해서 누르지 않았어요'); backed = true; }
      const b = saveBtn(); if (!b || b.disabled) throw new Error('임시저장 버튼을 못 찾았어요');
      const t0 = Date.now(); b.click(); const nd = await waitFor(() => { const x = (qc.getQueryData(['drafts', 'universe', 'edit', id]) || [])[0]; return x && new Date(x.updatedAt).getTime() >= t0 - 3000 && x; }, 9000);
      if (!nd) throw new Error('임시저장이 확인되지 않았어요');
      const bad = uniDiff(u, nd.data || {}); if (bad.length) { const e = new Error('임시저장본의 ' + bad.join('·') + '이(가) 원본과 달라서 멈췄어요'); e.fatal = true; throw e; } saved = true;
    }
    await leave(); return { item: convertUni(u), saved, over: false, hold, backed };
  }
  async function one(id, mode) {
    if (/^u:/.test(id)) return oneUni(id.slice(2), mode);
    if (!await leave()) { const e = new Error('앞 작품 화면이 안 닫혀서 멈췄어요. 위프를 새로고침한 뒤 다시 눌러 주세요.'); e.fatal = true; throw e; }
    hist.push('/characters/' + id + '/edit');
    const ok = await waitFor(() => location.pathname === '/characters/' + id + '/edit' && qc.getQueryData(['myCharacter', id]) && ['success', 'error'].includes((qc.getQueryState(['bff', 'badge', 'author', id]) || {}).status) && saveBtn() && descEl(), 25000);
    if (!ok) throw new Error('수정 화면이 안 열렸어요');
    const c = qc.getQueryData(['myCharacter', id]);
    const fits = () => document.querySelectorAll('textarea[name="data.description"]').length === 1 && descEl().value === (c.data.description || '') && (!nameEl() || nameEl().value === (c.name || ''));
    if (c.id !== id || !await waitFor(fits, 8000)) throw new Error('화면의 글이 이 작품과 달라서 건너뛰었어요');
    await sleep(600);
    if (!await waitFor(drafts, 8000)) throw new Error('임시저장 목록을 못 읽었어요');
    const before = drafts(), hold = draftDiff(c, before);
    let saved = false;
    const over = (c.data.description || '').length > 3000;   // 3,000자를 넘으면 위프가 임시저장을 막아요
    let old = null;
    if (mode !== 'none' && !over && (!hold || mode === 'always') && fits()) {
      if (hold) { old = clone(before.filter(d => d.data && d.data._sourceCharacterId === id)); if (!await keep(id, old)) throw new Error('예전 임시저장본을 백업하지 못해서 누르지 않았어요'); }
      const prev = new Map(before.map(d => [d.id, d.updatedAt])); saveBtn().click();
      const nd = await waitFor(() => (drafts() || []).find(x => x.data && x.data._sourceCharacterId === id && prev.get(x.id) !== x.updatedAt), 12000);
      if (!nd) throw new Error('임시저장이 확인되지 않았어요');
      const lost = before.filter(d => !drafts().some(x => x.id === d.id)).length;
      if (lost) { const e = new Error('다른 임시저장본 ' + lost + '개가 사라져서 멈췄어요'); e.fatal = true; throw e; }
      saved = true;
    }
    const bd = qc.getQueryData(['bff', 'badge', 'author', id]);
    const item = convert(clone(c), universes()[c.universe_id] || '', clone((bd && bd.badges) || []));
    await leave();
    return { item, saved, over, hold: hold || [], backed: !!old };
  }

  /* 위프 작품 → 보관함 항목 */
  function convert(c, world, badges) {
    const P = [], fm = (c.data.first_messages || []).filter(f => L(f.text) || L(f.prompt)), src = fm;
    const chap = f => [f.text || '', L(f.prompt) ? '[챕터용 프롬프트]\n' + f.prompt : '', (f.recommended_openings || []).length ? '[첫 메시지 예시]\n' + f.recommended_openings.map(x => '- ' + x).join('\n') : ''].filter(x => L(x)).join('\n\n');
    if (L(c.note)) P.push('[위프 작가의 말]\n' + c.note.trim());
    if ((c.keywords || []).length) P.push('[위프 태그] ' + c.keywords.join(', '));
    const cm = c.commands || []; if (cm.some(x => L(x.description))) P.push('[위프 명령어 설명]\n' + cm.filter(x => L(x.description)).map(x => '!' + x.keyword + ' — ' + x.description).join('\n'));
    if (badges.length) P.push('[위프 뱃지]\n' + badges.map(b => `- ${b.name} (${b.description || ''}): ${b.conditionText || ''}`).join('\n'));
    const tr = x => String(x || '').trim(), rel = ((c.data.relatedContent || {}).items || []).map(x => ({ t: x.title || '', u: x.url || '', k: x.type || '' })).filter(x => L(x.u) || L(x.t));
    const age = c.all_ages_version || {};
    /* 위프에 적힌 칸을 그대로 (보관함 카드의 ‘위프에 적힌 내용’에 들어가요) */
    const wf = {
      id: c.id, uni: c.universe_id || '', pub: !!c.is_public, gen: c.gender || '', pref: c.content_preferences || [], made: c.created_at || '',
      note: c.note || '', sys: c.system_command || '', sysx: c.system_example || '', rel,
      ch: (c.data.first_messages || []).filter(f => L(f.text) || L(f.prompt) || L(f.title)).map(f => ({ t: f.title || '', x: f.text || '', p: f.prompt || '', o: (f.recommended_openings || []).filter(x => L(x)) })),
      cmds: cm.map(x => ({ n: '!' + String(x.keyword || '').replace(/^!/, ''), r: x.execution_prompt || '', d: x.description || '' })),
      per: (c.recommendedPersonas || []).map(x => ({ n: x.name || '', g: x.gender || '', d: x.description || '', p: x.playGuide || '' })),
      bad: (badges || []).map(b => ({ n: b.name || '', d: b.description || '', c: b.conditionText || '' })),
      age: L(age.introduction) || L(age.note) ? { about: age.introduction || '', note: age.note || '' } : null
    };
    return {
      from: 'whif', v: 2, uuids: [c.id], id: '', name: tr(c.name), world: tr(world), cc: c.country_code || '', pub: !!c.is_public, platforms: ['위프'], status: '업로드됨',
      links: '위프 https://www.whif.io/characters/' + c.id, comp: c.data.description || '', full: '', about: c.introduction || '', tags: (c.keywords || []).filter(x => L(x)),
      kb: ((c.lorebook || {}).lores || []).map(l => ({ k: (l.trigger_strings || []).join(', '), t: l.content || '', n: l.name || '' })),
      chapters: src.map((f, i) => ({ t: f.title || '도입부 ' + (i + 1), x: chap(f) })), uiRule: c.system_command || '', ui: c.system_example || '',
      cmds: cm.map(x => ({ name: '!' + String(x.keyword || '').replace(/^!/, ''), rule: x.execution_prompt || '', code: '', desc: x.description || '' })),
      imgs: (c.images || []).filter(x => !x.is_deleted).map(x => ({ n: x.name || '', d: x.description || '', u: x.image_url })), wf, memo: P.join('\n\n'), updated: Date.now()
    };
  }
  /* 세계관: 소개 · 작품 설정(프롬프트) · 키워드북 */
  function convertUni(u) {
    return {
      from: 'whif', v: 2, kind: 'world', uuids: [u.id], name: String(u.name || '').trim(), cc: u.country_code || '', pub: !!u.is_public, links: '위프 https://www.whif.io/universes/' + u.id,
      about: u.description || '', prompt: u.hidden_description || '', tags: (u.tags || []).filter(x => L(x)),
      kb: ((u.lorebook || {}).lores || []).map(l => ({ k: (l.trigger_strings || []).join(', '), t: l.content || '', n: l.name || '' })),
      wf: { id: u.id, nm: String(u.name || '').trim(), pub: !!u.is_public, genre: u.genre || '', pref: u.content_preferences || [], img: u.image_url || '', made: u.created_at || '' }, updated: Date.now()
    };
  }

  const say = (type, data) => window.postMessage({ tag: TAG, from: 'engine', type, ...data }, location.origin);
  /* 덮어쓰기 전에 예전 임시저장본을 안내판에 맡겨 저장하고, 저장됐다는 답을 받은 뒤에만 진행해요 */
  const acks = new Set();
  async function keep(id, old) { say('olddraft', { id, old }); return waitFor(() => acks.has(id), 8000); }
  async function run(ids, mode) {
    if (running) return; running = true; stop = false; let bad = 0;
    try {
      if (!list()) await getList();
      for (let i = 0; i < ids.length && !stop; i++) {
        const nm = ((/^u:/.test(ids[i]) ? uniList().find(u => 'u:' + u.id === ids[i]) : (list() || []).find(c => c.id === ids[i])) || {}).name || '';
        say('step', { i, n: ids.length, name: nm });
        try { const r = await one(ids[i], mode); bad = 0; say('item', { i, n: ids.length, name: nm, ...r }); }
        catch (e) { bad++; say('fail', { i, n: ids.length, id: ids[i], name: nm, why: e.message }); if (e.fatal || bad >= 4) { stop = true; say('halt', { why: e.fatal ? e.message : '네 번 연속 실패해서 멈췄어요' }); } try { await leave(); } catch (_) { } await sleep(1500); }
        await sleep(700);
      }
    } catch (e) { say('halt', { why: e.message }); }
    running = false; say('end', { stopped: stop });
  }
  window.addEventListener('message', async e => {
    if (e.source !== window || e.origin !== location.origin) return; const m = e.data; if (!m || m.tag !== TAG || m.from !== 'panel') return;
    if (m.type === 'list') { try { say('list', { list: await getList() }); } catch (err) { say('listfail', { why: err.message }); } }
    if (m.type === 'run') run(m.ids || [], m.mode || 'always');
    if (m.type === 'ack') acks.add(m.id);
    if (m.type === 'stop') stop = true;
    if (m.type === 'drafts') { const d = findCore() && drafts(); say('drafts', { json: d ? JSON.stringify(clone(d)) : '' }); }
  });
  window.__jinkConvert = convert; window.__jinkConvertUni = convertUni; window.__jinkDraftDiff = draftDiff;
})();
