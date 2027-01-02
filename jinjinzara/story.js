/* 이야기(소설 글·캐릭터 채팅·첫 메시지) → 웹툰 대본
   - 대사는 말풍선으로, “그가 낮게 말했다” 같은 지문은 말투와 표정으로, 행동 묘사는 그림으로 옮겨요
   - 나레이션은 장면 소개와 속마음처럼 그림으로 못 보여 주는 것만 남겨요
   - {{user}}·{{char}}를 이름으로 바꿀 때 은/는, 이/가, 을/를을 이름에 맞춰요 */

/* ---------- 조사 ---------- */
function jongOf(w){ const ch = String(w).trim().slice(-1), c = ch.charCodeAt(0) - 0xAC00; if (c >= 0 && c <= 11171) return c % 28; if (/[0-9]/.test(ch)) return { 0:21, 1:8, 3:16, 6:1, 7:8, 8:8 }[ch] || 0; return /[lmnr]/i.test(ch) ? (/[lr]/i.test(ch) ? 8 : 16) : 0; }
function fixJosa(name, run){
  const j = jongOf(name), pick = (a, b) => j ? a : b; let m;
  if (/^(은|는)$/.test(run)) return pick('은','는');
  if (/^(이|가)$/.test(run)) return pick('이','가');
  if (/^(을|를)$/.test(run)) return pick('을','를');
  if (/^(과|와)$/.test(run)) return pick('과','와');
  if (/^(아|야)$/.test(run)) return pick('아','야');
  if ((m = run.match(/^(으로|로)(부터|서|서는|써|는|도|만|까지)?$/))) return (j && j!==8 ? '으로' : '로') + (m[2]||'');
  if ((m = run.match(/^이?(랑|라|라고|라는|라면|란|나|든|든지|라도|라서|라며|라니|며|여)$/)) && run!=='나' && run!=='며') return pick('이','') + m[1];
  if ((m = run.match(/^(이었|였)(.*)$/))) return pick('이었','였') + m[2];
  if (!j && (m = run.match(/^이(가|는|를|도|한테|에게|의|만|랑|와)$/))) return m[1];
  return run;
}
/* 글 속의 from을 to로 바꾸면서 뒤에 붙은 조사를 맞춰요 */
function putName(text, from, to){
  if (!from || !to || from===to) return text;
  const e = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return String(text).replace(new RegExp(e + '(?:(은|이|을|와|과)\\((?:는|가|를|과|와)\\))?([가-힣]*)', 'g'), (m, both, run)=>to + (both ? fixJosa(to, both) + run : fixJosa(to, run)));
}
function applyNameMap(text, map){ for (const [from, to] of Object.entries(map||{}).sort((a,b)=>b[0].length - a[0].length)) text = putName(text, from, to); return text; }

/* ---------- 나오는 사람 찾기 ---------- */
const SURNAME = '김이박최정강조윤장임한오서신권황안송류유전홍고문양손배백허남심노하곽성차주우구민진지엄채원천방공현함변염여추도소석선설마길연위표명기반왕금옥육인맹제모탁국어은편용예경봉사부가복태목계피두감호음빈동온남궁서문황보제갈사공선우';
const NOT_NAME = new Set(('그녀 그들 사람 남자 여자 당신 우리 자신 시선 목소리 손가락 공간 공기 거리 순간 이곳 그곳 저곳 세계 세상 기억 마음 생각 얼굴 눈동자 입술 어깨 머리 손목 손등 손끝 발끝 바닥 천장 복도 건물 가로등 풍경 기숙사 게이트 던전 센터 가이드 에스퍼 헌터 길드 능력 파장 수치 위험도 정적 침묵 고요 바람 어둠 달빛 햇살 그림자 온기 체온 숨결 심장 이마 미소 표정 눈물 상처 핏자국 옷차림 정장 의자 소파 침대 문자 전화 휴대폰 메시지 화면 차량 매니저 스케줄 촬영 오늘 내일 어제 아침 저녁 새벽 오후 오전 시간 하루 이름 대답 질문 관계 사이 모습 소리 냄새 향기 이유 사실 상태 경우 정도 마지막 처음 이번 다음 모두 누구 무언가 아무 하나 둘 셋 가지 조금 지금 여기 거기 저기 이것 그것 저것 선배 후배 형 누나 오빠 언니 동생 엄마 아빠 사내 소년 소녀 아이 노인 상대 친구 애인 연인 남편 아내 주인 손님 직원 사장 회장 대표 팀장 실장 부장 선생 교수 학생 의사 기사 병사 왕자 공주 황제 폐하 전하 각하 공작 백작 신부 괴물 악마 천사 신 고양이 강아지 늑대 여우 편의점 카페 학교 교실 옥상 병원 회사 사무실 대표실 격리구역 매칭실 태블릿 시계 철문 공백 장면 이야기 분위기 눈빛 시야 구두 안경 반지 가죽 대리석 인벤토리 진심 경멸 경계심 긴장 갈망 두려움 분노 슬픔 기쁨 사랑 존재 현실 기적 눈망울 넝쿨 나비 장미 타투 쇄골 꽃향기 금속 인기척 뒤 앞 옆 위 아래 안 밖 속 중 전 후 때 말 일 것 수 곳 몸 손 발 눈 코 입 귀 목 등 팔 다리 가슴 허리 무릎 문 창 벽 길 물 불 빛 피 땀 숨 꿈 밤 낮 비').split(' '));
function findPeople(text){
  const src = String(text).replace(/```[\s\S]*?(```|$)/g, ' '), map = new Map();
  const add = (n, sure, k=1) => { const o = map.get(n) || { name:n, n:0, sure:false, josa:new Set() }; o.n += k; o.sure = o.sure || sure; map.set(n, o); return o; };
  const label = new Map(); for (const m of src.matchAll(/^\s*\[?([가-힣A-Za-z]{1,10})\]?\s*[:：|]\s*\S/gm)) if (!STATUS_LABEL.test(m[1]) && !NOT_NAME.has(m[1]) && !/^(오전|오후|https?|나레이션|독백|자막|효과음|장면|그림|비율|컷)$/i.test(m[1])) label.set(m[1], (label.get(m[1])||0) + 1);
  label.forEach((k, n)=>{ if (k > 1 || (n.length===3 && SURNAME.includes(n[0]))) add(n, true, k*2); });
  for (const m of src.matchAll(/(?<![가-힣])([가-힣]{2,5}?)(은|는|이|가|을|를|의|에게|한테|와|과|도)(?=[\s,.!?…]|$)/g)){
    const n = m[1]; if (NOT_NAME.has(n) || n.length > 4 || /(하|되|있|없|같|했|었|았|겠|는|은|던|들|것|적|음|함|지|기|게|면|서|고|며|려|도|만|까지|부터|처럼)$/.test(n) && !(n.length===3 && SURNAME.includes(n[0]) && n!=='그리고')) continue;
    add(n, false).josa.add(m[2].replace('는','은').replace('가','이').replace('를','을').replace('과','와'));
  }
  const all = [...map.values()], out = [];
  for (const o of all){
    const full = o.name.length===3 && SURNAME.includes(o.name[0]), short = all.find(x=>x.name.length===2 && o.name.endsWith(x.name));
    if (o.sure || (full && (o.n >= 3 || (o.n >= 2 && o.josa.size >= 2) || (short && short.n >= 1)))) out.push({ name:o.name, n:o.n + (short ? short.n : 0), sure:true });
    else if (o.name.length <= 4 && o.n >= 4 && o.josa.size >= 3) out.push({ name:o.name, n:o.n, sure:false });
  }
  return out.filter(o=>!out.some(x=>x!==o && x.name.length > o.name.length && x.name.endsWith(o.name))).sort((a,b)=>b.n - a.n).slice(0, 8);
}
/* 글에 있는 자리표시자 */
const placeholders = text => [...new Set([...String(text).matchAll(/\{\{\s*(user|char)\s*\}\}|<(user|char)>/gi)].map(m=>m[0]))];

