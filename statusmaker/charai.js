/* 캐릭터 제작 툴 · AI 자동 작성 (Claude API, 사용자 API 키)
   - 키는 이 브라우저(localStorage 또는 sessionStorage)에만 저장되고, 내보내기 JSON에는 들어가지 않습니다.
   - 요청은 브라우저에서 api.anthropic.com으로 바로 갑니다. */

const AI_KEY_STORE = 'jink-ai-key';
const AI_CFG_STORE = 'jink-ai-cfg';
const AI_BACKUP_STORE = 'jink-char-builder-v1-backup';
const AI_MODELS = [
  ['claude-opus-5-5', 'Claude Opus 5.5 (기본 · 가장 좋음)'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (빠르고 저렴)'],
  ['claude-haiku-5-5', 'Claude Haiku 5.5 (가장 저렴)'],
];
const AI_EFFORTS = [['low', '빠르게'], ['medium', '보통'], ['high', '꼼꼼하게']];

function aiCfg() {
  let c = {}; try { c = JSON.parse(localStorage.getItem(AI_CFG_STORE)) || {}; } catch {}
  return { via: 'paste', model: 'claude-opus-5-5', effort: 'medium', remember: true, scope: 'all',
    steps: ['world', 'sheet', 'rel', 'main'], ...c };
}
function aiSaveCfg(c) { localStorage.setItem(AI_CFG_STORE, JSON.stringify(c)); }
function aiKey() { return sessionStorage.getItem(AI_KEY_STORE) || localStorage.getItem(AI_KEY_STORE) || ''; }
function aiSetKey(k, remember) {
  localStorage.removeItem(AI_KEY_STORE); sessionStorage.removeItem(AI_KEY_STORE);
  if (k) (remember ? localStorage : sessionStorage).setItem(AI_KEY_STORE, k.trim());
}

/* ---------- Claude Messages API 호출 (구조화 출력) ---------- */
async function callClaude({ system, user, schema, signal }) {
  const key = aiKey();
  if (!key) throw new Error('API 키를 먼저 입력하세요.');
  const cfg = aiCfg();
  const withFallback = cfg.model !== 'claude-haiku-5-5';   // Haiku는 서버 측 대체 모델이 없음
  const body = {
    model: cfg.model, max_tokens: 32000, system,
    messages: [{ role: 'user', content: user }],
    output_config: { effort: cfg.effort, format: { type: 'json_schema', schema } },
  };
  const headers = {
    'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21',
    'anthropic-dangerous-direct-browser-access': 'true',
  };
  if (withFallback) { headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; body.fallbacks = 'default'; }

  let res, data;
  for (let attempt = 0; ; attempt++) {
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body), signal });
    } catch (e) {
      if (e.name === 'AbortError') throw e;
      throw new Error('API에 연결하지 못했어요. 인터넷 연결이나 키를 확인하세요. (' + e.message + ')');
    }
    data = await res.json().catch(() => ({}));
    if (res.ok) break;
    const msg = data?.error?.message || res.statusText;
    if (res.status === 400 && withFallback && body.fallbacks && /fallback|beta/i.test(msg)) {   // 대체 모델 기능을 못 쓰는 계정이면 빼고 다시
      delete body.fallbacks; delete headers['anthropic-beta']; continue;
    }
    if ((res.status === 429 || res.status === 529 || res.status >= 500) && attempt < 3) {
      const wait = (+res.headers.get('retry-after') || 0) * 1000 || 4000 * (attempt + 1);
      await new Promise(r => setTimeout(r, wait)); continue;
    }
    if (res.status === 401) throw new Error('API 키가 올바르지 않아요. (401)');
    if (res.status === 403) throw new Error('이 키로는 이 모델을 쓸 수 없어요. (403) ' + msg);
    if (res.status === 429) throw new Error('요청 한도를 넘었어요. 잠시 뒤 다시 해 주세요. (429)');
    throw new Error(`API 오류 (${res.status}): ${msg}`);
  }
  if (data.stop_reason === 'refusal') throw new Error('AI가 이 요청을 거절했어요. 표현을 조금 바꿔 다시 해 보세요.');
  if (data.stop_reason === 'max_tokens') throw new Error('답이 너무 길어서 잘렸어요. 범위를 줄여 다시 해 보세요.');
  const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  try { return { json: JSON.parse(text), usage: data.usage || {} }; }
  catch { throw new Error('AI 답을 읽지 못했어요. 다시 시도해 주세요.'); }
}

