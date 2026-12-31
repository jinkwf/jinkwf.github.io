/* 캐릭터 제작·검수 공용 데이터 (builder.html, review.html 에서 사용) */

/* 플랫폼별 산출물 규격 (공백 포함 글자수). 0 또는 비어 있으면 제한 없음/미확인.
   출처: Jin_K 캐릭터 제작 AI 협업 지침 v1 (9장) + 각 플랫폼 공식 가이드 (2026년 12월 확인) */
const SPECS = {
  '크랙':     { main: 7000, kwN: 20, kwC: 400, profile: 1000, stN: 7, stName: 10, stRule: 500, stLv: 4, stLvT: 100, enName: 20, enJudge: 500, enEpi: 1000, situN: 80, situName: 10, note: '메인 7,000 · 키워드북 400자×20 · 시작 설정마다 스탯 7개(이름 10자, 변동 규칙 500자, 스탯 레벨 4개·각 100자) · 엔딩(N·R·SR·SSR, 이름 20자, 판정 500자, 에필로그 1,000자) · 상황 이미지·영상 ‘분류_상황’ 10자 이내, 분류+상황 80개 · 소개 1,000자' },
  '위프':     { main: 3000, kwN: 15, kwT: 5, kwC: 300, cmdN: 10, cmdP: 400, profile: 2000, comment: 1000, perN: 3, perS: 350, perG: 300, chapPriv: 300, md: true },
  '젤로':     { main: 20000, kwN: 50, kwT: 5, kwC: 500, cmdN: 10, cmdP: 500, profile: 50000, comment: 1000, intro: 2000, note: '메인=1·2단계(세계관·캐릭터·페르소나·등장인물·챕터) 합계 20,000자' },
  '누아룸':   { main: 30000, kwN: 50, kwT: 8, kwC: 800, cmdN: 30, cmdP: 800, profile: 50000, comment: 10000, intro: 2000, note: '명령어=OOC(설명 120자, 프롬프트 800자)' },
  '나인테일즈': { main: 30000, cmdP: 500, comment: 500, note: '명령어 처리 프롬프트 500자, 제작자의 말 500자' },
  '케이브덕': { profile: 15000, comment: 30000, note: '사용자 별도 설명 15,000자' },
  '팅글':     { main: 50000, md: 'tingle', note: '통합형 프롬프트 50,000자 + 설정집 10,000자 · 소개글은 마크다운(:::details 접기)' },
  '티키타':   { main: 30000, profile: 50000, note: '작품 글자 수 30,000자(스토리 설정·캐릭터·변수 등 합계), 스토리 소개 50,000자 별도. 변수 10개·이름 10자' },
  '매들랭':   { profileHtml: 20000 },
  '기타':     {},
};
const SPEC_LABELS = { main: '메인프롬프트', kwN: '키워드북 개수', kwT: '키워드 트리거 수', kwC: '키워드 내용', cmdN: '명령어 개수', cmdP: '명령어 전용프롬프트', profile: '캐릭터 소개', profileHtml: '소개 HTML', comment: '작가 코멘트', perN: '추천 페르소나 수', perS: '페르소나 설정', perG: '페르소나 플레이 가이드', chapPriv: '챕터 비공개 프롬프트', intro: '도입부 본문', stN: '스탯 개수', stName: '스탯 이름', stLvT: '스탯 레벨 전개', stRule: '스탯 변동 규칙', stLv: '스탯 레벨 수', enName: '엔딩 이름', enJudge: '엔딩 판정 프롬프트', enEpi: '엔딩 에필로그', situN: '상황 분류+상황 수', situName: '상황 이미지 파일 이름' };

/* 세계관 공통 설정집 (3장) */
const WORLD_FIELDS = ['시대·배경', '세력·조직·가문', '제도·규칙·법도', '주요 장소', '공통 NPC', '연표·주요 사건', '용어'];

