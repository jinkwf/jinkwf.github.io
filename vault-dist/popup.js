/* 툴바 아이콘을 누르면 뜨는 창: 시작 · 중지 · 진행 상태 */
const $ = s => document.querySelector(s), get = k => chrome.storage.local.get(k), W = ['https://whif.io/*', 'https://*.whif.io/*'];
const WHY = { same: '임시저장본이 없거나 지금 글과 같을 때만 눌러요. 예전 임시저장본은 바뀌지 않아요.', none: '읽어서 복사만 해요.', always: '작품마다 임시저장을 먼저 누르고, 저장된 것을 확인한 뒤에 복사해요. 내용이 달랐던 예전 임시저장본은 누르기 전에 백업해 둬요.' };
let opts = { kind: '', cc: 'KR', draft: 'always', redo: false };
async function draw() {
  const o = await get(null), s = o.state || {}, run = !!s.run && Date.now() - s.at < 40000, n = Object.keys(o).filter(k => k.startsWith('in:')).length;
  $('#start').disabled = run; $('#stop').disabled = !run || s.stopping; $('#start').textContent = !run && s.left ? '▶ 이어서 시작' : '▶ 시작';
  $('#bar').classList.toggle('hide', !run); $('#bar i').style.width = s.total ? `${s.done / s.total * 100}%` : '0';
  const e = $('#state'); e.replaceChildren(); const add = (t, c) => { const d = document.createElement('div'); d.textContent = t; if (c) d.className = c; e.append(d); };
  if (run) { add(s.total ? `${s.done} / ${s.total} · ${s.now || ''}` : '작품 목록을 읽는 중…'); add(s.stopping ? '지금 작품까지 하고 멈출게요.' : '위프 탭을 화면에 켜 두세요. 다른 탭으로 가면 느려져요.'); }
  else if (s.run) add('위프 탭이 닫혀서 멈췄어요. 모은 글은 그대로 있어요.', 'er'); else add(s.msg || (opts.draft === 'always' ? '위프에 로그인한 뒤 시작을 누르세요.\n작품마다 임시저장을 먼저 누르고 복사해요. 예전 임시저장본은 백업해 둬요.' : '위프에 로그인한 뒤 시작을 누르세요.'), s.bad ? 'er' : '');
  const v = $('#vault'); v.textContent = n && !run ? `모은 글 ${n}개 보관함에 넣기` : '보관함 열기'; v.classList.toggle('hot', !!n && !run);
}
async function tab() { const L = await chrome.tabs.query({ url: W }); return L.find(t => t.active) || L[0]; }
$('#start').onclick = async () => {
  $('#start').disabled = true; const t = await tab();
  if (!t) { await chrome.storage.local.set({ autostart: Date.now() }); return chrome.tabs.create({ url: 'https://www.whif.io/studio' }); }
  await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }).catch(() => {});
  try { await chrome.tabs.sendMessage(t.id, { t: 'start' }); } catch (e) { await chrome.storage.local.set({ autostart: Date.now() }); await chrome.tabs.reload(t.id); }   // 확장을 깔기 전에 열어 둔 탭은 새로 열어요
};
$('#stop').onclick = async () => { $('#stop').disabled = true; for (const t of await chrome.tabs.query({ url: W })) chrome.tabs.sendMessage(t.id, { t: 'stop' }).catch(() => {}); };
$('#vault').onclick = () => { chrome.runtime.sendMessage({ t: 'open', page: 'vault.html' }); setTimeout(() => close(), 150); };
$('#guide').onclick = () => { chrome.runtime.sendMessage({ t: 'open', page: 'guide.html' }); setTimeout(() => close(), 150); };
document.addEventListener('change', async e => { const k = e.target.dataset.o; if (!k) return; opts[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; $('#why').textContent = WHY[opts.draft]; await chrome.storage.local.set({ opts }); draw(); });
chrome.storage.onChanged.addListener(draw); setInterval(draw, 5000);
get('opts').then(o => { opts = { ...opts, ...o.opts }; document.querySelectorAll('[data-o]').forEach(e => e.type === 'checkbox' ? e.checked = !!opts[e.dataset.o] : e.value = opts[e.dataset.o]); $('#why').textContent = WHY[opts.draft]; draw(); });