/* 대화용 호출 (드라이런): 일반 텍스트 답 */
async function callClaudeChat({ system, messages, signal, maxTokens = 8000 }) {
  const key = aiKey();
  if (!key) throw new Error('API 키를 먼저 입력하세요.');
  const cfg = aiCfg();
  const body = { model: cfg.model, max_tokens: maxTokens, system, messages, output_config: { effort: cfg.effort } };
  const headers = { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' };
  if (cfg.model !== 'claude-haiku-5-5') { headers['anthropic-beta'] = 'server-side-fallback-2026-07-01'; body.fallbacks = 'default'; }
  for (let attempt = 0; ; attempt++) {
    let res;
    try { res = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers, body: JSON.stringify(body), signal }); }
    catch (e) { if (e.name === 'AbortError') throw e; throw new Error('API에 연결하지 못했어요. (' + e.message + ')'); }
    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      if (data.stop_reason === 'refusal') throw new Error('AI가 이 답을 거절했어요.');
      const text = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
      return { text, usage: data.usage || {}, cut: data.stop_reason === 'max_tokens' };
    }
    const msg = data?.error?.message || res.statusText;
    if (res.status === 400 && body.fallbacks && /fallback|beta/i.test(msg)) { delete body.fallbacks; delete headers['anthropic-beta']; continue; }
    if ((res.status === 429 || res.status === 529 || res.status >= 500) && attempt < 3) { await new Promise(r => setTimeout(r, (+res.headers.get('retry-after') || 0) * 1000 || 4000 * (attempt + 1))); continue; }
    if (res.status === 401) throw new Error('API 키가 올바르지 않아요. (401)');
    throw new Error(`API 오류 (${res.status}): ${msg}`);
  }
}

/* ---------- 스키마 도우미 ---------- */
const sStr = { type: 'string' };
const sObj = (props, req = Object.keys(props)) => ({ type: 'object', properties: props, required: req, additionalProperties: false });
const sArr = items => ({ type: 'array', items });

/* ---------- 단계 정의 ---------- */
const GEN_STEPS = [
  { id: 'world', label: '세계관', scope: 'world' },
  { id: 'sheet', label: '캐릭터 설정집', scope: 'char' },
  { id: 'rel', label: '관계 (양방향)', scope: 'world' },
  { id: 'main', label: '메인프롬프트', scope: 'char' },
  { id: 'kw', label: '키워드북', scope: 'char' },
  { id: 'cmd', label: '명령어·상태창 규칙', scope: 'char' },
  { id: 'intro', label: '도입부', scope: 'char' },
  { id: 'profile', label: '소개', scope: 'char' },
  { id: 'extra', label: '작가 코멘트·페르소나', scope: 'char' },
];

const AI_SYSTEM = `너는 AI 캐릭터 채팅 플랫폼용 캐릭터를 만드는 제작자의 협업 작가다. 제작자가 자유롭게 쓴 원문을 바탕으로 정해진 칸을 채운다.
- 원문에 있는 설정이 최우선이다. 원문과 모순되는 내용을 만들지 않는다.
- 원문에 없는 부분은 원문의 분위기와 장르에 맞게 꼭 필요한 만큼만 보충한다. 근거가 전혀 없고 플레이에 필요 없는 칸은 빈 문자열로 둔다.
- 결과는 지정된 JSON 형식으로만 답한다. 글자수 보고나 설명 문장은 쓰지 않는다(글자수는 도구가 직접 잰다).
- 한국어로 쓴다.`;

