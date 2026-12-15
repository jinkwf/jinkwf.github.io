/* 통합 사이트(index.html) 안에서 열렸을 때: 홈 링크 숨기고, 내부 링크는 사이트 메뉴로 전환 */
(function () {
  if (window.top === window.self) return;
  document.documentElement.classList.add('embed');
  const st = document.createElement('style');
  st.textContent = '.embed a.home,.embed header>a[href="./"]{display:none!important}.embed header{top:0}';
  document.head.appendChild(st);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return;
    const h = a.getAttribute('href');
    if (!/^(\.\/|index\.html|builder\.html|review\.html|status\.html|ktheme\.html|gif\.html|split\.html|dryrun\.html)(#.*)?$/.test(h)) return;
    e.preventDefault();
    try { parent.go(h); } catch { location.href = h; }
  }, true);
})();
