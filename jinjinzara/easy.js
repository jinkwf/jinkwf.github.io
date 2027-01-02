/* 작업실 왼쪽: 1 이야기 → 2 인물 → 3 대본 → 4 그림
   이야기를 붙여넣으면 대본과 컷이 만들어지고, 한국어로 고치면 원고에 바로 반영돼요 */
const waitFor = (f, ms) => { let t; return (...a)=>{ clearTimeout(t); t = setTimeout(()=>f(...a), ms); }; };   // 본문 스크립트보다 먼저 읽히는 파일이라 따로 둬요
const STEPS = ['story', 'cast', 'script', 'draw'];
function goStep(t){
  $$('.stabs button').forEach(x=>{ x.classList.toggle('on', x.dataset.t===t); x.setAttribute('aria-selected', String(x.dataset.t===t)); });
  STEPS.forEach(k=>{ $('#p-'+k).hidden = k!==t; });
  if (t==='story') renderWorld(); if (t==='script') renderEasy(); if (t==='draw') renderReady();
  if (matchMedia('(max-width:900px)').matches) $('#mswitch button[data-m="edit"]').click();
  const side = $('.side'); if (side) side.scrollTop = 0; updateSteps();
}
/* 탭에 끝낸 단계를 표시해요 */
function updateSteps(){
  const img = P.panels.filter(p=>(p.kind||'image')==='image'), used = P.cast.filter(c=>P.panels.some(p=>p.chars.some(x=>x.castId===c.id)));
  const ok = { story: P.panels.length > 0, cast: used.length > 0 && used.every(c=>!noLook(c)), script: P.panels.length > 0 && !P.scriptDirty, draw: img.length > 0 && img.every(p=>p.img) };
  $$('.stabs button').forEach(b=>b.classList.toggle('done', !!ok[b.dataset.t]));
}