function draftBlock(w) {
  return `# 제작자의 자유 작성 원문\n${(w.draft || '').trim() || '(비어 있음)'}`;
}
function updateBlock(mode, change, current) {
  if (mode !== 'update') return '';
  return `\n\n# 지금 작성되어 있는 내용\n${current}\n\n# 추가·변경 사항\n${change}\n\n[수정 방식]\n- 지금 내용을 바탕으로 추가·변경 사항만 반영해 고쳐 써라. 변경과 관계없는 부분은 문장까지 그대로 유지한다.\n- "확정" 표시된 설정은 추가·변경 사항이 직접 요구할 때만 바꾼다.\n- 변경 때문에 앞뒤가 안 맞게 된 부분(호칭·나이·연도·관계·사건 시점 등)은 함께 고친다.`;
}

/* 현재 캐릭터로 잠깐 바꿔서 builder의 aiPrompt(맥락 묶음)를 재사용 */
function withChar(S, wi, ci, fn) { const prev = { ...S.cur }; S.cur = { w: wi, c: ci }; try { return fn(); } finally { S.cur = prev; } }
const stripAsk = t => t.replace(/\n\n\[요청\][\s\S]*$/, '');

const STEP_IMPL = {
  world: {
    schema() {
      const common = {}; WORLD_FIELDS.forEach((f, i) => common['w' + i] = { type: 'string', description: f });
      return sObj({ name: sStr, common: sObj(common),
        characters: sArr(sObj({ name: sStr, multi: { type: 'boolean' }, role: sStr })) });
    },
    prompt(ctx) {
      const { w, mode, change } = ctx;
      return `${RULES}\n\n${specText()}\n\n${draftBlock(w)}${updateBlock(mode, change, worldText(w) + '\n봇 캐릭터: ' + w.chars.map(c => c.name).join(', '))}

[요청]
1) common: 세계관 공통 설정집을 채워라. 칸: ${WORLD_FIELDS.map((f, i) => 'w' + i + '=' + f).join(', ')}. 플레이에 쓰일 만큼만, 장소·NPC·사건 위주로. 각 항목은 줄바꿈으로 구분한 짧은 목록 형태.
2) name: 세계관 이름 (원문에 없으면 어울리는 짧은 이름).
3) characters: 이 세계관에서 "봇으로 만들 캐릭터"만 나열 (이름, 한 봇에 여러 명이 함께 나오면 multi=true, role은 한 줄 소개). 조연·NPC는 넣지 말고 공통 NPC 항목에 적어라.${mode === 'update' ? ' 기존 봇 캐릭터 이름은 그대로 쓰고, 추가·변경 사항에 새 봇 캐릭터가 있을 때만 추가한다.' : ''}`;
    },
    apply(ctx, d) {
      const { w } = ctx;
      if (d.name && d.name.trim()) w.name = d.name.trim();
      WORLD_FIELDS.forEach((f, i) => { const v = (d.common?.['w' + i] ?? d.common?.[f] ?? '').trim(); if (v || ctx.mode !== 'update') w.common[f] = v; });
      const list = (d.characters || []).filter(x => x.name && x.name.trim());
      list.forEach((x, i) => {
        const name = x.name.trim();
        const sn = o => (o.sheet['기본.이름'] || '').trim();
        let c = w.chars.find(o => o.name === name || sn(o) === name) || w.chars.find(o => sn(o).startsWith(name) || name.startsWith(o.name));
        const blank = w.chars.find(o => /^(새 캐릭터|캐릭터 \d+)$/.test(o.name) && !Object.values(o.sheet).some(Boolean) && !o.main);
        if (!c && blank) { c = blank; c.name = name; }
        if (!c) { c = newChar(name); w.chars.push(c); }
        c.multi = !!x.multi; c._role = x.role || '';
        if (!c.sheet['기본.이름']) c.sheet['기본.이름'] = name;
      });
      return `세계관 "${w.name}" · 봇 캐릭터 ${list.length}명 (${list.map(x => x.name).join(', ')})`;
    },
  },

  sheet: {
    keys(c) { return SHEET_GROUPS.filter(g => !g.multi || c.multi).flatMap(g => g.f.map(f => g.k + '.' + f)); },
    schema(ctx) { const p = {}; this.keys(ctx.c).forEach((k, i) => p['s' + i] = { type: 'string', description: k }); return sObj({ sheet: sObj(p) }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx;
      const others = w.chars.filter(o => o.id !== c.id).map(o => `${o.name}${o._role ? ' - ' + o._role : ''}`).join(', ');
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('sheet')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, sheetText(c) || '(비어 있음)')}

[요청]
"${c.name}"${c._role ? ` (${c._role})` : ''}의 캐릭터 설정집을 채워라. 같은 세계관의 다른 봇 캐릭터: ${others || '없음'}.
- 각 칸의 의미는 스키마의 description("분류.항목")에 있다. 칸 목록: ${this.keys(c).map((k, i) => 's' + i + '=' + k).join(', ')}.
-  원문에 근거가 있는 칸은 꼭 채우고, 나머지는 캐릭터에 필요한 만큼만.
- 성격은 형용사 나열 대신 판단 기준·행동 방식·말투·갈등 반응을 구체적으로. 결함 순화 금지, 억지 트라우마 금지.
- 대사예시는 실제 말투가 드러나는 2~4줄. 유저 개인 설정(이름·외형·성격)은 넣지 않는다.
- NSFW 관련 칸은 원문에 그런 방향이 있을 때만 채운다.`;
    },
    apply(ctx, d) {
      const { c, mode } = ctx; let n = 0;
      const keys = this.keys(c);
      Object.entries(d.sheet || {}).forEach(([sk, v]) => {
        const k = /^s\d+$/.test(sk) ? keys[+sk.slice(1)] : keys.includes(sk) ? sk : null; if (!k) return;
        v = (v || '').trim();
        if (!v && mode === 'update') return;
        if (c.sheet[k] !== v) n++;
        c.sheet[k] = v;
      });
      SHEET_GROUPS.forEach(g => { if (g.f.some(f => c.sheet[g.k + '.' + f]) && c.status[g.k] !== 'fixed') c.status[g.k] = 'review'; });
      return `${c.name}: ${n}칸 ${mode === 'update' ? '수정' : '작성'} (검토안으로 표시)`;
    },
  },

  rel: {
    skip(ctx) { return ctx.w.chars.length < 2 ? '봇 캐릭터가 1명이라 건너뜀' : ''; },
    schema(ctx) {
      const names = ctx.w.chars.map(c => c.name);
      return sObj({ relations: sArr(sObj({ from: { type: 'string', enum: names }, to: { type: 'string', enum: names }, text: sStr })) });
    },
    prompt(ctx) {
      const { w, mode, change } = ctx;
      const cur = w.chars.flatMap(a => w.chars.filter(b => b.id !== a.id).map(b => `- ${a.name}→${b.name}: ${a.relations[b.id] || '(없음)'}`)).join('\n');
      return `${RULES}\n\n${worldText(w)}\n\n${w.chars.map(c => `# 캐릭터: ${c.name}\n${sheetText(c) || '(비어 있음)'}`).join('\n\n')}\n\n${draftBlock(w)}${updateBlock(mode, change, cur)}

[요청]
같은 세계관 봇 캐릭터끼리의 관계를 양방향으로 따로 써라 (A→B와 B→A는 시선이 다를 수 있음). 모든 순서쌍을 포함한다.
각 text: 호칭, 태도, 주도권, 이해관계, 숨기는 것을 2~4줄로.`;
    },
    apply(ctx, d) {
      const { w } = ctx, byName = n => w.chars.find(c => c.name === n); let n = 0;
      (d.relations || []).forEach(r => { const a = byName(r.from), b = byName(r.to); if (a && b && a !== b && r.text.trim()) { a.relations[b.id] = r.text.trim(); n++; } });
      return `관계 ${n}개 작성`;
    },
  },

  main: {
    schema() { return sObj({ main: sStr }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('main')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, c.main || '(비어 있음)')}

[요청]
위 설정으로 "${c.name}"의 메인프롬프트(AI 입력용)를 써라. 메인/키워드북/명령어 분배 원칙을 지키고, 조사·공백을 줄여 압축하되 주체·대상·조건·예외는 남긴다. 유저는 {{user}}, 캐릭터는 {{char}}.${sp.main ? `\n글자수는 반드시 ${sp.main}자 이하 (공백·줄바꿈 포함). 넘칠 것 같으면 장면재료를 빼서 줄여라.` : ''}`;
    },
    apply(ctx, d) {
      const { c, S } = ctx, sp = specOf(S.specPlat);
      c.main = (d.main || '').trim();
      const n = clen(c.main);
      return `${c.name}: ${n.toLocaleString()}자${sp.main ? ` / ${sp.main.toLocaleString()}${n > sp.main ? ' ⚠ 초과 (압축 도우미를 써 보세요)' : ''}` : ''}`;
    },
  },

  kw: {
    schema() { return sObj({ keywords: sArr(sObj({ title: sStr, trig: sStr, content: sStr })) }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('kw')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, JSON.stringify(c.keywords, null, 1))}

[요청]
"${c.name}"의 키워드북 항목을 써라. 장면재료(생활·취미·장소·가족·NPC·과거·아이템·평판) 중심, 과도한 범용 트리거 금지. trig는 쉼표로 구분.${sp.kwN ? ` 최대 ${sp.kwN}개.` : ''}${sp.kwT ? ` 트리거는 항목당 최대 ${sp.kwT}개.` : ''}${sp.kwC ? ` 내용은 항목당 ${sp.kwC}자 이하.` : ''}`;
    },
    apply(ctx, d) { ctx.c.keywords = (d.keywords || []).filter(k => k.title || k.content); return `${ctx.c.name}: 키워드 ${ctx.c.keywords.length}개`; },
  },

  cmd: {
    schema() { return sObj({ commands: sArr(sObj({ name: sStr, desc: sStr, prompt: sStr })), statusRule: sStr }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('cmd')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, JSON.stringify({ commands: c.commands, statusRule: c.statusRule || '' }, null, 1))}

[요청]
"${c.name}"의 명령어를 써라. name은 "!"로 시작, desc는 유저에게 보이는 한 줄 설명, prompt는 출력양식·내용·분량·실행 조건을 담은 AI 입력용.${sp.cmdN ? ` 최대 ${sp.cmdN}개.` : ''}${sp.cmdP ? ` prompt는 ${sp.cmdP}자 이하.` : ''}
statusRule: 상태창을 쓰는 캐릭터라면 출력형식·초기값·계승·증감 조건·전환 조건·금지를 정리 (안 쓰면 빈 문자열).`;
    },
    apply(ctx, d) { const c = ctx.c; c.commands = (d.commands || []).filter(m => m.name || m.prompt); c.statusRule = (d.statusRule || '').trim(); return `${c.name}: 명령어 ${c.commands.length}개`; },
  },

  intro: {
    schema() { return sObj({ intros: sArr(sObj({ title: sStr, status: sStr, body: sStr, msg: sStr, priv: sStr })) }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('intro')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, JSON.stringify(c.intros, null, 1))}

[요청]
"${c.name}"의 도입부 후보를 ${mode === 'update' ? '지금 개수대로' : '2개'} 써라. status는 상태창을 쓸 때만, body는 상황·배경·관계를 이해할 수 있는 본문(대화만으로 구성 금지), msg는 유저 전달용 안내(선택), priv는 비공개 프롬프트(선택, 압축).
{{user}}의 행동·대사·감정·선택을 확정하지 말고 유저가 반응할 지점에서 끝낸다. 첫 장면은 캐릭터 고유의 거리감.${sp.intro ? ` body는 ${sp.intro}자 이하.` : ''}${sp.chapPriv ? ` priv는 ${sp.chapPriv}자 이하.` : ''}`;
    },
    apply(ctx, d) { ctx.c.intros = (d.intros || []).filter(i => i.body || i.title); return `${ctx.c.name}: 도입부 ${ctx.c.intros.length}개`; },
  },

  profile: {
    schema() { return sObj({ profile: sStr }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('profile')));
      const md = S.specPlat === '위프' ? '\n위프는 마크다운만 된다: 링크·이미지 링크·체크리스트 금지, 물결표(~) 대신 ～, URL은 > 인용 안에.'
        : S.specPlat === '팅글' ? '\n팅글 소개글은 마크다운: 제목은 ## / ### 만(# 금지), **굵게** *기울임* > 인용 1. - 목록 `코드` ``` 코드블록, 이미지는 ![설명](주소), 접기는 :::details 제목 다음 줄부터 내용, 마지막 줄 :::. 링크·표·HTML 금지, 물결표(~) 대신 ～. 스포일러성 부가 정보는 :::details 안에.' : '';
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, c.profile || '(비어 있음)')}

