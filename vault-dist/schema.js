/* 위프·크랙 칸 규격 — 보관함, 위프 패널, 크랙 패널이 함께 써요.
   칸 하나 = { k: 저장 이름, l: 화면 이름, lim: 글자 한도, one: 한 줄 칸, list: 여러 개, max: 최대 개수 } */
const WC = (() => {
  const len = s => [...String(s ?? '')].length;
  const has = s => String(s ?? '').trim() !== '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('ko-KR');

  const KB = { k: 'kb', l: '키워드북', list: [{ k: 'n', l: '제목', one: 1 }, { k: 'k', l: '키워드 (쉼표로 나눠요)', one: 1 }, { k: 't', l: '내용' }], head: 'n', alt: 'k' };
  const TAGS = { k: 'tags', l: '태그', tags: 1 };
  const WHIF_CHAR = [
    { k: 'about', l: '소개' }, { k: 'prompt', l: '프롬프트', lim: 3000 }, KB,
    { k: 'ch', l: '챕터', list: [{ k: 't', l: '제목', one: 1 }, { k: 'x', l: '본문' }, { k: 'p', l: '챕터용 프롬프트 (유저에게 안 보임)', hide: 1 }, { k: 'o', l: '첫 메시지 예시', strs: 1, hide: 1 }], head: 't' },
    { k: 'cmds', l: '명령어', list: [{ k: 'n', l: '이름', one: 1 }, { k: 'r', l: '실행 프롬프트' }, { k: 'd', l: '설명', hide: 1 }], head: 'n' },
    { k: 'note', l: '작가 코멘트' },
    { k: 'rel', l: '관련 콘텐츠 링크', links: 1 },
    { k: 'per', l: '추천 페르소나', list: [{ k: 'n', l: '이름', one: 1 }, { k: 'g', l: '성별', one: 1, hide: 1 }, { k: 'd', l: '설명' }, { k: 'p', l: '플레이 가이드', hide: 1 }], head: 'n' },
    TAGS,
    { k: 'ageAbout', l: '전연령판 소개' }, { k: 'ageNote', l: '전연령판 코멘트' },
    { k: 'sys', l: '상태창 지시문' }, { k: 'sysx', l: '상태창 예시' },
    { k: 'bad', l: '뱃지', list: [{ k: 'n', l: '이름', one: 1 }, { k: 'd', l: '설명', one: 1, hide: 1 }, { k: 'c', l: '조건', hide: 1 }], head: 'n' },
    { k: 'imgs', l: '상황 이미지', imgs: 1 }
  ];
  const WHIF_WORLD = [{ k: 'about', l: '세계관 소개' }, { k: 'prompt', l: '세계관 프롬프트 (작품 설정)' }, KB, { k: 'genre', l: '장르', one: 1 }, TAGS];

  const LV = n => [{ k: `l${n}r`, l: `레벨 ${n} 구간`, one: 1, ph: '예) 25 이상' }, { k: `l${n}t`, l: `레벨 ${n} 전개`, lim: 100 }];
  const STAT = { k: 'stats', l: '스탯', max: 7, head: 'name', list: [{ k: 'name', l: '이름', lim: 10, one: 1 }, { k: 'min', l: '최소', one: 1, s: 1 }, { k: 'max', l: '최대', one: 1, s: 1 }, { k: 'def', l: '시작값', one: 1, s: 1 }, { k: 'unit', l: '단위', lim: 3, one: 1, s: 1 }, { k: 'rule', l: '변동 규칙', lim: 500 }, ...LV(1), ...LV(2), ...LV(3), ...LV(4)] };
  const END = { k: 'endings', l: '엔딩', max: 10, head: 'name', list: [{ k: 'grade', l: '등급', pick: ['N', 'R', 'SR', 'SSR'] }, { k: 'name', l: '이름', lim: 20, one: 1 }, { k: 'turn', l: '턴 조건 (10턴 이상)', one: 1 }, { k: 'stat', l: '스탯 조건', one: 1 }, { k: 'judge', l: '판정 프롬프트', lim: 500 }, { k: 'epi', l: '에필로그', lim: 1000 }, { k: 'hint', l: '힌트', one: 1 }] };
  const CRACK = [
    { k: 'name', l: '크랙 이름', lim: 30, min: 2, one: 1, plain: 1, ph: '2~30자, 특수문자·이모지 안 됨' }, { k: 'line', l: '한 줄 소개', lim: 30, one: 1 },
    { k: 'about', l: '소개 설명', lim: 1000 }, { k: 'main', l: '메인 프롬프트', lim: 7000 },
    { k: 'starts', l: '시작 설정', max: 3, head: 'name', list: [{ k: 'name', l: '이름', one: 1, ph: '유저가 고르는 이름' }, { k: 'situ', l: '시작 상황 (AI가 읽어요)', lim: 1000 }, { k: 'pro', l: '첫 인사말 · 프롤로그' }, { k: 'guide', l: '플레이 가이드 (유저에게만 보여요)' }, { k: 'rec1', l: '추천 답변 1', one: 1 }, { k: 'rec2', l: '추천 답변 2', one: 1 }, { k: 'rec3', l: '추천 답변 3', one: 1 }, STAT, END] },
    { k: 'kb', l: '키워드북', max: 20, head: 'k', list: [{ k: 'k', l: '키워드 (쉼표로 나눠요)', one: 1 }, { k: 't', l: '내용', lim: 400 }] },
    { k: 'shorts', l: '단축어', max: 20, head: 'n', list: [{ k: 'n', l: '이름', lim: 10, one: 1, ph: '/일기' }, { k: 'd', l: '설정', lim: 30, one: 1 }, { k: 't', l: '프롬프트', lim: 400 }] },
    { k: 'events', l: '이벤트', max: 100, head: 'name', tip: '크랙에서 이벤트를 켜면 스탯과 엔딩이 꺼져요. 둘 중 하나만 써요.', list: [{ k: 'name', l: '이름', lim: 20, one: 1 }, { k: 'prev', l: '앞 이벤트', one: 1 }, { k: 'cond', l: '발생 조건 (AI만 봐요)', lim: 200 }, { k: 'hint', l: '힌트', lim: 30, one: 1 }, { k: 'scene', l: '연출', lim: 1000 }, { k: 'prompt', l: '이벤트 프롬프트', lim: 500 }] },
    { k: 'wiki', l: '위키', head: 't', list: [{ k: 't', l: '제목', one: 1 }, { k: 'x', l: '내용', lim: 60000 }] }
  ];

  /* 칸에 글이 있는지 */
  const filled = (d, v) => d.list || d.links || d.imgs || d.tags ? (Array.isArray(v) && v.some(x => typeof x === 'string' ? has(x) : Object.values(x || {}).some(y => Array.isArray(y) ? y.length : has(y)))) : d.strs ? (v || []).some(has) : has(v);
  /* 복사할 글 */
  function text(d, v) {
    if (!filled(d, v)) return '';
    if (d.tags) return v.map(t => '#' + t.replace(/\s+/g, '')).join(' ');
    if (d.links) return v.map(x => (x.t ? x.t + '\n' : '') + x.u).join('\n\n');
    if (d.imgs) return v.map(x => (x.n ? x.n + '\t' : '') + x.u).join('\n');
    if (d.strs) return v.join('\n');
    if (d.list) return v.map((it, i) => `[${i + 1}${it[d.head] ? '. ' + it[d.head] : ''}]\n` + d.list.filter(f => f.k !== d.head && filled(f, it[f.k])).map(f => d.list.length > 2 || f.list ? `${f.l}${f.one ? ': ' : '\n'}${text(f, it[f.k])}` : text(f, it[f.k])).join('\n')).join('\n\n');
    return String(v);
  }
  /* 크랙 화면에 넣을 조각들 */
  function pieces(crack) {
    const P = [], go = (defs, o, pre) => defs.forEach(d => {
      const v = o && o[d.k]; if (!filled(d, v)) return;
      if (d.list) v.forEach((it, i) => go(d.list, it, `${pre}${d.l} ${i + 1} · `)); else P.push({ l: pre + d.l, t: String(v), lim: d.lim || 0 });
    });
    go(CRACK, crack, ''); return P;
  }
  const badName = v => [...new Set([...String(v || '')].filter(c => !/[\p{L}\p{N}\s]/u.test(c)))].join(' ');
  /* 크랙에 올리기 전에 고칠 것 */
  function check(crack) {
    const out = [], go = (defs, o, pre) => defs.forEach(d => {
      const v = o && o[d.k];
      if (d.list) { (v || []).forEach((it, i) => go(d.list, it, `${pre}${d.l} ${i + 1} `)); if (d.max && (v || []).length > d.max) out.push(`${pre}${d.l}은(는) ${d.max}개까지예요 (지금 ${v.length}개)`); return; }
      const n = len(v); if (d.lim && n > d.lim) out.push(`${pre}${d.l} ${num(n)}자 → ${num(n - d.lim)}자 줄여야 해요`);
      if (d.plain && badName(v)) out.push(`${d.l}에 못 쓰는 글자: ${badName(v)}`);
    });
    go(CRACK, crack || {}, ''); return out;
  }
  const READY = [['name', '이름'], ['line', '한 줄 소개'], ['about', '소개'], ['main', '메인'], ['starts', '시작 설정'], ['kb', '키워드북']];
  const ready = crack => READY.map(([k, l]) => [l, filled(CRACK.find(d => d.k === k), (crack || {})[k])]);
  return { len, has, esc, num, WHIF_CHAR, WHIF_WORLD, CRACK, filled, text, pieces, check, ready };
})();