/* 캐릭터 설정집 체크리스트 (12장) */
const SHEET_GROUPS = [
  { k: '기본', f: ['이름', '나이', '직업·소속', '직위·권한', '별명', '거주', '차량'] },
  { k: '외형', f: ['키', '체형', '헤어', '눈동자', '체향', '패션', '기타 특징', '첫인상'] },
  { k: '성격', f: ['핵심성격', '판단방식', '행동엔진', '욕망', '가치관', '결함·약점', '모순', '갈등반응'] },
  { k: '배경', f: ['가족', '성장환경', '과거', '학력·경력'] },
  { k: '표현', f: ['말투', '호칭(대상별)', '반말·존댓말 기준', '특수 발화법', '대사예시', 'NSFW대사(필요 시)'] },
  { k: '생활', f: ['생활패턴', '취미', '음식·취향', '주량', '흡연', '장소', '소지품·습관'] },
  { k: '관계', f: ['대인관계', '연애관', '관계형성', '질투·갈등·이별·화해', 'BDSM·NSFW', '기존 관계', '{{user}} 감정선'] },
  { k: '페이싱', f: ['초반 기본 거리감', '호의가 드러나는 방식', '노골적 챙김이 나오는 조건', '5장과 다른 예외'] },
  { k: '세계 속 위치', f: ['소문·평판', '주변인물', '조직·사업', '이해관계'] },
  { k: '독립서사', f: ['업무', '생활', '인간관계', '개인목표'] },
  { k: '시스템', f: ['상태창·게이지', '감정 전환조건', '추천페르소나 방향', '도입부 후보'] },
  { k: '다인 봇', multi: true, f: ['인물별 말투 차이', '서로의 호칭', '주도권', '정보 비대칭(누가 무엇을 숨기는지)', '등장 비중 규칙', '화자 표기 규칙'] },
];
const STATUS = { idea: '아이디어', review: '검토안', fixed: '확정' };

/* 설정 변경 시 영향받는 산출물 (1장) */
const ARTIFACTS = ['메인프롬프트', '키워드북', '명령어', '상태창', '도입부', '소개(텍스트/HTML)', '페르소나', '같은 세계관 다른 캐릭터'];

/* ---------- 저장 ---------- */
const CB_STORE = 'jink-char-builder-v1';
const uid = () => Math.random().toString(36).slice(2, 9);
function newChar(name = '새 캐릭터') {
  return { id: uid(), name, multi: false, platforms: ['크랙'], sheet: {}, status: {}, relations: {},
    main: '', keywords: [], commands: [], intros: [], profile: '', profileHtml: '', htmlUrl: '', comment: '', personas: [], media: [], changes: [], review: {}, stats: [], endings: [] };
}
function newWorld(name = '새 세계관') { return { id: uid(), name, common: {}, chars: [newChar()] }; }
function cbDefault() { return { cur: { w: 0, c: 0 }, specPlat: '크랙', worlds: [newWorld('예시 세계관')] }; }
function cbLoad() {
  try {
    const o = JSON.parse(localStorage.getItem(CB_STORE));
    if (o && Array.isArray(o.worlds) && o.worlds.length) return cbFix(o);
  } catch {}
  return cbDefault();
}
function cbFix(o) {
  const d = cbDefault();
  const s = { ...d, ...o };
  if (!s.crackSet) { s.specPlat = '크랙'; s.crackSet = 1; }
  s.worlds = s.worlds.map(w => ({ ...newWorld(), ...w, chars: (w.chars && w.chars.length ? w.chars : [newChar()]).map(c => ({ ...newChar(), ...c })) }));
  if (!s.worlds[s.cur?.w]) s.cur = { w: 0, c: 0 };
  if (!s.worlds[s.cur.w].chars[s.cur.c]) s.cur.c = 0;
  return s;
}
function cbSave(s) { try { localStorage.setItem(CB_STORE, JSON.stringify(s)); } catch {} }

/* ---------- 유틸 ---------- */
const clen = s => [...String(s || '')].length;
const cesc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function specOf(plat) { return SPECS[plat] || {}; }

