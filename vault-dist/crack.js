/* 크랙 제작 화면: 넣을 칸을 누르고 [넣기]를 누르면 그 칸에 글이 들어가요. 저장·공개는 직접 눌러요. */
(() => {
  if (window.__wcvCrack) return; window.__wcvCrack = 1;
  const S = chrome.storage.local, len = s => [...String(s || '')].length, num = n => n.toLocaleString('ko-KR'), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let fill = null, done = new Set(), target = null, msg = '', hideDone = false;
  const host = document.createElement('div'); host.id = 'wcv-crack'; const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>:host{all:initial;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}*{box-sizing:border-box;font-family:Pretendard,"Apple SD Gothic Neo","Malgun Gothic",system-ui,sans-serif}
  .fab{position:fixed;right:18px;bottom:22px;z-index:2147483646;height:44px;padding:0 17px;border-radius:22px;border:0;background:#c8431c;color:#fff;font-size:14px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px #0004}
  .pn{position:fixed;right:18px;bottom:76px;z-index:2147483647;width:min(380px,calc(100vw - 24px));max-height:min(76vh,700px);display:none;flex-direction:column;background:#fff;color:#1b1e2b;border-radius:16px;box-shadow:0 12px 36px #0005;font-size:14px;line-height:1.6;word-break:keep-all}.pn.on{display:flex}
  .hd{display:flex;align-items:center;padding:12px 10px 8px 16px;font-weight:700;font-size:16px}.hd span{flex:1}.tg{margin:0 16px 10px;padding:9px 12px;border-radius:10px;background:#ffeee8}.tg.ok{background:#e6f6ee}.bd{padding:0 16px 16px;overflow:auto}
  button{font:inherit;cursor:pointer;border:1px solid #dfe2eb;border-radius:9px;background:#fff;color:#1b1e2b;min-height:36px;padding:0 12px;font-weight:600}button.p{background:#c8431c;border-color:#c8431c;color:#fff}button:focus-visible{outline:2px solid #c8431c;outline-offset:2px}
  .it{border:1px solid #dfe2eb;border-radius:11px;padding:10px 12px;margin-bottom:8px}.it.y{opacity:.55}.it.nx{border-color:#c8431c;box-shadow:0 0 0 1px #c8431c}.it b{display:block}.pv{color:#666c80;font-size:13px;max-height:3.2em;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere}.r{display:flex;gap:6px;align-items:center;margin-top:6px}.r span{flex:1;font-size:12.5px;color:#666c80}.r .o{color:#c0261c;font-weight:700}
  textarea{width:100%;font:inherit;border:1px solid #dfe2eb;border-radius:9px;padding:8px;background:#fff;color:#1b1e2b}.m{color:#444a5e;margin:0 0 10px}label{display:flex;gap:7px;align-items:center;margin-bottom:8px;font-size:13px}</style>
  <button class="fab">크랙에 채우기</button><div class="pn" role="dialog" aria-label="크랙에 채우기"><div class="hd"><span></span><button data-a="close">닫기</button></div><div class="tg"></div><div class="bd"></div></div>`;
  (document.body || document.documentElement).append(host);
  const $ = s => root.querySelector(s), txt = n => (n && (n.innerText || n.textContent) || '').replace(/\s+/g, ' ').trim();
  const EL = 'textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=button]):not([type=submit]), [contenteditable="true"], [contenteditable=""]';
  function label(el) {
    const a = el.getAttribute('aria-label'); if (a) return a; if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (txt(l)) return txt(l); }
    for (let n = el, up = 0; up < 5 && n; up++, n = n.parentElement) for (let p = n.previousElementSibling, k = 0; k < 4 && p; k++, p = p.previousElementSibling) { if (p.querySelector(EL)) break; const t = txt(p); if (t && t.length <= 60) return t; }
    return el.getAttribute('placeholder') || '이름 없는 칸';
  }
  function put(el, t) {
    el.focus(); if (el.isContentEditable) { const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); if (!document.execCommand('insertText', false, t)) { el.textContent = t; el.dispatchEvent(new InputEvent('input', { bubbles: true, data: t, inputType: 'insertText' })); } return; }
    Object.getOwnPropertyDescriptor(el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, t); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const live = () => target && document.contains(target);
  function tg() { const e = $('.tg'); e.classList.toggle('ok', !!live()); e.innerHTML = live() ? `넣을 칸: <b>${esc(label(target).slice(0, 40))}</b>` : '크랙 화면에서 <b>넣을 칸을 먼저 눌러</b> 주세요.'; }
  function draw() {
    if (!$('.pn').classList.contains('on')) return; $('.hd span').textContent = fill ? fill.name || '이름 없음' : '크랙에 채우기'; tg(); const y = $('.bd').scrollTop;
    if (!fill) { $('.bd').innerHTML = `<p class="m">보관함 카드의 ‘크랙’에서 <b>크랙에 채우기</b>를 누르면 글이 여기로 와요. 사이트에 올린 보관함을 쓰면 복사한 내용을 붙여 넣으세요.</p><textarea rows="3" placeholder="붙여 넣기"></textarea><div class="r"><button class="p" data-a="load">불러오기</button></div><p class="m">${esc(msg)}</p>`; return; }
    const P = fill.pieces, nx = P.findIndex((_, i) => !done.has(i));
    $('.bd').innerHTML = `<p class="m">${done.size} / ${P.length}칸 넣었어요. 저장과 공개는 직접 눌러 주세요.</p>${msg ? `<p class="m"><b>${esc(msg)}</b></p>` : ''}<label><input type="checkbox" data-hd${hideDone ? ' checked' : ''}> 넣은 칸 숨기기</label>` + P.map((x, i) => hideDone && done.has(i) ? '' : `<div class="it${done.has(i) ? ' y' : ''}${i === nx ? ' nx' : ''}"><b>${esc(x.l)}${done.has(i) ? ' ✓' : ''}</b><div class="pv">${esc(x.t.slice(0, 160))}</div><div class="r"><span class="${x.lim && len(x.t) > x.lim ? 'o' : ''}">${num(len(x.t))}자${x.lim ? ' / ' + num(x.lim) : ''}</span><button data-a="cp" data-i="${i}">복사</button><button class="p" data-a="put" data-i="${i}">넣기</button></div></div>`).join('') + `<button data-a="clear">다른 캐릭터로 바꾸기</button>`;
    $('.bd').scrollTop = y;
  }
  const mark = i => { done.add(i); S.set({ fillDone: [...done] }); };
  document.addEventListener('focusin', e => { const t = e.target; if (t !== host && t.matches && t.matches(EL)) { target = t; msg = ''; tg(); } }, true);
  root.addEventListener('mousedown', e => { if (e.target.closest('[data-a=put]')) e.preventDefault(); });
  root.addEventListener('change', e => { if (e.target.hasAttribute('data-hd')) { hideDone = e.target.checked; draw(); } });
  root.addEventListener('click', async e => {
    if (e.target.closest('.fab')) { $('.pn').classList.toggle('on'); return draw(); } const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, i = +b.dataset.i;
    if (a === 'close') $('.pn').classList.remove('on');
    if (a === 'put') { if (!live()) { msg = '먼저 크랙 화면에서 넣을 칸을 눌러 주세요.'; return draw(); } const x = fill.pieces[i], old = target.isContentEditable ? txt(target) : target.value; if (String(old || '').trim() && String(old).trim() !== x.t.trim() && !confirm(`이 칸에 이미 글이 있어요. ‘${x.l}’ 글로 바꿀까요?`)) return; put(target, x.t); mark(i); msg = ''; draw(); const n = $('.nx'); if (n) n.scrollIntoView({ block: 'nearest' }); }
    if (a === 'cp') { try { await navigator.clipboard.writeText(fill.pieces[i].t); } catch (x) { const t = document.createElement('textarea'); t.value = fill.pieces[i].t; root.append(t); t.select(); document.execCommand('copy'); t.remove(); } mark(i); draw(); }
    if (a === 'clear') { fill = null; done.clear(); msg = ''; await S.remove(['fill', 'fillDone']); draw(); }
    if (a === 'load') { try { const o = JSON.parse($('textarea').value); if (!Array.isArray(o.pieces) || !o.pieces.every(p => typeof p.t === 'string' && typeof p.l === 'string')) throw 0; fill = o; done.clear(); msg = ''; await S.set({ fill: o, fillDone: [] }); } catch (x) { msg = '보관함에서 복사한 내용이 아니에요. ‘크랙에 채우기용 복사’를 다시 눌러 주세요.'; } draw(); }
  });
  const read = async show => { const o = await S.get(['fill', 'fillDone']); fill = o.fill || null; done = new Set(o.fillDone || []); if (show && fill && Date.now() - fill.at < 180000) $('.pn').classList.add('on'); draw(); };
  chrome.storage.onChanged.addListener((c, a) => { if (a === 'local' && c.fill) read(true); }); read(true);
})();
