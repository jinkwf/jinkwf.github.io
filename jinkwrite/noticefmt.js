/* 공지 본문 그리기: 글(text) · 마크다운(md) · HTML(html)
   작품 아카이브(index.html)와 공지 관리(notice.html)가 같이 써요. 스크립트·이벤트 속성은 지워요. */
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=u=>{u=String(u||"").trim();return /^(https?:|mailto:|#|\.{0,2}\/|[\w가-힣%][^:]*$|data:image\/(png|jpe?g|gif|webp);)/i.test(u)?u:"#"};
function inline(s){
  const codes=[];s=s.replace(/`([^`]+)`/g,(_,c)=>{codes.push(c);return "\u0000"+(codes.length-1)+"\u0000"});
  s=esc(s);
  s=s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g,(_,a,u,t)=>`<img src="${esc(safeUrl(u.replace(/&amp;/g,"&")))}" alt="${a}"${t?` title="${t}"`:""} loading="lazy">`);
  s=s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g,(_,a,u)=>`<a href="${esc(safeUrl(u.replace(/&amp;/g,"&")))}" target="_blank" rel="noopener">${a}</a>`);
  s=s.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g,(_,p,u)=>`${p}<a href="${u}" target="_blank" rel="noopener">${u}</a>`);
  s=s.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/__([^_]+)__/g,"<u>$1</u>").replace(/~~([^~]+)~~/g,"<s>$1</s>")
     .replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<em>$2</em>").replace(/==([^=]+)==/g,"<mark>$1</mark>");
  return s.replace(/\u0000(\d+)\u0000/g,(_,i)=>`<code>${esc(codes[+i])}</code>`);
}
function md(src){
  const L=String(src||"").replace(/\r/g,"").split("\n"),out=[];let i=0;
  const isBlock=l=>/^(#{1,4}\s|>\s?|[-*+]\s|\d+[.)]\s|```|(-{3,}|\*{3,}|_{3,})\s*$|\|)/.test(l);
  while(i<L.length){
    let l=L[i];
    if(!l.trim()){i++;continue}
    if(/^```/.test(l)){const b=[];i++;while(i<L.length&&!/^```/.test(L[i]))b.push(L[i++]);i++;out.push(`<pre><code>${esc(b.join("\n"))}</code></pre>`);continue}
    let m;
    if(m=l.match(/^(#{1,4})\s+(.*)/)){const n=m[1].length+1;out.push(`<h${n}>${inline(m[2])}</h${n}>`);i++;continue}
    if(/^(-{3,}|\*{3,}|_{3,})\s*$/.test(l)){out.push("<hr>");i++;continue}
    if(/^>/.test(l)){const b=[];while(i<L.length&&/^>/.test(L[i]))b.push(L[i++].replace(/^>\s?/,""));out.push(`<blockquote>${md(b.join("\n"))}</blockquote>`);continue}
    if(/^\|.*\|\s*$/.test(l)){const rows=[];while(i<L.length&&/^\|.*\|\s*$/.test(L[i]))rows.push(L[i++]);
      const cells=r=>r.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim());
      const hasHead=rows[1]&&/^\|?\s*:?-{2,}/.test(rows[1]);let h="<table>";
      if(hasHead){h+="<thead><tr>"+cells(rows[0]).map(c=>`<th>${inline(c)}</th>`).join("")+"</tr></thead>";rows.splice(0,2)}
      h+="<tbody>"+rows.map(r=>"<tr>"+cells(r).map(c=>`<td>${inline(c)}</td>`).join("")+"</tr>").join("")+"</tbody></table>";out.push(h);continue}
    if(/^([-*+]|\d+[.)])\s/.test(l)){const ol=/^\d/.test(l),items=[];
      while(i<L.length&&/^([-*+]|\d+[.)])\s/.test(L[i])){let t=L[i++].replace(/^([-*+]|\d+[.)])\s+/,"");while(i<L.length&&/^\s{2,}\S/.test(L[i]))t+="\n"+L[i++].trim();items.push(t)}
      out.push(`<${ol?"ol":"ul"}>`+items.map(t=>{const c=t.match(/^\[( |x)\]\s+/i);return `<li>${c?(c[1]===" "?"☐ ":"☑ "):""}${inline(c?t.slice(c[0].length):t).replace(/\n/g,"<br>")}</li>`}).join("")+`</${ol?"ol":"ul"}>`);continue}
    if(/^\s*</.test(l)&&/^<\/?(div|p|img|table|details|center|span|br|iframe|video|figure|h\d)/i.test(l.trim())){const b=[];while(i<L.length&&L[i].trim())b.push(L[i++]);out.push(clean(b.join("\n")));continue}
    const p=[];while(i<L.length&&L[i].trim()&&!(p.length&&isBlock(L[i])))p.push(L[i++]);
    out.push(`<p>${p.map(inline).join("<br>")}</p>`);
  }
  return out.join("\n");
}
const OK=new Set("a abbr b blockquote br caption center code col colgroup dd del details div dl dt em figcaption figure font h1 h2 h3 h4 h5 h6 hr i img ins kbd li mark ol p pre q s small span strike strong sub summary sup table tbody td tfoot th thead tr u ul video source audio iframe".split(" "));
const KILL=new Set("script style link meta object embed form input button textarea select base frame frameset noscript template svg math".split(" "));
const ATTR=new Set("href src alt title width height style align colspan rowspan target rel loading controls loop muted autoplay playsinline poster open color size face start type allow allowfullscreen frameborder".split(" "));
function clean(html){
  const d=new DOMParser().parseFromString("<body>"+String(html||"")+"</body>","text/html");
  const walk=n=>{for(const c of [...n.childNodes]){
    if(c.nodeType===8){c.remove();continue}if(c.nodeType!==1)continue;
    const t=c.tagName.toLowerCase();
    if(KILL.has(t)){c.remove();continue}
    if(!OK.has(t)){walk(c);c.replaceWith(...c.childNodes);continue}
    if(t==="iframe"&&!/^https:\/\/(www\.)?(youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/|w\.soundcloud\.com\/|open\.spotify\.com\/embed)/.test(c.getAttribute("src")||"")){c.remove();continue}
    for(const a of [...c.attributes]){const k=a.name.toLowerCase();
      if(!ATTR.has(k)){c.removeAttribute(a.name);continue}
      if((k==="href"||k==="src"||k==="poster")&&safeUrl(a.value)==="#"&&a.value!=="#")c.setAttribute(a.name,"#");
      if(k==="style"&&/expression\(|javascript:|url\(\s*['"]?\s*javascript/i.test(a.value))c.removeAttribute(a.name)}
    if(t==="a"){c.setAttribute("target","_blank");c.setAttribute("rel","noopener")}
    if(t==="img"&&!c.hasAttribute("loading"))c.setAttribute("loading","lazy");
    walk(c)}};
  walk(d.body);return d.body.innerHTML;
}
/* 공지 하나를 그려서 el 안에 넣어요. 예전 공지(fmt 없음)는 글 그대로 */
function render(el,n){
  const f=n&&n.fmt||"text",b=n&&n.body||"";
  el.classList.toggle("rich",f!=="text");
  if(f==="md")el.innerHTML=md(b);
  else if(f==="html")el.innerHTML=clean(b);
  else el.textContent=b;
}
window.NoticeFmt={render,md,clean,plain:n=>{const f=n&&n.fmt||"text";if(f==="text")return n.body||"";const d=document.createElement("div");render(d,n);return d.textContent.replace(/\n{3,}/g,"\n\n").trim()}};
})();
