/* 얼굴 위치 찾기 — 말풍선이 얼굴을 가리지 않고, 꼬리가 말하는 사람을 향하게 하려고 써요.
   그림은 이 브라우저 안에서만 계산하고 어디로도 보내지 않아요.
   face.bin: Tiny Face Detector 가중치 (face-api.js, MIT License, Copyright (c) 2018 Vincent Mühler / 2020 Vladimir Mandic).
   계산 코드는 라이브러리 없이 다시 쓴 것이에요. */
(function(){
  const W = [["conv0/filters",[3,3,3,16],0.009007044399485869,-1.2069439495311063],["conv0/bias",[16],0.005263455241334205,-0.9211046672334858],["conv1/depthwise_filter",[3,3,16,1],0.004001977630690033,-0.5042491814669441],["conv1/pointwise_filter",[1,1,16,32],0.013836609615999109,-1.411334180831909],["conv1/bias",[32],0.0015159862590771096,-0.30926119685173037],["conv2/depthwise_filter",[3,3,32,1],0.002666276225856706,-0.317286870876948],["conv2/pointwise_filter",[1,1,32,64],0.015265831292844286,-1.6792414422128714],["conv2/bias",[64],0.0020280554598453,-0.37113414915168985],["conv3/depthwise_filter",[3,3,64,1],0.006100742489683862,-0.8907084034938438],["conv3/pointwise_filter",[1,1,64,128],0.016276211832083907,-2.0508026908425725],["conv3/bias",[128],0.003394414279975143,-0.7637432129944072],["conv4/depthwise_filter",[3,3,128,1],0.006716050119961009,-0.8059260143953211],["conv4/pointwise_filter",[1,1,128,256],0.021875603993733724,-2.8875797271728514],["conv4/bias",[256],0.0041141652009066415,-0.8187188749804216],["conv5/depthwise_filter",[3,3,256,1],0.008423839597141042,-0.9013508368940915],["conv5/pointwise_filter",[1,1,256,512],0.030007277283014035,-3.8709387695088107],["conv5/bias",[512],0.008402082966823203,-1.4871686851277068],["conv8/filters",[1,1,512,25],0.028336129469030042,-4.675461362389957],["conv8/bias",[25],0.002268134028303857,-0.41053225912299807]];
  const ANCHORS = [[1.603231,2.094468],[6.041143,7.080126],[2.882459,3.518061],[4.266906,5.178857],[9.041765,10.66308]], MEAN = [117.001,114.697,97.404];
  const base = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  let net = null, loading = null;
  async function load(){
    const buf = new Uint8Array(await (await fetch(base + 'face.bin')).arrayBuffer()), P = {}; let at = 0;
    for (const [name, shape, scale, min] of W){
      const n = shape.reduce((a,b)=>a*b, 1), raw = buf.subarray(at, at + n); at += n;
      const v = new Float32Array(n); for (let i=0;i<n;i++) v[i] = raw[i]*scale + min;
      P[name] = { v, shape };
    }
    if (at !== buf.length) throw new Error('face.bin');
    // 필터를 [나가는 채널][들어오는 채널] 순서로 미리 바꿔 둬요
    const out = { first: reorder(P['conv0/filters']), b0: P['conv0/bias'].v, sep: [], last: reorder(P['conv8/filters']), b8: P['conv8/bias'].v };
    for (let k=1;k<=5;k++) out.sep.push({ d: P[`conv${k}/depthwise_filter`], p: reorder(P[`conv${k}/pointwise_filter`]), b: P[`conv${k}/bias`].v });
    return out;
  }
  function reorder({v, shape:[h,w,ci,co]}){ const o = new Float32Array(v.length); for (let y=0;y<h;y++) for (let x=0;x<w;x++) for (let i=0;i<ci;i++) for (let c=0;c<co;c++) o[((c*ci + i)*h + y)*w + x] = v[((y*w + x)*ci + i)*co + c]; return { v:o, k:h, ci, co }; }
  const leaky = a => { for (let i=0;i<a.length;i++) if (a[i] < 0) a[i] *= .1; return a; };
  function conv(x, n, ci, F, B){   // 여백 없는 합성곱, 정사각 n×n
    const k = F.k, m = n - k + 1, out = new Float32Array(F.co*m*m), f = F.v;
    for (let c=0;c<F.co;c++){ const o = out.subarray(c*m*m, (c+1)*m*m); o.fill(B[c]);
      for (let i=0;i<ci;i++) for (let ky=0;ky<k;ky++) for (let kx=0;kx<k;kx++){
        const w = f[((c*ci + i)*k + ky)*k + kx], s0 = i*n*n;
        for (let y=0;y<m;y++){ let s = s0 + (y+ky)*n + kx, d = y*m; for (let q=0;q<m;q++) o[d++] += w*x[s++]; }
      } }
    return { x:out, n:m, c:F.co };
  }
  function depth(x, n, c, D){   // 채널마다 따로 3×3, 바깥은 0
    const out = new Float32Array(c*n*n), f = D.v;
    for (let i=0;i<c;i++) for (let ky=0;ky<3;ky++) for (let kx=0;kx<3;kx++){
      const w = f[(ky*3 + kx)*c + i], dy = ky-1, dx = kx-1, y0 = Math.max(0,-dy), y1 = Math.min(n, n-dy), x0 = Math.max(0,-dx), x1 = Math.min(n, n-dx);
      for (let y=y0;y<y1;y++){ let s = i*n*n + (y+dy)*n + x0 + dx, d = i*n*n + y*n + x0; for (let q=x0;q<x1;q++) out[d++] += w*x[s++]; }
    }
    return out;
  }
  function pool(x, n, c, st){
    const m = st===2 ? Math.ceil(n/2) : n, out = new Float32Array(c*m*m);
    for (let i=0;i<c;i++) for (let y=0;y<m;y++) for (let q=0;q<m;q++){
      const sy = y*st, sx = q*st; let b = x[i*n*n + sy*n + sx];
      const r = sx+1<n, d = sy+1<n; if (r) b = Math.max(b, x[i*n*n + sy*n + sx+1]); if (d) b = Math.max(b, x[i*n*n + (sy+1)*n + sx]); if (r&&d) b = Math.max(b, x[i*n*n + (sy+1)*n + sx+1]);
      out[i*m*m + y*m + q] = b;
    }
    return { x:out, n:m, c };
  }
  const sig = v => 1/(1+Math.exp(-v));
  function run(img, sw, sh, size, min){
    const k = size/Math.max(sw, sh), w = Math.round(sw*k), hh = Math.round(sh*k);
    const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', {willReadFrequently:true}); g.fillStyle = '#000'; g.fillRect(0,0,size,size); g.drawImage(img, 0, 0, w, hh);
    const px = g.getImageData(0,0,size,size).data, N = size*size, x = new Float32Array(3*N);
    for (let i=0;i<N;i++) for (let j=0;j<3;j++) x[j*N + i] = (px[i*4 + j] - MEAN[j])/256;
    let t = conv(x, size, 3, net.first, net.b0); leaky(t.x); t = pool(t.x, t.n, t.c, 2);
    net.sep.forEach((s, i)=>{ const d = depth(t.x, t.n, t.c, s.d); t = conv(d, t.n, t.c, s.p, s.b); leaky(t.x); t = pool(t.x, t.n, t.c, i===4 ? 1 : 2); });
    t = conv(t.x, t.n, t.c, net.last, net.b8);
    const n = t.n, o = t.x, fx = size/w, fy = size/hh, out = [];
    for (let r=0;r<n;r++) for (let q=0;q<n;q++) for (let a=0;a<5;a++){
      const at = f => o[(a*5 + f)*n*n + r*n + q], s = sig(at(4)); if (s < min) continue;
      const bw = Math.exp(at(2))*ANCHORS[a][0]/n*fx, bh = Math.exp(at(3))*ANCHORS[a][1]/n*fy, cx = (q + sig(at(0)))/n*fx, cy = (r + sig(at(1)))/n*fy;
      out.push({ x:cx - bw/2, y:cy - bh/2, w:bw, h:bh, s });
    }
    return out;
  }
  const iou = (a, b) => { const ix = Math.min(a.x+a.w, b.x+b.w) - Math.max(a.x, b.x), iy = Math.min(a.y+a.h, b.y+b.h) - Math.max(a.y, b.y); if (ix<=0||iy<=0) return 0; const i = ix*iy; return Math.max(i/(a.w*a.h + b.w*b.h - i), i/Math.min(a.w*a.h, b.w*b.h)*.75); };
  /* 그림 → [{x,y,w,h,s}] (그림 크기를 1로 본 비율). 크기를 바꿔 두 번 보고 합쳐요 */
  window.findFaces = async function(img){
    if (!net){ loading = loading || load(); try{ net = await loading; }catch(e){ loading = null; throw e; } }
    const sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height, all = [];
    for (const size of [224, 352]){ all.push(...run(img, sw, sh, size, .28)); await new Promise(r=>setTimeout(r)); }
    all.sort((a,b)=>b.s-a.s); const keep = [];
    for (const f of all) if (!keep.some(k=>iou(k,f) > .35)) keep.push(f);
    return keep.filter(f=>f.w > .03 && f.w < 1.1).slice(0, 6).map(f=>({ x:+f.x.toFixed(4), y:+f.y.toFixed(4), w:+f.w.toFixed(4), h:+f.h.toFixed(4), s:+f.s.toFixed(2) }));
  };
})();
