/* 웹툰 흐름
   - 컷마다 크기·자리·여백·배경을 다르게 해서 스크롤에 호흡을 만들어요
   - 말풍선과 효과음은 컷 가장자리에 걸치거나 컷 밖 여백에 놓아요
   - pn.fl = 저절로 정한 연출, pn.fu = 직접 바꾼 연출(먼저예요), pn.pad = 말풍선 자리를 잡고 나서 정해진 위아래 여백
   길이는 모두 화면 폭을 1로 본 값이에요 */
const flowOn = pn => !!(P.settings.flow && pn && pn.lines && !slotOf(pn));   // 미리보기용 가짜 컷에는 쓰지 않아요
const flOf = pn => { if (!pn.fl || pn.fl.b!==beatOf(pn)) directFlow(P.panels.includes(pn) ? P.panels : [pn]); return pn.fu ? {...pn.fl, ...pn.fu} : pn.fl; };
const breath = () => clamp(+(P.settings.breath ?? 1) || 1, .4, 2);
const pageBg = () => (P.meta && P.meta.bg) || '#ffffff';
const DARK_BG = '#0b0c10';
const bgHex = k => k==='black' ? DARK_BG : k==='white' ? '#ffffff' : pageBg();

/* ---------- 이 컷이 무슨 컷인지 ---------- */
const IMPACT_SFX = /쾅|쿵(?!쾅)|콰|퍽|펑|타?앙|탕|쨍|와장창|우당탕|쿠구|쿠궁|우르르|번쩍|촤악|쩌적|파지직/;
function beatOf(pn){
  const s = (pn.scene||'').toLowerCase(), ls = pn.lines.filter(l=>l.text);
  if ((pn.kind||'image')!=='image') return ls.some(l=>l.type==='system') ? 'system' : 'card';
  const people = pn.chars.length + (pn.unknown||[]).length, talk = ls.filter(l=>spoken(l.type));
  if (ls.some(l=>l.type==='shout' || (l.type==='sfx' && IMPACT_SFX.test(l.text))) && people) return 'impact';
  if (/(hand|hands|foot|eye|ear|mouth|back|finger)s? focus/.test(s + ' ' + pn.chars.map(c=>c.action||'').join(' ')) && !talk.length) return 'detail';
  if (!people) return /close-up|still life|macro|focus/.test(s) ? 'insert' : 'place';
  return talk.length ? 'talk' : 'quiet';
}
function placeOfScene(pn){ const S = placeTagSet(); return (pn.scene||'').split(',').map(t=>t.trim().toLowerCase()).filter(t=>S.has(t)); }
function movedFrom(a, b){ if (!a || !b) return false; const x = placeOfScene(a), y = placeOfScene(b); return x.length > 0 && y.length > 0 && !x.some(t=>y.includes(t)); }

