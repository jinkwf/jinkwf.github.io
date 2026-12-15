/**
 * 라 루체 방명록 · 후기 저장소 (구글 Apps Script)
 *
 * 설치 방법
 * 1. 구글 시트를 새로 만들고, 메뉴 [확장 프로그램] → [Apps Script] 를 연다.
 *    (script.google.com 에서 따로 만들어도 됨: 첫 글이 들어올 때 '라 루체 방명록' 시트가 자동으로 생김)
 * 2. 이 파일 내용을 전부 붙여 넣고 저장한다.
 * 3. [배포] → [새 배포] → 유형 '웹 앱'
 *      - 실행 계정: 나
 *      - 액세스 권한: 모든 사용자
 *    → [배포] 를 누르고 권한을 허용한다.
 * 4. 나온 웹 앱 URL(https://script.google.com/macros/s/.../exec)을
 *    hosts.html 의 const BOOK_URL = '' 따옴표 안에 넣는다.
 *
 * 글 삭제: 시트에서 해당 줄을 지우면 페이지에서도 사라진다.
 * 숨기기: hidden 칸에 아무 글자나 쓰면 페이지에 안 보인다.
 */
const SHEET = 'book';
const HEAD = ['ts', 'type', 'name', 'host', 'stars', 'text', 'hidden'];
const HOSTS = ['남유찬', '시온', '택', '비토 한', '리오'];

function sheet_() {
  /* 시트에서 연 스크립트든, script.google.com 에서 따로 만든 스크립트든 동작하게 */
  let ss = null;
  try { ss = SpreadsheetApp.getActiveSpreadsheet(); } catch (e) {}
  if (!ss) {
    const props = PropertiesService.getScriptProperties();
    const id = props.getProperty('SHEET_ID');
    if (id) ss = SpreadsheetApp.openById(id);
    else { ss = SpreadsheetApp.create('라 루체 방명록'); props.setProperty('SHEET_ID', ss.getId()); }
  }
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, n) { return String(v || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n); }

function doGet(e) {
  try {
  const type = (e.parameter.type === 'review') ? 'review' : 'guest';
  const rows = sheet_().getDataRange().getValues().slice(1);
  const items = rows
    .filter(r => r[1] === type && !r[6])
    .map(r => ({ ts: Number(r[0]), type: r[1], name: r[2], host: r[3] || undefined, stars: r[4] ? Number(r[4]) : undefined, text: r[5] }))
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 500);
  return out_({ ok: true, items, sheet: sheet_().getParent().getUrl() });
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(5000);
    const d = JSON.parse(e.postData.contents || '{}');
    if (d.website) return out_({ ok: false, error: 'bot' });
    const type = d.type === 'review' ? 'review' : 'guest';
    const name = clean_(d.name, 12), text = clean_(d.text, type === 'review' ? 300 : 200);
    if (!name || !text) return out_({ ok: false, error: 'empty' });
    let host = '', stars = '';
    if (type === 'review') {
      host = HOSTS.indexOf(d.host) >= 0 ? d.host : '';
      stars = Math.max(1, Math.min(5, parseInt(d.stars, 10) || 0));
      if (!host || !stars) return out_({ ok: false, error: 'invalid' });
    }
    /* 도배 방지: 1분에 20개 넘게 들어오면 잠시 막음 */
    const cache = CacheService.getScriptCache();
    const n = Number(cache.get('rate') || 0);
    if (n > 20) return out_({ ok: false, error: 'busy' });
    cache.put('rate', String(n + 1), 60);
    const ts = Date.now();
    sheet_().appendRow([ts, type, name, host, stars, text, '']);
    return out_({ ok: true, item: { ts, type, name, host: host || undefined, stars: stars || undefined, text } });
  } catch (err) { return out_({ ok: false, error: String(err) });
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
