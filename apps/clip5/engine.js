/* AKP Clip Engine — วาดคลิปแนวตั้ง · ดนตรีตามบีต · ตัดพื้นหลังสินค้า · เสียงพากย์ · อัดเป็นวิดีโอ (ทั้งหมดในเครื่องลูกค้า)
   ใช้กับ apps/clip5/index.html · ไม่มีค่า AI ส่วนนี้ */
(function () {
  const W = 720, H = 1280, FONT = '"IBM Plex Sans Thai", Inter, sans-serif';
  const ORT_VER = '1.22.0', ORT_BASE = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@' + ORT_VER + '/dist/';
  const E = {W, H}, SELF = (document.currentScript && document.currentScript.src) || location.href;

  /* ---------- ตัวช่วย ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const pop = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
  function rr(ctx, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const seg = (() => { try { return new Intl.Segmenter('th', {granularity: 'word'}); } catch (e) { return null; } })();
  /* ตัดบรรทัดที่เว้นวรรคก่อนเสมอ ไม่ตัดกลางวลี · ตัดตามคำเฉพาะช่วงที่ยาวเกินบรรทัด */
  function wrap(ctx, text, maxW) {
    const fit = t => ctx.measureText(t).width <= maxW, lines = []; let cur = '';
    String(text).split(/\s+/).filter(Boolean).forEach(ch => {
      const t = cur ? cur + ' ' + ch : ch;
      if (fit(t)) { cur = t; return; }
      if (cur) lines.push(cur);
      if (fit(ch)) { cur = ch; return; }
      cur = '';
      (seg ? [...seg.segment(ch)].map(x => x.segment) : [...ch]).forEach(w => { const u = cur + w; if (!fit(u) && cur && !/^[?!.,…)\]”'"ๆ]+$/.test(w)) { lines.push(cur); cur = w; } else cur = u; });
    });
    if (cur) lines.push(cur);
    return lines;
  }
  E.wrap = wrap;
  function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  const rgb = a => `rgb(${a.map(v => Math.round(clamp(v, 0, 255))).join(',')})`;
  const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* ---------- สีจากรูปสินค้า (โทนละมุน) ---------- */
  E.palette = function (img) {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d');
      g.drawImage(img, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data; let s = [0, 0, 0], n = 0;
      for (let i = 0; i < d.length; i += 4) { const v = [d[i], d[i + 1], d[i + 2]], mx = Math.max(...v), mn = Math.min(...v); if (mx > 245 && mn > 235) continue; const w = 1 + (mx - mn) / 40; s = s.map((x, k) => x + v[k] * w); n += w; }
      const avg = n ? s.map(x => x / n) : [200, 170, 140];
      return {a: rgb(mixc(avg, [255, 250, 244], .72)), b: rgb(mixc(avg, [255, 246, 236], .45)), deep: rgb(mixc(avg, [42, 28, 18], .55)), glow: rgb(mixc(avg, [255, 236, 200], .5))};
    } catch (e) { return {a: '#F3E9DD', b: '#E5D3BF', deep: '#5B4330', glow: '#F3D9A6'}; }
  };

  /* ---------- ตัดพื้นหลังสินค้า (U²-Net เล็ก · ไลเซนส์ Apache-2.0 · รันในเครื่อง) ---------- */
  let ortP = null, sessP = null;
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('โหลดตัวตัดพื้นหลังไม่ได้')); document.head.appendChild(s); }); }
  E.cutReady = () => !!sessP;
  E.cutout = async function (img) {
    try {
      if (!ortP) ortP = window.ort ? Promise.resolve() : loadScript(ORT_BASE + 'ort.wasm.min.js');
      await ortP;
      if (!sessP) { ort.env.wasm.wasmPaths = ORT_BASE; ort.env.wasm.numThreads = 1; sessP = (window.AKP_U2NETP ? Promise.resolve() : loadScript(new URL('u2netp-model.js', SELF).href)).then(() => {
          const bin = atob(window.AKP_U2NETP), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); window.AKP_U2NETP = null;
          return ort.InferenceSession.create(u8, {executionProviders: ['wasm']});
        }); }
      const sess = await sessP, S = 320, c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0, S, S);
      const px = g.getImageData(0, 0, S, S).data; let mx = 0; for (let i = 0; i < px.length; i += 4) mx = Math.max(mx, px[i], px[i + 1], px[i + 2]);
      mx = mx || 255; const mean = [.485, .456, .406], sd = [.229, .224, .225], f = new Float32Array(3 * S * S);
      for (let i = 0; i < S * S; i++) for (let k = 0; k < 3; k++) f[k * S * S + i] = (px[i * 4 + k] / mx - mean[k]) / sd[k];
      const out = await sess.run({[sess.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, S, S])});
      const m = out[sess.outputNames[0]].data; let lo = Infinity, hi = -Infinity; for (let i = 0; i < S * S; i++) { lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]); }
      const mk = g.createImageData(S, S); let cover = 0;
      for (let i = 0; i < S * S; i++) { let v = (m[i] - lo) / ((hi - lo) || 1); v = clamp((v - .25) / .5, 0, 1); v = v * v * (3 - 2 * v); mk.data[i * 4 + 3] = v * 255; if (v > .5) cover++; }
      const ratio = cover / (S * S);
      if (ratio < .03 || ratio > .93) return null;   // ตัดไม่ได้ (พื้นหลังรก/สินค้าเต็มรูป) → ใช้รูปเต็มแทน
      g.putImageData(mk, 0, 0);
      const sc = Math.min(1, 900 / Math.max(img.width, img.height)), w = Math.round(img.width * sc), h = Math.round(img.height * sc);
      const o = document.createElement('canvas'); o.width = w; o.height = h; const og = o.getContext('2d', {willReadFrequently: true});
      og.drawImage(img, 0, 0, w, h); og.globalCompositeOperation = 'destination-in'; og.imageSmoothingQuality = 'high'; og.drawImage(c, 0, 0, w, h);
      const a = og.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (a[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 <= x0 || y1 <= y0) return null;
      const t = document.createElement('canvas'), pad = 6; t.width = x1 - x0 + pad * 2; t.height = y1 - y0 + pad * 2; t.getContext('2d').drawImage(o, x0 - pad, y0 - pad, t.width, t.height, 0, 0, t.width, t.height);
      return t;
    } catch (e) { console.warn('cutout', e); return null; }
  };

  /* ---------- ไทม์ไลน์ตามบีต ---------- */
  E.timeline = function (clip) {
    const beat = 60 / (clip.bpm || 100); let t = 0;
    return clip.scenes.map((s, i) => {
      let d = (s.beats || (s.cta ? 5 : 4)) * beat;
      const v = clip.voice && clip.voice.segs && clip.voice.segs[i];
      if (v) d = Math.max(d, Math.ceil((v.len + .35) / beat) * beat);
      const o = {s, t0: t, d, beat, i, voice: v ? {t0: t + .12, len: v.len} : null}; t += d; return o;
    });
  };
  E.total = tl => tl.length ? tl[tl.length - 1].t0 + tl[tl.length - 1].d : 0;

  /* ---------- วาดฉาก ---------- */
  const SIZE = {1: 54, 2: 84, 3: 150};
  const blurC = document.createElement('canvas');
  const IW = o => o.videoWidth || o.width, IH = o => o.videoHeight || o.height;
  function cover(ctx, img, z, dx, dy) { const sc = Math.max(W / IW(img), H / IH(img)) * z, iw = IW(img) * sc, ih = IH(img) * sc; ctx.drawImage(img, (W - iw) / 2 + (dx || 0), (H - ih) / 2 + (dy || 0), iw, ih); }
  const vbC = document.createElement('canvas');
  function footage(ctx, src, z, dx) {   // ฟุตเทจจริง: แนวตั้งเต็มจอ · แนวนอน/สี่เหลี่ยม วางกลางจอ พื้นหลังเบลอจากภาพเดียวกัน
    if (IW(src) / IH(src) < .8) return cover(ctx, src, z, dx, 0);
    vbC.width = 27; vbC.height = 48; const b = vbC.getContext('2d'), sc0 = Math.max(27 / IW(src), 48 / IH(src)); b.drawImage(src, (27 - IW(src) * sc0) / 2, (48 - IH(src) * sc0) / 2, IW(src) * sc0, IH(src) * sc0);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(vbC, 0, 0, W, H); ctx.fillStyle = 'rgba(30,22,16,.25)'; ctx.fillRect(0, 0, W, H);
    const sc = W / IW(src) * z, w = IW(src) * sc, h = IH(src) * sc; ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 40; ctx.drawImage(src, (W - w) / 2 + (dx || 0) * .3, H * .46 - h / 2, w, h); ctx.restore();
  }
  function bgStage(ctx, pal, t, k) {
    const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, pal.a); g.addColorStop(1, pal.b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    [[.2, .25, 260, 0], [.85, .4, 220, 2], [.5, .85, 320, 4]].forEach(([x, y, r, ph]) => {
      const cx = W * x + Math.sin(t * .7 + ph) * 40, cy = H * y + Math.cos(t * .6 + ph) * 50, rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    });
    ctx.save(); ctx.globalAlpha = .18; ctx.translate(W / 2, H * .62); ctx.rotate(t * .15);   // แสงหมุนช้าๆ หลังสินค้า
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -900); ctx.lineTo(60, -900); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); }
    ctx.restore();
  }
  function sparkle(ctx, x, y, r, a) { ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.fillStyle = '#FFF8E8'; ctx.beginPath(); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.lineTo(0, -r); ctx.lineTo(r * .18, -r * .18); } ctx.closePath(); ctx.fill(); ctx.restore(); }
  function product(ctx, A, idx, cx, cy, maxW, maxH, lt, d, tilt) {
    const cut = A.cuts && A.cuts[idx % (A.cuts.length || 1)], img = A.imgs[idx % A.imgs.length];
    const k = pop(clamp(lt / .5, 0, 1)), bob = Math.sin(lt * 2.4) * 10, rot = (tilt || 0) * (1 - ease(lt / .6)) + Math.sin(lt * 1.6) * .015;
    ctx.save(); ctx.translate(cx, cy + bob); ctx.rotate(rot); ctx.scale(k * (1 + .04 * lt / d), k * (1 + .04 * lt / d));
    if (cut) {
      const sc = Math.min(maxW / cut.width, maxH / cut.height), w = cut.width * sc, h = cut.height * sc;
      ctx.save(); ctx.globalAlpha = .28; ctx.fillStyle = '#3A2A1E'; ctx.beginPath(); ctx.ellipse(0, h / 2 + 10 - bob, w * .42, 22, 0, 0, 7); ctx.filter = 'blur(10px)'; ctx.fill(); ctx.restore();
      ctx.shadowColor = 'rgba(40,28,18,.25)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 16; ctx.drawImage(cut, -w / 2, -h / 2, w, h);
    } else if (img) {
      const sc = Math.min(maxW / img.width, maxH / img.height), w = img.width * sc, h = img.height * sc;
      ctx.shadowColor = 'rgba(40,28,18,.3)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 20; rr(ctx, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, 34); ctx.fillStyle = '#FFFDF8'; ctx.fill(); ctx.shadowColor = 'transparent';
      ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, 24); ctx.clip(); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore();
    }
    ctx.restore();
  }
  function drawBg(ctx, s, lt, d, t, A, i, drv) {
    const imgs = A.imgs, vsrc = s.vid ? ((drv && drv.src(i)) || s.vid.poster || null) : null, img = vsrc || (imgs.length ? imgs[(s.img || 0) % imgs.length] : null), pal = A.pal || E.palette(img || document.createElement('canvas'));
    const L = s.layout || 'photo';
    if (vsrc && L !== 'blur' && L !== 'split') {
      footage(ctx, vsrc, 1.02 + .05 * (lt / d), ((i % 2) ? -1 : 1) * 12 * (lt / d));
      const g = ctx.createLinearGradient(0, H * .35, 0, H); g.addColorStop(0, 'rgba(20,14,10,0)'); g.addColorStop(1, 'rgba(20,14,10,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      return s.cta ? 'cta' : 'low';
    }
    if (L === 'stage') {
      bgStage(ctx, pal, t, 1); product(ctx, A, s.img || 0, W / 2, H * .62, W * .78, H * .5, lt, d, (i % 2 ? .12 : -.12));
      for (let j = 0; j < 6; j++) { const a = .5 + .5 * Math.sin(t * 3 + j * 1.7); sparkle(ctx, W * (.15 + .7 * ((j * 37) % 10) / 10), H * (.38 + .45 * ((j * 53) % 10) / 10), 18 + (j % 3) * 8, a * ease(lt / .6)); }
      return 'top';
    }
    if (L === 'split' && img) {
      cover(ctx, img, 1.06 + .05 * lt / d, 0, 0);
      const p = ease(clamp((lt - .2) / .7, 0, 1)), x = W * (1 - .5 * p);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(40,32,26,.32)'; ctx.fillRect(0, 0, W, H); ctx.restore();
      ctx.fillStyle = '#FFF4E0'; ctx.fillRect(x - 4, 0, 8, H);
      ctx.font = `700 44px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      [[x / 2, s.labels ? s.labels[0] : 'ก่อน', 'rgba(60,50,44,.8)', '#fff'], [x + (W - x) / 2, s.labels ? s.labels[1] : 'หลัง', '#C9A66B', '#2A1C12']].forEach(([cx, tx, bg, fg]) => { if (cx < 40 || cx > W - 40) return; ctx.font = `700 44px ${FONT}`; const w = ctx.measureText(tx).width + 50; rr(ctx, cx - w / 2, H * .8, w, 74, 37); ctx.fillStyle = bg; ctx.fill(); ctx.fillStyle = fg; ctx.fillText(tx, cx, H * .8 + 39); });
      return 'top';
    }
    if (L === 'box') {
      bgStage(ctx, pal, t, 1);
      const open = ease(clamp((lt - .35) / .5, 0, 1)), rise = ease(clamp((lt - .6) / .7, 0, 1)), bx = W / 2, by = H * .78, bw = 380, bh = 250;
      if (rise > 0) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, by - bh / 2 + 4); ctx.clip(); product(ctx, A, s.img || 0, bx, by - bh / 2 - 260 * rise + 80, W * .62, H * .42, Math.max(.5, lt - .6), d); ctx.restore();
        for (let j = 0; j < 8; j++) { const a = Math.sin(clamp((lt - .6) / .8, 0, 1) * Math.PI); sparkle(ctx, bx + Math.cos(j * .8) * (160 + 60 * rise), by - bh / 2 - 120 - Math.sin(j * .8) * (130 + 90 * rise), 22, a); } }
      ctx.fillStyle = pal.deep; rr(ctx, bx - bw / 2, by - bh / 2, bw, bh, 22); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(bx - 22, by - bh / 2, 44, bh);
      ctx.save(); ctx.translate(bx - bw / 2 - 10, by - bh / 2); ctx.rotate(-1.9 * open); ctx.fillStyle = pal.deep; rr(ctx, 0, -46, bw + 20, 52, 18); ctx.fill(); ctx.fillStyle = '#C9A66B'; ctx.fillRect((bw + 20) / 2 - 22, -46, 44, 52); ctx.restore();
      return 'top';
    }
    if (L === 'blur' && img) {
      const sharp = ease(clamp((lt - .9) / .8, 0, 1)), q = Math.round(6 + 120 * sharp);
      blurC.width = q; blurC.height = Math.round(q * H / W); const bg = blurC.getContext('2d'); bg.imageSmoothingQuality = 'high';
      const sc = Math.max(blurC.width / IW(img), blurC.height / IH(img)) * 1.1; bg.drawImage(img, (blurC.width - IW(img) * sc) / 2, (blurC.height - IH(img) * sc) / 2, IW(img) * sc, IH(img) * sc);
      ctx.imageSmoothingQuality = 'high'; ctx.drawImage(blurC, 0, 0, W, H); if (sharp > .6) { ctx.globalAlpha = (sharp - .6) / .4; cover(ctx, img, 1.1 - .05 * sharp); ctx.globalAlpha = 1; }
      return 'mid';
    }
    if (img) cover(ctx, img, 1.04 + .08 * (lt / d), ((i % 2) ? -1 : 1) * 18 * (lt / d)); else { ctx.fillStyle = '#2A2420'; ctx.fillRect(0, 0, W, H); }
    const g = ctx.createLinearGradient(0, H * .35, 0, H); g.addColorStop(0, 'rgba(20,14,10,0)'); g.addColorStop(1, 'rgba(20,14,10,.6)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    return s.cta ? 'cta' : 'low';
  }
  const STY = {1: ['rgba(255,250,242,.95)', '#3A2A1E'], 2: ['#5B4330', '#FFF4E0'], 3: ['#C9A66B', '#2A1C12']};
  function drawText(ctx, s, lt, beat, pos, style, i) {
    const maxW = W - (style === 'tag' ? 160 : 110);
    const blocks = s.lines.map(([text, lv], j) => {   // คำที่ยาวเกินบรรทัด → ย่อขนาดตัวหนังสือแทนการตัดกลางวลี
      lv = SIZE[lv] ? lv : 1; let sz = SIZE[lv]; const chunks = String(text).split(/\s+/).filter(Boolean);
      ctx.font = `700 ${sz}px ${FONT}`;
      while (sz > SIZE[lv] * .6 && chunks.some(ch => ctx.measureText(ch).width > maxW)) { sz -= 3; ctx.font = `700 ${sz}px ${FONT}`; }
      return {text, lv, sz, rows: wrap(ctx, text, maxW), j};
    });
    const lh = b => b.sz * 1.32, padY = style === 'bold' ? 0 : 18, gap = style === 'bold' ? 6 : 14;
    const hAll = blocks.reduce((a, b) => a + b.rows.length * lh(b) + padY * 2 + gap, 0);
    const anchor = {top: H * .17 + hAll / 2, mid: H * .5, low: H * .64, cta: H * .4}[pos] || H * .6;
    let y = anchor - hAll / 2;
    ctx.textBaseline = 'middle';
    blocks.forEach(b => {
      const st = .06 + b.j * beat * .5, raw = (lt - st) / .36, k = pop(clamp(raw, 0, 1)), bh = b.rows.length * lh(b) + padY * 2;
      ctx.font = `700 ${b.sz}px ${FONT}`;
      if (k > 0) {
        const tw = Math.max(...b.rows.map(r => ctx.measureText(r).width)), bw = Math.min(W - 60, tw + 64);
        ctx.save();
        if (style === 'tag') {
          const x0 = 50 - (1 - ease(clamp(raw, 0, 1))) * 300; ctx.translate(x0, y); ctx.globalAlpha = clamp(raw * 2, 0, 1);
          rr(ctx, 0, 0, bw, bh, 16); ctx.fillStyle = STY[b.lv][0]; ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6; ctx.fill(); ctx.shadowColor = 'transparent';
          ctx.fillStyle = STY[b.lv][1]; ctx.textAlign = 'left'; b.rows.forEach((r, q) => ctx.fillText(r, 32, padY + lh(b) * (q + .5) + 2));
        } else {
          ctx.translate(W / 2, y + bh / 2); ctx.rotate((b.j % 2 ? 1 : -1) * .018 * (i % 2 ? -1 : 1)); ctx.scale(k, k); ctx.globalAlpha = Math.min(1, k * 1.4); ctx.textAlign = 'center';
          if (style === 'bold') {
            ctx.lineJoin = 'round'; ctx.lineWidth = b.sz * .2; ctx.strokeStyle = 'rgba(42,28,18,.92)'; ctx.fillStyle = b.lv === 3 ? '#F3D9A6' : b.lv === 2 ? '#FFFFFF' : '#FFF4E0';
            b.rows.forEach((r, q) => { const yy = -bh / 2 + lh(b) * (q + .5) + 2; ctx.strokeText(r, 0, yy); ctx.fillText(r, 0, yy); });
          } else {
            ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
            rr(ctx, -bw / 2, -bh / 2, bw, bh, Math.min(36, bh / 2)); ctx.fillStyle = STY[b.lv][0]; ctx.fill(); ctx.shadowColor = 'transparent';
            ctx.fillStyle = STY[b.lv][1]; b.rows.forEach((r, q) => ctx.fillText(r, 0, -bh / 2 + padY + lh(b) * (q + .5) + 2));
          }
        }
        if (s.strike && b.j === s.strike) {   // ขีดฆ่าราคาเดิม
          const p = ease(clamp((lt - st - .5) / .35, 0, 1)); ctx.strokeStyle = '#B5483C'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath();
          if (style === 'tag') { ctx.moveTo(20, bh / 2); ctx.lineTo(20 + (bw - 40) * p, bh / 2); } else { ctx.moveTo(-bw / 2 + 20, 0); ctx.lineTo(-bw / 2 + 20 + (bw - 40) * p, 0); }
          ctx.stroke();
        }
        ctx.restore();
      }
      y += bh + gap;
    });
  }
  function caption(ctx, text, p) {   // ซับเสียงพากย์ ไฮไลต์ตามที่พูด
    ctx.font = `700 40px ${FONT}`; const rows = wrap(ctx, text, W - 140).slice(0, 3), lh = 54, h = rows.length * lh + 30, y = H - 170 - h;
    rr(ctx, 40, y, W - 80, h, 26); ctx.fillStyle = 'rgba(28,20,14,.72)'; ctx.fill();
    const total = rows.reduce((a, r) => a + r.length, 0); let done = p * total;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    rows.forEach((r, q) => {
      const w = ctx.measureText(r).width, x = (W - w) / 2, yy = y + 15 + lh * (q + .5);
      ctx.fillStyle = 'rgba(255,244,224,.55)'; ctx.fillText(r, x, yy);
      const part = clamp(done / r.length, 0, 1); done -= r.length;
      if (part > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 4, yy - 30, w * part + 4, 60); ctx.clip(); ctx.fillStyle = '#F3D9A6'; ctx.fillText(r, x, yy); ctx.restore(); }
    });
  }
  E.drawFrame = function (ctx, clip, tl, t, A, drv) {
    const n = tl.findIndex(x => t < x.t0 + x.d), cur = tl[n < 0 ? tl.length - 1 : n], lt = Math.min(cur.d, Math.max(0, t - cur.t0)), s = cur.s, st = clip.style || {};
    ctx.save();
    if (lt < .22 && cur.i > 0) {   // ทรานสิชันตามสไตล์
      const k = 1 - ease(lt / .22);
      if (st.trans === 'zoom') { ctx.translate(W / 2, H / 2); ctx.scale(1 + .2 * k, 1 + .2 * k); ctx.translate(-W / 2, -H / 2); }
      if (st.trans === 'slide') ctx.translate(W * .35 * k * (cur.i % 2 ? 1 : -1), 0);
    }
    const pos = drawBg(ctx, s, lt, cur.d, t, A, cur.i, drv);
    ctx.restore();
    if (lt < .2 && cur.i > 0 && st.trans !== 'slide') { ctx.fillStyle = `rgba(255,248,238,${(st.trans === 'zoom' ? .3 : .55) * (1 - lt / .2)})`; ctx.fillRect(0, 0, W, H); }
    // แสงวาบตามบีตเบาๆ
    const bp = ((t % cur.beat) / cur.beat); if (bp < .12) { ctx.fillStyle = `rgba(255,250,240,${.06 * (1 - bp / .12)})`; ctx.fillRect(0, 0, W, H); }
    drawText(ctx, s, lt, cur.beat, pos, st.text || 'pill', cur.i);
    if (s.cta) {
      const k = ease(clamp((lt - .6) / .4, 0, 1)), bob = Math.sin(t * 7) * 14;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(W / 2, H * .7 + bob);
      for (let r = 0; r < 2; r++) { const ph = ((t * 1.2 + r * .5) % 1); ctx.strokeStyle = `rgba(243,217,166,${.6 * (1 - ph)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 220 - bob, 60 + ph * 90, 0, 7); ctx.stroke(); }
      ctx.fillStyle = '#F3D9A6'; ctx.beginPath(); ctx.moveTo(-60, -40); ctx.lineTo(60, -40); ctx.lineTo(60, 30); ctx.lineTo(110, 30); ctx.lineTo(0, 130); ctx.lineTo(-110, 30); ctx.lineTo(-60, 30); ctx.closePath(); ctx.fill();
      ctx.font = '76px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🛒', 0, 220 - bob); ctx.restore();
    }
    if (s.sticker) { const k = pop(clamp((lt - .8) / .4, 0, 1)); if (k > 0) { ctx.save(); ctx.translate(W - 150, 230); ctx.rotate(.18 + Math.sin(t * 4) * .05); ctx.scale(k, k); ctx.fillStyle = '#8E5A50'; ctx.beginPath(); for (let j = 0; j < 24; j++) { const r = j % 2 ? 92 : 112, a = j / 24 * Math.PI * 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#FFF4E0'; ctx.font = `700 42px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(s.sticker === true ? 'ถูกจริง' : s.sticker, 0, 4); ctx.restore(); } }
    if (cur.voice && s.say && clip.captions !== false) { const p = clamp((t - cur.voice.t0) / cur.voice.len, 0, 1); if (t >= cur.voice.t0 - .05) caption(ctx, s.say, p); }
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fillRect(40, 54, W - 80, 7); ctx.fillStyle = '#F3D9A6'; ctx.fillRect(40, 54, (W - 80) * (t / E.total(tl)), 7);
    if (clip.brand) { ctx.font = `700 32px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const bw = ctx.measureText(clip.brand).width + 36; rr(ctx, 40, 80, bw, 52, 26); ctx.fillStyle = 'rgba(42,28,18,.62)'; ctx.fill(); ctx.fillStyle = '#FFF4E0'; ctx.fillText(clip.brand, 58, 108); }
  };

  /* ---------- ดนตรี (สร้างเอง ไม่ติดลิขสิทธิ์) + เสียงพากย์ → ไฟล์เสียงเดียว ---------- */
  const MOODS = {
    soft: {bpm: 96, name: 'ละมุน', prog: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], bass: [36, 33, 29, 31]},
    fun: {bpm: 120, name: 'สนุก', prog: [[60, 64, 67, 72], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], bass: [36, 31, 33, 29]},
    lux: {bpm: 88, name: 'หรู', prog: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 56, 59, 64]], bass: [33, 29, 26, 28]}
  };
  E.MOODS = MOODS;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  E.mix = async function (clip, tl) {
    const T = E.total(tl) + .6, SR = 44100, oc = new OfflineAudioContext(2, Math.ceil(T * SR), SR), M = MOODS[clip.mood];
    const master = oc.createGain(); master.gain.value = .9; master.connect(oc.destination);
    const music = oc.createGain(); music.connect(master);
    if (M) {
      const beat = 60 / M.bpm, noise = oc.createBuffer(1, SR, SR), nd = noise.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = Math.random() * 2 - 1;
      const kick = (t, v) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g); g.connect(music); o.start(t); o.stop(t + .32); };
      const hat = (t, v, len, f) => { const s = oc.createBufferSource(), hp = oc.createBiquadFilter(), g = oc.createGain(); s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = f || 7000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(hp); hp.connect(g); g.connect(music); s.start(t, Math.random() * .5, len + .05); };
      const tone = (t, m, len, v, type, cut) => { const o = oc.createOscillator(), f = oc.createBiquadFilter(), g = oc.createGain(); o.type = type; o.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.value = cut || 2400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(f); f.connect(g); g.connect(music); o.start(t); o.stop(t + len + .05); };
      const nBeats = Math.ceil(T / beat);
      for (let b = 0; b < nBeats; b++) {
        const t = b * beat, bar = Math.floor(b / 4) % 4, inBar = b % 4, ch = M.prog[bar];
        if (clip.mood === 'fun') { kick(t, .9); if (inBar % 2) hat(t, .35, .12, 1800); hat(t + beat / 2, .16, .05); ch.forEach((m, q) => tone(t + q * beat / 4, m + 12, .18, .07, 'triangle', 3000)); if (inBar === 0) tone(t, M.bass[bar], beat * 3.5, .22, 'sawtooth', 500); }
        else if (clip.mood === 'soft') { if (inBar === 0 || inBar === 2) kick(t, .55); hat(t + beat / 2, .07, .05); if (inBar === 0) { ch.forEach(m => tone(t, m, beat * 4, .045, 'sine', 1800)); tone(t, M.bass[bar], beat * 4, .2, 'triangle', 400); } if (inBar === 3) tone(t + beat / 2, ch[3] + 12, .5, .05, 'sine'); }
        else { if (inBar === 0) { kick(t, .6); ch.forEach(m => tone(t, m, beat * 4.2, .05, 'sawtooth', 900)); tone(t, M.bass[bar], beat * 4, .26, 'sine', 300); } if (inBar === 2) hat(t, .18, .08, 3000); [0, 2].forEach(q => tone(t + q * beat / 2, ch[(b + q) % 4] + 24, .9, .03, 'sine', 5000)); }
      }
      music.gain.setValueAtTime(0, 0); music.gain.linearRampToValueAtTime(.7, .3); music.gain.setValueAtTime(.7, T - 1); music.gain.linearRampToValueAtTime(0, T);
    }
    if (clip.voice && clip.voice.buffer) {   // เสียงพากย์ + ลดเพลงลงตอนพูด
      const vb = clip.voice.buffer;
      tl.forEach((x, i) => {
        const sg = clip.voice.segs[i]; if (!sg || !x.voice) return;
        const len = Math.round(sg.len * vb.sampleRate), b = oc.createBuffer(1, len, vb.sampleRate); b.copyToChannel(vb.getChannelData(0).subarray(Math.round(sg.start * vb.sampleRate), Math.round(sg.start * vb.sampleRate) + len), 0);
        const s = oc.createBufferSource(), g = oc.createGain(); g.gain.value = 1.15; s.buffer = b; s.connect(g); g.connect(master); s.start(x.voice.t0);
        if (M) { music.gain.setTargetAtTime(.22, x.voice.t0 - .08, .05); music.gain.setTargetAtTime(.7, x.voice.t0 + sg.len, .15); }
      });
    }
    return oc.startRendering();
  };

  /* ---------- เสียงพากย์จาก AI: PCM 16-bit → แบ่งช่วงตามจังหวะเงียบ ---------- */
  E.pcmToBuffer = function (b64, rate) {
    const bin = atob(b64), n = bin.length >> 1, ac = new OfflineAudioContext(1, Math.max(1, n), rate || 24000), buf = ac.createBuffer(1, Math.max(1, n), rate || 24000), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8); if (v > 32767) v -= 65536; d[i] = v / 32768; }
    return buf;
  };
  E.splitVoice = function (buf, says) {
    const d = buf.getChannelData(0), sr = buf.sampleRate, fr = Math.round(sr * .02), N = says.length, rms = [];
    for (let i = 0; i + fr <= d.length; i += fr) { let s = 0; for (let j = 0; j < fr; j++) s += d[i + j] * d[i + j]; rms.push(Math.sqrt(s / fr)); }
    const mx = Math.max(...rms, .0001), th = mx * .06, sil = rms.map(v => v < th), runs = [];
    for (let i = 0; i < sil.length;) { if (!sil[i]) { i++; continue; } let j = i; while (j < sil.length && sil[j]) j++; runs.push({a: i, b: j}); i = j; }
    const first = runs.length && runs[0].a === 0 ? runs.shift().b : 0, last = runs.length && runs[runs.length - 1].b >= sil.length ? runs.pop().a : sil.length;
    const gaps = runs.filter(r => r.b - r.a >= 6).sort((x, y) => (y.b - y.a) - (x.b - x.a)).slice(0, N - 1).sort((x, y) => x.a - y.a);
    let cuts;
    if (gaps.length === N - 1) cuts = gaps;
    else {   // หาช่วงเงียบไม่ครบ → แบ่งตามความยาวบท
      const tot = says.reduce((a, s) => a + s.length, 0) || 1; let acc = 0; cuts = says.slice(0, -1).map(s => { acc += s.length; const f = Math.round(first + (last - first) * acc / tot); return {a: f, b: f}; });
    }
    const segs = []; let st = first;
    cuts.forEach(c => { segs.push({start: st * .02, len: Math.max(.3, (c.a - st) * .02)}); st = c.b; });
    segs.push({start: st * .02, len: Math.max(.3, (last - st) * .02)});
    return segs;
  };

  /* ---------- ฟุตเทจจริง: วิเคราะห์คลิป + เล่นให้ตรงจังหวะ ---------- */
  let vbox = null;
  function vEl() {
    if (!vbox) { vbox = document.createElement('div'); vbox.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;overflow:hidden;opacity:0;pointer-events:none'; document.body.appendChild(vbox); }
    const v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; vbox.appendChild(v); return v;
  }
  function seek(v, t) { return new Promise(res => { let done = false; const ok = () => { if (!done) { done = true; res(true); } }; v.addEventListener('seeked', ok, {once: true}); setTimeout(ok, 2500); try { v.currentTime = Math.max(0, t); } catch (e) { ok(); } }); }
  function meta(v, url) { return new Promise((res, rej) => { v.onloadeddata = () => res(); v.onerror = () => rej(new Error('เปิดคลิปนี้ไม่ได้ ลองไฟล์ MP4 / MOV')); v.src = url; setTimeout(() => v.readyState >= 1 ? res() : rej(new Error('เปิดคลิปนี้ไม่ได้')), 15000); }); }
  E.grab = async function (url, t, w) {   // ภาพนิ่งจากคลิป ณ วินาทีที่ t
    const v = vEl(); try { await meta(v, url); await seek(v, Math.min(t, (v.duration || 1) - .05)); const c = document.createElement('canvas'); c.width = w || 360; c.height = Math.round((w || 360) * v.videoHeight / v.videoWidth); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); return c; }
    catch (e) { return null; } finally { v.removeAttribute('src'); v.load(); v.remove(); }
  };
  E.analyze = async function (url, onProg) {   // ให้คะแนนทุกช่วงของคลิป: ภาพคม แสงพอ ไม่สั่น
    const v = vEl();
    try {
      await meta(v, url);
      const dur = v.duration && isFinite(v.duration) ? v.duration : 0; if (!dur) throw new Error('อ่านความยาวคลิปไม่ได้');
      const step = Math.max(.5, dur / 80), cw = 72, ch = Math.max(40, Math.round(72 * v.videoHeight / v.videoWidth)), c = document.createElement('canvas'); c.width = cw; c.height = ch;
      const g = c.getContext('2d', {willReadFrequently: true}); let prev = null; const raw = [];
      for (let t = Math.min(.15, dur / 2); t < dur - .05; t += step) {
        await seek(v, t); g.drawImage(v, 0, 0, cw, ch); const d = g.getImageData(0, 0, cw, ch).data, y = new Float32Array(cw * ch);
        let br = 0; for (let i = 0; i < y.length; i++) { y[i] = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; br += y[i]; } br /= y.length;
        let sh = 0; for (let yy = 1; yy < ch - 1; yy++) for (let x = 1; x < cw - 1; x++) { const k = yy * cw + x; sh += Math.abs(4 * y[k] - y[k - 1] - y[k + 1] - y[k - cw] - y[k + cw]); } sh /= (cw - 2) * (ch - 2);
        let mo = 0; if (prev) { for (let i = 0; i < y.length; i++) mo += Math.abs(y[i] - prev[i]); mo /= y.length; } prev = y;
        raw.push({t, sh, br, mo}); onProg && onProg(t / dur);
      }
      const mx = Math.max(...raw.map(r => r.sh), 1e-4);
      const score = raw.map((r, i) => { let s = .75 * r.sh / mx + (r.br > .16 && r.br < .9 ? .25 : 0) - Math.max(0, r.mo - .12) * 2.5; if (r.t < .5 || r.t > dur - .5) s -= .2; return +s.toFixed(3); });
      return {dur: +dur.toFixed(2), w: v.videoWidth, h: v.videoHeight, step, t0: raw.length ? raw[0].t : 0, score};
    } finally { v.removeAttribute('src'); v.load(); v.remove(); }
  };
  E.bestWindow = function (info, len, avoid) {   // ช่วงยาว len วินาทีที่คะแนนดีที่สุด (avoid = ช่วงที่ใช้ไปแล้ว)
    if (!info || !info.score.length || info.dur <= len + .1) { const v = info && info.score.length ? info.score.reduce((a, b) => a + b, 0) / info.score.length : 0; return {start: 0, val: v - (avoid || []).filter(r => r[0] < .5).length * .4}; }
    let best = {start: 0, val: -1e9};
    for (let st = 0; st + len <= info.dur - .05; st += info.step) {
      const a = Math.floor((st - info.t0) / info.step), b = Math.ceil((st + len - info.t0) / info.step); let sum = 0, n = 0;
      for (let i = Math.max(0, a); i <= Math.min(info.score.length - 1, b); i++) { sum += info.score[i]; n++; }
      let val = n ? sum / n : 0; (avoid || []).forEach(r => { const ov = Math.max(0, Math.min(st + len, r[1]) - Math.max(st, r[0])); val -= ov / len * .8; });
      if (val > best.val) best = {start: +st.toFixed(2), val};
    }
    return best;
  };
  E.driver = function (clip, tl, A) {   // ใช้วิดีโอ 2 ตัวสลับกัน: ตัวหนึ่งเล่นฉากปัจจุบัน อีกตัวเตรียมฉากถัดไปไว้
    if (!A.vids || !A.vids.length || !tl.some(x => x.s.vid)) return null;
    const els = [vEl(), vEl()]; let cur = -1, firstRes; const first = new Promise(r => { firstRes = r; });
    const nextVid = n => { for (let k = n + 1; k < tl.length; k++) if (tl[k].s.vid) return k; for (let k = 0; k <= n; k++) if (tl[k].s.vid) return k; return -1; };
    function prep(el, i) {
      el.pause(); el._i = i; el._ok = false; if (i < 0) return;
      const sv = tl[i].s.vid, V = A.vids[sv.v]; if (!V) return;
      const go = () => { el.playbackRate = sv.rate || 1; seek(el, sv.start).then(() => { if (el._i === i) { el._ok = true; if (i === nextVid(-1)) firstRes(); } }); };
      if (el._url !== V.url) { el._url = V.url; el.src = V.url; el.addEventListener('loadedmetadata', go, {once: true}); } else go();
    }
    prep(els[0], nextVid(-1)); prep(els[1], nextVid(nextVid(-1)));
    setTimeout(() => firstRes(), 4000);
    return {
      first,
      src(i) { const el = els.find(e => e._i === i && e._ok && e.readyState >= 2); return el || null; },
      tick(t) {
        let n = tl.findIndex(x => t < x.t0 + x.d); if (n < 0) n = tl.length - 1;
        if (n !== cur) {
          cur = n; if (!tl[n].s.vid) return;
          let el = els.find(e => e._i === n); if (!el) { el = els.find(e => e._i !== nextVid(n)) || els[0]; prep(el, n); }
          const other = els.find(e => e !== el); if (other._i !== nextVid(n)) prep(other, nextVid(n)); else other.pause();
        }
        const el = els.find(e => e._i === n); if (!el || !el._ok) return;
        const sv = tl[n].s.vid, want = sv.start + (t - tl[n].t0) * (sv.rate || 1);
        if (want >= el.duration - .04) { el.pause(); return; }
        if (Math.abs(el.currentTime - want) > .4) { try { el.currentTime = want; } catch (e) {} }
        if (el.paused) el.play().catch(() => {});
      },
      stop() { els.forEach(e => { e.pause(); e.removeAttribute('src'); e.load(); e.remove(); }); }
    };
  };

  /* ---------- เล่นตัวอย่าง / อัดวิดีโอ ---------- */
  const players = new Map(); let liveAc = null;
  const ac = () => { if (!liveAc) liveAc = new (window.AudioContext || window.webkitAudioContext)(); if (liveAc.state === 'suspended') liveAc.resume(); return liveAc; };
  E.audioCtx = ac;
  E.play = function (cv, clip, tl, A, audio) {
    E.stop(cv); const ctx = cv.getContext('2d'), T = E.total(tl), drv = E.driver(clip, tl, A); let src = null, t0;
    if (audio) { const a = ac(); src = a.createBufferSource(); src.buffer = audio; src.connect(a.destination); t0 = a.currentTime + .05; src.start(t0); }
    const st = performance.now();
    const loop = now => {
      let t = src ? liveAc.currentTime - t0 : ((now - st) / 1000) % T;
      if (src && t >= T) { E.stop(cv); E.drawFrame(ctx, clip, tl, .9, A); cv.dispatchEvent(new Event('ended')); return; }
      drv && drv.tick(Math.max(0, t)); E.drawFrame(ctx, clip, tl, Math.max(0, t), A, drv); players.set(cv, {raf: requestAnimationFrame(loop), src, drv});
    };
    players.set(cv, {raf: requestAnimationFrame(loop), src, drv});
  };
  E.stop = function (cv) { const p = players.get(cv); if (p) { cancelAnimationFrame(p.raf); try { p.src && p.src.stop(); } catch (e) {} p.drv && p.drv.stop(); players.delete(cv); } };
  E.stopAll = () => [...players.keys()].forEach(E.stop);
  function pickMime(withAudio) {
    if (!window.MediaRecorder) return null;
    const list = withAudio ? ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    return list.find(m => { try { return MediaRecorder.isTypeSupported(m); } catch (e) { return false; } }) || '';
  }
  E.record = function (clip, tl, A, audio, onProg) {
    const drv = E.driver(clip, tl, A);
    return (drv ? drv.first : Promise.resolve()).then(() => new Promise((res, rej) => {
      const mime = pickMime(!!audio); if (mime === null) { drv && drv.stop(); return rej(new Error('เครื่องนี้สร้างวิดีโอไม่ได้ ลองเปิดด้วย Chrome หรือ Safari รุ่นใหม่')); }
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
      drv && drv.tick(0); E.drawFrame(ctx, clip, tl, 0, A, drv);
      const stream = cv.captureStream(30); let src = null, a = null;
      if (audio) { a = ac(); const dest = a.createMediaStreamDestination(); src = a.createBufferSource(); src.buffer = audio; src.connect(dest); dest.stream.getAudioTracks().forEach(tr => stream.addTrack(tr)); }
      const rec = new MediaRecorder(stream, mime ? {mimeType: mime, videoBitsPerSecond: 6e6, audioBitsPerSecond: 160000} : {videoBitsPerSecond: 6e6}), chunks = [];
      rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = () => { drv && drv.stop(); res(new Blob(chunks, {type: (mime || 'video/webm').split(';')[0]})); };
      rec.onerror = e => { drv && drv.stop(); rej(e.error || new Error('อัดวิดีโอไม่สำเร็จ')); };
      const T = E.total(tl); rec.start(250);
      let t0 = null, st = null; if (src) { t0 = a.currentTime + .08; src.start(t0); } st = performance.now() + 80;
      const tick = now => {
        const t = src ? a.currentTime - t0 : (now - st) / 1000;
        if (t >= T) { E.drawFrame(ctx, clip, tl, T - .001, A, drv); setTimeout(() => { try { src && src.stop(); } catch (e) {} rec.stop(); }, 150); return; }
        drv && drv.tick(Math.max(0, t)); E.drawFrame(ctx, clip, tl, Math.max(0, t), A, drv); onProg && onProg(Math.max(0, t) / T); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }));
  };
  window.CLIPENG = E;
})();