/* ---------- 호흡 정하기 ---------- */
function directFlow(ps, {force=false}={}){
  let talkN = 0, twoN = 0, insN = 0, side = 0, tall = 9, before = null, beforePn = null;
  ps.forEach((pn, i)=>{
    const b = beatOf(pn), s = (pn.scene||'').toLowerCase(), lines = pn.lines.filter(l=>l.text), two = pn.chars.length > 1, moved = movedFrom(beforePn, pn), first = !ps.slice(0, i).some(p=>(p.kind||'image')==='image');
    const close = /close-up|portrait/.test(s), whole = /full body/.test(s), f = { b, w:1, x:0, r:1, gap:.2, bg:'', ft:0, fb:0, sl:0, ln:0, sd:side };
    if (b==='system'){ f.bg = 'black'; f.gap = .24; }
    else if (b==='card'){ f.bg = pn.kind; f.gap = .3; }
    else if (b==='place'){ f.r = first ? .92 : .68; f.gap = first ? .34 : .42; if (first || moved) f.ft = .5; }
    else if (b==='insert'){ const k = insN++ % 3; Object.assign(f, k===0 ? { w:.66, x:.28 } : k===1 ? { w:.66, x:.06 } : { w:1, x:0 }); f.r = k===2 ? .56 : .84; f.gap = .24; f.ln = k===2 ? 0 : 1; }
    else if (b==='detail'){ f.r = /eye focus/.test(s + pn.chars.map(c=>c.action||'').join()) ? .42 : .5; f.gap = .22; if (insN++ % 2 && f.r > .45){ f.w = .8; f.x = side ? .2 : 0; f.ln = 1; f.r = .62; } }
    else if (b==='quiet'){ f.gap = .32; if (close){ f.r = .6; } else if (whole){ f.r = tall > 4 ? 1.42 : 1.05; } else { f.w = .88; f.x = side ? .12 : 0; f.r = .92; } }
    else if (b==='impact'){ f.r = 1.3; f.gap = .28; f.sl = side ? 1 : -1; }
    else {   // 대사 컷
      const k = talkN++ % 4, many = lines.filter(l=>spoken(l.type)).length > 1;
      if (two){ talkN--; Object.assign(f, [{ w:1, r:.98 }, { w:.9, x: side ? .1 : 0, r:1.02 }, { w:1, r:1.16 }][twoN++ % 3]); }
      else if (k===0) f.r = many ? 1.2 : 1.06; else if (k===1) Object.assign(f, { w:.86, x: side ? .14 : 0, r:1.04 }); else if (k===2) f.r = close ? .74 : .86; else Object.assign(f, { w:.9, x: side ? .1 : 0, r:1.12 });
      if (whole && tall > 4){ f.w = 1; f.x = 0; f.r = 1.4; }
      f.gap = before && before.b==='talk' ? .17 : .22;
    }
    if (pn.frame==='border') f.ln = 1; else if (/^small/.test(pn.frame||'')){ f.w = .64; f.x = pn.frame==='small-l' ? .06 : pn.frame==='small-r' ? .3 : .18; f.r = Math.min(f.r, 1); f.ln = 1; }
    if (moved){ f.gap = Math.max(f.gap, .85); if (b!=='insert' && f.w===1) f.ft = Math.max(f.ft, .35); }
    if (i===0) f.gap = b==='card' || b==='system' ? .1 : .16;
    if (before && /^(card|system)$/.test(before.b) && before.bg==='black' && f.w===1 && b!=='impact' && !/^(card|system)$/.test(b)){ f.ft = Math.max(f.ft, .45); f.lead = 'dark'; }   // 어둠에서 그림이 떠올라요
    if (force || !pn.fl || pn.fl.b!==b){ pn.fl = f; delete pn.pk; if (P.settings.autoFx!==false) autoFx(pn, f); }
    tall = (pn.fl.r >= 1.35 ? 0 : tall + 1); side = side ? 0 : 1; before = pn.fl; beforePn = (pn.kind||'image')==='image' ? pn : beforePn;
  });
}
/* ---------- 효과 저절로 넣기 (약하게, 언제든 효과 버튼에서 빼거나 바꿀 수 있어요) ---------- */
function autoFx(pn, f){
  const was = pn.fx || []; if (was.some(x=>typeof x==='string' || !x.auto)) return;   // 직접 고른 효과가 있으면 그대로
  const t = `${pn.desc||''} ${pn.lines.map(l=>l.text).join(' ')}`, s = [pn.scene, ...pn.chars.map(c=>c.action)].join(', ').toLowerCase(), out = [], add = (k, o={}) => { if (!out.some(x=>x.k===k)) out.push({ k, ...FX_DEF[k].d, ...o, auto:1 }); };
  if ((pn.kind||'image')!=='image'){ pn.fx = []; return; }
  if (/광망|섬광|눈부|번쩍|빛을 (뿜|쏟|내뿜)|빛이 (터|쏟|폭)|폭발/.test(t)){ add('light', { amt:.75 }); add('glow', { amt:.8 }); }
  else if (/마력|파동|오라|기운|점등|불빛|네온|빛나|홀로그램|시스템 창/.test(t) || /neon|glowing|magic circle|moonlight|sunlight|candle/.test(s)) add('glow', { amt:.6 });
  if (f.b==='impact'){ add('zoom', { amt:.55 }); add('focus', { amt:.5 }); }
  else if (/surprised|wide-eyed|shocked/.test(s) && /close-up|portrait/.test(s)) add('zoom', { amt:.35 });
  if (/blush|light smile|kiss|hug/.test(s) && /close-up|portrait|hug|kiss/.test(s)){ add('glow', { amt:.3 }); add('dust', { amt:.45 }); }
  if (/night|dim lighting|dungeon|basement|dark/.test(s) && f.b!=='insert') add('vignette', { amt:.32 });
  if (/running|dash|jumping|swinging|attack|fighting/.test(s)) add('speed', { amt:.45, dir:'h' });
  if (!out.length && f.b==='place') add('glow', { amt:.4 });
  pn.fx = out;
}

/* ---------- 그림 칸 ---------- */
/* 얼굴이 잘리지 않는 칸 높이. 칸의 세로÷가로 */
function boxR(pn, f=flOf(pn)){
  const im = getImg(pn.img); if (!im) return f.r; const ia = im.naturalHeight/im.naturalWidth; let r = Math.min(f.r, ia*1.3);
  const F = (pn.faces && pn.faces.k===faceKey(pn) && pn.faces.f || []).filter(q=>q.h*ia > .05); if (!F.length || f.b==='detail') return r;
  if (r < ia){ const y0 = Math.max(0, Math.min(...F.map(q=>q.y - q.h*.45)))*ia, y1 = Math.min(1, Math.max(...F.map(q=>q.y + q.h*1.28)))*ia; r = Math.max(r, Math.min(ia, y1 - y0 + .05)); }
  else if (r > ia){ const x0 = Math.min(...F.map(q=>q.x - q.w*.25)), x1 = Math.max(...F.map(q=>q.x + q.w*1.25)); if (ia/r < x1 - x0 + .04) r = ia / Math.min(1, x1 - x0 + .04); }
  return r;
}
/* 칸에 맞춰 자를 때 얼굴이 보기 좋은 높이에 오게 */
function flowCrop(pn, im, W, H){
  const nw = im.naturalWidth || im.width, nh = im.naturalHeight || im.height, ta = H/W, ia = nh/nw; if (Math.abs(ta - ia)/ia < .015) return null;
  const F = pn.faces && pn.faces.k===faceKey(pn) && pn.faces.f || [], s = (pn.scene||'').toLowerCase();
  if (ta > ia){ const sw = nh/ta, c = F.length ? F.reduce((a,q)=>a + q.x + q.w/2, 0)/F.length : .5; return [pn.cropX!=null ? (nw - sw)*pn.cropX : clamp(c*nw - sw/2, 0, nw - sw), 0, sw, nh]; }
  const sh = nw*ta; if (pn.cropY!=null) return [0, (nh - sh)*pn.cropY, nw, sh];
  let c; if (F.length && flOf(pn).b==='detail' && /eye focus/.test(s + pn.chars.map(q=>q.action||'').join())){ const q = F.slice().sort((a, b)=>b.w*b.h - a.w*a.h)[0]; c = (q.y + q.h*.34)*nh - sh/2; }
  else if (F.length){ const y0 = Math.min(...F.map(q=>q.y - q.h*.45)), y1 = Math.max(...F.map(q=>q.y + q.h*1.1)); c = (y0 + y1)/2*nh - sh*(sh > (y1 - y0)*nh*1.7 ? .36 : .5); }
  else c = (nh - sh)*(/no humans|scenery|focus/.test(s) || !pn.chars.length ? .5 : /full body|wide shot/.test(s) ? .3 : .12);
  return [0, clamp(c, 0, nh - sh), nw, sh];
}
const padOf = pn => pn.pad || { t:.2, b:0, h:.3 };
function flowAspect(pn){ const p = padOf(pn); if ((pn.kind||'image')!=='image') return p.t + (p.h||.2) + p.b; const f = flOf(pn); return p.t + f.w*boxR(pn, f) + p.b; }
function flowRect(pn, W){ const f = flOf(pn), p = padOf(pn); return (pn.kind||'image')!=='image' ? { x:0, y:p.t*W, w:W, h:(p.h||.2)*W } : { x:f.x*W, y:p.t*W, w:f.w*W, h:f.w*boxR(pn, f)*W }; }
/* 앞 컷이 끝난 배경색 → 이 컷 배경색 */
function bgPair(pn){ const i = P.panels.indexOf(pn), prev = i > 0 ? P.panels[i-1] : null, me = bgHex(flOf(pn).bg); return [prev ? (flowOn(prev) ? bgHex(flOf(prev).bg) : '#ffffff') : pageBg(), me]; }

