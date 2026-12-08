/* 비밀번호 잠금 (maker · 진진자라 웹툰공방)
   <head> 맨 위에 <script src="…/statusmaker/lock.js"></script> 한 줄로 씁니다.
   비밀번호는 원문 대신 SHA-256 해시로만 들어 있어요. 한 번 열면 이 탭(브라우저 창)이 닫힐 때까지 다시 묻지 않습니다.
   data-manual 을 붙이면 자동으로 잠그지 않고 window.jinkLock.ask(제목, 성공 시 함수)로 필요할 때만 물어봐요 (사이드 메뉴용). */
(function () {
  const HASH = 'b9270ef103a6a5d4d21a75330111fd651df4f3b75b81f81dd580820e4ee9aad0';
  const KEY = 'jink-lock-ok';
  const manual = !!(document.currentScript && document.currentScript.hasAttribute('data-manual'));
  const isOk = () => { try { return sessionStorage.getItem(KEY) === HASH; } catch (e) { return false; } };
  window.jinkLock = { ok: isOk, ask: (title, cb) => { if (isOk()) return cb && cb(); build(title, cb, true); } };
  if (manual || isOk()) return;

  const de = document.documentElement;
  const hide = document.createElement('style');
  hide.id = 'jinkLockHide';
  hide.textContent = 'body{visibility:hidden!important;overflow:hidden!important}#jinkLock,#jinkLock *{visibility:visible!important}';
  (document.head || de).appendChild(hide);

  if (document.body) build(); else document.addEventListener('DOMContentLoaded', () => build());

  async function sha256(t) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function build(title, cb, cancelable) {
    if (document.getElementById('jinkLock')) return;
    const hide = document.getElementById('jinkLockHide');
    const box = document.createElement('div');
    box.id = 'jinkLock';
    box.innerHTML = `<style>
      #jinkLock{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;background:${cancelable ? '#14171ae6' : '#14171a'};font:15px/1.5 -apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#fff}
      #jinkLock form{background:#1f2430;border:1px solid #2e3442;border-radius:16px;padding:28px 26px;width:min(320px,88vw);text-align:center;box-shadow:0 10px 40px #0008}
      #jinkLock .ic{font-size:30px}
      #jinkLock h1{font-size:17px;margin:8px 0 4px}
      #jinkLock p{color:#9aa3b2;font-size:13px;margin:0 0 16px}
      #jinkLock input{width:100%;box-sizing:border-box;font-size:22px;letter-spacing:.4em;text-align:center;padding:10px;border-radius:10px;border:1px solid #3a4152;background:#11141a;color:#fff;outline:none}
      #jinkLock input:focus{border-color:#6d84ff}
      #jinkLock button{margin-top:12px;width:100%;padding:10px;border:0;border-radius:10px;background:#4f6ef7;color:#fff;font:inherit;font-weight:700;cursor:pointer}
      #jinkLock button.cancel{background:transparent;color:#9aa3b2;margin-top:6px;font-weight:400}
      #jinkLock .err{color:#ff7b7b;font-size:13px;min-height:18px;margin-top:8px}
      #jinkLock.shake form{animation:jkS .35s}
      @keyframes jkS{20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}}
    </style>
    <form autocomplete="off">
      <div class="ic">🔒</div>
      <h1>${title || document.title || '잠긴 페이지'}</h1>
      <p>비밀번호를 입력해야 열려요.</p>
      <input type="password" inputmode="numeric" maxlength="20" aria-label="비밀번호" autofocus>
      <button type="submit">열기</button>${cancelable ? '<button type="button" class="cancel">취소</button>' : ''}
      <div class="err"></div>
    </form>`;
    document.body.appendChild(box);
    const form = box.querySelector('form'), inp = box.querySelector('input'), err = box.querySelector('.err');
    setTimeout(() => inp.focus(), 50);
    const cancel = box.querySelector('.cancel');
    if (cancel) { cancel.onclick = () => box.remove(); box.addEventListener('keydown', e => { if (e.key === 'Escape') box.remove(); }); box.addEventListener('click', e => { if (e.target === box) box.remove(); }); }
    form.addEventListener('submit', async e => {
      e.preventDefault();
      let ok = false;
      try { ok = (await sha256(inp.value.trim())) === HASH; } catch (x) { err.textContent = '이 브라우저에서는 잠금을 풀 수 없어요 (https 주소로 열어 주세요).'; return; }
      if (!ok) { err.textContent = '비밀번호가 맞지 않아요.'; inp.value = ''; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); inp.focus(); return; }
      try { sessionStorage.setItem(KEY, HASH); } catch (x) {}
      box.remove(); if (hide) hide.remove();
      if (cb) cb();
    });
  }
})();