[요청]
"${c.name}"의 캐릭터 소개(유저에게 보이는 글)를 써라. 후킹·핵심 매력·플레이 가능성 중심, 비밀설정·스포일러 금지, {{char}} 대신 이름을 쓰고 압축하지 않는다.${sp.profile ? ` ${sp.profile}자 이하.` : ''}${md}`;
    },
    apply(ctx, d) { const c = ctx.c, sp = specOf(ctx.S.specPlat); c.profile = (d.profile || '').trim(); const n = clen(c.profile); return `${c.name}: 소개 ${n.toLocaleString()}자${sp.profile && n > sp.profile ? ' ⚠ 초과' : ''}`; },
  },

  extra: {
    schema() { return sObj({ comment: sStr, personas: sArr(sObj({ name: sStr, setting: sStr, guide: sStr })) }); },
    prompt(ctx) {
      const { S, w, c, wi, ci, mode, change } = ctx, sp = specOf(S.specPlat);
      const base = withChar(S, wi, ci, () => stripAsk(aiPrompt('comment')));
      return `${base}\n\n${draftBlock(w)}${updateBlock(mode, change, JSON.stringify({ comment: c.comment, personas: c.personas }, null, 1))}

[요청]
1) comment: "${c.name}"의 작가 코멘트. 플레이 포인트·명령어 활용·페르소나 팁 중심, 소개와 중복 줄이기.${sp.comment ? ` ${sp.comment}자 이하.` : ''}
2) personas: 서로 다른 플레이 방향의 추천 페르소나 ${sp.perN || 2}개 이하. 관계·감정·결말을 미리 확정하지 말 것. 압축 금지.${sp.perS ? ` setting ${sp.perS}자 이하.` : ''}${sp.perG ? ` guide ${sp.perG}자 이하.` : ''}`;
    },
    apply(ctx, d) { const c = ctx.c; c.comment = (d.comment || '').trim(); c.personas = (d.personas || []).filter(p => p.name || p.setting); return `${c.name}: 코멘트 ${clen(c.comment)}자 · 페르소나 ${c.personas.length}명`; },
  },
};

/* ---------- 실행 ---------- */
// 단계×대상 작업을 차례로 만든다. 캐릭터 대상은 그 단계에 들어설 때 정함 (세계관 단계에서 새 캐릭터가 생길 수 있어서)
function* genTasks({ S, wi, steps, mode, change, onlyChar }) {
  const w = S.worlds[wi];
  for (const st of GEN_STEPS.filter(s => steps.includes(s.id))) {
    const impl = STEP_IMPL[st.id];
    const targets = st.scope === 'world' ? [null] : onlyChar != null ? [w.chars[onlyChar]] : w.chars.slice();
    for (const c of targets) {
      const ci = c ? w.chars.indexOf(c) : S.cur.c;
      const ctx = { S, w, wi, c, ci, mode, change };
      yield { st, impl, ctx, label: st.label + (c ? ` · ${c.name}` : ''), skip: impl.skip ? impl.skip(ctx) : '' };
    }
  }
}
function estimateTasks(S, wi, steps, onlyChar) {
  const n = onlyChar != null ? 1 : Math.max(1, S.worlds[wi].chars.length);
  return GEN_STEPS.filter(s => steps.includes(s.id)).reduce((a, s) => a + (s.scope === 'world' ? 1 : n), 0);
}
function applyTask(t, json) {
  let note = t.impl.apply(t.ctx, json);
  const c = t.ctx.c;
  if (c && note.startsWith(c.name + ': ')) note = note.slice(c.name.length + 2);
  return note;
}
function aiBackup(S) { localStorage.setItem(AI_BACKUP_STORE, JSON.stringify(S)); }

// API 방식: 끝까지 자동으로
async function runGeneration(opts) {
  const { S, log, signal, onStep } = opts;
  aiBackup(S);
  let inTok = 0, outTok = 0;
  for (const t of genTasks(opts)) {
    if (signal?.aborted) throw new DOMException('중단', 'AbortError');
    if (t.skip) { log({ label: t.label, state: 'skip', note: t.skip }); continue; }
    const id = log({ label: t.label, state: 'run' });
    try {
      const { json, usage } = await callClaude({ system: AI_SYSTEM, user: t.impl.prompt(t.ctx), schema: t.impl.schema(t.ctx), signal });
      inTok += usage.input_tokens || 0; outTok += usage.output_tokens || 0;
      log({ id, label: t.label, state: 'done', note: applyTask(t, json) });
      onStep && onStep();
    } catch (e) {
      log({ id, label: t.label, state: e.name === 'AbortError' ? 'skip' : 'err', note: e.name === 'AbortError' ? '중단됨' : e.message });
      throw e;
    }
  }
  return { inTok, outTok };
}

// 복사·붙여넣기 방식: 요청문 → (claude.ai 등) → 답 붙여넣기
function pastePrompt(t) {
  const schema = t.impl.schema(t.ctx);
  return `${AI_SYSTEM}