/* AI 입력용 압축 도우미 (7장): 띄어쓰기·조사 일부 줄이기, 기호 치환. 줄바꿈은 유지 */
function compressText(t, level = 1) {
  let s = String(t || '');
  const rep = [[/있음/g, '有'], [/없음/g, '無'], [/금지/g, '禁'], [/필수/g, '必'], [/\s*->\s*/g, '→'], [/\s*=>\s*/g, '→'],
    [/(\S)\s*그리고\s*/g, '$1·'], [/\s*:\s*/g, ':'], [/\s*\/\s*/g, '/'], [/\s*,\s*/g, ','], [/\s*·\s*/g, '·']];
  rep.forEach(([a, b]) => { s = s.replace(a, b); });
  s = s.split('\n').map(l => l.replace(/[ \t]{2,}/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n');
  if (level >= 2) s = s.split('\n').map(l => /^["'「『]|^\{\{img::/.test(l) ? l : l.replace(/ /g, '')).join('\n');
  return s;
}

/* ---------- 자동 검사 (검수 툴) ---------- */
const AI_FIELDS = ['main', 'keywords', 'commands', 'chapPriv'];
const CLICHES = ['보이니까 말한 거야', '보이니까 말한거야', '티슈', '다 알아', '네 마음', '의미심장', '피식'];
function varIssues(text, aiInput) {
  const out = [];
  const t = String(text || '');
  const bad = [...t.matchAll(/\{+\s*(user|char|유저|캐릭터|User|Char|USER|CHAR)\s*\}+/g)].map(m => m[0]).filter(x => x !== '{{user}}' && x !== '{{char}}');
  if (bad.length) out.push(`변수 표기 오류: ${[...new Set(bad)].join(', ')} → {{user}} / {{char}}`);
  const open = (t.match(/\{\{/g) || []).length, close = (t.match(/\}\}/g) || []).length;
  if (open !== close) out.push(`{{ 와 }} 개수가 다름 ({{ ${open}개, }} ${close}개)`);
  if (aiInput && /(^|[^{가-힣])(유저|여주|남주)(?=[이가을를은는의에도와과랑께]|\s|$)/.test(t)) out.push("AI 입력란에 '유저/여주' 글자 그대로 있음 → {{user}} 사용");
  return out;
}
function clicheIssues(text) {
  const t = String(text || '');
  return CLICHES.filter(c => t.includes(c)).map(c => `클리셰·통찰형 표현 주의: "${c}" (5장)`);
}

/* 캐릭터 하나 전체 검사 → [{lv:'err'|'warn'|'info', area, msg}] */
function reviewChar(world, c, plat) {
  const sp = specOf(plat), R = [];
  const add = (lv, area, msg) => R.push({ lv, area, msg });
  const lim = (area, text, max) => { if (!max) return; const n = clen(text); if (n > max) add('err', area, `${n.toLocaleString()}자 / ${max.toLocaleString()}자 (${(n - max).toLocaleString()}자 초과)`); };

  // 글자수 (13장)
  lim('메인프롬프트', c.main, sp.main);
  if (sp.kwN && c.keywords.length > sp.kwN) add('err', '키워드북', `${c.keywords.length}개 / ${sp.kwN}개`);
  c.keywords.forEach((k, i) => {
    const trig = (k.trig || '').split(',').map(x => x.trim()).filter(Boolean);
    if (sp.kwT && trig.length > sp.kwT) add('err', `키워드 ${i + 1}`, `트리거 ${trig.length}개 / ${sp.kwT}개`);
    if (!trig.length) add('warn', `키워드 ${i + 1}`, '트리거가 비어 있음');
    lim(`키워드 ${i + 1} 내용`, k.content, sp.kwC);
  });
  if (sp.cmdN && c.commands.length > sp.cmdN) add('err', '명령어', `${c.commands.length}개 / ${sp.cmdN}개`);
  c.commands.forEach((m, i) => lim(`명령어 ${m.name || i + 1}`, m.prompt, sp.cmdP));
  lim('캐릭터 소개', c.profile, sp.profile);
  lim('소개 HTML', c.profileHtml, sp.profileHtml);
  lim('작가 코멘트', c.comment, sp.comment);
  if (sp.perN && c.personas.length > sp.perN) add('err', '추천 페르소나', `${c.personas.length}명 / ${sp.perN}명`);
  c.personas.forEach((p, i) => { lim(`페르소나 ${i + 1} 설정`, p.setting, sp.perS); lim(`페르소나 ${i + 1} 플레이 가이드`, p.guide, sp.perG); });
  c.intros.forEach((it, i) => { lim(`도입부 ${i + 1} 본문`, it.body, sp.intro); lim(`도입부 ${i + 1} 비공개 프롬프트`, it.priv, sp.chapPriv); });

  // 크랙 스탯·엔딩·상황 이미지
  if (sp.stN) {
    const st = c.stats || [], en = c.endings || [];
    if (st.length > sp.stN) add('err', '스탯', `${st.length}개 / ${sp.stN}개`);
    st.forEach((t, i) => { if (!(t.name || '').trim()) add('warn', `스탯 ${i + 1}`, '이름이 비어 있음'); lim(`스탯 ${t.name || i + 1} 이름`, t.name, sp.stName); lim(`스탯 ${t.name || i + 1} 변동 규칙`, t.rule, sp.stRule); (t.levels || []).forEach((l, j) => lim(`스탯 ${t.name || i + 1} Lv${j + 1}`, l.t, sp.stLvT)); if (!(t.rule || '').trim()) add('warn', `스탯 ${t.name || i + 1}`, '변동 규칙이 비어 있음'); });
    en.forEach((n, i) => { const a = `엔딩 ${n.name || i + 1}`; lim(`${a} 이름`, n.name, sp.enName); lim(`${a} 판정 프롬프트`, n.judge, sp.enJudge); lim(`${a} 에필로그`, n.epi, sp.enEpi); const tn = parseInt(n.turn, 10); if (!(n.turn || '').trim()) add('err', a, '턴 조건은 필수 (10턴 이상)'); else if (tn && tn < 10) add('err', a, `턴 조건 ${tn}턴 → 10턴 이상`); });
    if (en.length > 10) add('err', '엔딩', `${en.length}개 / 시작 설정마다 10개`);
    const sit = (c.media || []).map(m => (m.situ || '').trim()).filter(Boolean);
    const cats = new Set(sit.map(n => n.split('_')[0])), sits = new Set(sit);
    if (cats.size + sits.size > sp.situN) add('err', '상황 이미지', `분류 ${cats.size} + 상황 ${sits.size} = ${cats.size + sits.size}개 / ${sp.situN}개`);
    sit.forEach(nm => { if (!/^[^_]+_.+$/.test(nm) || [...nm].length > sp.situName) add('warn', '상황 이미지', `"${nm}" → ‘분류_상황’ 꼴, ${sp.situName}자 이내`); });
  }
  // 변수 표기 (7장)
  const vi = (area, text, ai) => varIssues(text, ai).forEach(m => add('warn', area, m));
  vi('메인프롬프트', c.main, true);
  c.keywords.forEach((k, i) => vi(`키워드 ${i + 1}`, k.content, true));
  c.commands.forEach((m, i) => vi(`명령어 ${m.name || i + 1}`, m.prompt, true));
  c.intros.forEach((it, i) => { vi(`도입부 ${i + 1} 본문`, it.body, false); vi(`도입부 ${i + 1} 비공개 프롬프트`, it.priv, true); vi(`도입부 ${i + 1} 상태창`, it.status, false); });
  [['캐릭터 소개', c.profile], ['작가 코멘트', c.comment]].forEach(([a, t]) => { vi(a, t, false); if (/\{\{char\}\}/.test(t || '')) add('info', a, '유저에게 보이는 글에는 {{char}} 대신 캐릭터 이름을 쓰는 것이 기본 (7장)'); });

  // 클리셰 (5장)
  c.intros.forEach((it, i) => clicheIssues(it.body).forEach(m => add('warn', `도입부 ${i + 1}`, m)));
  clicheIssues(c.main).forEach(m => add('info', '메인프롬프트', m));

  // 설정 상태 (1장)
  c.changes.filter(x => !x.done).forEach(x => add('err', '설정 변경', `미반영: ${x.before || '?'} → ${x.after || '?'} (${(x.affected || []).join(', ') || '영향 산출물 미지정'})`));
  const notFixed = SHEET_GROUPS.filter(g => !g.multi || c.multi).filter(g => g.f.some(f => (c.sheet[g.k + '.' + f] || '').trim()) && c.status[g.k] !== 'fixed').map(g => g.k);
  if (notFixed.length) add('info', '설정집', `확정 표시가 안 된 항목: ${notFixed.join(', ')}`);

  // 다인 봇 (6장)
  if (c.multi) ['인물별 말투 차이', '정보 비대칭(누가 무엇을 숨기는지)', '화자 표기 규칙'].forEach(f => { if (!(c.sheet['다인 봇.' + f] || '').trim()) add('warn', '다인 봇', `"${f}" 비어 있음`); });

  // 세계관 교차 (3장)
  world.chars.filter(o => o.id !== c.id).forEach(o => {
    const ab = (c.relations[o.id] || '').trim(), ba = (o.relations[c.id] || '').trim();
    if (ab && !ba) add('warn', '관계', `${c.name}→${o.name}은 있는데 ${o.name}→${c.name}이 비어 있음 (양방향 작성)`);
    if (!ab && ba) add('warn', '관계', `${o.name}→${c.name}은 있는데 ${c.name}→${o.name}이 비어 있음 (양방향 작성)`);
  });

  // 필수 산출물 비어 있음
  if (!c.main.trim()) add('info', '메인프롬프트', '아직 비어 있음');
  if (!c.intros.length) add('info', '도입부', '아직 없음');
  if (sp.md && /<\w+[^>]*>/.test(c.profile)) add('warn', '캐릭터 소개', `${plat}는 마크다운만 가능한데 HTML 태그가 있음`);
  if (sp.md && /(?<!!)\[[^\]]+\]\([^)]+\)/.test(c.profile)) add('warn', '캐릭터 소개', `${plat}에서 링크 [글자](주소)는 작동 안 함 → > 인용구 안에 주소`);
  if (sp.md === 'tingle' && /:::fold/.test(c.profile)) add('warn', '캐릭터 소개', '팅글 접기는 :::fold 가 아니라 :::details 제목');
  return R;
}

/* 13장 제출 전 확인 (수동 체크) */
const MANUAL_CHECKS = [
  '최신 지시·확정 설정·실제 적용본과 일치한다',
  '설정 변경이 모든 관련 산출물에 반영됐고 미반영 표시가 없다',
  '같은 세계관 다른 캐릭터와 나이·연도·호칭·사건이 충돌하지 않는다',
  '도입부·대사가 호감 페이싱 기본값과 맞는다 (초반 다정·통찰 과다 없음)',
  '결함이 순화되지 않았다 (임의 반성·사과·트라우마 변명 없음)',
  '캐릭터가 아는 정보에 근거가 있다 (독심술식 서술 없음)',
  '도입부가 {{user}}의 행동·대사·감정을 확정하지 않고 반응할 지점에서 끝난다',
  '다인 봇이면 말투 구분·화자 표기·정보 비대칭이 지켜진다',
  '변수·출력 형식·글자수·공개/비공개 정보 구분을 확인했다',
  '메인↔키워드북↔명령어 분배가 맞다 (상시 행동규칙은 메인에)',
  '실제 채팅 테스트를 했다 (안 했으면 안정성을 단정하지 않기)',
];