/* ================= 1 이야기 ================= */
const DEFAULT_MAP = { user:'유저' };
const mapKey = ph => /user/i.test(ph) ? 'user' : 'char';
function storyMap(text){
  const m = P.storyMap || {}, out = {}; placeholders(text).forEach(ph=>{ const k = mapKey(ph); out[ph] = (m[k]||'').trim() || (k==='char' ? guessChar(text) : DEFAULT_MAP.user); }); return out;
}
function guessChar(text){ const f = findPeople(text)[0]; const c = P.cast.find(c=>c.name.trim() && c.name.trim()!==((P.storyMap||{}).user||'')); return (f && f.sure && f.name) || (c && c.name.trim()) || '상대'; }
function renderWho(){
  const box = $('#storyWho'), text = $('#storyIn').value; box.textContent = ''; const phs = [...new Set(placeholders(text).map(mapKey))], m = P.storyMap = P.storyMap || {};
  const eff = Object.values(storyMap(text)), found = findPeople(text).filter(o=>!castByName(o.name) && !eff.includes(o.name));
  box.hidden = !phs.length && !found.length; if (box.hidden) return;
  box.append(h('b',{class:'small', text:'이 글에 나오는 사람'}));
  const names = P.cast.map(c=>c.name.trim()).filter(Boolean);
  if (names.length || found.length) box.append(h('datalist',{id:'castNames'}, ...[...new Set([...names, ...found.map(o=>o.name)])].map(n=>h('option',{value:n}))));
  phs.sort().forEach(k=>box.append(h('label',{class:'whorow'}, h('code',{text:`{{${k}}}`}), h('span',{class:'muted', text:'→'}),
    h('input',{type:'text', list:'castNames', value: m[k]||'', placeholder: k==='char' ? `이름 (비우면 ${guessChar(text)})` : '이름 (비우면 유저)', 'aria-label':`${k==='char' ? '캐릭터' : '유저'} 이름`, oninput:e=>{ m[k] = e.target.value; save(); }}))));
  const skip = P.skipNames = P.skipNames || [];
  found.slice(0, 6).forEach(o=>box.append(h('label',{class:'toggle'}, h('input',{type:'checkbox', 'data-add':o.name, checked: o.sure && !skip.includes(o.name), onchange:e=>{ P.skipNames = skip.filter(n=>n!==o.name); if (!e.target.checked) P.skipNames.push(o.name); save(); }}), h('span',{}, h('b',{text:o.name}), h('span',{class:'muted', text:` 인물로 넣기`})))));
}
const autoCount = text => clamp(Math.round(P.settings.flow ? (String(text).match(/[“"「][^”"」\n]{2,}/g)||[]).reduce((a, q)=>a + Math.max(.7, q.length/46), 0) + String(text).replace(/[“"「][^”"」\n]{2,}[”"」]?/g,'').length/62 : (String(text).match(/[“"「][^”"」\n]{2,}/g)||[]).length*.9 + text.length/190), 5, 70);
function addCastMember(name, text=''){
  name = (name||'').trim(); if (!name) return null; let c = castByName(name); if (c) return c;
  c = { id:uid(), name, tags:'', look:'', uc:'', img:'', ref:'', useRef:false }; const she = /그녀/.test(text), he = /(^|[\s“"])그(는|가|의|를)\s/.test(text); if (he && !she) setGender(c, 'boy'); P.cast.push(c); return c;
}
function storyInput(){
  const raw = $('#storyIn').value; if (!raw.trim()){ storyMsg('이야기를 먼저 붙여넣어 주세요.', 'bad'); $('#storyIn').focus(); return null; }
  const map = storyMap(raw), ph = k=>Object.entries(map).find(([p])=>mapKey(p)===k), you = (ph('user')||[])[1] || '', char = (ph('char')||[])[1] || '';
  [char, you].forEach(n=>{ const c = addCastMember(n, raw); if (c && raw===SAMPLE_STORY && SAMPLE_LOOK[n] && noLook(c)){ setGender(c, 'boy'); c.look = SAMPLE_LOOK[n]; applyLook(c); } }); $$('#storyWho input[data-add]:checked').forEach(i=>addCastMember(i.dataset.add, raw));
  const src = fixStars(applyNameMap(raw, map)), context = { you, char, place: resolvePlace(src, prepSource(src).hints, placeChoice('#logPlace')), memo: $('#logMemo').value };
  return { raw, src, context, extra: $('#logExtra').value.trim(), count: +$('#logCount').value || autoCount(src), keepStatus: $('#logStatus').checked };
}
function storyMsg(t, tone=''){ const m = $('#storyMsg'); m.textContent = t; m.style.color = tone ? `var(--${tone})` : 'var(--muted)'; }
let undoState = null;
/* 만든 대본을 원고에 넣기 */
function takeScript(script, { append=false, was=null, note='', fixes=[], hints=null, warnTone='' }={}){
  const { panels, warns } = parseScript(script); if (!panels.length){ storyMsg('대사나 서술을 찾지 못했어요. 글이 들어 있는지 확인해 주세요.', 'bad'); return false; }
  undoState = { panels: P.panels, script: P.script, dirty: P.scriptDirty, settings: was };
  P.panels = append && P.panels.length ? [...P.panels, ...buildPanels(panels, [])] : buildPanels(panels, []);
  if (!append && P.title==='제목 없는 원고'){ const c = P.cast[0]; if (c){ P.title = `${c.name.trim()} 1화`; $('#projTitle').value = P.title; } }
  P.scriptDirty = false; P.script = scriptFromPanels(); $('#scriptBox').value = P.script; commitScene(); relinkCast(); save(); renderCast(); renderBoard(); refreshIssueUI(); updateSteps();
  const talk = panels.reduce((a,p)=>a + p.lines.filter(l=>spoken(l.type)).length, 0);
  storyMsg(`컷 ${panels.length}개, 대사 ${talk}개로 정리했어요.${note ? ' ' + note : ''}`, warnTone || 'ok'); showFixes($('#storyMsg'), fixes, hints);
  $('#storyUndo').hidden = false; $('#storyCheck').hidden = false;
  const need = P.cast.some(c=>noLook(c) && P.panels.some(p=>p.chars.some(x=>x.castId===c.id)));
  toast(need ? `컷 ${panels.length}개를 만들었어요. 이제 인물 생김새를 적어 주세요.` : `컷 ${panels.length}개를 만들었어요. 대본을 확인해 주세요.`, 3600);
  goStep(need ? 'cast' : 'script'); return true;
}
function undoScript(){ if (!undoState) return; P.panels = undoState.panels; P.script = undoState.script; P.scriptDirty = undoState.dirty; if (undoState.settings){ P.settings = undoState.settings; fillSettings(); } undoState = null; $('#scriptBox').value = P.script; save(); renderAll(); $('#storyUndo').hidden = true; toast('만들기 전 원고로 되돌렸어요.'); }
const appendOn = () => { const r = $('input[name="storyMode"]:checked'); return P.panels.length > 0 && r && r.value==='append'; };
const okReplace = () => { const n = P.panels.filter(p=>p.img).length; return appendOn() || !n || confirmInline(`지금 원고에 그림이 ${n}장 있어요. 새 대본으로 바꾸면 그 그림이 원고에서 빠져요. 바꿀까요?`); };
/* 예시 원고를 열어 둔 채 첫 이야기를 넣으면 새 원고에서 시작해요 (예시 인물이 섞이지 않게) */
const isSample = () => /^예시 원고/.test(P.title||'') && !P.panels.some(p=>p.img);
const SAMPLE_LOOK = { 서진:'짧은 흑발, 회색 눈, 검은 코트, 흰 셔츠', 하람:'헝클어진 금발, 갈색 눈, 가죽 재킷, 흰 셔츠' };
/* 예전 설정으로 만들던 원고에 새 대본을 넣을 때 웹툰 흐름과 웹툰 그림체로 맞춰요 (일부러 끈 원고는 그대로) */
function freshen(st){ if (!st || st.flow || st.flowOff) return ''; const said = []; Object.assign(st, { flow:true, breath: st.breath ?? 1, autoFx: st.autoFx ?? true }); if (!(st.style||'').trim()){ st.style = WEBTOON_STYLE; said.push('그림 분위기를 ‘웹툰’으로 맞췄어요'); } if (+st.fidelity===1) st.fidelity = .7; if (Math.abs(st.fontScale - .042) < .0005) st.fontScale = .039; return said.join(''); }
async function leaveSample(){ freshen(P.settings); const keep = { story:$('#storyIn').value, storyMap:P.storyMap, skipNames:P.skipNames, settings:P.settings }; await saveNow(); loadIntoP({...blankProject(), ...keep}); renderAll(); }
async function makeScript(quick){
  if ($('#storyIn').value.trim() && isSample()) await leaveSample();
  const o = storyInput(); if (!o || !okReplace()) return; const append = appendOn(), was = {...P.settings}, styled = append ? '' : freshen(P.settings); if (styled) fillSettings();
  if (quick || !S.token){
    const r = convertLog(o.src, { extra:o.extra, context:o.context, keepStatus:o.keepStatus }); lastScene = sceneFrom(r.hints, o.src); S.lastSource = o.src;
    takeScript(r.script, { append, fixes:r.fixes, hints:r.hints, was, note:styled && styled + '.' }); return;
  }
  const go = $('#storyGo'), stop = $('#storyStop'), live = $('#storyLive'); go.disabled = $('#storyQuick').disabled = true; stop.hidden = false; live.hidden = false; live.textContent = '';
  adaptCtl = new AbortController(); const t0 = Date.now(); let state = 'NovelAI가 대본을 쓰는 중이에요', tone = ''; const tick = setInterval(()=>storyMsg(`${state} · ${Math.round((Date.now()-t0)/1000)}초`, tone), 1000); storyMsg(state);
  try{
    const sc = await naiAdapt(o.src, { kind:'log', count:o.count, extra:o.extra, context:o.context, keepStatus:o.keepStatus, signal:adaptCtl.signal,
      onProgress:(d,n)=>{ tone = ''; state = n>1 ? `NovelAI가 대본을 쓰는 중이에요 (${n}부분 중 ${d}부분 끝)` : 'NovelAI가 대본을 쓰는 중이에요'; },
      onWait:(sec,n,of)=>{ tone = 'warn'; state = `NovelAI가 요청을 잠시 막았어요. ${sec}초 뒤에 저절로 다시 보내요 (${n}/${of}회)`; },
      onPartial:t=>{ const ls = parseScript(t).panels.flatMap((p,i)=>p.lines.filter(l=>l.type!=='system').map(l=>`${i+1}. ${l.who ? l.who + ': ' : ''}${l.text}`)); live.textContent = ls.slice(-7).join('\n'); } });
    clearInterval(tick); lastScene = sceneFrom(sc.hints, o.src); S.lastSource = o.src; const part = [...sc.limited, ...sc.fallback];
    takeScript(String(sc), { append, fixes:sc.fixes, hints:sc.hints, was, warnTone: part.length ? 'warn' : '', note: part.length ? `NovelAI 답을 못 받은 ${sc.parts===part.length ? '부분은' : part.sort((a,b)=>a-b).join(', ') + '번째 부분은'} 자동 나누기로 채웠어요. 1~2분 뒤에 다시 만들면 나아질 수 있어요.` : styled && styled + '.' });
  }catch(e){ clearInterval(tick); if (e.name==='AbortError') storyMsg('멈췄어요. 원고는 그대로예요.'); else storyMsg(`${e.message} 아래 "AI 없이 나누기"로도 만들 수 있어요.`, 'bad'); }
  finally{ clearInterval(tick); go.disabled = $('#storyQuick').disabled = false; stop.hidden = true; live.hidden = true; adaptCtl = null; }
}
function renderStory(){
  const t = $('#storyIn'); if (document.activeElement!==t) t.value = P.story || ''; renderWho(); renderPlaceBox('#logPlace', t.value, true);
  $('#storyMode').hidden = !P.panels.length; $('#storyGoSub').textContent = S.token ? 'NovelAI 글 AI가 각색해요 (보통 30초~2분)' : '토큰 없이 바로 나눠요. 토큰을 연결하면 NovelAI가 각색해요'; $('#storyQuick').hidden = !S.token;
}
function bindStory(){
  const t = $('#storyIn'), later = debounce(()=>{ renderWho(); renderPlaceBox('#logPlace', t.value, true); }, 400);
  t.oninput = ()=>{ P.story = t.value; save(); later(); };
  $('#storyGo').onclick = ()=>makeScript(false); $('#storyQuick').onclick = ()=>makeScript(true); $('#storyStop').onclick = ()=>adaptCtl?.abort(); $('#storyUndo').onclick = undoScript;
  $('#storyCheck').onclick = ()=>openSourceMap(scriptFromPanels(), S.lastSource || applyNameMap(t.value, storyMap(t.value)));
  $('#storySample').onclick = ()=>{ if (t.value.trim() && !confirmInline('지금 적힌 이야기를 예시로 바꿀까요?')) return; t.value = P.story = SAMPLE_STORY; P.storyMap = { char:'서진', user:'하람' }; save(); renderStory(); storyMsg('"대본 만들기"를 눌러 보세요.'); };
  $('#logAi').onclick = async ()=>{ const o = storyInput(); if (!o) return; const txt = buildLogPrompt(o.src, o.count, o.extra, o.context); save(); renderCast();
    try{ await navigator.clipboard.writeText(txt); $('#pasteMsg').textContent = '복사했어요. 쓰는 AI에 붙여넣고, 받은 답을 아래 칸에 붙여넣으세요.'; }
    catch(e){ const p = $('#storyPaste'); p.value = txt; p.focus(); p.select(); $('#pasteMsg').textContent = '자동 복사가 막혀서 아래 칸에 적어 뒀어요. Ctrl+C로 복사해 주세요.'; } };
  $('#pastePut').onclick = ()=>{ const v = $('#storyPaste').value; if (!v.trim()){ $('#pasteMsg').textContent = '받은 답을 먼저 붙여넣어 주세요.'; return; } if (!okReplace()) return; const o = storyInput(); const hints = o ? applyContext(prepSource(o.src).hints, o.context) : {};
    const r = checkScript(tidyAi(cleanScript(v)), {...hints, source: o ? o.src : '', auto:true}, $('#logExtra').value.trim()); if (o){ lastScene = sceneFrom(hints, o.src); S.lastSource = o.src; }
    if (!parseScript(r.script).panels.length){ $('#pasteMsg').textContent = '대본 형식을 찾지 못했어요. AI가 준 답 전체를 붙여넣었는지 확인해 주세요.'; return; } takeScript(r.script, { append:appendOn(), fixes:r.fixes }); $('#storyPaste').value = ''; $('#pasteMsg').textContent = ''; };
  $$('.vaultBtn').forEach(b=>b.onclick = openVault);
}
const SAMPLE_STORY = `비가 그치지 않는 밤, 낡은 아파트 옥상. {{char}}은 난간에 기대어 선 채 젖은 도시를 내려다보고 있었다.

철문이 삐걱 열리고 {{user}}가 숨을 몰아쉬며 들어섰다.

"하아… 여기 있을 줄 알았어."

{{char}}은 돌아보지 않았다. 대신 낮게 말했다.

"돌아가. 여긴 네가 올 데가 아니야."

"싫어. 이번엔 안 가."

{{user}}는 성큼성큼 다가와 {{char}}의 손목을 붙잡았다. 그제야 {{char}}이 고개를 돌렸다. 붉어진 눈가가 빗물인지 눈물인지 알 수 없었다.

'...왜 하필 지금이야.'

"너 또 혼자 짊어지려고 그러지? 그거, 하나도 안 멋있어."`;

/* ---------- 프롬프트 보관함에서 가져오기 (같은 사이트라 이 브라우저 안에서 바로 읽어요) ---------- */
async function vaultItems(){
  try{
    if (indexedDB.databases && !(await indexedDB.databases()).some(d=>d.name==='jink-vault-media')) return [];
    const db = await new Promise((ok, no)=>{ const q = indexedDB.open('jink-vault-media'); q.onsuccess = ()=>ok(q.result); q.onerror = ()=>no(q.error); q.onupgradeneeded = ()=>{ q.transaction.abort(); no(new Error('없음')); }; });
    if (![...db.objectStoreNames].includes('f')){ db.close(); return []; }
    const v = await new Promise((ok, no)=>{ const q = db.transaction('f').objectStore('f').get('state:items'); q.onsuccess = ()=>ok(q.result); q.onerror = ()=>no(q.error); }); db.close();
    return (typeof v==='string' ? JSON.parse(v) : v || []).filter(c=>c && c.name && !['world','cmd','plan'].includes(c.type) && !c.del);
  }catch(e){ return []; }
}
const vaultFirst = c => Object.values(c.pdata||{}).flatMap(d=>Array.isArray(d && d.ch) ? d.ch : []).filter(x=>x && String(x.x||'').trim());
const vaultPrompt = c => Object.values(c.pdata||{}).map(d=>d && d.prompt || '').sort((a,b)=>b.length - a.length)[0] || c.prompt || '';
/* 프롬프트 글에서 그 사람의 머리·눈·옷만 골라요 */
function vaultLook(c){ const p = vaultPrompt(c), n = c.name.replace(/\s*[(（].*$/,'').trim(); let i = p.search(new RegExp('#+\\s*' + n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))); if (i < 0) i = Math.max(0, p.indexOf(n)); const part = p.slice(i, i + 900), cut = part.slice(2).search(/\n#(?!#)/); return (cut > 60 ? part.slice(0, cut + 2) : part); }
function lookFromPrompt(t){ const out = []; for (const [re] of LOOK_KO){ const m = re.exec(t); if (m && !/^(뿔|꼬리|날개|마스크|모자|망토|앞치마|치마|드레스|잠옷|목줄|소년)/.test(m[0])) out.push(m[0].trim()); } const u = [...new Set(out)]; return u.filter(x=>!u.some(y=>y!==x && y.includes(x))).slice(0, 9).join(', '); }
let vaultCache = [];
async function openVault(){
  const m = $('#vaultModal'), list = $('#vaultList'), q = $('#vaultQ'); m.hidden = false; list.textContent = '불러오는 중이에요…'; vaultCache = await vaultItems();
  const draw = ()=>{ const k = q.value.trim(); list.textContent = ''; const rows = vaultCache.filter(c=>!k || (c.name + ' ' + (c.world||'')).includes(k)).sort((a,b)=>a.name.localeCompare(b.name,'ko'));
    if (!rows.length) list.append(h('p',{class:'small muted', text: vaultCache.length ? '찾는 이름이 없어요.' : '이 브라우저의 프롬프트 보관함이 비어 있어요. 보관함을 한 번 열어 깃허브에서 불러온 뒤 다시 눌러 주세요.'}));
    rows.slice(0, 120).forEach(c=>{ const firsts = vaultFirst(c), name = c.name.replace(/\s*[(（].*$/,'').trim();
      list.append(h('details',{class:'vrow'}, h('summary',{}, h('b',{text:c.name}), h('span',{class:'small muted', text:` ${c.world||''}${firsts.length ? ` · 첫 메시지 ${firsts.length}개` : ''}`})),
        h('div',{class:'row'}, h('button',{class:'btn ghost sm', type:'button', text:'인물만 넣기', onclick:()=>{ vaultCast(c, name); m.hidden = true; goStep('cast'); }}),
          ...firsts.slice(0, 12).map((x,i)=>h('button',{class:'btn sm', type:'button', text:`‘${(x.t||x.n||`첫 메시지 ${i+1}`).slice(0, 18)}’ 이야기로 쓰기`, onclick:()=>{ const t = $('#storyIn'); if (t.value.trim() && !confirmInline('지금 적힌 이야기를 바꿀까요?')) return; vaultCast(c, name); t.value = P.story = x.x; P.storyMap = {...(P.storyMap||{}), char:name}; save(); m.hidden = true; goStep('story'); renderStory(); toast(`${name}의 첫 메시지를 넣었어요. {{user}} 이름을 적고 대본을 만들어 보세요.`, 4200); }}))))); }); };
  q.oninput = debounce(draw, 150); draw(); q.focus();
}
function vaultCast(c, name){ const isNew = !castByName(name), cs = addCastMember(name, vaultPrompt(c)); if (isNew || noLook(cs)){ const t = vaultLook(c), cm = t.match(/(\d{3})\s*cm/i); if (!genderTag(cs)){ if (/여성|여자|소녀/.test(t) && !/남성|남자/.test(t)) setGender(cs, 'girl'); else if (/남성|남자|청년/.test(t) || (cm && +cm[1] >= 176)) setGender(cs, 'boy'); } cs.look = lookFromPrompt(t); applyLook(cs); } save(); renderCast(); renderStory(); return cs; }

/* ================= 2 인물 ================= */
const noLook = c => !(c.tags||'').split(',').some(t=>t.trim() && !/^\s*1(boy|girl)\s*$/i.test(t));   // 성별만 있으면 아직 안 적은 것
const genderTag = c => (/(^|,)\s*1boy\s*(,|$)/i.test(c.tags||'') ? 'boy' : /(^|,)\s*1girl\s*(,|$)/i.test(c.tags||'') ? 'girl' : '');
function setGender(c, g){ const rest = (c.tags||'').split(',').map(t=>t.trim()).filter(t=>t && !/^1(boy|girl)$/i.test(t)); c.tags = [g ? '1' + g : '', ...rest].filter(Boolean).join(', '); c.g = g; }
/* 한국어 생김새 칸 → 영어 태그. 직접 적어 둔 태그는 남겨요 */
function applyLook(c){
  const g = genderTag(c) || c.g || '', r = lookTags(c.look, g), was = (c.lookTags||'').split(',').map(t=>t.trim()).filter(Boolean), mine = (c.tags||'').split(',').map(t=>t.trim()).filter(t=>t && !was.includes(t) && !/^1(boy|girl)$/i.test(t));
  const add = r.tags.split(',').map(t=>t.trim()).filter(t=>t && !/^1(boy|girl)$/i.test(t)), gg = /1girl/.test(r.tags) ? 'girl' : /1boy/.test(r.tags) ? 'boy' : g;
  c.tags = [...new Set([gg ? '1' + gg : '', ...add, ...mine].filter(Boolean))].join(', '); c.lookTags = add.join(', '); c.lookRest = r.rest; return r;
}
async function aiLook(c, btn){
  btn.disabled = true; btn.textContent = '바꾸는 중…';
  try{
    const out = await naiChat([{ role:'system', content:'너는 NovelAI 이미지 프롬프트(Danbooru 태그) 전문가야. 태그만 한 줄로 출력한다.' }, { role:'user', content:`아래 인물 생김새와 옷을 실제 Danbooru 영어 태그로 바꿔 쉼표로 구분해 한 줄로만 답해. 머리색, 머리 모양, 눈 색, 체형, 옷, 장신구만 쓰고 표정·자세·배경은 쓰지 마.\n\n${c.look}\n/nothink` }], { max:300, temperature:.3 });
    const tags = cleanTagList(out.replace(/^[^:\n]*[:：]/,'').replace(/\n/g,',').split(',')).out.filter(t=>/^[\x20-\x7e]+$/.test(t) && !/^\d?(boy|girl)s?$/i.test(t)); if (!tags.length) throw new Error('태그를 받지 못했어요.');
    const g = genderTag(c) || c.g; c.tags = [g ? '1' + g : '', ...tags].filter(Boolean).join(', '); c.lookTags = tags.join(', '); c.lookRest = []; save(); onCastChanged(); renderCast(); toast('생김새를 태그로 바꿨어요.');
  }catch(e){ toast(e.message || '바꾸지 못했어요.', 4000); btn.disabled = false; btn.textContent = 'NovelAI로 바꾸기'; }
}
/* 인원 태그(1boy, 2boys…)를 지금 나오는 사람에 맞춰요 */
function recount(pn){
  const names = pn.chars.map(c=>castById(c.castId)).filter(Boolean), people = names.filter(c=>!isCreature(c)); if (people.some(c=>!genderOf(c))) return;
  const rest = (pn.scene||'').split(',').map(t=>t.trim()).filter(t=>t && !/^(\d+\s*(boy|girl|other)s?|no humans)$/i.test(t)); const ct = people.length ? countTagsFor(people.map(c=>c.name.trim())) : 'no humans';
  const shots = rest.some(t=>SHOT_LIST.includes(t.toLowerCase()) || t==='scenery'); pn.scene = [ct, shots ? '' : people.length > 1 ? 'cowboy shot' : people.length ? 'upper body' : 'scenery', ...rest].filter(Boolean).join(', ');
}
function recountAll(){ P.panels.forEach(pn=>{ if ((pn.kind||'image')==='image') recount(pn); }); }
function castCard(c){
  const imgBox = h('div',{class:'castimg'+(c.img?' has':''), role:'button', tabindex:'0', title:'이미지 올리기', style: c.img ? `background-image:url("${c.img}")` : ''}, h('span',{text:'이미지 올리기'}));
  imgBox.onclick = imgBox.onkeydown = e=>{ if (e.type==='keydown' && e.key!=='Enter' && e.key!==' ') return; pickCastImage(c); };
  const tagLine = h('div',{class:'taggy'}), rest = h('div',{class:'small', style:'color:var(--warn)'});
  const showTags = ()=>{ const t = (c.tags||'').split(',').map(x=>x.trim()).filter(x=>x && !/^1(boy|girl)$/i.test(x)); tagLine.textContent = ''; tagLine.hidden = !t.length; if (t.length) tagLine.append(h('span',{class:'muted', text:'그림에 쓰는 태그 '}), t.join(', '));
    const r = c.lookRest||[]; rest.textContent = ''; rest.hidden = !r.length; if (r.length) rest.append(`태그로 못 바꾼 말: ${r.join(', ')} `, S.token ? h('button',{class:'btn ghost sm', type:'button', text:'NovelAI로 바꾸기', onclick:e=>aiLook(c, e.currentTarget)}) : h('span',{class:'muted', text:'(아래 ‘더 보기’에서 영어 태그로 적을 수 있어요)'})); };
  const gender = h('div',{class:'seg', role:'group', 'aria-label':'성별'}, ...[['boy','남'],['girl','여'],['none','사람 아님']].map(([g,t])=>{ const on = g==='none' ? isCreature(c) : !isCreature(c) && genderTag(c)===g;
    return h('button',{type:'button', class: on ? 'on' : '', 'aria-pressed':String(on), text:t, onclick:()=>{ if (g==='none'){ c.creature = true; setGender(c, ''); } else { c.creature = false; setGender(c, g); } recountAll(); save(); renderCast(); onCastChanged(); syncCode(); }}); }));
  const tagsBox = h('textarea',{rows:'2', placeholder:'1boy, black hair, grey eyes, black coat', 'aria-label':'외형 태그', value:c.tags, oninput:e=>{ c.tags = e.target.value; save(); onCastChanged(); showTags(); }});
  const look = h('textarea',{class:'look', rows:'2', placeholder:'생김새와 옷: 짧은 흑발, 회색 눈, 검은 코트', 'aria-label':'생김새와 옷', value: c.look!=null ? c.look : (hasKo(c.tags) ? c.tags : ''), oninput:e=>{ c.look = e.target.value; lookLater(); }});
  const lookLater = debounce(()=>{ applyLook(c); tagsBox.value = c.tags; save(); showTags(); onCastChanged(); }, 350);
  showTags();
  return h('div',{class:'castcard', 'data-id':c.id}, imgBox, h('div',{class:'fields'},
    h('div',{class:'namerow'}, h('input',{type:'text', value:c.name, placeholder:'이름', 'aria-label':'이름', oninput:e=>{ c.name = e.target.value; save(); onCastChanged(); }}),
      h('button',{class:'btn danger sm', type:'button', text:'삭제', onclick:()=>{ P.panels.forEach(pn=>pn.chars.forEach(ch=>{ if (ch.castId===c.id && c.name.trim()){ pn.unknown = pn.unknown||[]; if (!pn.unknown.some(u=>u.name===c.name.trim())) pn.unknown.push({name:c.name.trim(), action:ch.action}); } })); P.cast = P.cast.filter(x=>x!==c); relinkCast(); renderCast(); save(); refreshIssueUI(); }})),
    gender, !isCreature(c) && !genderTag(c) ? h('div',{class:'small', style:'color:var(--warn)', text:'남·여를 골라 주세요. 안 고르면 인원이 틀리게 그려질 수 있어요.'}) : null,
    look, rest, tagLine, h('div',{class:'need-hint', hidden:true, text:'대본에 나오는 인물이에요. 생김새를 적어야 그릴 수 있어요.'}),
    !isCreature(c) && (c.tags||'').replace(/1(boy|girl)/,'').trim().length > 3 && !CLOTH_RE.test(c.tags) && !(c.outfits||[]).some(o=>CLOTH_RE.test(o.tags||'')) ? h('div',{class:'cloth-hint', text:'옷이 안 적혀 있어요. 옷이 없으면 컷마다 옷이 바뀔 수 있어요. 예: 검은 정장, 흰 셔츠'}) : null,
    c._meta ? h('div',{class:'meta-found', text:c._meta}) : null,
    h('button',{class:'btn ghost sm', type:'button', text: c.img ? '기준 얼굴 다시 그리기' : '기준 얼굴 그리기', title:'정면 얼굴을 한 장 그려 두면 컷마다 얼굴이 덜 달라져요.', onclick:e=>makeBaseFace(c, e.currentTarget)}),
    h('details',{class:'more'}, h('summary',{text:'더 보기 (별칭·영어 태그·의상·레퍼런스)'}), h('div',{class:'fields'},
      h('label',{class:'f'}, h('span',{}, '별칭·호칭 ', h('small',{text:'(쉼표로 구분)'})), h('input',{type:'text', placeholder:'예: 지한, 선배', value:c.alias||'', oninput:e=>{ c.alias = e.target.value; save(); onCastChanged(); }})),
      h('label',{class:'f'}, h('span',{}, '영어 태그 ', h('small',{text:'(직접 고칠 때)'})), tagsBox),
      h('label',{class:'f'}, h('span',{text:'이 인물에게 안 나왔으면 하는 태그'}), h('input',{type:'text', placeholder:'예: glasses, beard', value:c.uc||'', oninput:e=>{ c.uc = e.target.value; save(); }})),
      outfitEditor(c),
      h('label',{class:'toggle', title: c.img ? '' : '이미지를 먼저 올려 주세요'}, h('input',{type:'checkbox', checked:!!c.useRef, disabled:!c.img, onchange:e=>{ c.useRef = e.target.checked; save(); updateRunStat(); }}), '올린 그림을 얼굴 기준으로 쓰기 (컷당 +5 Anlas)')))));
}
function renderCast(){
  const box = $('#castList'); box.textContent = '';
  if (!P.cast.length) box.append(h('p',{class:'small muted', style:'margin:0', text:'아직 인물이 없어요. 1 이야기에서 대본을 만들면 나오는 사람이 저절로 들어와요.'}));
  P.cast.forEach(c=>box.append(castCard(c))); updateSteps(); if (P.panels.length) requestAnimationFrame(refreshIssueUI);
}

/* ================= 3 대본 ================= */
/* 원고가 기준이에요. 글 대본은 원고를 따라 바뀌고, 글을 직접 고치면 '적용'을 누를 때까지 따로 둬요 */
const syncCode = waitFor(()=>{ if (P.scriptDirty || !P.panels.length) return; P.script = scriptFromPanels(); const b = $('#scriptBox'); if (b && document.activeElement!==b) b.value = P.script; }, 500);
const codeKey = ps => JSON.stringify(ps.map(p=>[sig(p), p.lines.map(l=>[l.type, l.who||'', String(l.text).replace(/\s+/g,' ')])]));
function checkDirty(){ if (P.scriptDirty!=null) return; P.scriptDirty = !!(P.script||'').trim() && P.panels.length > 0 && codeKey(parseScript(P.script).panels)!==codeKey(parseScript(scriptFromPanels()).panels); }
const easyLater = waitFor(()=>{ const box = $('#easyScript'); if (!box || $('#p-script').hidden || box.contains(document.activeElement)) return; renderEasy(); }, 500);
const redrawLater = new Map();
function touchPanel(pn, full){ save(); syncCode(); clearTimeout(redrawLater.get(pn.id)); redrawLater.set(pn.id, setTimeout(()=>{ redrawLater.delete(pn.id); if (full) rerenderPanel(pn); else { drawOne(pn); const v = views.get(pn.id); v && v.el.querySelectorAll('.lineitem').forEach(el=>{ const l = pn.lines.find(x=>x.id===el.dataset.l), t = el.querySelector('textarea'); if (l && t && document.activeElement!==t) t.value = l.text; }); } }, 220)); }
/* 한국어 그림 설명에서 태그 뽑기 */
function descTags(desc){
  const out = { s:[], a:{} }; if (!String(desc||'').trim()) return out; const keepPrev = P.useContinuity; P.useContinuity = false;
  try{ for (const p of parseScript(convertLog(desc, { context:{} }).script).panels){ p.scene.split(',').map(t=>t.trim()).filter(t=>t && !/^(\d+\s*(boy|girl|other)s?|no humans|scenery|from side|from above|from below|from behind)$/i.test(t) && !SHOT_LIST.includes(t.toLowerCase())).forEach(t=>{ if (!out.s.includes(t)) out.s.push(t); });
    p.chars.forEach(c=>{ const k = out.a[c.castId] = out.a[c.castId] || []; (c.action||'').split(',').map(t=>t.trim()).filter(Boolean).forEach(t=>{ if (!k.includes(t)) k.push(t); }); }); } }finally{ P.useContinuity = keepPrev; }
  return out;
}
function setDesc(pn, text){
  const old = descTags(pn.desc), now = descTags(text), split = s => (s||'').split(',').map(t=>t.trim()).filter(Boolean); pn.desc = text.trim(); pn.en = '';   // 영어 문장은 예전 설명에 맞춘 것이라 비워요
 
  const fresh = new Set(now.s.map(tagKind).filter(Boolean));   // 새 설명에 장소·시간·날씨가 없으면 있던 걸 그대로 둬요
  pn.scene = [...new Set([...split(pn.scene).filter(t=>{ const k = tagKind(t); return k ? !fresh.has(k) : !old.s.includes(t); }), ...now.s])].join(', ');
  for (const id in now.a) if (!pn.chars.some(c=>c.castId===id) && pn.chars.length < 3) pn.chars.push({ castId:id, action:'' });
  pn.chars.forEach(c=>{ const was = old.a[c.castId]||[], add = now.a[c.castId]||[]; c.action = [...new Set([...split(c.action).filter(t=>!was.includes(t)), ...add])].join(', '); }); recount(pn);
}
async function aiDesc(pn, btn){
  if (!S.token){ toast('NovelAI 토큰을 연결하면 쓸 수 있어요.'); return; } btn.disabled = true; btn.textContent = '바꾸는 중…';
  try{
    const who = pn.chars.map(c=>castById(c.castId)).filter(Boolean).map(c=>c.name.trim()), talk = pn.lines.filter(l=>spoken(l.type)).map(l=>`${l.who}: ${l.text}`).join('\n');
    const out = await naiChat([{ role:'system', content:'너는 NovelAI 이미지 프롬프트(Danbooru 태그) 전문가야. 정해진 형식만 출력한다.' }, { role:'user', content:`[그림 설명]\n${pn.desc}\n\n[나오는 사람]\n${who.join(', ') || '없음'}\n${talk ? `\n[이 컷의 대사]\n${talk}\n` : ''}\n이 한 컷을 그릴 태그를 아래 형식으로만 답해. 실제 Danbooru 영어 태그만 쓰고, 머리색·눈색·옷은 쓰지 마. 화면 효과(sparkle, bokeh 등)도 쓰지 마.\n# 컷\n장면: 인원, 구도 1개, 각도, 장소, 시간, 소품\n${who.map(n=>`${n}(표정, 시선, 자세·행동)`).join('\n')}\n/nothink` }], { max:500, temperature:.35 });
    const p = parseScript(checkScript(cleanScript(out)).script).panels[0]; if (!p || !p.scene) throw new Error('태그를 받지 못했어요. 다시 눌러 주세요.');
    pn.scene = p.scene; pn.en = ''; p.chars.forEach(c=>{ const o = pn.chars.find(x=>x.castId===c.castId); if (o) o.action = c.action; }); recount(pn); save(); syncCode(); rerenderPanel(pn); renderEasy(); toast('그림 태그를 새로 만들었어요.');
  }catch(e){ toast(e.message || '태그를 만들지 못했어요.', 4000); btn.disabled = false; btn.textContent = 'AI로 태그 만들기'; }
}
const WHO_NONE = '???';
const grow = t => { t.style.height = 'auto'; t.style.height = Math.min(220, t.scrollHeight + 2) + 'px'; };
function easyLine(pn, ln, redo){
  const txt = h('textarea',{rows:'1', value:ln.text, 'aria-label':'글', oninput:e=>{ ln.text = e.target.value; grow(e.target); touchPanel(pn); }, onfocus:()=>{ S.selected = {p:pn.id, l:ln.id}; drawOne(pn); }}); requestAnimationFrame(()=>grow(txt));
  const kind = h('select',{'aria-label':'종류', onchange:e=>{ setType(pn, ln, e.target.value); touchPanel(pn, true); redo(); }}, ...['말','상자','효과'].map(g=>h('optgroup',{label:g}, ...TYPES.filter(x=>x.g===g).map(x=>h('option',{value:x.k, text:x.t, selected:ln.type===x.k})))));
  const names = [...new Set([...P.cast.map(c=>c.name.trim()).filter(Boolean), ln.who||''].filter(Boolean))];
  const who = spoken(ln.type) ? h('select',{class:'whosel', 'aria-label':'말하는 사람', onchange:e=>{ ln.who = e.target.value; const c = castByName(ln.who); if (c && !pn.chars.some(x=>x.castId===c.id) && pn.chars.length < 3 && (pn.kind||'image')==='image'){ pn.chars.push({castId:c.id, action:''}); recount(pn); } touchPanel(pn, true); redo(); }}, ...names.map(n=>h('option',{value:n, text:n===WHO_NONE ? '누군지 모름' : n, selected:n===ln.who})), names.includes(WHO_NONE) ? null : h('option',{value:WHO_NONE, text:'누군지 모름', selected:!ln.who})) : null;
  const i = pn.lines.indexOf(ln);
  return h('div',{class:'eline '+(spoken(ln.type) ? 'say' : ln.type==='sfx' ? 'sfx' : 'box')}, h('div',{class:'ehead'}, who, kind,
    h('button',{type:'button', class:'mini', text:'↑', title:'위로', 'aria-label':'위로', disabled:i===0, onclick:()=>{ pn.lines.splice(i, 1); pn.lines.splice(i-1, 0, ln); touchPanel(pn, true); redo(); }}),
    h('button',{type:'button', class:'mini', text:'✕', title:'지우기', 'aria-label':'지우기', onclick:()=>{ pn.lines = pn.lines.filter(x=>x!==ln); touchPanel(pn, true); redo(); }})), txt);
}
function easyCard(pn, i){
  const card = h('section',{class:'ecard', 'data-p':pn.id, 'aria-label':`컷 ${i+1}`}), isImg = (pn.kind||'image')==='image';
  const redo = ()=>{ const idx = P.panels.indexOf(pn); if (idx < 0 || card.gone) return; card.gone = true; const n = easyCard(pn, idx); card.replaceWith(n); };
  const move = d => { const k = P.panels.indexOf(pn), j = k + d; if (j < 0 || j >= P.panels.length) return; P.panels.splice(k, 1); P.panels.splice(j, 0, pn); save(); syncCode(); renderBoard(); renderEasy(); };
  card.append(h('div',{class:'etop'}, h('button',{type:'button', class:'enum', text:`컷 ${i+1}`, title:'원고에서 보기', onclick:()=>{ if (matchMedia('(max-width:900px)').matches) $('#mswitch button[data-m="board"]').click(); const el = document.getElementById('pv-' + pn.id); if (el){ el.scrollIntoView({block:'start', behavior:'smooth'}); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); } }}),
    h('select',{'aria-label':'컷 모양', onchange:e=>{ const v = e.target.value; if (v==='black' || v==='white'){ pn.kind = v; if (pn.ratio==='portrait') pn.ratio = 'landscape'; } else { pn.kind = 'image'; pn.ratio = v; } touchPanel(pn, true); redo(); updateRunStat(); }}, ...[['portrait','세로 그림'],['landscape','가로 그림'],['square','정사각 그림'],['black','검은 화면'],['white','흰 화면']].map(([v,t])=>h('option',{value:v, text:t, selected: isImg ? pn.ratio===v : pn.kind===v}))),
    h('span',{class:'sp'}), h('button',{type:'button', class:'mini', text:'↑', title:'컷을 위로', 'aria-label':'컷을 위로', disabled:i===0, onclick:()=>move(-1)}), h('button',{type:'button', class:'mini', text:'↓', title:'컷을 아래로', 'aria-label':'컷을 아래로', disabled:i===P.panels.length-1, onclick:()=>move(1)}),
    h('button',{type:'button', class:'mini', text:'✕', title:'컷 지우기', 'aria-label':'컷 지우기', onclick:()=>{ if (pn.img && !confirmInline('그림이 있는 컷이에요. 지울까요?')) return; P.panels = P.panels.filter(x=>x!==pn); save(); syncCode(); renderBoard(); renderEasy(); }})));
  if (isImg){
    const tagBox = h('div',{class:'taggy'}), showTags = ()=>{ tagBox.textContent = ''; tagBox.append(h('span',{class:'muted', text:'태그 '}), [pn.scene, ...pn.chars.filter(c=>c.action).map(c=>`${(castById(c.castId)||{}).name||''}(${c.action})`)].filter(Boolean).join(' · ') || '아직 없어요'); }; showTags();
    const d = h('textarea',{class:'edesc', rows:'2', value:pn.desc||'', placeholder:'이 컷에 그릴 것 (한국어로): 예) 서진이 난간에 기대어 아래를 내려다본다', 'aria-label':'이 컷에 그릴 것', oninput:e=>grow(e.target), onchange:e=>{ setDesc(pn, e.target.value); touchPanel(pn, true); redo(); if (pn.img) toast('그림 설명을 바꿨어요. 원고에서 이 컷의 "다시 그리기"를 누르면 반영돼요.', 3600); }});
    const pick = h('div',{class:'echips'}, ...P.cast.filter(c=>c.name.trim()).map(c=>{ const on = pn.chars.some(x=>x.castId===c.id); return h('button',{type:'button', class:'chip'+(on?' on':''), 'aria-pressed':String(on), text:c.name.trim(), title: on ? '이 컷 그림에서 빼기' : '이 컷 그림에 넣기', onclick:()=>{ if (on) pn.chars = pn.chars.filter(x=>x.castId!==c.id); else { if (pn.chars.length >= 3){ toast('한 컷에는 세 명까지 그릴 수 있어요.'); return; } pn.chars.push({castId:c.id, action:''}); } recount(pn); touchPanel(pn, true); redo(); }}); }));
    requestAnimationFrame(()=>grow(d));
    card.append(d, pick.childElementCount ? h('div',{class:'ewho'}, h('span',{class:'small muted', text:'그림에 나오는 사람'}), pick) : null, h('details',{class:'etags'}, h('summary',{text:'그림 태그 보기'}), tagBox, h('div',{class:'row'}, h('button',{class:'btn ghost sm', type:'button', text:'태그 고치기', onclick:()=>openTagEditor(pn)}), S.token && pn.desc ? h('button',{class:'btn ghost sm', type:'button', text:'AI로 태그 만들기', onclick:e=>aiDesc(pn, e.currentTarget)}) : null)));
  }
  const lines = h('div',{class:'elines'}); pn.lines.forEach(ln=>{ if (ln.type==='system' || ln.text!=null) lines.append(easyLine(pn, ln, redo)); });
  const add = (type, t) => h('button',{class:'btn ghost sm', type:'button', text:t, onclick:()=>{ const c = pn.chars[0] && castById(pn.chars[0].castId) || P.cast[0]; const ln = { id:uid(), type, who: spoken(type) ? (c ? c.name.trim() : WHO_NONE) : '', text:'', x:null, tail:'auto' }; pn.lines.push(ln); save(); syncCode(); redo(); const el = $(`.ecard[data-p="${pn.id}"] .elines .eline:last-child textarea`); el && el.focus(); }});
  card.append(lines, h('div',{class:'row eadd'}, add('speech','+ 대사'), add('thought','+ 생각'), add('narration','+ 나레이션'), add('sfx','+ 효과음')));
  return card;
}
const newPanel = () => normPanel({ id:uid(), auto:true, ratio:'portrait', desc:'', scene:'', chars:[], unknown:[], lines:[], kind:'image', filter:'', gap:null, fx:[], frame:'', layout:'', img:'', seed:null, status:'idle', error:'', versions:[], vi:-1 });
function renderEasy(){
  const box = $('#easyScript'); if (!box) return; box.textContent = ''; $('#dirtyNote').hidden = !P.scriptDirty; $('#easyHint').hidden = !P.panels.length;
  if (!P.panels.length){ box.append(h('div',{class:'empty-mini'}, h('p',{text:'아직 대본이 없어요.'}), h('button',{class:'btn sm', type:'button', text:'1 이야기로 가서 만들기', onclick:()=>goStep('story')}))); return; }
  const addCut = at => h('button',{class:'ecut', type:'button', text:'+ 컷', title:'여기에 컷 넣기', onclick:()=>{ const pn = newPanel(); P.panels.splice(at, 0, pn); save(); syncCode(); renderBoard(); renderEasy(); $(`.ecard[data-p="${pn.id}"] .edesc`)?.focus(); }});
  P.panels.forEach((pn, i)=>box.append(easyCard(pn, i), addCut(i+1))); updateSteps();
}

/* ================= 4 그림 ================= */
function renderReady(){
  const box = $('#readyList'); if (!box) return; box.textContent = ''; const img = P.panels.filter(p=>(p.kind||'image')==='image'), left = img.filter(p=>!p.img).length, iss = allIssues(P.panels, true);
  const row = (ok, t, btn) => h('li',{class: ok ? 'ok' : 'no'}, h('span',{text:t}), btn || null), go = (t, f) => h('button',{class:'btn ghost sm', type:'button', text:t, onclick:f});
  box.append(row(!!S.token, S.token ? 'NovelAI 토큰이 연결돼 있어요' : 'NovelAI 토큰을 연결해야 그릴 수 있어요', S.token ? null : go('연결하기', ()=>{ location.hash = '#connect'; })),
    row(P.panels.length > 0, P.panels.length ? `컷 ${P.panels.length}개` : '대본이 없어요', P.panels.length ? null : go('1 이야기', ()=>goStep('story'))),
    P.panels.length ? row(!iss.length, iss.length ? `생김새가 빠진 인물: ${iss.map(x=>x.name).join(', ')}` : '인물 생김새가 다 적혀 있어요', iss.length ? go('2 인물', openCastTab) : null) : null);
  const b = $('#drawGo'); b.disabled = S.running || !P.panels.length; b.textContent = S.running ? '그리는 중이에요' : left || !img.length ? `그림 그리기 (${left}컷)` : '다 그렸어요'; if (!S.running && img.length && !left) b.disabled = true; $('#drawRedo').hidden = !img.some(p=>p.img) || S.running; $('#drawStop').hidden = !S.running;
  const fl = !!P.settings.flow; $('#s-flow').checked = fl; $('#flowMore').hidden = !fl; $('#bubbleGo').textContent = fl ? '연출과 말풍선 다시 잡기' : '말풍선 모두 다시 놓기'; $('#readGo').disabled = !P.panels.length; const nag = $('#flowNag'); nag.hidden = fl || !P.panels.some(p=>p.img);
  const old = P.panels.filter(p=>!p.auto && p.lines.some(l=>l.text)).length; $('#bubbleNote').textContent = old ? `말풍선이 예전 방식으로 놓인 컷이 ${old}개 있어요. 누르면 얼굴을 피해서 새로 놓아요.` : fl ? '컷 크기와 여백, 직접 옮긴 말풍선까지 처음부터 다시 정해요.' : '직접 옮긴 말풍선까지 모두 처음 자리로 다시 놓아요.';
}
async function redoBubbles(btn){ if (P.panels.some(p=>p.lines.some(l=>l.moved)) && !confirmInline('직접 옮긴 말풍선도 다시 놓여요. 계속할까요?')) return; const t = btn.textContent; btn.disabled = true; btn.textContent = '얼굴을 찾는 중…'; try{ await ensureFonts(); await replaceAll(); save(); renderBoard(); toast('말풍선을 모두 다시 놓았어요.'); } finally{ btn.disabled = false; btn.textContent = t; renderReady(); } }
const breathWord = () => { const b = breath(); return b < .85 ? '빠르게' : b > 1.2 ? '천천히' : '보통'; };
function bindEasy(){
  $$('.stabs button').forEach(b=>b.onclick = ()=>goStep(b.dataset.t)); $$('[data-go]').forEach(b=>b.onclick = ()=>goStep(b.dataset.go));
  $('#drawGo').onclick = ()=>runAll(); $('#drawRedo').onclick = ()=>runAll({redo:true}); $('#drawStop').onclick = ()=>$('#stopAll').click(); $('#bubbleGo').onclick = e=>redoBubbles(e.currentTarget);
  const flip = async on => { $('#s-flow').disabled = true; try{ await setFlow(on); toast(on ? '웹툰 흐름으로 바꿨어요. 끄면 예전 자리로 돌아가요.' : '예전 배치로 되돌렸어요.', 3600); } finally{ $('#s-flow').disabled = false; renderReady(); } };
  $('#s-flow').onchange = e=>flip(e.target.checked); $('#flowNagGo').onclick = ()=>flip(true); $('#readGo').onclick = $('#readBtn').onclick = openReader;
  $('#s-br').oninput = e=>{ P.settings.breath = +e.target.value; $('#s-brv').textContent = breathWord(); save(); redrawAll(); }; $('#s-afx').onchange = e=>{ P.settings.autoFx = e.target.checked; P.panels.forEach(pn=>{ if (!e.target.checked) pn.fx = (pn.fx||[]).filter(f=>!f.auto); else if (flowOn(pn)) autoFx(pn, flOf(pn)); }); save(); renderBoard(); };
  $('#savePub').onclick = ()=>openPub(); $('#saveLong').onclick = async e=>{ const b = e.currentTarget; b.disabled = true; try{ await exportLong(); }catch(err){ toast('저장 중 문제가 생겼어요: ' + (err.message||err)); } finally{ b.disabled = false; } };
  $('#scriptBox').addEventListener('focus', e=>{ if (!P.scriptDirty && P.panels.length){ const t = scriptFromPanels(); if (e.target.value!==t) e.target.value = P.script = t; } });   // 글을 열 때는 항상 지금 원고와 같게
  $('#dirtyApply').onclick = ()=>$('#applyScript').click(); $('#dirtyDrop').onclick = ()=>{ P.scriptDirty = false; P.script = scriptFromPanels(); $('#scriptBox').value = P.script; save(); renderEasy(); toast('글 대본을 원고 내용에 맞췄어요.'); };
  $('#vaultClose').onclick = ()=>{ $('#vaultModal').hidden = true; }; $('#vaultModal').addEventListener('click', e=>{ if (e.target.id==='vaultModal') e.target.hidden = true; });
  vaultItems().then(v=>{ $$('.vaultBtn').forEach(b=>{ b.hidden = !v.length; }); });
  bindStory();
}