/* ---------- 그리기 ---------- */
function boxPath(ctx, R, sl){
  const d = sl ? R.h*.05 : 0; ctx.beginPath();
  if (!d) ctx.rect(R.x, R.y, R.w, R.h); else { ctx.moveTo(R.x, R.y + (sl > 0 ? d : 0)); ctx.lineTo(R.x + R.w, R.y + (sl > 0 ? 0 : d)); ctx.lineTo(R.x + R.w, R.y + R.h - (sl > 0 ? d : 0)); ctx.lineTo(R.x, R.y + R.h - (sl > 0 ? 0 : d)); ctx.closePath(); }
}
function drawFlow(ctx, pn, W, H, idx, hq){
  const f = flOf(pn), R = flowRect(pn, W), [c0, c1] = bgPair(pn), rgb = rgbOf(c1);
  ctx.fillStyle = c1; ctx.fillRect(0, 0, W, H);
  if (c0!==c1){ const e = Math.min(R.y, Math.max(W*.16, R.y*.62)), g = ctx.createLinearGradient(0, 0, 0, e || 1); for (let k=0; k<=8; k++){ const u = k/8; g.addColorStop(u, hexMix(c0, c1, u*u*(3 - 2*u))); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, e); }
  if ((pn.kind||'image')!=='image'){ if (pn.lines.some(l=>l.type==='system' && l.text)) systemGlow(ctx, pn, W, H, R); return; }
  const w = Math.max(2, Math.round(R.w)), hh = Math.max(2, Math.round(R.h)), cv = h('canvas',{width:w, height:hh}), c = cv.getContext('2d'), im = getImg(pn.img);
  if (im) drawPicture(c, pn, im, w, hh, hq); else drawPlaceholder(c, pn, w, hh, idx);
  drawFx(c, pn, w, hh);
  ctx.save(); boxPath(ctx, R, f.sl); ctx.clip(); ctx.drawImage(cv, R.x, R.y, R.w, R.h);
  const fade = (k, up) => { const q = R.h*k, y = up ? R.y : R.y + R.h - q, g = ctx.createLinearGradient(0, up ? y : y + q, 0, up ? y + q : y); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.3, `rgba(${rgb},.72)`); g.addColorStop(.65, `rgba(${rgb},.24)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(R.x - 1, y - 1, R.w + 2, q + 2); };
  const hdTop = f.ft ? Math.min(1, ...headsIn(pn, R.w, R.h).map(q=>q.cy - q.h*.75)) : 1, ft = Math.min(f.ft, Math.max(0, hdTop - .03)*1.25);   // 얼굴은 덮지 않아요
  if (ft > .05) fade(ft, true); if (f.fb) fade(f.fb, false); ctx.restore();
  if (f.ln || f.sl){ ctx.save(); ctx.strokeStyle = lum(c1) < .4 ? 'rgba(255,255,255,.8)' : INK; ctx.lineWidth = Math.max(1, W*.0026); if (f.ln){ boxPath(ctx, R, f.sl); ctx.stroke(); } ctx.restore(); }
}
/* 상태창 뒤로 은은한 빛과 입자 */
function systemGlow(ctx, pn, W, H, R){
  const R0 = rng(pn.id + 'sys'), cx = W/2, cy = R.y + R.h/2; ctx.save(); ctx.globalCompositeOperation = 'screen';
  let g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.min(W*.62, H*.5)); g.addColorStop(0, 'rgba(40,140,230,.42)'); g.addColorStop(.5, 'rgba(24,80,170,.15)'); g.addColorStop(1, 'rgba(10,30,80,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (let i=0; i<34; i++){ const x = R0()*W, y = cy + (R0() - .5)*H*.72, q = W*(.0015 + R0()*.004), a = .25 + R0()*.6; g = ctx.createRadialGradient(x, y, 0, x, y, q*3); g.addColorStop(0, `rgba(170,225,255,${a})`); g.addColorStop(1, 'rgba(90,170,255,0)'); ctx.fillStyle = g; ctx.fillRect(x - q*3, y - q*3, q*6, q*6); }
  ctx.restore();
}

/* ---------- 말풍선 자리 ---------- */
function placeFlow(pn, {all=false, only=null}={}){
  const ls = pn.lines.filter(l=>l.text), W = 480, ctx = document.createElement('canvas').getContext('2d'), f = flOf(pn), image = (pn.kind||'image')==='image', i0 = P.panels.indexOf(pn);
  ls.forEach(l=>{ if (all){ delete l.moved; if (l.tail==='point') l.tail = 'auto'; l.aw = 1; } if (l.x==null) l.aw = 1; });
  const fb = P.settings.fontScale*W, prevPn = i0 > 0 ? P.panels[i0-1] : null, gap = f.gap*breath()*(prevPn ? prevPn.gap ?? 1 : 1)*W, old = pn.pad, oldH = old ? flowAspect(pn)*W : 0, [c0, c1] = bgPair(pn), shift = c0!==c1;
  const locked = l => l.moved && l.x!=null && old, at = new Map(); delete pn.bs;
  const size = (l, free) => layoutLine(ctx, {...l, x:.5, y:.5, _free:free}, W, W*4, fb, 1, pn);
  if (!image){   // 그림 없는 컷: 글만 차례로
    let y = 0; const g2 = f.b==='system' ? W*.05 : W*.1; ls.forEach((l, i)=>{ const L = size(l, true); if (i) y += g2; at.set(l, [.5*W, y + L.bh/2]); y += L.bh; });
    const air = (f.b==='system' ? .26 : .3)*breath()*W; pn.pad = { t:(gap + air)/W, h:Math.max(y, W*.04)/W, b:air/W };
  } else {
    const R = { w:f.w*W, h:f.w*boxR(pn, f)*W, x:f.x*W };
    const hd = headsIn(pn, R.w, R.h).map(q=>({ who:q.who, real:q.real, cx:R.x + q.cx*R.w, x:R.x + (q.cx - q.w*.62)*R.w, w:q.w*1.24*R.w, y:(q.cy - q.h*.78)*R.h, h:q.h*1.42*R.h })).filter(q=>q.w > W*.06);
    const texts = ls.filter(l=>l.type!=='sfx'), talk = texts.filter(l=>!BOX.has(l.type) || l.type==='system'), m = talk.length;
    /* 위에 놓을 글과 아래에 놓을 글 */
    const lead = texts.findIndex(l=>talk.includes(l)), headTop = hd.length ? Math.min(...hd.map(q=>q.y)) : R.h*.3, tight = headTop < R.h*.06;
    let up = m===0 ? texts.length : m===1 ? ((f.sd && !tight) || (!tight && headTop > R.h*.2) ? 1 : 0) : m===2 ? 1 : Math.floor(m/2);
    if (m===1 && talk[0].type==='system') up = 0; if (m===2 && new Set(talk.map(l=>l.who)).size===1 && talk[0].text.length + talk[1].text.length < 26) up = f.sd ? 2 : 0;
    const top = [], bot = []; let seen = 0; texts.forEach((l, i)=>{ const isTalk = talk.includes(l); if (isTalk) seen++; (isTalk ? seen <= up : (m ? i < lead : (f.b==='place' && !f.ft && texts.length===1 && f.sd) ? false : true)) ? top.push(l) : bot.push(l); });
    let side = f.sd ? 1 : -1, lastWho = null; const placed = [];
    const head = l => hd.find(q=>q.who && q.who===(l.who||'').trim()), hit = (x, w, y, hh) => hd.reduce((a, q)=>a + Math.max(0, Math.min(x + w/2, q.x + q.w) - Math.max(x - w/2, q.x))*Math.max(0, Math.min(y + hh/2, q.y + q.h) - Math.max(y - hh/2, q.y)), 0);
    /* 가로 자리: 얼굴을 피하고, 이어지는 풍선은 좌우로 번갈아 */
    const pickX = (l, L, y, near) => {
      const q = head(l), lo = L.bw/2 + W*.025, hi = W - lo; if (lo >= hi) return W/2; let best = null;
      const want = near ? clamp(near.x + side*W*.17, lo, hi) : q && hd.length > 1 ? clamp(q.cx + (q.cx < W/2 ? -1 : 1)*W*.06, lo, hi) : q ? (Math.abs(q.cx - W/2) < W*.09 ? (side > 0 ? W*.7 : W*.3) : q.cx < W/2 ? W*.68 : W*.32) : (side > 0 ? W*.66 : W*.34);
      for (let k=0; k<=14; k++){ const x = lo + (hi - lo)*k/14, c = hit(x, L.bw, y, L.bh)/(L.bw*L.bh)*9 + Math.abs(x - want)/W*2.2; if (!best || c < best.c) best = { x, c }; } return best.x;
    };
    const isFree = l => /^(narration|mono|recall|caption)$/.test(l.type) && !l.theme;
    /* 위쪽: 마지막 글이 그림 윗선에 걸치고 앞의 글은 그 위로 쌓여요 */
    const stack = (list, dir) => {
      const L = list.map(l=>size(l, isFree(l))), order = dir < 0 ? list.map((_, i)=>i).reverse() : list.map((_, i)=>i); let edge = dir < 0 ? 0 : R.h, near = null, nearL = null;
      order.forEach((i, k)=>{
        const l = list[i], q = L[i], box = BOX.has(l.type) && l.type!=='system', join = nearL && !box && JOINABLE.has(l.type) && nearL.type===l.type && (nearL.who||'')===(l.who||''); let y, x;
        if (k===0 && !box){
          let best = null;
          for (const ov of (l.type==='system' ? [.5] : [.62, .5, .38, .26, .14])){ const yy = dir < 0 ? ov*q.bh - q.bh/2 : R.h - ov*q.bh + q.bh/2, xx = l.type==='system' ? W/2 : pickX(l, q, yy, null), c = hit(xx, q.bw, yy, q.bh)/(q.bw*q.bh)*12 + Math.abs(ov - .42)*1.2; if (!best || c < best.c) best = { c, x:xx, y:yy }; }
          x = best.x; y = best.y; edge = dir < 0 ? y - q.bh/2 : y + q.bh/2;
        } else {
          const sp = join ? -q.fs*.42 : box || (nearL && BOX.has(nearL.type)) ? W*.05 : W*.035; y = dir < 0 ? edge - sp - q.bh/2 : edge + sp + q.bh/2; if (k===0) y += dir*W*.012;
          x = box ? (l.type==='narration' || l.type==='mono' || l.type==='recall' || l.type==='caption' ? W/2 : W*.5) : l.type==='system' ? W/2 : pickX(l, q, y, near); edge = dir < 0 ? y - q.bh/2 : y + q.bh/2;
        }
        if (!box && l.type!=='system'){ side = x > W/2 ? -1 : 1; lastWho = l.who; near = { x, y }; } nearL = l; at.set(l, [x, y]); placed.push({ x:x - q.bw/2, y:y - q.bh/2, w:q.bw, h:q.bh });
      });
      return dir < 0 ? -edge : edge - R.h;
    };
    const hi = top.length ? stack(top, -1) : 0; side = -side; const lo = bot.length ? stack(bot, 1) : 0;
    /* 효과음: 그림 가장자리에 걸쳐서, 얼굴과 말풍선을 피해 */
    ls.filter(l=>l.type==='sfx').forEach((l, k)=>{
      const L = size(l), big = sfxFamily(l.text)==='impact'; let best = null;
      for (const gy of [.02, .14, .3, .5, .7, .86, .98]) for (const gx of [.16, .3, .5, .7, .84]){
        const x = clamp(R.x + gx*R.w, L.bw/2 + 4, W - L.bw/2 - 4), y = gy*R.h, r = { x:x - L.bw/2, y:y - L.bh/2, w:L.bw, h:L.bh }; let c = hit(x, L.bw, y, L.bh)/(L.bw*L.bh)*14;
        for (const p of placed) c += Math.max(0, Math.min(r.x + r.w + 6, p.x + p.w) - Math.max(r.x - 6, p.x))*Math.max(0, Math.min(r.y + r.h + 6, p.y + p.h) - Math.max(r.y - 6, p.y))/(L.bw*L.bh)*30;
        c += Math.abs(gy - (big ? .08 : .8))*.9 + Math.abs(gx - ((f.sd + k) % 2 ? .24 : .76))*.9 + (gy < .05 && hi > W*.05 ? .8 : 0); if (!best || c < best.c) best = { c, x, y, r }; }
      at.set(l, [best.x, best.y]); placed.push(best.r);
    });
    let t = Math.max(gap, hi > 0 ? hi + W*(shift ? .2 : .07) : shift ? W*.24 : 0), b = lo > 0 ? lo + W*.02 : 0;
    ls.filter(locked).forEach(l=>{ const L = size(l), y = l.y*oldH - old.t*W; t = Math.max(t, -(y - L.bh/2) + W*.03); b = Math.max(b, y + L.bh/2 - R.h + W*.02); });
    ls.filter(l=>l.type==='sfx' && at.has(l)).forEach(l=>{ const L = size(l), y = at.get(l)[1]; t = Math.max(t, -(y - L.bh/2) + W*.03); b = Math.max(b, y + L.bh/2 - R.h + W*.02); });
    pn.pad = { t:t/W, b:b/W };
  }
  const H = flowAspect(pn)*W; let n = 0;
  ls.forEach(l=>{
    if (locked(l)){ l.y = +clamp((l.y*oldH - old.t*W + pn.pad.t*W)/H, 0, 1).toFixed(4); return; }
    const q = at.get(l); if (!q) return; l.x = +(q[0]/W).toFixed(4); l.y = +((q[1] + pn.pad.t*W)/H).toFixed(4); n++; if (l.w==null) l.w = l.type==='system' ? .72 : BOX.has(l.type) ? .58 : .44; });
  pn.pad.t = +pn.pad.t.toFixed(4); pn.pad.b = +pn.pad.b.toFixed(4); return n;
}
/* 글상자가 그림 밖 여백에 있으면 상자 없이 글만 */
function outsideBox(pn, ln){ if (ln._free!=null) return ln._free; if (ln.y==null) return false; const p = padOf(pn), A = flowAspect(pn), y = ln.y*A; return y < p.t || y > A - p.b; }

/* ---------- 효과음 글씨 ---------- */
function sfxFamily(t){
  if (/두근|쿵쾅|콩닥|심쿵/.test(t)) return 'heart'; if (IMPACT_SFX.test(t)) return 'impact';
  if (/삐|삑|띠|띵|딩|따르|지잉|웨엥|애앵|에엥/.test(t)) return 'beep'; if (/웅|위이|우우|고오|휘이|쏴|솨|스스|촤르|쉬이/.test(t)) return 'hum'; return 'small';
}
const SFX_LOOK = { impact:{ k:1.95, font:'"Black Han Sans"' }, beep:{ k:.92, font:'"Do Hyeon"' }, hum:{ k:.95, font:'"Do Hyeon"' }, heart:{ k:1, font:'"Jua"' }, small:{ k:.62, font:'"Jua"' } };
const plainSfx = ln => ln.type==='sfx' && P.settings.flow && !ln.theme && !ln.bfx && !ln.font;
function drawSfx(ctx, ln, L){
  const fam = sfxFamily(ln.text), { cx, cy, fs } = L, R = rng((ln.id||'') + ln.text), deg = ln.rot ?? (fam==='impact' ? -9 : fam==='small' ? -6 : fam==='beep' ? 0 : -3);
  let dark = .5; try{ const x = clamp(Math.round(cx - L.bw/2), 0, ctx.canvas.width - 1), y = clamp(Math.round(cy - L.bh/2), 0, ctx.canvas.height - 1), d = ctx.getImageData(x, y, Math.max(1, Math.min(ctx.canvas.width - x, Math.round(L.bw))), Math.max(1, Math.min(ctx.canvas.height - y, Math.round(L.bh)))).data; let s = 0, n = 0; for (let i=0; i<d.length; i+=4*97){ s += (d[i]*.3 + d[i+1]*.59 + d[i+2]*.11)/255; n++; } dark = s/n; }catch(e){}
  const bright = dark > .56, ink = ln.color || (fam==='beep' ? (bright ? '#c8262f' : '#ff5a5f') : fam==='heart' ? (bright ? '#d83a6b' : '#ffd3e0') : bright ? '#15171a' : '#ffffff'), edge = lum(ink) > .55 ? 'rgba(12,13,18,.92)' : '#ffffff';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg*Math.PI/180); if (fam==='impact') ctx.transform(1, 0, -.16, 1, 0, 0);
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  L.lines.forEach((line, li)=>{
    const ch = [...line.replace(/\s*[—–\-~ー]+\s*$/,'')], long = /[—–\-~ー]\s*$/.test(line), n = ch.length, ws = ch.map(c=>ctx.measureText(c).width || fs*.3), sp = fam==='hum' ? fs*.16 : fam==='beep' ? fs*.05 : 0;
    const k = i => fam==='impact' ? .82 + .36*(n < 2 ? .5 : i/(n - 1)) + (R() - .5)*.06 : fam==='beep' ? 1.06 - .2*(n < 2 ? 0 : i/(n - 1)) : fam==='hum' ? 1 - .1*Math.abs(Math.sin(i*1.7)) : 1 + (R() - .5)*.12, ks = ch.map((_, i)=>k(i)), total = ws.reduce((a, w, i)=>a + w*ks[i] + sp, -sp) + (long ? fs*1.25 : 0);
    let x = -total/2; const y = -(L.lines.length - 1)*L.lh/2 + li*L.lh;
    const put = fn => { let q = x; ch.forEach((c, i)=>{ const w = ws[i]*ks[i]; ctx.save(); ctx.translate(q + w/2, y + (fam==='hum' ? Math.sin(i*1.9)*fs*.1 : fam==='impact' ? (i % 2 ? -.05 : .04)*fs : 0)); ctx.scale(ks[i], ks[i]); ctx.rotate(fam==='small' || fam==='heart' ? (i % 2 ? .08 : -.07) : 0); fn(c, i); ctx.restore(); q += w + sp; }); return q; };
    if (fam==='impact'){
      ctx.globalAlpha = .28; ctx.fillStyle = edge; for (const d of [3, 2, 1]){ ctx.save(); ctx.translate(-fs*.075*d, fs*.045*d); put(c=>ctx.fillText(c, 0, 0)); ctx.restore(); } ctx.globalAlpha = 1;
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = fs*.18; ctx.strokeStyle = edge; ctx.lineWidth = fs*.15; put(c=>ctx.strokeText(c, 0, 0)); ctx.shadowBlur = 0; ctx.fillStyle = ink; put(c=>ctx.fillText(c, 0, 0));
    } else if (fam==='hum'){
      ctx.fillStyle = ink; ctx.shadowColor = edge; ctx.shadowBlur = fs*.22; for (const [d, a] of [[.09, .22], [-.09, .22], [0, .9]]){ ctx.globalAlpha = a; ctx.save(); ctx.translate(fs*d, fs*d*.5); put(c=>ctx.fillText(c, 0, 0)); ctx.restore(); }
    } else {
      ctx.strokeStyle = edge; ctx.lineWidth = fs*(fam==='small' ? .13 : .1); if (fam==='beep' || fam==='heart'){ ctx.shadowColor = ink; ctx.shadowBlur = fs*.4; } put(c=>ctx.strokeText(c, 0, 0)); ctx.shadowBlur = 0; ctx.fillStyle = ink; put(c=>ctx.fillText(c, 0, 0));
    }
    if (long){   // 길게 끄는 소리는 끝이 가늘어지는 선으로
      const q = total/2 - fs*1.19, e = total/2 + (fam==='impact' ? fs*.5 : 0), th = fs*.055; ctx.globalAlpha = fam==='hum' ? .8 : 1; ctx.beginPath(); ctx.moveTo(q, y - th); ctx.quadraticCurveTo((q + e)/2, y - th*.8, e, y); ctx.quadraticCurveTo((q + e)/2, y + th*.8, q, y + th); ctx.closePath(); ctx.strokeStyle = edge; ctx.lineWidth = fs*.07; ctx.stroke(); ctx.fillStyle = ink; ctx.fill(); ctx.globalAlpha = 1;
    }
  });
  ctx.restore();
}

/* ---------- 상태창 ---------- */
/* [✨System] 같은 머리말은 작은 제목으로 빼요 */
function sysParts(t){ const m = String(t).trim().match(/^[\[【<(]?\s*(?:\p{Extended_Pictographic}|\uFE0F|\s)*(system|시스템|알림|notice|quest|퀘스트)\s*[\]】>)]?\s*[:：\-]?\s*([\s\S]*)$/iu); return m && m[2].trim() ? { head: /[a-z]/i.test(m[1]) ? m[1].toUpperCase() : m[1], body: m[2].trim() } : sysTitle(String(t).trim()); }
function sysTitle(t){ const m = t.match(/^[\[【<]\s*([^\]】>\n]{1,24})\s*[\]】>]\s*\n([\s\S]+)$/); return m ? { head:m[1].trim(), body:m[2].trim() } : { head: /레벨|각성|스킬|퀘스트|획득|보상|등급|던전|게이트|lv\.?|hp|mp/i.test(t) ? 'SYSTEM' : '', body:t }; }
function drawSystem(ctx, ln, L){
  const { rect:r, fs, cx } = L, pal = paletteFor('system', ln), rgb = /^#/.test(pal.stroke) ? rgbOf(pal.stroke) : '98,210,255'; ctx.save();
  ctx.shadowColor = `rgba(${rgb},.85)`; ctx.shadowBlur = fs*1.3; ctx.fillStyle = 'rgba(6,18,36,.82)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.shadowBlur = 0;
  let g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, `rgba(${rgb},.26)`); g.addColorStop(.4, `rgba(${rgb},.07)`); g.addColorStop(1, `rgba(${rgb},.16)`); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = `rgba(${rgb},.07)`; for (let y = r.y + fs*.2; y < r.y + r.h; y += fs*.26) ctx.fillRect(r.x, y, r.w, Math.max(1, fs*.045));
  const edge = y => { g = ctx.createLinearGradient(r.x - fs*1.2, 0, r.x + r.w + fs*1.2, 0); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(.14, `rgba(${rgb},.95)`); g.addColorStop(.5, '#eafaff'); g.addColorStop(.86, `rgba(${rgb},.95)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.shadowColor = `rgba(${rgb},1)`; ctx.shadowBlur = fs*.5; ctx.fillRect(r.x - fs*1.2, y - fs*.045, r.w + fs*2.4, fs*.09); ctx.shadowBlur = 0; };
  edge(r.y); edge(r.y + r.h); ctx.strokeStyle = `rgba(${rgb},.5)`; ctx.lineWidth = Math.max(1, fs*.05); ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(r.x, r.y + r.h); ctx.moveTo(r.x + r.w, r.y); ctx.lineTo(r.x + r.w, r.y + r.h); ctx.stroke();
  const hs = fs*(/^[A-Z]+$/.test(L.sys.head) ? .62 : .84), hy = r.y + fs*1.05; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.font = `700 ${hs}px "IBM Plex Sans KR", "Nanum Gothic", sans-serif`; if (canSpace) ctx.letterSpacing = (hs*(/^[A-Z]+$/.test(L.sys.head) ? .28 : .04)).toFixed(1) + 'px'; ctx.fillStyle = `rgba(${rgb},1)`; ctx.fillText(L.sys.head, cx, hy);
  const hw = ctx.measureText(L.sys.head).width/2 + fs*.5; if (canSpace) ctx.letterSpacing = '0px'; ctx.fillStyle = `rgba(${rgb},.55)`; const arm = Math.min(fs*2.4, r.w/2 - hw - fs*.5); if (L.sys.head && arm > fs*.4) for (const s of [-1, 1]) ctx.fillRect(s < 0 ? cx - hw - arm : cx + hw, hy - .5, arm, Math.max(1, fs*.04));
  ctx.font = fontFor(ln, fs); ctx.fillStyle = ln.color || '#f2fbff'; ctx.shadowColor = `rgba(${rgb},.9)`; ctx.shadowBlur = fs*.45; const many = L.lines.length > 3, al = ln.align || (many ? 'left' : 'center'); ctx.textAlign = al; const x = al==='left' ? r.x + L.padX : al==='right' ? r.x + r.w - L.padX : cx;
  L.lines.forEach((s, i)=>ctx.fillText(s, x, r.y + fs*(L.sys.head ? 1.95 : .9) + L.lh*(i + .5))); ctx.restore();
}

