/* 말풍선 모양·꼬리·자리 잡기
   - 글자 수에 맞춰 풍선 폭과 줄바꿈을 정해요 (직접 폭을 바꾼 풍선은 그대로)
   - 꼬리는 말하는 사람의 얼굴 쪽으로 휘어요. 꼬리 끝을 끌면 그 자리를 가리켜요
   - 같은 사람이 이어서 말하면 풍선이 붙고 꼬리는 하나만 나와요
   - 얼굴을 가리지 않고, 읽는 순서(위→아래)대로 놓아요 */
const JOINABLE = new Set(['speech', 'whisper', 'shout', 'tremble', 'speechRect']);   // 이어 말하면 붙는 풍선
const fitCache = new Map();

/* ---------- 줄바꿈: 줄 길이가 고르고, 마지막에 한 글자만 남지 않는 폭을 찾아요 ---------- */
function fitText(ctx, text, fs, lh, maxW, box){
  const key = [ctx.font, ctx.letterSpacing || '', Math.round(maxW), (box ? 1 : 0) + (P.settings.flow ? 2 : 0), text].join('|');
  const hit = fitCache.get(key); if (hit) return hit;
  const width = s => ctx.measureText(s).width, whole = Math.max(...String(text).split('\n').map(width), 1);
  const aim = box ? 3.1 : P.settings.flow ? 1.95 : 1.55, longest = Math.max(...String(text).split(/\s+/).map(width));
  let best = null;
  for (let k=1; k<=9; k++){
    let lo = Math.min(maxW, Math.max(fs*1.5, Math.min(longest, maxW))), hi = maxW;
    if (wrapText(ctx, text, hi).length > k) continue;
    for (let t=0; t<11 && hi - lo > 1; t++){ const mid = (lo + hi)/2; if (wrapText(ctx, text, mid).length <= k) hi = mid; else lo = mid; }
    const lines = wrapText(ctx, text, hi + .5), ws = lines.map(width), w = Math.max(...ws);
    const last = ws[ws.length-1] / w, ratio = (w + fs*1.6) / (lines.length*lh + fs*1.1);
    let cost = Math.abs(Math.log(ratio / aim));
    if (lines.length > 1 && last < .34) cost += .45;
    if (lines.length > 1) cost += (1 - ws.reduce((a,b)=>a+b, 0) / (w*ws.length)) * (box ? .3 : .8);
    if (!box && lines.length === 1 && whole > fs*7.2) cost += .5;
    if (!box && P.settings.flow && lines.length > 2){ const mid = Math.max(...ws.slice(1, -1)); if (mid < Math.max(ws[0], ws[ws.length-1])*.82) cost += .3; }   // 둥근 풍선은 가운데 줄이 가장 길어야 보기 좋아요
    if (!box && lines.length > 5) cost += .25*(lines.length - 5);
    if (!best || cost < best.cost - .02) best = { cost, lines };
    if (lines.length < k) break;
  }
  const out = best ? best.lines : wrapText(ctx, text, maxW);
  fitCache.set(key, out); if (fitCache.size > 1500) fitCache.delete(fitCache.keys().next().value);
  return out;
}
/* 글자 줄이 모두 안에 들어가는 가장 작은 둥근 풍선 */
function roundFit(ws, lh, px, py, n){
  const tw = Math.max(...ws), th = ws.length*lh; let rx = tw/2 + px, ry = th/2 + py, f = 1;
  ws.forEach((w, i)=>{ const y = Math.max(Math.abs(-th/2 + i*lh), Math.abs(-th/2 + (i+1)*lh)) - lh*.16, x = w/2 + px*.42; f = Math.max(f, Math.pow(Math.pow(x/rx, n) + Math.pow(y/ry, n), 1/n)); });
  return [rx*f, ry*f];
}
const cloudPuff = (bw, bh, fs) => { const n = Math.round(clamp((bw + bh)*.95/fs, 9, 16)); return [n, Math.PI*(bw + bh)/2/n*.62]; };   // 구름 송이 수와 반지름
const SHAPE_OF = { speech:'ellipse', whisper:'ellipse', shout:'spiky', tremble:'wavy', speechRect:'rrect', phone:'rrect', msg:'rrect', thought:'cloud' };
const freeText = (pn, ln) => pn && /^(narration|mono|recall|caption)$/.test(ln.type) && !ln.theme && (flowOn(pn) ? ((pn.kind||'image')!=='image' || outsideBox(pn, ln)) : pn.auto && (pn.kind==='black' || pn.kind==='white'));