/* ---------- 상태창 읽기 ---------- */
const WEATHER = [[/맑음|쾌청|화창/,'sunny, clear sky'],[/흐림|구름/,'cloudy sky'],[/미세먼지|황사|매연/,'smog'],[/폭우|장대비|소나기|^비$|비 ?옴|비가|빗/,'rain'],[/눈보라/,'blizzard, snow'],[/^눈$|눈 ?옴|함박눈|눈이/,'snow'],[/안개/,'fog'],[/천둥|번개|뇌우/,'lightning, storm'],[/바람|강풍/,'wind']];
const hourTags = h => h < 5 ? 'night' : h < 7 ? 'dawn' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 19 ? 'sunset' : 'night';
function readStatus(text, hints){
  const clean = stripMd(text);
  for (const raw of clean.split('\n')){
    const l = raw.trim().replace(/^\*+|\*+$/g, '').trim(); if (!l) continue;
    const br = l.match(/^\[\s*(.+?)\s*\]$/), parts = (br ? br[1] : l).split(/\s*[|｜·ㅣ]\s*|(?<=[가-힣0-9)\]\s])I(?=\s)\s*|\s+l\s+/).map(x=>x.trim()).filter(Boolean);
    const dated = /\d{2,4}\s*년|\d+\s*월\s*\d+\s*일|^\[?\d{4}[-./]\d|\d{1,2}\s*:\s*\d{2}|\d{1,2}\s*시/.test(l) && (br || parts.length >= 2);
    if (dated && !hints.date && !hints.time) for (const part of parts){
      const d = part.match(/(?:\d{2,4}\s*년\s*)?\d{1,2}\s*월\s*\d{1,2}\s*일|\d{4}[-./]\d{1,2}[-./]\d{1,2}/), t = part.match(/(\d{1,2})\s*(?:시|:\s*\d{2})/), w = WEATHER.find(([re])=>re.test(part) && part.length <= 8), tm = TIME_MAP.find(([re])=>re.test(part) && part.length <= 6);
      if (d) hints.date = d[0].replace(/\s+/g,' ');
      if (t && +t[1] < 25){ let hr = +t[1]; if (/오후/.test(part) && hr < 12) hr += 12; hints.hour = hr; hints.time = (/오전|오후/.exec(part)||[''])[0] + `${t[1]}시`; hints.timeTags = hourTags(hr); }
      else if (!d && tm && !hints.time){ hints.time = part; hints.timeTags = tm[1].split(',')[0]; }
      else if (w) hints.weather = w[1];
      else if (!d && !hints.place && part.length <= 24 && /[가-힣]/.test(part) && !/[:：!！?？%]|\p{Extended_Pictographic}|\{\{/u.test(part)) hints.place = part;
    }
    const sm = l.match(/^(?:📃\s*[:：]?|요약\s*[:：]|대화요약\s*[:：])\s*(.+)$/u); if (sm && !/대화\s*요약|^\*?\(/.test(sm[1])) hints.summary.push(sm[1].replace(/\*/g,''));
    const pl = l.match(/^(?:📍\s*)?(?:현재\s*)?(위치|장소|location)\s*[:：]\s*(.+)$/iu); if (pl) hints.place = pl[2].replace(/\s*[\(（].*?[\)）]\s*$/,'').trim();
    const we = l.match(/^👔\s*[:：]?\s*(.+)$/u); if (we && !/옷차림과\s*자세/.test(we[1])) hints.acts.push('옷차림: ' + we[1]);
    for (const seg of l.replace(/^👔\s*[:：]?\s*/u,'').split(/\s+[I|｜]\s+/)){ const wm = seg.match(/^([가-힣A-Za-z]{1,10})\s*[-–]\s*(.+)$/), c = wm && castByName(wm[1]);
      if (c && !/옷차림과\s*자세/.test(wm[2])){ const t = []; for (const [re, tags, kind] of koRules()) if (kind==='char' && re.test(wm[2])) t.push(...tags.split(', ')); if (/(넝마|찢)/.test(wm[2])) t.push('torn clothes'); hints.wear = hints.wear || {}; hints.wear[c.name.trim()] = [...new Set([...(hints.wear[c.name.trim()]||[]), ...t])]; } }
    const act = l.match(/^([가-힣A-Za-z]{2,8})\s*[:：]\s*(.+)$/); if (act && castByName(act[1]) && !/^\d+\s*%/.test(act[2])) hints.acts.push(`${castByName(act[1]).name.trim()}: ${act[2]}`);
  }
}
/* 백틱으로 감싼 글이 무엇인지: status(상태창) · chat(문자·톡) · note(그 밖의 글) */
function fenceKind(t){
  const ls = stripMd(t).split('\n').map(x=>x.trim()).filter(x=>x && !/^_{3,}$|^-{3,}$/.test(x)); if (!ls.length) return 'none';
  if (/위험도|호감도|애정도|신뢰도|👔|📃|💭|💬|📍|폭주|안정도|스캔들|요약|레벨|HP|MP/u.test(t) || /^\[?\*{0,2}\[?\s*\d{2,4}\s*(년|[-./]\d)/.test(ls[0])) return 'status';
  if (ls.every(l=>/^[가-힣A-Za-z]{1,10}\s*[|｜:：]\s*\S/.test(l))) return 'chat';
  return ls.length===1 && ls[0].length < 12 ? 'none' : 'note';
}
const chatLines = t => stripMd(t).split('\n').map(x=>x.trim().match(/^([가-힣A-Za-z]{1,10})\s*[|｜:：]\s*(.+?)(?:\s*[I|]\s*\d{1,2}:\d{2})?$/)).filter(Boolean).map(m=>({ who:m[1], text:m[2].trim() }));
const shortDate = d => String(d||'').replace(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/, '$1년 $2월 $3일');
const captionOf = h => [[shortDate(h.date), h.time].filter(Boolean).join(' '), h.place].filter(Boolean).join(' · ');

/* ---------- 한국어 묘사 → 그림 태그 ---------- */
const KO_MORE = [
  [/대표실|회장실|사장실|집무실|사무실/,'office','place'],[/격리구역|격리실|수용실/,'cell, concrete wall, metal door','place'],[/매칭실|실험실|연구실|검사실/,'laboratory, white room','place'],[/^길$|길 위|길거리|길가|길 한복판|이면도로/,'street, city','place'],
  [/도심|빌딩 숲|고층/,'city, skyscraper','place'],[/한복판|보도블록|아스팔트|횡단보도|인도 위/,'street, city','place'],[/게이트(가|이|를|는)? ?(열|터졌|앞|너머|생)|균열/,'portal (object), cracked space','scene'],[/한강/,'river, bridge, cityscape','place'],[/기숙사|하숙집|자취방|원룸|침실/,'bedroom, indoors','place'],[/방 안|방 한가운데|방문/,'indoors, room','room'],
  [/클럽|스테이지/,'nightclub, neon lights','place'],[/체육관|농구장/,'gymnasium','place'],[/운동장/,'school yard','place'],[/버스/,'bus interior','place'],[/차량|뒷좌석|차 뒷/,'car interior, backseat','place'],[/신전|제단/,'temple, altar','place'],[/저택|응접실/,'mansion, living room','place'],[/성벽|성문/,'castle','place'],[/분장실|대기실/,'dressing room, mirror','place'],[/촬영장|세트장/,'film set','place'],
  [/(?:^|\s)(?:깊은 |늦은 |어두운 )?(?:한밤|심야|밤)(?=[\s,.]|에|이|의|$)/,'night','time'],[/의자/,'chair','scene'],[/소파/,'couch','scene'],[/책상|테이블/,'table','scene'],[/철문|문이 (거칠게 |벌컥 |천천히 |쾅 )?열/,'door, open door','scene'],[/문을 (열|닫)/,'door','scene'],[/스파크|전류/,'electricity','scene'],[/넝쿨|덩굴/,'vines','scene'],[/장미/,'rose','scene'],[/나비/,'butterfly','scene'],[/먼지가|먼지 ?(구름|바람)/,'dust','scene'],[/잔해|무너진/,'rubble','scene'],[/가로등/,'lamppost','scene'],
  [/앉아|앉았|앉은|앉는|걸터앉/,'sitting','char'],[/서 있|서서|멈춰 섰|우뚝 섰|일어났|일어섰|몸을 일으/,'standing','char'],[/누워|드러누|드러눕/,'lying, on back','char'],[/엎드려|엎드린|엎어졌|엎어진|고꾸라/,'lying, on stomach','char'],[/쓰러졌|쓰러진|쓰러져/,'lying, on ground','char'],[/웅크리|웅크린/,'hugging own legs, sitting','char'],[/쭈그려|쪼그려/,'squatting','char'],[/한쪽 무릎을 (굽|꿇)/,'on one knee','char'],[/기대어|기댄 채|기대고/,'leaning back','char'],[/상체를 (틀|숙|기울)/,'leaning forward','char'],[/다리를 꼬/,'crossed legs','char'],
  [/턱짓/,'chin up, looking at another','char'],[/고개를 들/,'looking up','char'],[/고개를 젓|고개를 저/,'looking away, frown','char'],[/고개를 끄덕/,'nodding','char'],[/고개를 기울|고개를 갸웃/,'head tilt','char'],[/훑었|훑어|위아래로/,'looking at another, looking down','char'],[/시선을 (옮|돌)/,'looking away','char'],[/힐끔|곁눈/,'sideways glance','char'],[/바닥만|땅만/,'looking down','char'],[/눈을 가늘/,'narrowed eyes','char'],[/눈을 부릅/,'wide-eyed, glaring','char'],[/눈을 크게|눈이 커/,'wide-eyed, surprised','char'],[/휘어지게 접|눈웃음/,'smile, half-closed eyes','char'],
  [/능글맞|능글거/,'smirk','char'],[/경멸|혐오|벌레 보듯|썩은 생선/,'disgust, glaring','char'],[/비릿하게|입꼬리를/,'smirk','char'],[/무미건조|건조하게|무심하게|차갑게|싸늘/,'expressionless','char'],[/이를 악물|어금니/,'clenched teeth','char'],[/거칠게 숨|숨을 몰아|헐떡/,'heavy breathing, parted lips, sweat','char'],[/입술을 (깨물|짓씹)/,'biting own lip','char'],[/얼굴을 붉|귀 끝이 붉|볼이 붉/,'blush','char'],[/정색/,'serious','char'],[/의아|어리둥절/,'confused','char'],
  [/한숨/,'sigh','char'],[/(?<![가-힣])시가(를|에| )/,'cigar','char'],[/태블릿/,'tablet pc','char'],[/손목시계|시계를/,'wristwatch','char'],[/안경 너머|안경을 (고쳐|밀어|쓸어)/,'adjusting eyewear, glasses','char'],[/메신저|톡을|문자를|화면만|화면을/,'holding phone, looking at phone','char'],[/커피/,'holding cup, coffee','char'],[/머리를 (쓸어|헝클|긁)/,'hand in own hair','char'],[/주머니에/,'hand in pocket','char'],[/팔짱/,'crossed arms','char'],[/손을 흔들/,'waving','char'],[/손을 내밀/,'outstretched hand','char'],[/삿대질|손가락질|가리키/,'pointing','char'],[/인형을/,'holding stuffed toy','char'],[/다가왔|다가갔|다가가|다가와|걸어왔|걸어갔/,'walking','char'],[/들어서자|들어섰|들어왔/,'walking, entering room','char'],[/돌아섰|등을 돌/,'from behind, looking back','char'],[/재채기/,'sneezing','char'],
  [/피투성이|피가 묻|핏자국|피와 먼지|피를 뒤집어/,'blood on clothes, blood on face, injury','char'],[/찢겨진|찢어진|넝마/,'torn clothes','char'],
  [/턱(을| 끝을) (잡|쥐|들어|움켜|치켜)/,"hand on another's chin",'contact'],[/뺨을 (거칠게 )?(쥐|잡|감싸|어루만|쓸|쓰다듬)/,"hand on another's cheek",'contact'],[/머리를 (툭|헝클|쓰다듬)/,"hand on another's head",'contact'],[/손을 (겹|포개)/,"hand on another's hand",'contact'],[/옷깃|옷자락을 (잡|쥐|붙)/,"grabbing another's clothes",'contact'],[/팔을 (잡|붙잡|낚아)/,"grabbing another's arm",'contact'],[/어깨를 (감싸|두르|안)/,"arm around another's shoulder",'contact'],[/허리를 (끌어|당겨|감)/,"arm around another's waist",'contact'],[/(등 뒤로|뒤에서) (끌어)?안/,'hug from behind','contact']
];
let _rules = null; const koRules = () => _rules || (_rules = [...KO_MORE, ...DICT]);
/* 이 태그가 장소·시간·날씨 가운데 무엇인지 */
const _kind = {}; function tagKind(t){ if (t in _kind) return _kind[t]; const r = koRules().find(([,tags,k])=>/^(place|room|time|weather|env)$/.test(k) && tags.split(', ').includes(t)); return _kind[t] = r ? (r[2]==='room' ? 'place' : r[2]==='env' ? 'place' : r[2]) : TIME_TAGS.includes(t) ? 'time' : ''; }
/* 생김새·옷 */
const LOOK_KO = [
  [/흑발|검은 ?머리|까만 ?머리|검정 ?머리/,'black hair'],[/백발|하얀 ?머리|흰 ?머리/,'white hair'],[/은발|은색 ?머리/,'silver hair'],[/금발|노란 ?머리/,'blonde hair'],[/갈발|갈색 ?머리|밤색 ?머리/,'brown hair'],[/적발|빨간 ?머리|붉은 ?머리/,'red hair'],[/청발|파란 ?머리|푸른 ?머리/,'blue hair'],[/분홍 ?머리|핑크 ?머리/,'pink hair'],[/회색 ?머리|잿빛 ?머리|애쉬/,'grey hair'],[/보라 ?머리|보라색 ?머리/,'purple hair'],[/초록 ?머리|녹색 ?머리/,'green hair'],[/주황 ?머리/,'orange hair'],[/투톤/,'two-tone hair'],
  [/장발|긴 ?머리/,'long hair'],[/중단발|어깨까지/,'medium hair'],[/단발/,'short hair, bob cut'],[/짧은 ?머리|숏컷|투블럭/,'short hair'],[/곱슬|웨이브/,'wavy hair'],[/생머리|직모/,'straight hair'],[/포니테일|묶은 ?머리|머리를 묶/,'ponytail'],[/땋은/,'braid'],[/앞머리|덮은 ?머리/,'bangs'],[/깐 ?머리|올백|넘긴 ?머리/,'hair slicked back'],[/헝클|부스스/,'messy hair'],[/울프컷/,'wolf cut'],
  [/검은 ?(눈|눈동자)|흑안/,'black eyes'],[/갈색 ?(눈|눈동자)|갈안/,'brown eyes'],[/파란 ?(눈|눈동자)|푸른 ?(눈|눈동자)|벽안|청안/,'blue eyes'],[/초록 ?(눈|눈동자)|녹색 ?(눈|눈동자)|녹안/,'green eyes'],[/붉은 ?(눈|눈동자)|빨간 ?(눈|눈동자)|적안/,'red eyes'],[/금색 ?(눈|눈동자)|금안|황금 ?(눈|눈동자)/,'yellow eyes'],[/보라 ?(눈|눈동자)|보라색 ?(눈|눈동자)|자색 ?(눈|눈동자)|자안/,'purple eyes'],[/회색 ?(눈|눈동자)|잿빛 ?(눈|눈동자)|회안/,'grey eyes'],[/분홍 ?(눈|눈동자)|핑크 ?눈/,'pink eyes'],[/오드아이/,'heterochromia'],[/날카로운 ?눈|사나운 ?눈|매서운 ?눈/,'sharp eyes, tsurime'],[/처진 ?눈|순한 ?눈/,'tareme'],[/다크서클/,'bags under eyes'],[/속눈썹/,'long eyelashes'],
  [/안경/,'glasses'],[/피어싱|귀걸이/,'earrings, ear piercing'],[/문신|타투/,'tattoo'],[/흉터/,'scar'],[/눈물점|눈 밑 점/,'mole under eye'],[/점이 있/,'mole'],[/수염/,'facial hair'],[/주근깨/,'freckles'],[/초커|목줄/,'choker'],[/목걸이/,'necklace'],[/반지/,'ring'],[/장갑/,'gloves'],[/모자/,'hat'],[/마스크/,'mask'],[/안대/,'eyepatch'],[/뿔/,'horns'],[/꼬리/,'tail'],[/날개/,'wings'],[/고양이 ?귀/,'cat ears'],[/늑대 ?귀/,'wolf ears'],[/토끼 ?귀/,'rabbit ears'],
  [/근육질|근육|탄탄|다부진|몸이 좋/,'muscular'],[/마른|호리|날씬|슬림/,'slim'],[/장신|키가 큰|키 큰|큰 ?키/,'tall'],[/작은 ?키|아담/,'petite'],[/어깨가 넓|넓은 ?어깨/,'broad shoulders'],[/창백|하얀 ?피부|흰 ?피부/,'pale skin'],[/구릿빛|까무잡잡|태닝|어두운 ?피부/,'tan, dark skin'],
  [/검은 ?정장|블랙 ?수트/,'black suit, white shirt, black necktie'],[/쓰리 ?피스/,'three-piece suit, vest, necktie'],[/정장|수트|슈트/,'suit, white shirt, necktie'],[/흰 ?셔츠|하얀 ?셔츠|와이셔츠/,'white shirt, collared shirt'],[/검은 ?셔츠/,'black shirt, collared shirt'],[/셔츠/,'collared shirt'],[/교복/,'school uniform, blazer, necktie'],[/전투복|전술복/,'tactical clothes, combat uniform'],[/군복/,'military uniform'],[/제복/,'uniform, military uniform'],[/가죽 ?(재킷|자켓)/,'leather jacket'],[/(재킷|자켓)/,'jacket'],[/코트/,'coat'],[/후드|후디/,'hoodie'],[/니트|스웨터/,'sweater'],[/가디건/,'cardigan'],[/목폴라|터틀넥/,'turtleneck'],[/반팔|티셔츠/,'t-shirt'],[/한복|도포|철릭/,'hanbok'],[/찢어진|찢긴|넝마|해진/,'torn clothes'],[/피투성이|피 묻은/,'blood on clothes'],[/젖은/,'wet'],[/망토|케이프/,'cape'],[/로브/,'robe'],[/갑옷/,'armor'],[/가운/,'white coat'],[/앞치마/,'apron'],[/드레스/,'dress'],[/치마|스커트/,'skirt'],[/원피스/,'dress'],[/청바지/,'jeans'],[/슬랙스|바지/,'black pants'],[/넥타이/,'necktie'],[/트레이닝|츄리닝|추리닝/,'track suit'],[/유니폼/,'sportswear'],[/잠옷|파자마/,'pajamas'],
  [/소년/,'young man'],[/중년/,'mature male'],[/미남|미인|잘생/,'handsome']
];
const hasKo = t => /[가-힣]/.test(t||'');
/* 한국어 생김새 → 태그. rest = 바꾸지 못한 말 */
function lookTags(text, gender){
  const out = [], rest = []; if (gender==='boy') out.push('1boy'); else if (gender==='girl') out.push('1girl');
  for (const part of String(text||'').split(/[,\n/·]+|(?<=[가-힣])\.\s*/).map(x=>x.trim()).filter(Boolean)){
    if (!hasKo(part)){ out.push(...part.split(',').map(x=>x.trim())); continue; }
    let s = part, hit = false; for (const [re, tags] of LOOK_KO) if (re.test(s)){ hit = true; out.push(...tags.split(', ')); s = s.replace(new RegExp(re.source, 'g'), ' '); }
    if (/^(남|남자|남성)$/.test(part)){ out.unshift('1boy'); hit = true; } if (/^(여|여자|여성)$/.test(part)){ out.unshift('1girl'); hit = true; }
    if (!hit && !/^\d+\s*(세|살|cm)|^키\s*\d/.test(part)) rest.push(part);
  }
  return { tags: [...new Set(out.filter(t=>!/^(1boy|1girl)$/.test(t) || t===(out.find(x=>/^(1boy|1girl)$/.test(x)))))].join(', '), rest };
}

/* ---------- 말투·표정 ---------- */
const SAYING = /(말했|말하|물었|묻는|되물|답했|대답|속삭|외쳤|소리쳤|소리를 질|고함|중얼|읊조|쏘아붙|덧붙|내뱉|뱉었|뱉어|입을 (열|뗐|떼)|운을 (뗐|떼)|말을 (이|건|걸|꺼)|말문|목소리로|낮게 (말|웃)|으르렁|비아냥|빈정|질문을|한마디|첫마디|불렀다|투덜|타박|재촉|경고했|선언했|부탁했|고백했|사과했|읊었)/;
const KIND_KO = [[/(외쳤|소리쳤|소리를 질|고함|버럭|악을 썼|절규)/,'shout'],[/(속삭|귓가에|나지막|나직|작은 목소리|작게 말|조용히 말|중얼)/,'whisper'],[/(떨리는 목소리|목소리가 떨|말을 더듬|더듬거|울먹)/,'tremble'],[/(전화 너머|수화기|스피커|무전|통화)/,'phone']];
const EXPR = /smile|smirk|grin|angry|glaring|sad|tears|crying|surprised|frown|disgust|expressionless|blush|nervous|scared|serious|laugh|embarrassed|flustered|clenched teeth|confused|tired|closed eyes/;
function moodTags(t, kind){
  if (/꺼져|씨발|시발|ㅅㅂ|닥쳐|닥치|미쳤|죽여|젠장|빌어먹|지랄|감히|역겹|토할/.test(t)) return 'angry, glaring';
  if (kind==='shout') return 'open mouth, shouting';
  if (/하하|ㅋㅋ|ㅎㅎ|큭|푸흡|재밌|재미있|웃기/.test(t)) return 'smirk';
  if (/사랑|좋아해|예쁘|귀엽|귀여/.test(t)) return 'light smile, blush';
  if (/미안|보고 싶|그리웠|제발|가지 마|떠나지|잘못했/.test(t)) return 'sad';
  if (/^뭐\?|뭐라고|설마|진짜\?|어떻게|\?!|!\?|말도 안/.test(t)) return 'surprised';
  if (kind==='tremble' || /^\s*(\.{3}|…)|저\s*(\.{3}|…)|([가-힣]),\s?\3/.test(t)) return 'nervous';
  return 'parted lips';
}

/* ---------- 말풍선 한 개 분량으로 나누기 ---------- */
function sayChunks(text, max=30){
  const sents = String(text).replace(/\s+/g,' ').trim().split(/(?<=[.!?…~])\s+(?=[^.!?…~])/).filter(Boolean), out = []; let cur = '';
  for (const s of sents){
    if (cur && (cur + ' ' + s).length > max){ out.push(cur); cur = ''; }
    if (s.length > max + 8){ if (cur){ out.push(cur); cur = ''; } const ps = piecesOf(s, max); out.push(...ps.slice(0, -1)); cur = ps[ps.length-1]; } else cur = cur ? cur + ' ' + s : s;
  }
  if (cur) out.push(cur); return out;
}
/* 나레이션: 58자까지는 한 상자, 더 길면 두 상자 */
function narPieces(s){
  if (s.length <= 58) return [s]; const ps = piecesOf(s, 34); for (let i=0; i<ps.length-1; i++) if (ps[i].length < 9){ ps[i+1] = ps[i] + ' ' + ps[i+1]; ps.splice(i, 1); i--; }
  while (ps.length > 2){ let k = 0; for (let i=1; i<ps.length-1; i++) if (ps[i].length + ps[i+1].length < ps[k].length + ps[k+1].length) k = i; ps.splice(k, 2, ps[k] + ' ' + ps[k+1]); } return ps;
}
/* ---------- 소리 ---------- */
const SFX_WORD = /^(쿵+|쾅+|콰+앙?|콰쾅|퍽+|팍|탁+|툭+|톡+|똑+|뚝+|철컥|철커덕|덜컥|달칵|딸깍|끼이*익|삐걱|스윽|스슥|사락|바스락|부스럭|쏴아*|후두둑|쪽|두근|터벅|저벅|또각|타닥|파지직|치이*직|지직|번쩍|휘이*익|휙|슈우*욱|쨍그랑|와장창|우당탕|펑|타*앙|탕|철썩|짝|찰싹|스르르*륵?|드르륵|위*잉|띠링|띵동|삐빅|삑|부릉|팟|촤아*악|촤르르|크르릉|으르렁|흐읍|하아+|후우+|헉|흡|딩동|첨벙|찰랑|꽈악|꽉|움찔|덥석|벌컥|쿠궁|우르르|콸콸|째깍)$/;
const isSfx = t => { const ws = String(t).replace(/[—\-–~!?.…*"'“”‘’]/g,' ').split(/[\s,]+/).filter(Boolean); return ws.length > 0 && ws.length <= 4 && (ws.every(w=>SFX_WORD.test(w)) || (ws.length===1 && /^([가-힣]{1,3})\1{1,2}$/.test(ws[0]) && /[!—\-~]/.test(t)) || (ws.length===2 && ws[0]===ws[1] && ws[0].length <= 3)); };
const sfxText = t => String(t).replace(/[*"“”]/g,'').replace(/\s*[-–—]+\s*(?=!|$)/g,'').replace(/^[\s,.]+|[\s,.]+$/g,'').trim();

/* ---------- 이야기를 조각으로 ---------- */
const TOKEN_RE = /“([^”]+)”|"([^"\n]+)"|「([^」]+)」|『([^』]+)』|‘([^’\n]+)’|(?<![가-힣A-Za-z0-9])'([^'\n]{2,}?)'|\*([^*\n]+)\*/g;
const sentenceLike = t => /[.!?…~]$/.test(t.trim()) || (/\s/.test(t) && t.length >= 10) || /(까|지|나|다|네|어|아|야|해)$/.test(t.trim()) && t.length >= 7;
function tokenizeStory(text, nameOf){
  const out = []; let label = '', para = 0; const push = (t, o) => { if (o.text && o.text.trim()) out.push({ t, para, ...o, text:o.text.trim() }); };
  for (const raw of String(text).split('\n')){
    const line = raw.replace(/\u200b/g,'').replace(/\*\*(.+?)\*\*/g,'$1').replace(/^[>\s]+/,'').trim(); para++;
    if (!line || /^(-{3,}|_{3,}|={3,}|\*{3,})$/.test(line) || /^(오전|오후)?\s*\d{1,2}:\d{2}(:\d{2})?$/.test(line) || /^(재생성|다시 생성|편집|복사|삭제|regenerate|edit|continue|계속)$/i.test(line)) continue;
    if (/^\(?\s*(ooc|사담)\b/i.test(line)) continue;
    if (/^[\[【][^\]】]+[\]】]$/.test(line)){ push('sys', { text:line }); continue; }
    const bare = line.replace(/^[\[【*#\s]+|[\]】*:：\s]+$/g,''); if (bare.length <= 12 && nameOf(bare) && !/[“"「『‘']/.test(line)){ label = nameOf(bare); continue; }
    let body = line, who = ''; const pm = line.match(/^\[?([^\s:：\[\]"“”*()]{1,12}?)\]?\s*[:：]\s*(.+)$/);
    if (pm && !/^\d+$/.test(pm[1]) && (nameOf(pm[1]) || /^[가-힣A-Za-z]{2,6}$/.test(pm[1]))){ who = nameOf(pm[1]) || pm[1]; body = pm[2]; }
    who = who || label; label = '';
    if (isSfx(body)){ push('sfx', { text:sfxText(body) }); continue; }
    if (/^\([^()]+\)$/.test(body)){ push('think', { text:body.slice(1,-1), who }); continue; }
    if (who && !/[“"「『‘*]/.test(body)){ push('say', { text:body, who }); continue; }
    let last = 0, m, rest = ''; TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(body))){
      const say = m[1]||m[2]||m[3]||m[4], think = m[5]||m[6], star = m[7], next = body.slice(TOKEN_RE.lastIndex), before = body.slice(last, m.index);
      // 낱말을 강조한 따옴표('그 사람'이, "가이드"라는)는 문장의 일부예요
      if ((think && (!sentenceLike(think) || /^[가-힣]/.test(next) && !/^(라|이라|하|고)/.test(next))) || (say && !/[.!?…~\s]/.test(say) && say.length <= 8 && /^(은|는|이|가|을|를|의|이라는|라는|이란|란)(?=[\s,.]|$)/.test(next))){ rest += before + (say || think); last = TOKEN_RE.lastIndex; continue; }
      if (star && !isSfx(star) && /^[가-힣]/.test(next)){ rest += before + star; last = TOKEN_RE.lastIndex; continue; }
      push('nar', { text:rest + before, who }); rest = ''; last = TOKEN_RE.lastIndex;
      if (say) push(isSfx(say) && /[-—–]/.test(say) ? 'sfx' : 'say', { text: say, who, after:next.trim() });
      else if (think) push('think', { text:think, who });
      else if (star) push(isSfx(star) ? 'sfx' : /(다|며|고|서)\.?$/.test(star.trim()) && namesAt(star).length ? 'nar' : 'think', { text: isSfx(star) ? sfxText(star) : star, who, star:true });
    }
    push('nar', { text:rest + body.slice(last), who });
  }
  return out;
}
/* 등장인물 이름이 나오는 자리 */
function aliasList(){ return P.cast.flatMap(c=>castAliases(c).map(a=>({ a, n:c.name.trim() }))).sort((x,y)=>y.a.length - x.a.length); }
function namesAt(t, AL=aliasList()){ let s = t; const out = []; for (const {a, n} of AL){ let i; while ((i = s.indexOf(a)) >= 0){ out.push({ n, i, a, j:(s.slice(i + a.length).match(/^(은|는|이|가|께서|을|를|의|에게|한테|와|과|도|를 향|을 향)?/)||[''])[0] }); s = s.slice(0, i) + '◆'.repeat(a.length) + s.slice(i + a.length); } } return out.sort((x,y)=>x.i - y.i); }
const BODY_KO = '(?:몸|손|손끝|손가락|손등|눈|눈동자|눈빛|눈매|시선|얼굴|입|입술|입꼬리|목소리|어깨|표정|고개|숨|숨결|뺨|등|머리|머리칼|턱|발|발끝|심장|동공|미간|귀|목|팔|허리|가슴|품)';
const INNER = /(생각했|생각이|생각뿐|기억|떠올|깨달|알 수 없|알았|몰랐|모를|싶었|싶다|느꼈|느껴|마음|후회|그리웠|이상했|세상이|세계가|운명|사랑했|잊은|잊지|잊을|현실|꿈|이제야|비로소|낯설|기적|고통|쾌락|본능)/;
const INNER_WEAK = /(아니었|것이었|것이다|뿐이었|뿐\.|때문이|순간이|처음이|마지막|결국|아직도|여전히|모르)/;

/* ================= 이야기 → 대본 ================= */
function convertLog(raw, {map={}, extra='', context={}, keepStatus=false}={}){
  const src = applyNameMap(String(raw).replace(/\r/g,''), map).replace(/([가-힣][.!?])(?=[가-힣])/g, '$1 '), pre = prepSource(src), hints = pre.hints; applyContext(hints, context);
  const AL = aliasList(), nameOf = n => { const c = castByName(String(n).trim()); return c ? c.name.trim() : ''; }, you = context.you || '', other = context.char || '';
  const placeOf = t => (koRules().find(([re,,k])=>k==='place' && re.test(t))||[])[1] || '';
  const ctx = { place: hints.placeTags || placeOf(hints.placeName || hints.place || ''), time: hints.timeTags || '', weather: hints.weather || '', env:[] }, lockPlace = !!ctx.place;   // 상태창이나 장소 칸에 적힌 곳이 글보다 먼저예요
  const panels = []; let cur = null, stage = [], main = '', lastSay = '', lastPara = -9, touched = '', saidAt = null;
  const fresh = () => ({ cap:'', nar:[], desc:[], lines:[], who:[], acts:{}, scene:[], sfx:[], contact:false, moved:false, inner:false, main:'', sys:'', chat:[] });
  const open = () => cur || (cur = fresh());
  const close = () => { if (cur && (cur.cap || cur.nar.length || cur.desc.length || cur.lines.length || cur.sfx.length || cur.sys)){ cur.ctx = {...ctx, env:ctx.env.slice()}; cur.stage = stage.slice(); panels.push(cur); } cur = null; };
  const onStage = n => { if (n && castByName(n)) stage = [n, ...stage.filter(x=>x!==n)].slice(0, 3); };
  const addWho = (p, n) => { if (n && castByName(n) && !p.who.includes(n)) p.who.push(n); };
  const act = (p, n, tags) => { if (!n || !castByName(n)) return; addWho(p, n); p.acts[n] = [...new Set([...(p.acts[n]||[]), ...String(tags).split(', ')])]; };
  const sexFit = (n, g) => { const q = n && castByName(n) && genderOf(castByName(n)); return !!n && (!q || q===g); };
  const pron = g => sexFit(main, g) ? main : stage.find(n=>sexFit(n, g)) || main || '';
  /* 절마다 누가 하는 일인지 */
  const clauseSubject = (c, carry) => {
    const ns = namesAt(c, AL), body = ns.find(x=>x.j==='의' && new RegExp('^의 [가-힣]{0,4} ?' + BODY_KO).test(c.slice(x.i + x.a.length))), cand = [];
    ns.forEach(x=>{ if (/^(은|는|께서|도)$/.test(x.j)) cand.push({ n:x.n, i:x.i, v:0 }); else if (/^(이|가)$/.test(x.j)) cand.push({ n:x.n, i:x.i, v:1 }); }); if (body) cand.push({ n:body.n, i:body.i, v:1 });
    const pm = c.match(/(^|[\s,"“])(그녀|그)(는|가|도|의)(?=\s)/); if (pm && (pm[3]!=='의' || new RegExp('^\\s*[가-힣]{0,6}\\s?' + BODY_KO).test(c.slice(pm.index + pm[0].length)))){ const n = pron(pm[2]==='그녀' ? 'girl' : 'boy'); if (n) cand.push({ n, i:pm.index, v: pm[3]==='가' || pm[3]==='의' ? 1 : 0 }); }
    if (you){ const ym = c.match(/(^|\s)(당신|너)(은|는|이|가)(?=\s)/); if (ym) cand.push({ n:you, i:ym.index, v:1 }); }
    if (!cand.length && other && main!==other && /(사내|남자|청년|소년|여자|소녀|누군가|발소리|발걸음|인영|실루엣|그림자)(가|이|는|은)(?=\s)/.test(c)) return other;
    if (!cand.length && !carry && main && (new RegExp('^(?:[가-힣]+\\s){0,3}' + BODY_KO + '(이|가|은|는)(?=\\s)').test(c))) return main;
    cand.sort((a,b)=>a.v - b.v || a.i - b.i); return cand.length ? cand[0].n : carry;
  };
  const readSentence = s => {
    const clauses = s.split(/(?<=[가-힣](?:자|고|며|서|니|지만|는데|더니|면서|채|듯),)\s+|(?<=,)\s+/).filter(Boolean); let who = '', visible = false; const res = { acts:[], scene:[], place:'', env:[], time:'', weather:'', names:namesAt(s, AL).map(x=>x.n), contact:null, first:'', visible:false };
    if (you && /(^|\s)당신/.test(s)) res.names.push(you);
    for (const c of clauses){
      const sub = clauseSubject(c, who); if (sub){ who = sub; if (!res.first) res.first = sub; }
      let m = c; for (const {a} of AL) m = m.split(a).join('◆'.repeat(a.length)); const spots = namesAt(c, AL);
      const here = namesAt(c, AL).map(x=>x.n); if (you && /(^|\s)당신/.test(c)) here.push(you);
      const used = new Set();
      for (const [re, tags, kind] of koRules()){
        const hit = re.exec(m); if (!hit || used.has(tags)) continue; used.add(tags);
        if (kind==='room') res.room = tags; else if (kind==='place') res.place = res.place || tags; else if (kind==='env') res.env.push(...tags.split(', ')); else if (kind==='time') res.time = tags; else if (kind==='weather') res.weather = tags; else if (kind==='scene') res.scene.push(tags);
        else if (kind==='anon'){ if (!here.length && !who) res.anon = tags; }
        else { let doer = who || ''; const tail = m.slice(hit.index + hit[0].length), tm = /^(?:는|은|ㄴ)?\s?(◆|당신)/.exec(tail);   // “엎드린 당신의 턱”: 엎드린 사람은 당신
          if (kind==='char' && tm && /[ㄴ는은인린진운긴한]$/.test((hit[0] + (/^(는|은)/.test(tail) ? tail[0] : '')).trim())){ const at = hit.index + hit[0].length + tm[0].length - tm[1].length, sp = tm[1]==='당신' ? you : (spots.find(x=>x.i===at)||{}).n; if (sp) doer = sp; }
          const other = here.find(n=>n!==doer) || res.names.find(n=>n!==doer); res.acts.push({ who:doer, tags, kind, other }); if (kind!=='feel') visible = true; if (kind==='contact') res.contact = { who:doer, other }; }
      }
    }
    res.src = s; res.main = who; res.visible = visible; return res;
  };
  const goesTo = t => /(들어[가서왔섰]|도착|향했|향해 (걸|달|갔)|나섰|나왔|빠져나|옮겼|올라섰|올라갔|내려갔|안에서|에서는|에서)/.test(t) && !/(저 멀리|아닌|아니라|던 곳|외관|떠올|기억|예전|그때의)/.test(t);
  const apply = (p, r, s) => {
    if (r.place && !lockPlace && r.place.split(',')[0]!==ctx.place.split(',')[0] && (!ctx.place || (s || p.nar.length < 9) && goesTo(r.src))){ ctx.place = r.place; ctx.env = []; p.moved = true; }
    if (r.room && !r.place && !lockPlace && !ctx.place) ctx.place = r.room;
    if (r.time && !hints.timeTags) ctx.time = r.time; if (r.weather) ctx.weather = r.weather; r.env.forEach(e=>{ if (!ctx.env.includes(e)) ctx.env.push(e); }); r.scene.forEach(x=>{ if (!p.scene.includes(x)) p.scene.push(x); });
    for (const a of r.acts){
      let who = a.who; const react = /flinch|trembling|blush|heavy breathing/.test(a.tags); if (!who) who = react && touched ? touched : main || stage[0]; if (!who) continue;
      act(p, who, a.tags); if (a.kind==='contact'){ const o = a.other || stage.find(n=>n!==who); if (o){ addWho(p, o); p.contact = true; touched = o; } }
    }
    if (r.main && p.acts[r.main] && /(일어났|일어섰|몸을 일으)/.test(r.src)) p.acts[r.main] = p.acts[r.main].filter(t=>!/^(sitting|leaning back|lying|on stomach|on back|on ground)$/.test(t));
    r.names.forEach(n=>{ addWho(p, n); onStage(n); }); if (r.main){ addWho(p, r.main); onStage(r.main); main = r.main; p.main = r.main; }
    if (s) p.desc.push(s);
  };
  /* 나레이션 상자 두 개까지. 길면 읽기 좋은 데서 끊어요 */
  const isFrag = t => !/[가-힣](다|요|까)[.!?…]*$/.test(t);
  const addNar = (p, s, kind='나레이션') => { const last = p.nar[p.nar.length-1]; if (last && last.k===kind && last.t.length <= 14 && isFrag(last.t) && isFrag(s) && (last.t + ' ' + s).length <= 30){ last.t += ' ' + s; return; } p.nar.push({ k:kind, t:s }); };
  const say = (who, text, kind, mood) => {
    const chunks = sayChunks(text); if (!chunks.length) return; if (cur && (cur.nar.length > 1 || (cur.nar.length && cur.nar[0].t.length > 30)) && !cur.lines.length && chunks.length > 1) close(); let p = open();
    const count = () => p.lines.length, others = () => new Set(p.lines.map(l=>l.who)).size;
    if (count() && kind!=='thought' && p.lines.some(l=>l.kind==='thought' && l.who!==who)){ close(); p = open(); }
    if (count() && (count() + Math.min(chunks.length, 2) > 3 || (others() && !p.lines.some(l=>l.who===who) && (text.length > 26 || p.lines.some(l=>l.text.length > 26))))) { close(); p = open(); }
    chunks.forEach((t, i)=>{ if (count() >= 2 && (count() >= 3 || chunks.length - i > 1 || chunks.length > 2)){ close(); p = open(); } const k = kind==='whisper' && chunks.length > 3 && i > 1 ? 'speech' : kind; p.lines.push({ who, kind:k, text:t }); addWho(p, who); const md = mood==='auto' ? moodTags(t, k) : mood; if (md && !(p.acts[who]||[]).some(x=>EXPR.test(x) || md.includes(x))) act(p, who, md); });
    onStage(who); if (kind!=='thought' && castByName(who)) lastSay = who;
  };
  const toks = []; for (const u of pre.units){ if (u.type==='text') toks.push(...tokenizeStory(u.text, nameOf)); else toks.push({ t:'fence', text:u.text, para:-1 }); }
  /* 글 속 차례대로 */
  for (let i=0; i<toks.length; i++){
    const k = toks[i], nx = toks[i+1], pv = toks[i-1];
    if (k.t==='fence' || k.t==='sys'){
      const kind = k.t==='sys' ? (/\d{2,4}\s*년|\d+\s*월\s*\d+\s*일/.test(k.text) ? 'status' : 'note') : fenceKind(k.text);
      if (kind==='status'){ if (k.t==='sys') readStatus(k.text, hints); if (keepStatus){ close(); open().sys = k.text; close(); } }
      else if (kind==='chat'){ for (const c of chatLines(k.text)){ const n = nameOf(c.who) || c.who; if (cur && cur.lines.length && cur.lines.some(l=>l.kind!=='msg')) close(); say(n, c.text, 'msg', 'holding phone, looking at phone'); } }
      else if (kind==='note'){ close(); open().sys = k.text; close(); }
      saidAt = null; continue;
    }
    if (k.t==='sfx'){ const p = open(); if (p.lines.length){ close(); } const q = open(); if (q.sfx.length < 2) q.sfx.push(k.text); continue; }
    if (k.t==='think' && pv && /(말|목소리|한마디|얘기|이야기)[^.]{0,8}(떠올|기억|생각|되새)/.test(pv.text)){ if (cur && (cur.lines.length || cur.nar.length >= 2)) close(); const q = open(); q.inner = true; if (main) addWho(q, main); addNar(q, k.text, '회상'); continue; }
    if (k.t==='think'){ const who = k.who || main || lastSay || stage[0] || ''; const t = k.text.replace(/^[“"']|["'”]$/g,''); if (k.star && !/[.?!…]$/.test(t) && t.length <= 14){ const p = open(); if (p.lines.length || p.nar.length >= 2) close(); const q = open(); q.inner = true; if (who) addWho(q, who); addNar(q, t, '독백'); } else if (who){ k.owner = who; say(who, t, 'thought', ''); } else { addNar(open(), t, '독백'); } continue; }
    if (k.t==='say'){
      const after = k.after ? k.after.slice(0, 60) : (nx && nx.t==='nar' && nx.para===k.para ? nx.text.slice(0, 60) : ''), tagA = after && SAYING.test(after.split(/[.!?]/)[0]) ? readSentence(after.split(/(?<=[.!?])\s/)[0]) : null;
      let who = k.who || (saidAt && saidAt.who) || (tagA && tagA.main) || '', kind = 'speech';
      if (!who && pv && pv.t==='think' && pv.owner) who = stage.find(n=>n!==pv.owner && castByName(n)) || (you && you!==pv.owner ? you : '');   // 속으로 생각한 사람이 아니라 상대가 말해요
      if (!who){ const two = stage.filter(n=>castByName(n)); if (pv && pv.t==='say' && pv.para!==k.para && lastSay) who = two.find(n=>n!==lastSay) || (you && you!==lastSay ? you : '') || lastSay; else who = (pv && pv.t==='say' && pv.para===k.para ? lastSay : '') || main || lastSay || stage[0] || '???'; }
      const tone = (saidAt ? saidAt.s : '') + ' ' + (SAYING.test(after) ? after : ''); for (const [re, kd] of KIND_KO) if (re.test(tone)){ kind = kd; break; }
      if (kind==='speech' && /!{2,}|[!?]{3,}/.test(k.text)) kind = 'shout';
      say(who, k.text, kind, 'auto'); saidAt = null; lastPara = k.para; if (castByName(who)) main = who; continue;
    }
    /* 서술 */
    const sents = splitSentences(k.text.replace(/\s+/g,' ')); sents.forEach((s, si)=>{
      const r = readSentence(s), lastOne = si===sents.length-1, speaks = SAYING.test(s), nextSay = lastOne && nx && (nx.t==='say'), prevSay = si===0 && pv && pv.t==='say' && pv.para===k.para;
      if (isSfx(s)){ open().sfx.push(sfxText(s)); return; }
      if (speaks && (nextSay || prevSay)){   // “…” 하고 말했다: 나레이션으로 쓰지 않고 표정·말투·행동만
        if (nextSay && !prevSay){ if (cur && (cur.lines.length || cur.desc.length >= 2)) close(); const p = open(); apply(p, r, s); saidAt = { who: r.main && castByName(r.main) ? r.main : main, s }; }
        else { const p = open(); apply(p, r, s); }
        return;
      }
      if (speaks && /^(그|그녀|[가-힣]{2,4})?(은|는|이|가)?\s*[^,]{0,22}(말했|물었|답했|중얼거렸|쏘아붙였|덧붙였|속삭였)다\.?$/.test(s)){ const p = open(); apply(p, r, s); return; }
      const frag = !/[가-힣](다|요|까|지|네|군)[.!?…]*$/.test(s), noSubj = !r.main && main && !frag && !/[가-힣](이|가|은|는|도|건)\s/.test(s.replace(/(없이|같이|깊이|높이|많이|빨리|보는|하는|있는|없는|되는)\s/g,' ')); if (noSubj){ r.main = main; r.acts.forEach(a=>{ a.who = a.who || main; }); }   // 주어가 없으면 방금 그 사람이 이어서 하는 일
      const who = r.main, acts = r.visible && (who || r.acts.length), inner = (INNER.test(s) && !r.contact && !(r.visible && who && r.acts.length > 1)) || (INNER_WEAK.test(s) && !r.visible), talked = cur && cur.lines.length;
      const first = !panels.length && !(cur && (cur.desc.length || cur.lines.length));
      if (acts && !inner){   // 눈에 보이는 일 → 그림
        if (cur && (talked || cur.desc.length >= 2 || (cur.desc.length && who && cur.main && who!==cur.main && !r.names.includes(cur.main)))) close();
        const p = open(); apply(p, r, s); if (first && !p.nar.length && r.place) p.moved = true; return;
      }
      if (who && !inner && !frag){   // 사람이 하는 일인데 태그가 없는 것 → 그림 설명으로
        if (cur && (talked || cur.desc.length >= 2)) close(); apply(open(), r, s); return;
      }
      const feel = /(경멸|표정|눈빛|시선|미소|얼굴|눈동자|눈망울|낯빛)/.test(s) && !first && cur && !talked && cur.desc.length;
      if (feel){ apply(cur, r, ''); cur.desc.push(s); return; }
      // 장면 소개·속마음 → 나레이션
      if (cur && (talked || cur.nar.length >= 2 || (inner && cur.desc.length >= 2))) close();
      const ps = narPieces(s); if (cur && cur.nar.length && cur.nar.length + ps.length > 2) close();
      const p = open(); apply(p, r, ''); if (inner){ p.inner = true; if (!p.who.length && main) addWho(p, main); }
      const noun = !/[가-힣](다|요|까)[.!?…]*$/.test(s) && s.length <= 22 && (r.place || /(실|관|층|구역|거리|센터|학교|궁|성|집|앞)[.]?$/.test(s)) && first;
      if (noun && !captionOf(hints)) p.cap = s.replace(/[.,]\s*$/,''); else if (!noun || !captionOf(hints)) for (const t of ps) addNar(p, t);
      if (!inner && !p.desc.length) p.desc.push(s);
    }); saidAt = nx && nx.t==='say' ? saidAt : null;
  }
  close();
  const cap = captionOf(hints); if (cap && panels.length && !panels[0].sys) panels[0].cap = cap; else if (cap && panels.length > 1) panels[1].cap = cap;
  // 글자도 행동도 거의 없는 컷은 앞뒤로 합쳐요
  for (let i=1; i<panels.length; i++){ const a = panels[i-1], b = panels[i]; if (a.sys || b.sys) continue;
    if (!a.lines.length && !a.nar.length && !a.cap && a.desc.length + b.desc.length <= 2 && b.lines.length && !b.nar.length && (!a.main || b.who.includes(a.main))){ b.desc = [...a.desc, ...b.desc]; b.sfx = [...a.sfx, ...b.sfx].slice(0,2); b.scene = [...new Set([...a.scene, ...b.scene])]; a.who.forEach(n=>addWho(b, n)); for (const n in a.acts) b.acts[n] = [...new Set([...a.acts[n], ...(b.acts[n]||[])])]; b.contact = b.contact || a.contact; b.moved = b.moved || a.moved; panels.splice(i-1, 1); i--; } }
  /* ---- 구도를 정하고 대본으로 ---- */
  const KEEP = /^(sitting|standing|lying|on stomach|on back|on ground|squatting|on one knee|leaning back|torn clothes|blood on clothes|blood on face|injury|wet|wet hair|holding phone|holding stuffed toy)$/, POSE = /^(sitting|standing|lying|on stomach|on back|on ground|squatting|on one knee|leaning back|walking)$/, state = {};
  for (const n in hints.wear||{}) state[n] = hints.wear[n].filter(t=>KEEP.test(t) && !POSE.test(t));
  const TALK = ['upper body','close-up, portrait','upper body, from side','cowboy shot'], shots = []; let talkN = 0, squareN = 0;
  const out = panels.map((p, i)=>{
    if (p.sys) return statusPanel(p.sys);
    let who = p.who.filter(n=>castByName(n)).slice(0, 3); const talkers = [...new Set(p.lines.map(l=>l.who))];
    if (!who.length && i && p.nar.length && p.stage.length && !p.moved && (p.inner || !p.scene.length)) who = [p.stage[0]];
    if (p.inner && who.length > 1 && !p.contact && !p.lines.length && Object.keys(p.acts).length < 2) who = [p.main && who.includes(p.main) ? p.main : who[0]];
    if (who.length > 1 && !p.contact && p.desc.length===0 && p.lines.length && talkers.length===1) who = who.filter(n=>talkers.includes(n));
    let shot, ratio = '';
    if (!who.length){ shot = 'scenery, wide shot'; ratio = '가로'; }
    else if (!shots.length || p.moved){ shot = who.length > 1 ? 'full body, wide shot' : 'full body'; ratio = '가로'; }
    else if (p.contact) shot = 'cowboy shot';
    else if (who.length > 1) shot = 'cowboy shot';
    else if (p.inner && !p.lines.length) shot = 'close-up, portrait';
    else if (p.lines.length) shot = TALK[talkN++ % TALK.length];
    else shot = /lying|walking|standing|sitting|knee|squat/.test(Object.values(p.acts).flat().join()) ? 'cowboy shot' : 'upper body';
    if (shots.length && shots[shots.length-1]===shot) shot = shot==='cowboy shot' ? 'upper body' : shot==='upper body' ? 'cowboy shot' : shot==='close-up, portrait' ? 'upper body, from side' : shot;
    if (/close-up/.test(shot) && p.lines.reduce((a,l)=>a + l.text.length, 0) <= 16 && squareN < 1){ ratio = '정사각'; squareN++; } else if (!ratio) squareN = 0;
    shots.push(shot);
    const rows = [`# 컷 ${i+1}`]; if (ratio) rows.push('비율: ' + ratio);
    const desc = p.desc.join(' ').replace(/\s+/g,' ').trim(); if (desc) rows.push('그림: ' + (desc.length > 120 ? desc.slice(0, 118).replace(/\s\S*$/,'') + '…' : desc));
    rows.push('장면: ' + joinTags(countTagsFor(who) || (who.length ? '' : 'no humans'), shot, p.ctx.place, p.ctx.time, p.ctx.weather, p.ctx.env.join(', '), p.scene.join(', '), extra));
    if (p.cap) rows.push('자막: ' + p.cap); const maxNar = p.lines.length >= 2 ? 1 : 2; p.nar.slice(0, maxNar).forEach(x=>rows.push(`${x.k}: ${x.t}`));
    if (p.moved) for (const n in state) state[n] = state[n].filter(t=>!POSE.test(t));
    who.forEach(n=>{ const now = p.acts[n]||[], was = state[n]||[], keep = was.filter(t=>!now.includes(t) && !(POSE.test(t) && now.some(x=>POSE.test(x))) && !(t==='holding phone' && now.some(x=>/^holding/.test(x))));   // 앞 컷의 자세·옷 상태를 이어 가요
      p.acts[n] = [...now, ...keep.filter(t=>!(POSE.test(t) && /close-up/.test(shot)))]; state[n] = [...now.filter(t=>KEEP.test(t)), ...keep]; });
    const tagOf = n => { let t = [...new Set(p.acts[n]||[])]; if (who.length > 1 && !t.some(x=>/looking|glance/.test(x))) t.push('looking at another');
      const eyes = t.filter(x=>/^looking |glance/.test(x)), eye = who.length > 1 && eyes.includes('looking at another') ? 'looking at another' : eyes[eyes.length-1]; t = t.filter(x=>!eyes.includes(x) || x===eye);   // 시선은 한 방향만
      const poses = t.filter(x=>/^(sitting|standing|lying|walking|squatting|on one knee)$/.test(x)); if (poses.length > 1) t = t.filter(x=>!poses.includes(x) || x===poses[poses.length-1]); return t.length ? `(${[...new Set(t)].slice(0, 9).join(', ')})` : ''; }, done = new Set();
    who.filter(n=>!talkers.includes(n)).forEach(n=>{ rows.push(n + tagOf(n)); done.add(n); });
    p.lines.forEach(l=>{ rows.push(`${l.who}${!done.has(l.who) && who.includes(l.who) ? tagOf(l.who) : ''}${KIND_WORD[l.kind]||''}: ${l.text}`); done.add(l.who); });
    p.sfx.slice(0, 2).forEach(x=>rows.push('효과음: ' + x));
    return rows.join('\n');
  });
  const chk = checkScript(out.join('\n\n'), {...hints, source:src, auto:true}, extra);
  return { script: chk.script, panels: parseScript(chk.script).panels.length, fixes: chk.fixes, hints };
}

/* 글 AI가 준 대본 다듬기: “그가 말했다” 같은 지문이 나레이션으로 남아 있으면 그림 설명으로 옮겨요 */
function tidyAi(script){
  return String(script).split(/\n(?=\s*#)/).map(p=>{
    const ls = p.split('\n'), moved = [], out = ls.filter(l=>{ const m = l.match(/^\s*(?:나레이션|내레이션)\s*[:：]\s*(.+)$/); if (m && SAYING.test(m[1]) && !INNER.test(m[1]) && m[1].length <= 60 && /다[.!]?$/.test(m[1].trim())){ moved.push(m[1].trim()); return false; } return true; });
    if (moved.length){ const k = out.findIndex(l=>/^\s*그림\s*[:：]/.test(l)); if (k < 0){ const at = out.findIndex(l=>/^\s*장면\s*[:：]/.test(l)); out.splice(at < 0 ? 1 : at, 0, '그림: ' + moved.join(' ')); } }
    return out.join('\n');
  }).join('\n');
}
/* 상태창에서 읽은 날짜·장소를 첫 그림 컷의 자막으로 */
function withCaption(script, hints){
  const cap = captionOf(hints); if (!cap || /^\s*자막\s*[:：]/m.test(script.split(/\n(?=\s*#)/)[0]||'')) return script; let done = false;
  return script.split('\n').map(l=>{ if (!done && /^\s*장면\s*[:：]/.test(l)){ done = true; return l + '\n자막: ' + cap; } return l; }).join('\n');
}