${t.impl.prompt(t.ctx)}

[답변 형식 — 꼭 지켜 주세요]
아래 JSON 스키마에 맞는 JSON 하나만 \`\`\`json 코드블록 하나로 답해라. 앞뒤 설명 문장 금지.
모든 키를 빠짐없이 넣고(키 이름은 스키마 그대로), 쓸 내용이 없으면 빈 문자열 "". 값 안의 줄바꿈은 \\n으로.
스키마:
${JSON.stringify(schema)}`;
}
function parsePasted(text) {
  let t = (text || '').trim();
  if (!t) throw new Error('붙여 넣은 답이 비어 있어요.');
  const m = t.match(/```(?:json)?\s*([\s\S]*?)```/i); if (m) t = m[1];
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('답에서 JSON을 찾지 못했어요. AI 답 전체(코드블록 포함)를 복사해 붙여 넣으세요.');
  try { return JSON.parse(t.slice(a, b + 1)); }
  catch {
    // 흔한 실수: 문자열 안의 실제 줄바꿈 → \n
    try { return JSON.parse(t.slice(a, b + 1).replace(/"(?:[^"\\]|\\.)*"/g, s => s.replace(/\r?\n/g, '\\n'))); }
    catch (e) { throw new Error('JSON 형식이 깨져 있어요. 답이 중간에 끊기지 않았는지 확인하거나, AI에게 "JSON만 다시 보내 줘"라고 해 보세요.'); }
  }
}
function aiRestoreBackup() { try { return JSON.parse(localStorage.getItem(AI_BACKUP_STORE)); } catch { return null; } }