function layoutLine(ctx, ln, W, H, base, wk=1, pn=null){
  const slim = !!P.settings.flow, art = plainSfx(ln) ? SFX_LOOK[sfxFamily(ln.text||'')] : null, free = freeText(pn, ln);
  const t = ln.type, fs = Math.max(8, (base ?? P.settings.fontScale * W) * (SIZE[t]||1) * (ln.fsx||1) * (art ? art.k : 1));
  ctx.font = art ? `${fs.toFixed(1)}px ${art.font}, "Black Han Sans", sans-serif` : fontFor(ln, fs); spacing(ctx, ln, fs);
  const sys = slim && t==='system' ? sysParts(ln.text || ' ') : null, [padX, padY] = padFor(t, fs), lh = fs*(ln.lh || (t==='sfx' ? 1.05 : free && slim ? 1.62 : 1.38)), text = sys ? sys.body : ln.text || ' ', box = BOX.has(t);
  let lines;
  if (ln.aw){
    const cap = t==='system' ? .8 : t==='sfx' ? .8 : box ? (free ? .8 : .66) : .6;
    lines = t==='system' ? wrapText(ctx, text, W*cap - padX*2) : fitText(ctx, text, fs, lh, Math.max(fs*3, Math.min(W*.92, W*cap*wk) - padX*2), box || t==='sfx');
  } else lines = wrapText(ctx, text, Math.max(fs*2, Math.min(W*.94, (ln.w||.44)*W*wk) - padX*2));
  const ws = lines.map(l=>ctx.measureText(l).width), tw = Math.max(...ws, fs);
  if (canSpace) ctx.letterSpacing = '0px';
  const shape = SHAPE_OF[t] || 'rect'; let bw = tw + padX*2, bh = lines.length*lh + padY*2;
  if (shape==='ellipse' || shape==='wavy'){ const [rx, ry] = roundFit(ws, lh, fs*(slim ? 1.12 : .95), fs*(slim ? .84 : .62), slim ? 2.2 : 2.35); bw = rx*2; bh = ry*2; }
  else if (shape==='spiky'){ const [rx, ry] = roundFit(ws, lh, fs*1.0, fs*.75, 2.1); bw = rx*2; bh = ry*2; }
  else if (shape==='cloud'){ const [rx, ry] = roundFit(ws, lh, fs*.7, fs*.45, 2.1); bw = rx*2; bh = ry*2; }
  if (sys){ bw = Math.max(bw, fs*11); bh = lines.length*lh + fs*(sys.head ? 3.05 : 1.8); }
  if (art && art===SFX_LOOK.hum) bw += fs*.16*String(text).length;
  let ox = bw/2, oy = bh/2;   // 뾰족한 끝과 구름 송이까지 화면 안에
  if (shape==='spiky'){ ox *= 1.3; oy *= 1.33; } else if (shape==='cloud'){ const q = cloudPuff(bw, bh, fs); ox = ox*.9 + q[1]; oy = oy*.88 + q[1]; }
  const cx = ox*2 >= W - 4 ? W/2 : clamp((ln.x ?? .5)*W, ox + 2, W - ox - 2), cy = oy*2 >= H - 4 ? H/2 : clamp((ln.y ?? .3)*H, oy + 2, H - oy - 2);
  return { fs, lines, lh, tw, bw, bh, cx, cy, padX, padY, shape, sys, slim, rect:{x:cx-bw/2, y:cy-bh/2, w:bw, h:bh} };
}

/* ---------- 사람 머리 자리 ---------- */
/* 그림에서 찾은 얼굴(pn.faces)이 있으면 그 자리, 없으면 구도 태그로 짐작한 자리 (컷 크기를 1로 본 비율) */
function guessHead(pn, n, i, ar){
  const s = (pn.scene||'').toLowerCase(), cx = n ? centersFor(n)[i].x : .5;
  const g = /close-up|portrait|face focus|eye focus/.test(s) ? [.44, .5] : /full body/.test(s) ? [.26, .15] : /wide shot|scenery/.test(s) ? [.4, .1] : /cowboy shot/.test(s) ? [.25, .22] : [.33, .3];
  const w = g[1] * (n > 1 ? .8 : 1) * (ar < .9 ? .62 : 1), hh = Math.min(.8, w*1.15/ar);
  return { cx, cy: Math.max(hh*.6, g[0]), w, h: hh, real:false };
}
function headsOf(pn, W, H){
  if (!flowOn(pn)) return headsIn(pn, W, H); if ((pn.kind||'image')!=='image') return [];
  const R = flowRect(pn, W); return headsIn(pn, R.w, R.h).map(q=>({...q, cx:(R.x + q.cx*R.w)/W, cy:(R.y + q.cy*R.h)/H, w:q.w*R.w/W, h:q.h*R.h/H }));
}
function headsIn(pn, W, H){
  if ((pn.kind||'image')!=='image') return [];
  const people = pn.chars.map(c=>castById(c.castId)).filter(Boolean), ar = H/W, im = getImg(pn.img);
  const F = pn.img && pn.faces && pn.faces.k===faceKey(pn) ? pn.faces.f : null; let found = [];
  if (F && F.length && im){
    const nw = im.naturalWidth, nh = im.naturalHeight, [sx, sy, sw, sh] = cropRect(pn, im, W, H) || [0, 0, nw, nh];
    found = F.map(f=>({ cx: ((f.x + f.w/2)*nw - sx)/sw, cy: ((f.y + f.h/2)*nh - sy)/sh, w: f.w*nw/sw, h: f.h*nh/sh, real:true })).filter(f=>f.cx > -.1 && f.cx < 1.1 && f.cy > -.1 && f.cy < 1.1);
  }
  const out = [];
  if (found.length >= people.length && people.length){
    const big = found.slice().sort((a,b)=>b.w*b.h - a.w*a.h), use = big.slice(0, people.length).sort((a,b)=>a.cx - b.cx);
    use.forEach((f,i)=>out.push({...f, who: people[i].name.trim()})); big.slice(people.length).forEach(f=>out.push({...f, who:''}));
  } else {
    const left = found.slice();
    people.forEach((c, i)=>{ const g = guessHead(pn, people.length, i, ar);
      if (left.length){ const k = left.reduce((b, f, j)=>Math.abs(f.cx - g.cx) < Math.abs(left[b].cx - g.cx) ? j : b, 0); if (people.length===1 || Math.abs(left[k].cx - g.cx) < .3){ out.push({...left.splice(k, 1)[0], who: c.name.trim()}); return; } }
      out.push({...g, who: c.name.trim()}); });
    left.forEach(f=>out.push({...f, who:''}));
  }
  return out;
}
const faceKey = pn => (pn.img ? pn.img.length + ':' + pn.img.slice(-24) : '');
/* 그림마다 한 번만 찾아서 컷에 적어 둬요 */
const faceBusy = new Set();
async function ensureFaces(pn){
  if (!pn.img || (pn.kind||'image')!=='image' || typeof findFaces!=='function') return false;
  const k = faceKey(pn); if (pn.faces && pn.faces.k===k) return false;
  if (faceBusy.has(pn.id + k)) return false; faceBusy.add(pn.id + k);
  try{ const im = new Image(); im.src = pn.img; await im.decode(); const f = await findFaces(im); if (faceKey(pn)!==k) return false; pn.faces = { k, f }; return true; }
  catch(e){ console.warn('얼굴 찾기', e); pn.faces = { k, f:[] }; return false; }
  finally{ faceBusy.delete(pn.id + k); }
}