/* ---------- 켜고 끄기 ---------- */
/* 예전 원고를 웹툰 흐름으로 바꿔요. 그림은 그대로 두고, 끄면 예전 자리로 돌아가요 */
async function setFlow(on){
  const S0 = P.settings; if (!!S0.flow===on) return;
  if (on){
    P.panels.forEach(pn=>{ pn.keep = { auto:pn.auto, bs:pn.bs, fx:pn.fx, L:Object.fromEntries(pn.lines.map(l=>[l.id, { x:l.x, y:l.y, w:l.w, aw:l.aw, tail:l.tail, tx:l.tx, ty:l.ty, moved:l.moved }])) }; pn.auto = true; delete pn.fl; delete pn.pad; });
    S0.flow = true; delete S0.flowOff; S0.flowFs = S0.fontScale; if (Math.abs(S0.fontScale - .042) < .0005) S0.fontScale = .039; if (S0.breath==null) S0.breath = 1;
  } else {
    S0.flow = false; S0.flowOff = true; if (S0.flowFs){ S0.fontScale = S0.flowFs; delete S0.flowFs; }
    P.panels.forEach(pn=>{ const k = pn.keep; delete pn.pad; if (k){ pn.auto = k.auto; pn.bs = k.bs; pn.fx = k.fx; pn.lines.forEach(l=>{ const o = k.L[l.id]; if (o) Object.assign(l, o); else l.x = null; }); delete pn.keep; } else { pn.fx = (pn.fx||[]).filter(f=>!f.auto); pn.lines.forEach(l=>{ l.x = null; }); } delete pn.pk; });
  }
  fitCache.clear(); await redirect(on);
}
/* 모든 컷의 연출과 말풍선 자리를 처음부터 다시 정해요 */
async function redirect(all=true){
  await ensureFonts(); for (const pn of P.panels) await ensureFaces(pn);
  if (P.settings.flow && all){ directFlow(P.panels, {force:true}); for (const pn of P.panels){ pn.auto = true; if (!slotOf(pn)){ placeFlow(pn, {all:true}); pn.pk = placeKey(pn); } } }
  else for (const pn of P.panels) if (pn.lines.some(l=>l.text && l.x==null)) placeBubbles(pn);
  save(); fillSettings(); renderBoard(); renderReady();
}
/* ---------- 웹툰으로 보기 ---------- */
async function openReader(){
  if (!P.panels.length){ toast('원고에 컷이 없어요.'); return; }
  const box = h('div',{class:'reader', role:'dialog', 'aria-modal':'true', 'aria-label':'웹툰으로 보기'}), col = h('div',{class:'rcol'}, h('p',{class:'rmsg', text:'원고를 이어 붙이는 중이에요…'})), close = ()=>{ box.remove(); document.removeEventListener('keydown', esc); document.body.style.overflow = ''; }, esc = e=>{ if (e.key==='Escape') close(); };
  box.append(h('button',{class:'rclose', type:'button', text:'닫기', onclick:close}), col); document.addEventListener('keydown', esc); document.body.style.overflow = 'hidden'; document.body.append(box); box.tabIndex = -1; box.focus(); await sleep(30);
  try{ const W = 720, bl = await renderBlocksAt(W); col.textContent = ''; col.style.background = pageBg(); bl.forEach(b=>{ b.c.style.marginBottom = (b.gap/W*100) + '%'; b.c.setAttribute('aria-label', b.label); b.c.setAttribute('role', 'img'); col.append(b.c); }); col.append(h('div',{style:`height:${tailRoom(W)/W*100}%;min-height:80px`})); }
  catch(e){ col.textContent = ''; col.append(h('p',{class:'rmsg', text:'보여 주지 못했어요: ' + (e.message||e)})); }
}
/* ---------- 컷 모양 바꾸기 ---------- */
function openCutShape(pn){
  dynModal(`컷 ${P.panels.indexOf(pn)+1} 모양`, (card, close)=>{
    const body = h('div',{class:'cutshape'}), set = o => { pn.fu = {...(pn.fu||{})}; for (const k in o) if (o[k]===undefined) delete pn.fu[k]; else pn.fu[k] = o[k]; if (!Object.keys(pn.fu).length) delete pn.fu; save(); rerenderPanel(pn); draw(); };
    const row = (label, list) => h('div',{class:'bt-row'}, h('span',{class:'bt-lbl', text:label}), h('div',{class:'seg', role:'group', 'aria-label':label}, ...list.map(([t, on, f])=>h('button',{type:'button', class:on ? 'on' : '', 'aria-pressed':String(!!on), text:t, onclick:f}))));
    const draw = ()=>{ const u = pn.fu||{}, f = flOf(pn), w = f.w, img = (pn.kind||'image')==='image'; body.textContent = '';
      if (img) body.append(row('너비', [['저절로', u.w==null, ()=>set({ w:undefined, x:undefined })], ['꽉 차게', u.w===1, ()=>set({ w:1, x:0 })], ['여백 두고', u.w===.86, ()=>set({ w:.86, x:.07 })], ['작게', u.w===.62, ()=>set({ w:.62, x:.19 })]]),
        w < 1 ? row('자리', [['왼쪽', f.x < (1 - w)*.25, ()=>set({ w, x:0 })], ['가운데', f.x >= (1 - w)*.25 && f.x <= (1 - w)*.75, ()=>set({ w, x:+((1 - w)/2).toFixed(3) })], ['오른쪽', f.x > (1 - w)*.75, ()=>set({ w, x:+(1 - w).toFixed(3) })]]) : '',
        row('높이', [['저절로', u.r==null, ()=>set({ r:undefined })], ['띠처럼 낮게', u.r===.5, ()=>set({ r:.5 })], ['보통', u.r===1, ()=>set({ r:1 })], ['높게', u.r===1.46, ()=>set({ r:1.46 })]]),
        row('테두리', [['저절로', u.ln==null && u.sl==null, ()=>set({ ln:undefined, sl:undefined })], ['없이', u.ln===0, ()=>set({ ln:0, sl:0 })], ['가는 선', u.ln===1, ()=>set({ ln:1, sl:0 })], ['비스듬히', !!u.sl, ()=>set({ sl:1, ln:0 })]]),
        row('위쪽', [['저절로', u.ft==null, ()=>set({ ft:undefined })], ['또렷하게', u.ft===0, ()=>set({ ft:0 })], ['배경에서 떠오르게', u.ft > 0, ()=>set({ ft:.5 })]]),
        row('아래쪽', [['또렷하게', !f.fb, ()=>set({ fb:undefined })], ['배경으로 사라지게', f.fb > 0, ()=>set({ fb:.45 })]]));
      body.append(row('배경', [['저절로', u.bg==null, ()=>set({ bg:undefined })], ['흰색', u.bg==='white', ()=>set({ bg:'white' })], ['검정', u.bg==='black', ()=>set({ bg:'black' })]]),
        row('위 여백', [['저절로', u.gap==null, ()=>set({ gap:undefined })], ['좁게', u.gap===.08, ()=>set({ gap:.08 })], ['넓게', u.gap===.5, ()=>set({ gap:.5 })], ['아주 넓게', u.gap===.95, ()=>set({ gap:.95 })]])); };
    draw(); card.append(h('p',{class:'small muted', style:'margin:0', text:'누르면 원고에 바로 보여요.'}), body, h('div',{class:'row'}, h('button',{class:'btn sm', type:'button', text:'닫기', onclick:close}), h('button',{class:'btn ghost sm', type:'button', text:'모두 저절로', onclick:()=>{ delete pn.fu; save(); rerenderPanel(pn); draw(); }})));
  });
}