/* ---------- 꼬리 ---------- */
function edgeAt(L, th){   // 풍선 가운데에서 th 방향으로 나갔을 때 테두리까지의 거리
  const rx = L.bw/2, ry = L.bh/2, c = Math.abs(Math.cos(th)), s = Math.abs(Math.sin(th));
  if (L.shape==='rrect') return Math.min(c > .001 ? rx/c : 1e9, s > .001 ? ry/s : 1e9) * .98;
  const n = L.shape==='spiky' ? 2.1 : L.slim ? 2.2 : 2.35; return 1 / Math.pow(Math.pow(c/rx, n) + Math.pow(s/ry, n), 1/n);
}
function tailFor(pn, ln, L, W, H, heads){
  if (!TAILED.has(ln.type)) return null;
  const mode = ln.tail || 'auto', fs = L.fs; if (mode==='none') return null;
  if (mode==='point' && ln.tx!=null){ const tx = ln.tx*W, ty = ln.ty*H, th = Math.atan2(ty - L.cy, tx - L.cx); return Math.hypot(tx - L.cx, ty - L.cy) < edgeAt(L, th) + fs*.2 ? null : { th, tx, ty }; }
  let th, len = fs*1.7;
  if (mode==='left') th = Math.PI*.68; else if (mode==='right') th = Math.PI*.32; else if (mode==='down') th = Math.PI/2;
  else {
    const hd = (heads || headsOf(pn, W, H)).find(x=>x.who && x.who===(ln.who||'').trim());
    if (!hd){ if (pn.chars.length || (pn.kind||'image')!=='image' || pn.auto) return null; th = Math.PI/2; }
    else {
      const mx = hd.cx*W, my = (hd.cy + hd.h*.22)*H, r = Math.max(hd.w*W, hd.h*H)*.5; th = Math.atan2(my - L.cy, mx - L.cx);
      const gap = Math.hypot(mx - L.cx, my - L.cy) - edgeAt(L, th) - r*.72; len = L.slim ? clamp(gap, fs*.8, fs*1.55) : clamp(gap, fs*.95, fs*2.5);
    }
  }
  const d = edgeAt(L, th) + len; let tx = clamp(L.cx + Math.cos(th)*d, 3, W - 3), ty = clamp(L.cy + Math.sin(th)*d, 3, H - 3);
  if (Math.hypot(tx - L.cx, ty - L.cy) < edgeAt(L, th) + fs*.45) return null;
  return { th, tx, ty };
}
/* 끝으로 갈수록 가늘어지고 살짝 휘는 꼬리 */
function tailPath(ctx, L, T){
  const fs = L.fs, e = edgeAt(L, T.th), half = Math.min(fs*(L.slim ? .36 : .46), e*.5), d = Math.asin(Math.min(.9, half/e)), at = a => { const q = edgeAt(L, a)*.9; return [L.cx + Math.cos(a)*q, L.cy + Math.sin(a)*q]; };
  const [ax, ay] = at(T.th - d), [bx, by] = at(T.th + d), mx = (ax + bx)/2, my = (ay + by)/2, side = Math.cos(T.th) >= 0 ? 1 : -1;
  const ln = Math.hypot(T.tx - mx, T.ty - my) || 1, nx = -(T.ty - my)/ln, ny = (T.tx - mx)/ln, bend = Math.min(fs*.42, ln*.16)*side;
  const q = (x, y) => [x + (T.tx - x)*.5 + nx*bend, y + (T.ty - y)*.5 + ny*bend];
  ctx.moveTo(ax, ay); ctx.quadraticCurveTo(...q(ax, ay), T.tx, T.ty); ctx.quadraticCurveTo(...q(bx, by), bx, by); ctx.closePath();
}
function bubblePath(ctx, L, seed, grow=0){
  const { cx, cy, fs, shape } = L, rx = L.bw/2 + grow, ry = L.bh/2 + grow;
  if (shape==='rrect'){ rrectPath(ctx, cx - rx, cy - ry, rx*2, ry*2, fs*.9); return; }
  if (shape==='spiky'){
    const R = rng(String(seed)), n = Math.round(clamp((rx + ry)*1.5/fs, 9, 18)); let a0 = R()*.5;
    for (let i=0; i<n; i++){ const a = a0 + i/n*Math.PI*2, b = a + Math.PI/n, k = 1.15 + R()*.16;
      const x = cx + Math.cos(a)*rx*k, y = cy + Math.sin(a)*ry*k*1.02, x2 = cx + Math.cos(b)*rx*1.005, y2 = cy + Math.sin(b)*ry*1.005; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); ctx.lineTo(x2, y2); } ctx.closePath(); return;
  }
  const n = shape==='wavy' ? 200 : 96, p = 2/(L.slim ? 2.2 : 2.35);
  for (let i=0; i<n; i++){ const a = i/n*Math.PI*2, c = Math.cos(a), s = Math.sin(a), k = shape==='wavy' ? 1 + .02*Math.sin(a*26) : 1;
    const x = cx + Math.sign(c)*Math.pow(Math.abs(c), p)*rx*k, y = cy + Math.sign(s)*Math.pow(Math.abs(s), p)*ry*k; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath();
}

/* ---------- 그리기 ----------
   pass 없이 부르면 한 번에, 붙은 풍선은 back(테두리) → front(안쪽) → text 순서로 나눠 그려요 */
function drawBubble(ctx, pn, ln, L, W, H, {pass='', T=undefined}={}){
  const t = ln.type, fx = ln.bfx || '', { cx, cy, bw, bh, fs } = L, r = L.rect;
  if (plainSfx(ln)){ if (pass && pass!=='text') return; ctx.save(); ctx.font = `${fs.toFixed(1)}px ${SFX_LOOK[sfxFamily(ln.text)].font}, "Black Han Sans", sans-serif`; drawSfx(ctx, ln, L); ctx.restore(); return; }
  if (L.sys && !fx){ drawSystem(ctx, ln, L); return; }
  const lw0 = Math.max(1.6, fs / ((SIZE[t]||1) * (ln.fsx||1)) * (L.slim ? .046 : .0667)), lw = fx==='thick' ? lw0*2.1 : lw0, pal = paletteFor(t, ln), seed = ln.id || ln.text;
  if (T===undefined) T = tailFor(pn, ln, L, W, H);
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const shaped = L.shape!=='rect' && L.shape!=='cloud', stroked = fx!=='soft', free = freeText(pn, ln);
  const fillFor = () => {
    if (fx!=='grad' || !/^#/.test(pal.fill)) return pal.fill;
    const g = ctx.createLinearGradient(0, cy-bh/2, 0, cy+bh/2), top = /^#/.test(pal.stroke) ? hexMix(pal.fill, pal.stroke, .28) : pal.fill;
    g.addColorStop(0, hexMix(pal.fill, '#ffffff', .35)); g.addColorStop(1, top); return g;
  };
  const cloud = (grow) => { const rx = bw/2, ry = bh/2, [n, puff] = cloudPuff(bw, bh, fs); ctx.beginPath(); ctx.ellipse(cx, cy, rx + grow, ry + grow, 0, 0, Math.PI*2);
    for (let i=0; i<n; i++){ const a = (i + .5)/n*Math.PI*2, x = cx + Math.cos(a)*rx*.9, y = cy + Math.sin(a)*ry*.88, q = puff + grow; ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, Math.PI*2); }
    if (T) for (let i=0; i<2; i++){ const u = i ? .96 : .48, ex = L.cx + Math.cos(T.th)*edgeAt(L, T.th)*1.08, ey = L.cy + Math.sin(T.th)*edgeAt(L, T.th)*1.08, q = fs*(i ? .17 : .28) + grow, x = ex + (T.tx - ex)*u, y = ey + (T.ty - ey)*u; ctx.moveTo(x + q, y); ctx.arc(x, y, q, 0, Math.PI*2); } };
  const outline = () => { ctx.lineWidth = lw*2; ctx.strokeStyle = pal.stroke; if (fx==='dash' || t==='whisper') ctx.setLineDash([lw*3.2, lw*3]);
    if (L.shape==='cloud'){ ctx.setLineDash([]); ctx.fillStyle = pal.stroke; cloud(lw); ctx.fill(); }
    else { ctx.beginPath(); bubblePath(ctx, L, seed); ctx.stroke(); if (T){ ctx.beginPath(); tailPath(ctx, L, T); ctx.stroke(); } } ctx.setLineDash([]); };
  const inside = () => { ctx.fillStyle = fillFor(); if (L.shape==='cloud'){ cloud(0); ctx.fill(); return; } ctx.beginPath(); bubblePath(ctx, L, seed); ctx.fill(); if (T){ ctx.beginPath(); tailPath(ctx, L, T); ctx.fill(); } };
  const rectBox = (fillOnly) => {
    ctx.fillStyle = fillFor(); ctx.strokeStyle = pal.stroke; ctx.lineWidth = lw; const doStroke = !fillOnly && stroked; if (fx==='dash') ctx.setLineDash([lw*2.6, lw*2.2]);
    if (t==='narration' || t==='mono' || t==='letter'){
      if (fx==='torn'){ tornPath(ctx, r.x, r.y, r.w, r.h, fs, seed); ctx.fill(); if (doStroke && t!=='mono') ctx.stroke(); }
      else { ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.fill(); if (doStroke && t!=='mono'){ ctx.lineWidth = lw*.85; ctx.stroke(); } }
      if (t==='letter' && !fillOnly){
        ctx.setLineDash([]); ctx.strokeStyle = pal.rule; ctx.lineWidth = Math.max(1, lw*.5);
        for (let i=0;i<L.lines.length;i++){ const y = cy - (L.lines.length-1)*L.lh/2 + i*L.lh + L.lh*.48; ctx.beginPath(); ctx.moveTo(r.x+L.padX*.6, y); ctx.lineTo(r.x+r.w-L.padX*.6, y); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.save(); ctx.translate(r.x + r.w/2, r.y); ctx.rotate(-.05); ctx.fillRect(-fs*1.4, -fs*.35, fs*2.8, fs*.75); ctx.restore();
      }
    } else if (t==='recall'){
      const g = ctx.createRadialGradient(cx, cy, Math.min(bw,bh)*.25, cx, cy, Math.max(bw,bh)*.62), base = /^#/.test(pal.fill) ? pal.fill : '#ffffff', rgb = [1,3,5].map(i=>parseInt(base.slice(i,i+2),16)).join(',');
      g.addColorStop(0, `rgba(${rgb},.95)`); g.addColorStop(.75, `rgba(${rgb},.85)`); g.addColorStop(1, `rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(r.x - fs, r.y - fs*.8, r.w + fs*2, r.h + fs*1.6);
    } else if (t==='caption'){ ctx.fillRect(r.x, r.y, r.w, r.h); if (!fillOnly){ ctx.fillStyle = pal.bar; ctx.fillRect(r.x, r.y, fs*.32, r.h); } }
    else if (t==='system'){
      if (!fillOnly && fx!=='soft'){ ctx.shadowColor = pal.glow; ctx.shadowBlur = fs*.9; }
      ctx.beginPath(); rrectPath(ctx, r.x, r.y, r.w, r.h, fs*.35); ctx.fillStyle = pal.fill; ctx.fill(); ctx.shadowBlur = 0;
      if (doStroke){ ctx.strokeStyle = pal.stroke; ctx.lineWidth = lw*.9; ctx.stroke(); const c=fs*.75; ctx.lineWidth=lw*1.6; ctx.strokeStyle=pal.corner; ctx.setLineDash([]);
        [[r.x,r.y,1,1],[r.x+r.w,r.y,-1,1],[r.x,r.y+r.h,1,-1],[r.x+r.w,r.y+r.h,-1,-1]].forEach(([x,y,sx,sy])=>{ ctx.beginPath(); ctx.moveTo(x+sx*c,y+sy*lw); ctx.lineTo(x+sx*lw,y+sy*lw); ctx.lineTo(x+sx*lw,y+sy*c); ctx.stroke(); }); }
    }
    ctx.setLineDash([]);
  };
  const round = shaped || L.shape==='cloud', textOnly = t==='sfx' || t==='plain';
  const body = fillOnly => { if (!round) return rectBox(fillOnly); if (!fillOnly && stroked) outline(); inside(); };
  if (!textOnly && !free && pass!=='text'){
    if (pass==='back'){ if (stroked) outline(); ctx.restore(); return; }
    if (pass==='front'){ inside(); ctx.restore(); return; }
    if (fx==='shake'){ ctx.save(); ctx.globalAlpha = .3; ctx.translate(fs*.45, fs*.18); body(true); ctx.translate(-fs*.9, -fs*.1); ctx.globalAlpha = .18; body(true); ctx.restore(); }
    if (fx==='shadow' || fx==='glow' || fx==='soft'){
      ctx.save(); if (fx==='glow'){ ctx.shadowColor = pal.glow; ctx.shadowBlur = fs*1.6; }
      else { ctx.shadowColor = 'rgba(0,0,0,.38)'; ctx.shadowBlur = fs*(fx==='soft' ? .9 : .35); ctx.shadowOffsetX = fx==='soft' ? 0 : fs*.22; ctx.shadowOffsetY = fs*(fx==='soft' ? .15 : .3); }
      body(true); if (fx==='glow') body(true); ctx.restore();
    }
    body(false);
    if (t==='phone' && stroked){ ctx.lineWidth = lw*.55; ctx.strokeStyle = pal.stroke; ctx.beginPath(); bubblePath(ctx, L, seed, -fs*.26); ctx.stroke(); }
    if (fx==='double' && stroked){
      ctx.save(); ctx.strokeStyle = pal.stroke; ctx.lineWidth = lw*.7; const g = fs*.32;
      if (round){ ctx.beginPath(); bubblePath(ctx, L.shape==='cloud' ? {...L, shape:'ellipse'} : L, seed, g); ctx.stroke(); } else { ctx.beginPath(); rrectPath(ctx, r.x-g, r.y-g, r.w+g*2, r.h+g*2, t==='system' ? fs*.5 : 1); ctx.stroke(); } ctx.restore();
    }
  }
  if (pass && pass!=='text'){ ctx.restore(); return; }
  if (fx==='sparkle'){
    ctx.save(); const R = rng((ln.id||'') + ln.text); const col = THEMES[ln.theme||'']?.fill ? pal.stroke : '#ffd76a'; ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = fs*.5;
    [[-.5,-.5],[.5,-.42],[.46,.5],[-.48,.4],[0,-.62]].forEach(([px,py],k)=>{ if (k>3 && R()<.5) return; starPath(ctx, cx + px*bw*(1.05+R()*.1), cy + py*bh*(1.1+R()*.2), fs*(.32+R()*.3)); ctx.fill(); }); ctx.restore();
  }
  let align = 'center'; if (BOX.has(t) && t!=='recall') align = 'left'; if (free) align = 'center';
  const dark = pn && (flowOn(pn) ? lum(bgPair(pn)[1]) < .4 : pn.kind==='black'), al = ln.align || align;
  ctx.font = fontFor(ln, fs); spacing(ctx, ln, fs); ctx.textBaseline = 'middle'; ctx.textAlign = al;
  const y0 = cy - (L.lines.length-1)*L.lh/2, x0 = al==='left' ? r.x + L.padX : al==='right' ? r.x + r.w - L.padX : cx;
  if (free){ ctx.fillStyle = ln.color || (dark ? '#f4f4f5' : INK); L.lines.forEach((s,i)=>ctx.fillText(s, x0, y0 + i*L.lh)); }
  else if (textOnly){
    const th = THEMES[ln.theme||''], col = ln.color || (th && th.fill ? th.stroke : (dark ? '#ffffff' : INK)), edge = th && th.fill ? th.fill : (lum(col) > .6 ? INK : '#ffffff');
    const deg = t==='sfx' ? (ln.rot ?? -8) : (ln.rot || 0), ew = fs*(t==='sfx' ? .16 : .24);
    ctx.translate(cx, cy); ctx.rotate(deg*Math.PI/180);
    const xr = al==='left' ? -L.tw/2 : al==='right' ? L.tw/2 : 0, each = fn => L.lines.forEach((s,i)=>fn(s, -(L.lines.length-1)*L.lh/2 + i*L.lh));
    if (fx==='shake'){ ctx.save(); ctx.globalAlpha = .32; each((s,y)=>{ ctx.fillStyle = col; ctx.fillText(s, xr + fs*.18, y + fs*.06); ctx.fillText(s, xr - fs*.16, y - fs*.04); }); ctx.restore(); }
    if (fx==='shadow'||fx==='glow'||fx==='soft'){ ctx.shadowColor = fx==='glow' ? (th && th.fill ? th.stroke : 'rgba(255,214,120,.95)') : 'rgba(0,0,0,.45)'; ctx.shadowBlur = fs*(fx==='glow' ? .8 : .25); ctx.shadowOffsetY = fx==='glow' ? 0 : fs*.08; }
    each((s,y)=>{
      if (fx==='double'){ ctx.lineWidth = ew*2.4; ctx.strokeStyle = col; ctx.strokeText(s,xr,y); }
      if (fx!=='soft'){ ctx.lineWidth = fx==='thick' ? ew*1.8 : ew; ctx.strokeStyle = edge; ctx.strokeText(s,xr,y); }
      ctx.shadowColor = 'rgba(0,0,0,0)';
      if (ln.bold){ ctx.lineWidth = fs*.06; ctx.strokeStyle = col; ctx.strokeText(s,xr,y); }
      if (fx==='grad'){ const g = ctx.createLinearGradient(0, y-L.lh/2, 0, y+L.lh/2); g.addColorStop(0, /^#/.test(col) ? hexMix(col,'#ffffff',.45) : col); g.addColorStop(1, col); ctx.fillStyle = g; } else ctx.fillStyle = col;
      ctx.fillText(s,xr,y);
    });
  } else {
    const col = ln.color || pal.text;
    L.lines.forEach((s,i)=>{ const y = y0 + i*L.lh; if (ln.bold){ ctx.lineWidth = fs*.07; ctx.strokeStyle = col; ctx.strokeText(s, x0, y); } ctx.fillStyle = col; ctx.fillText(s, x0, y); });
  }
  ctx.restore();
}
/* 같은 사람이 이어 말한 풍선이 서로 닿아 있으면 한 덩어리로 그려요 */
function bubbleGroups(pn, layouts){
  const ls = pn.lines.filter(l=>l.text && layouts[l.id]), out = [];
  ls.forEach(l=>{
    const g = out[out.length-1], p = g && g[g.length-1];
    if (p && JOINABLE.has(l.type) && p.type===l.type && (p.who||'')===(l.who||'') && !l.bfx && !p.bfx && (p.theme||'')===(l.theme||'')){
      const a = layouts[p.id], b = layouts[l.id], dx = Math.abs(a.cx - b.cx)/((a.bw + b.bw)/2), dy = Math.abs(a.cy - b.cy)/((a.bh + b.bh)/2);
      if (Math.pow(dx, 2.35) + Math.pow(dy, 2.35) < .985){ g.push(l); return; }
    }
    out.push([l]);
  });
  return out;
}
function drawPanel(ctx, pn, W, H, idx, {selectedId=null, hq=false}={}){
  const kind = pn.kind || 'image', flow = flowOn(pn);
  if (flow) drawFlow(ctx, pn, W, H, idx, hq);
  else if (kind==='black'){ ctx.fillStyle = '#0c0d0f'; ctx.fillRect(0,0,W,H); }
  else if (kind==='white'){ ctx.fillStyle = '#ffffff'; ctx.fillRect(0,0,W,H); }
  else { const im = getImg(pn.img); if (im) drawPicture(ctx, pn, im, W, H, hq); else drawPlaceholder(ctx, pn, W, H, idx); }
  if (!flow){ drawFx(ctx, pn, W, H); if (!slotOf(pn)) drawFrame(ctx, pn, W, H); }
  const layouts = {}, fb = fontBase(pn, W), heads = headsOf(pn, W, H);
  for (const ln of pn.lines) if (ln.text) layouts[ln.id] = layoutLine(ctx, ln, W, H, fb, wrapK(pn), pn);
  for (const g of bubbleGroups(pn, layouts)){
    const tails = g.map(l=>tailFor(pn, l, layouts[l.id], W, H, heads));
    if (g.length > 1){   // 저절로 나온 꼬리는 얼굴에 가장 가까운 풍선 하나에만
      const auto = g.map((l,i)=>(l.tail||'auto')==='auto' && tails[i] ? i : -1).filter(i=>i>=0), hd = heads.find(x=>x.who===(g[0].who||'').trim());
      if (auto.length > 1){ const far = i => { const L = layouts[g[i].id]; return hd ? Math.hypot(hd.cx*W - L.cx, hd.cy*H - L.cy) : -i; }, keep = auto.reduce((b,i)=>far(i) < far(b)*.98 ? i : b, auto[auto.length-1]); auto.forEach(i=>{ if (i!==keep) tails[i] = null; }); }
    }
    g.forEach((l,i)=>{ layouts[l.id].tail = tails[i]; });
    if (g.length > 1) for (const pass of ['back','front','text']) g.forEach((l,i)=>drawBubble(ctx, pn, l, layouts[l.id], W, H, {pass, T:tails[i]}));
    else drawBubble(ctx, pn, g[0], layouts[g[0].id], W, H, {T:tails[0]});
  }
  if (selectedId && layouts[selectedId]){
    const L = layouts[selectedId], r = L.rect, m = 6;
    ctx.save(); ctx.setLineDash([6,4]); ctx.strokeStyle='#2E93C9'; ctx.lineWidth=2; ctx.strokeRect(r.x-m, r.y-m, r.w+2*m, r.h+2*m);
    ctx.setLineDash([]); ctx.fillStyle='#2E93C9'; ctx.beginPath(); ctx.arc(r.x+r.w+m, r.y+r.h+m, 8, 0, Math.PI*2); ctx.fill();
    const ln = pn.lines.find(l=>l.id===selectedId), q = ln && TAILED.has(ln.type) && ln.tail!=='none' ? tailGrip(L, W, H) : null;
    if (q){ ctx.beginPath(); ctx.arc(q.x, q.y, 8, 0, Math.PI*2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#E0457B'; ctx.stroke(); } ctx.restore();
  }
  return layouts;
}
const tailGrip = (L, W, H) => L.tail ? { x:L.tail.tx, y:L.tail.ty } : { x:clamp(L.cx, 8, W - 8), y:clamp(L.cy + L.bh/2 + L.fs*1.2, 8, H - 8) };

/* ---------- 자리 잡기 ---------- */
let fontsReady = false;
function placeKey(pn){
  const s = slotOf(pn), t = JSON.stringify([fontsReady, faceKey(pn), pn.faces && pn.faces.k===faceKey(pn) ? pn.faces.f.length : -1, pn.scene, pn.chars.map(c=>c.castId), pn.kind, P.settings.fontScale, flowOn(pn) ? [flOf(pn), boxR(pn).toFixed(3), breath(), (P.panels[P.panels.indexOf(pn)-1]||{}).gap, bgPair(pn), pn.cropX, pn.cropY] : 0, s ? [s.bw, s.bh, pn.cropX, pn.cropY] : pn.ratio, pn.lines.map(l=>[l.type, l.who, l.text, l.fsx, l.font, l.aw, l.moved])]);
  let v = 0; for (let i=0; i<t.length; i++) v = Math.imul(v, 31) + t.charCodeAt(i) | 0; return v;
}
/* 글이나 그림이 바뀐 컷만 다시 놓아요. 직접 옮긴 풍선은 건드리지 않아요 */
function ensurePlaced(pn){ if (flowOn(pn) ? false : (!pn.auto || P.settings.smartPlace===false)) return false; const k = placeKey(pn); if (pn.pk===k) return false; placeBubbles(pn); if (slotOf(pn)) fitInSlot(pn); pn.pk = placeKey(pn); return true; }

/* only: 이 줄들만 놓고 나머지는 그대로 (예전 원고에 새 말풍선을 더할 때) */
function placeBubbles(pn, {all=false, only=null}={}){
  if (flowOn(pn)) return placeFlow(pn, {all, only}); delete pn.pad;
  const ls = pn.lines.filter(l=>l.text); if (!ls.length) return 0;
  ls.forEach(l=>{ if (all){ delete l.moved; if (l.tail==='point') l.tail = 'auto'; l.aw = 1; } if (l.x==null) l.aw = 1; });
  const W = 480, H = Math.round(W*panelAspect(pn)), ctx = document.createElement('canvas').getContext('2d'), im = getImg(pn.img);
  let best = null;
  for (const bs of [1, .92, .84, .77]){ pn.bs = bs; const r = tryPlace(pn, ls, W, H, ctx, im, l=>l.x!=null && (l.moved || (only && !only.has(l))), !all && pn.pk!=null); if (!best || r.cost < best.cost*.72 - .5) best = {...r, bs}; if (r.cost < 2.5) break; }
  pn.bs = best.bs; if (pn.bs===1) delete pn.bs;
  best.pos.forEach(([l, x, y])=>{ l.x = +x.toFixed(4); l.y = +y.toFixed(4); if (l.w==null) l.w = l.type==='system' ? .72 : BOX.has(l.type) ? .58 : .44; });
  return best.pos.length;
}
function tryPlace(pn, ls, W, H, ctx, im, locked, stay){
  const fb = fontBase(pn, W), wk = wrapK(pn), heads = headsOf(pn, W, H), kind = pn.kind || 'image', pos = [], placed = []; let total = 0;
  const size = l => layoutLine(ctx, {...l, x:.5, y:.5}, W, H, fb, wk, pn);
  if (kind!=='image'){   // 그림 없는 컷: 가운데에 차례로 쌓기
    const Ls = ls.map(size), gap = fb*.9, sum = Ls.reduce((a,L)=>a + L.bh, 0) + gap*(ls.length - 1); let y = Math.max(8, (H - sum)/2);
    ls.forEach((l,i)=>{ if (!locked(l)) pos.push([l, .5, (y + Ls[i].bh/2)/H]); y += Ls[i].bh + gap; }); return { pos, cost: sum > H ? 5 : 0 };
  }
  const cr = im ? cropRect(pn, im, W, H) : null, map = im ? busyMap(im, `${pn.id}|${faceKey(pn)}|${cr ? cr.map(Math.round).join(',') : ''}`, cr) : null;
  // 이어 말한 풍선·나란한 나레이션은 한 묶음으로 움직여요
  const units = [];
  ls.forEach(l=>{
    const L = size(l), u = units[units.length-1], p = u && u.items[u.items.length-1].l, box = BOX.has(l.type);
    if (locked(l)){ const r = layoutLine(ctx, l, W, H, fb, wk, pn).rect; placed.push(r); units.push({ fixed:r, items:[{l, L}] }); return; }
    if (p && !u.fixed && l.type!=='sfx' && l.type!=='system' && u.items.length < 3 && ((box && p.type===l.type && l.type!=='caption') || (!box && p.type===l.type && JOINABLE.has(l.type) && (p.who||'')===(l.who||'')))) u.items.push({l, L});
    else units.push({ kind: l.type==='sfx' ? 'sfx' : l.type==='system' ? 'sys' : box ? 'box' : 'say', items:[{l, L}] });
  });
  const hds = heads.map(f=>({ who:f.who, real:f.real, x:(f.cx - f.w*.56)*W, y:(f.cy - f.h*.72)*H, w:f.w*1.12*W, h:f.h*1.3*H }));
  const inter = (a, b) => Math.max(0, Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y));
  const edge = (r, f) => { const dx = Math.max(f.x - (r.x + r.w), r.x - (f.x + f.w), 0), dy = Math.max(f.y - (r.y + r.h), r.y - (f.y + f.h), 0); return Math.hypot(dx, dy); };
  const spokenAt = units.findIndex(u=>u.kind==='say'), M = 6; let prev = null, prevWho = null, prevSide = 0;
  units.forEach((u, ui)=>{
    if (u.fixed){ if (!['sfx','system'].includes(u.items[0].l.type)) prev = u.fixed; return; }
    const fs = u.items[0].L.fs, n = u.items.length;
    // 묶음 안의 자리: 풍선은 지그재그로 살짝 겹치고, 나레이션은 아래로 쌓아요
    const arr = sgn => { const o = [{x:0, y:0}]; for (let i=1; i<n; i++){ const a = u.items[i-1].L, b = u.items[i].L, p = o[i-1];
      if (u.kind==='box') o.push({ x: p.x + (b.bw - a.bw)/2 + fs*.5, y: p.y + (a.bh + b.bh)/2 + fs*.28 });
      else o.push({ x: p.x + sgn*(i%2 ? 1 : -1)*(a.bw + b.bw)*.16, y: p.y + (a.bh + b.bh)/2 - fs*.3 }); } return o; };
    let best = null;
    const after = u.kind==='box' && spokenAt >= 0 && ui > spokenAt, head = u.kind==='say' ? hds.find(f=>f.who && f.who===(u.items[0].l.who||'').trim()) : null;
    for (const sgn of (n > 1 && u.kind==='say' ? [1, -1] : [1])){
      const off = arr(sgn), x0 = Math.min(...off.map((o,i)=>o.x - u.items[i].L.bw/2)), x1 = Math.max(...off.map((o,i)=>o.x + u.items[i].L.bw/2)), y0 = Math.min(...off.map((o,i)=>o.y - u.items[i].L.bh/2)), y1 = Math.max(...off.map((o,i)=>o.y + u.items[i].L.bh/2));
      const gw = x1 - x0, gh = y1 - y0, sx = Math.max(0, W - 2*M - gw), sy = Math.max(0, H - 2*M - gh), NX = 9, NY = 15;
      for (let iy=0; iy<=NY; iy++) for (let ix=0; ix<=NX; ix++){
        const gx = M + (sx ? sx*ix/NX : (W - 2*M - gw)/2), gy = M + sy*iy/NY, rs = off.map((o,i)=>{ const L = u.items[i].L; return { x: gx + o.x - x0 - L.bw/2, y: gy + o.y - y0 - L.bh/2, w: L.bw, h: L.bh }; });
        const g = { x:gx, y:gy, w:gw, h:gh }, mid = (gx + gw/2)/W; let c = 0, hard = 0;
        for (const r of rs){ const A = r.w*r.h;
          for (const q of placed) hard += inter({x:r.x-4, y:r.y-4, w:r.w+8, h:r.h+8}, q)/Math.min(A, q.w*q.h)*40;
          for (const f of hds) hard += inter(r, f)/Math.min(A, f.w*f.h)*(f.real ? 26 : 12);
          for (const f of hds) c += inter(r, { x:f.x - f.w*.3, y:f.y + f.h, w:f.w*1.6, h:H })/A*(u.kind==='sfx' ? .8 : 1.5);   // 몸
          if (map) c += busyIn(map, r, W, H)*1.6/n; }
        c += hard;
        if (u.kind==='say'){
          c += (gy/H)*1.5; if (head) c += Math.max(0, edge(g, head)/W - .1)*5 + (Math.abs(mid - (head.x + head.w/2)/W) < .06 && hds.length===1 && gy > head.y ? .4 : 0); else c += Math.abs(mid - .5)*.4;
          if (prevWho!=null && prevWho!==u.items[0].l.who && Math.sign(mid - .5)===prevSide) c += .5;
        } else if (u.kind==='box') c += after ? (1 - (gy + gh)/H)*2.4 + (1 - (gx + gw)/W)*1.2 : (gy/H)*3 + (gx/W)*(ui % 2 ? .3 : 1.1);
        else if (u.kind==='sys') c += Math.abs(mid - .5)*3 + (ls.length > 1 ? (1 - (gy + gh)/H) : Math.abs((gy + gh/2)/H - .5))*2;
        else c += Math.abs((gy + gh/2)/H - .66)*1.6 + (Math.abs(mid - .5) < .15 ? .4 : 0);
        if (stay && u.items[0].l.x!=null) c += Math.hypot((rs[0].x + rs[0].w/2)/W - u.items[0].l.x, (rs[0].y + rs[0].h/2)/H - u.items[0].l.y)*1.4;   // 글자를 고치는 동안 풍선이 튀지 않게
        if (prev && u.kind!=='sfx' && u.kind!=='sys'){   // 앞 글보다 위로 올라가면 읽는 순서가 바뀌어요
          if (gy < prev.y + Math.min(prev.h, gh)*.35){ c += 3 + (prev.y - gy)/H*10; if (gx < prev.x) c += 3; }
          else if (gy < prev.y + prev.h*.8 && gx + gw*.5 < prev.x + prev.w*.5) c += 1.6;
        }
        if (!best || c < best.c) best = { c, hard, rs, g, mid };
      }
    }
    total += best.hard; best.rs.forEach((r,i)=>{ pos.push([u.items[i].l, (r.x + r.w/2)/W, (r.y + r.h/2)/H]); placed.push(r); });
    if (u.kind!=='sfx' && u.kind!=='sys') prev = best.g; if (u.kind==='say'){ prevWho = u.items[0].l.who; prevSide = Math.sign(best.mid - .5); }
  });
  return { pos, cost: total };
}
/* 예전 이름으로 부르는 곳이 있어요 */
function smartPlace(pn, {all=false}={}){ return placeBubbles(pn, {all}); }
function autoPlace(pn){ if (flowOn(pn)) return;   // 웹툰 흐름에서는 그릴 때 자리를 잡아요
  const fresh = new Set(pn.lines.filter(l=>l.text && l.x==null)); if (fresh.size) placeBubbles(pn, pn.auto ? {} : {only:fresh}); }
/* 원고 전체의 말풍선을 새 방식으로 다시 놓아요 */
async function replaceAll(){ if (P.settings.flow){ await redirect(true); return P.panels.length; } let n = 0; for (const pn of P.panels){ await ensureFaces(pn); pn.auto = true; n += placeBubbles(pn, {all:true}); pn.pk = placeKey(pn); } return n; }
