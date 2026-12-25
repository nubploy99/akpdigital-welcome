/* AKP Office Core — ใช้ร่วมกันทุกโปรแกรมหมวด "ออฟฟิศ & ราชการ" (ข้อมูลชุดเดียวกัน store 'office')
   · หัวกระดาษองค์กร: ครอปจากเอกสารเก่า (PDF/รูป) หรือสร้างจากโลโก้ + ข้อความ · ลายเซ็น
   · ตัวสร้างเอกสารแบบเดียว → พรีวิว/พิมพ์ PDF (HTML) + Word (.docx) + Excel (.xlsx)
   · เครื่องมือไทย: บาทถ้วน วันที่ไทย เลขไทย · ไฟล์ทั้งหมดประมวลผลในเครื่อง ไม่อัปโหลดไปไหน */
(function () {
  const {esc, th, uid} = AKP;
  const O = {};
  const D = () => AKP.data;

  /* ---------- โหลดไลบรารีเมื่อใช้ (ไลเซนส์เปิด: SheetJS CE Apache-2.0 · pdf.js Apache-2.0 · pdf-lib MIT · mammoth BSD · docxtemplater/pizzip/JSZip MIT) ---------- */
  const NPM = 'https://cdn.jsdelivr.net/npm/';
  const LIBS = {xlsx: 'xlsx@0.18.5/dist/xlsx.full.min.js', pdfjs: 'pdfjs-dist@3.11.174/build/pdf.min.js', pdflib: 'pdf-lib@1.17.1/dist/pdf-lib.min.js', mammoth: 'mammoth@1.13.1/mammoth.browser.min.js', pizzip: 'pizzip@3.3.0/dist/pizzip.min.js', docxt: 'docxtemplater@3.71.3/build/docxtemplater.js', jszip: 'jszip@3.10.1/dist/jszip.min.js'};
  const libP = {};
  O.lib = name => libP[name] || (libP[name] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = NPM + LIBS[name];
    s.onload = () => { if (name === 'pdfjs') window.pdfjsLib.GlobalWorkerOptions.workerSrc = NPM + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js'; res(); };
    s.onerror = () => { delete libP[name]; rej(new Error('โหลดเครื่องมือไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่')); };
    document.head.appendChild(s);
  }));

  /* ---------- ไทย ---------- */
  const TN = ['ศูนย์', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], TP = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
  function words(n) {
    if (n === 0) return '';
    if (n >= 1e6) return words(Math.floor(n / 1e6)) + 'ล้าน' + words(n % 1e6);
    const s = String(n); let out = '';
    for (let i = 0; i < s.length; i++) {
      const d = +s[i], p = s.length - i - 1; if (!d) continue;
      if (p === 1 && d === 1) out += 'สิบ'; else if (p === 1 && d === 2) out += 'ยี่สิบ'; else if (p === 0 && d === 1 && s.length > 1) out += 'เอ็ด'; else out += TN[d] + TP[p];
    }
    return out;
  }
  O.bahtText = function (v) {
    v = Math.round((Number(v) || 0) * 100) / 100; const neg = v < 0; v = Math.abs(v);
    const b = Math.floor(v), s = Math.round((v - b) * 100);
    const t = (b ? words(b) + 'บาท' : (s ? '' : 'ศูนย์บาท')) + (s ? words(s) + 'สตางค์' : 'ถ้วน');
    return (neg ? 'ลบ' : '') + t;
  };
  const MON = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
  const MONS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  O.thDate = (k, short) => { if (!k) return ''; const d = new Date(String(k).slice(0, 10) + 'T12:00:00'); if (isNaN(d)) return String(k); return d.getDate() + ' ' + (short ? MONS : MON)[d.getMonth()] + ' ' + (d.getFullYear() + 543); };
  O.thDigits = s => String(s).replace(/\d/g, x => '๐๑๒๓๔๕๖๗๘๙'[x]);
  O.num = (v, dp) => (Number(v) || 0).toLocaleString('th-TH', {minimumFractionDigits: dp == null ? 2 : dp, maximumFractionDigits: dp == null ? 2 : dp});
  O.today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };

  /* ---------- ข้อมูลกลาง ---------- */
  O.blank = () => ({v: 1, kits: [], kit: '', items: [], itemsAt: '', customers: [], quotes: [], comps: [], memos: [], mins: [], tasks: [], bills: [], sup: [], moves: [],
    depts: ['ฝ่ายบริหาร', 'ฝ่ายบัญชี-การเงิน', 'ฝ่ายจัดซื้อ-พัสดุ', 'ฝ่ายบุคคล'], cats: ['วัสดุสำนักงาน', 'ค่าสาธารณูปโภค', 'ค่าซ่อมบำรุง', 'ค่าเดินทาง', 'ค่ารับรอง', 'อื่น ๆ'],
    seq: {quote: 0, memo: 0, wd: 0}, conf: {vat: 7, thaiDigits: false}});
  /* วันที่ (YYYY-MM-DD) บวกวัน/เดือน และนับวันห่างจากวันนี้ */
  O.addDays = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  O.addMonths = (k, n) => { const d = new Date(k + 'T12:00:00'), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return d.toISOString().slice(0, 10); };
  O.daysFrom = k => Math.round((new Date(k + 'T12:00:00') - new Date(O.today() + 'T12:00:00')) / 864e5);
  O.monthName = ym => { const [y, m] = String(ym).split('-'); return MON[+m - 1] + ' ' + (+y + 543); };
  /* เตือนเรื่องข้อมูล (พี่อุ่นใหญ่ 13 ธ.ค.): ปุ่ม AI ส่งข้อความไปประมวลผลภายนอก */
  O.aiNote = () => `<p class="note" style="margin-top:6px;color:#7A4E1E">${th('🔒 ข้อความที่กด ✨ จะถูกส่งให้ AI ช่วยเรียบเรียง · อย่าใส่ข้อมูลส่วนบุคคล ข้อมูลผู้ป่วย เลขบัตรประชาชน หรือข้อมูลลับขององค์กร')}</p>`;
  O.migrate = d => { const b = O.blank(); d = d || b; Object.keys(b).forEach(k => { if (d[k] == null) d[k] = b[k]; }); d.conf = Object.assign(b.conf, d.conf); d.seq = Object.assign(b.seq, d.seq); if (!Array.isArray(d.depts)) d.depts = b.depts; if (!Array.isArray(d.cats)) d.cats = b.cats; return d; };
  O.kit = id => D().kits.find(k => k.id === (id || D().kit)) || D().kits[0] || null;

  /* ---------- อ่านไฟล์ ---------- */
  O.pick = (accept, multiple) => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.multiple = !!multiple; i.onchange = () => res([...i.files]); i.click(); });
  O.dataUrl = f => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(f); });
  O.buf = f => f.arrayBuffer();
  O.readSheet = async f => { await O.lib('xlsx'); const wb = XLSX.read(await f.arrayBuffer(), {type: 'array', cellDates: true}); return wb.SheetNames.map(n => ({name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], {header: 1, defval: '', raw: false})})); };
  O.pdfDoc = async buf => { await O.lib('pdfjs'); return pdfjsLib.getDocument({data: new Uint8Array(buf)}).promise; };
  O.pdfPage = async (pdf, n, scale) => { const pg = await pdf.getPage(n), vp = pg.getViewport({scale: scale || 2}), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); await pg.render({canvasContext: g, viewport: vp}).promise; return c; };
  /* รูปหน้าแรกของเอกสารเก่า (PDF / รูป) ไว้ครอปหัวกระดาษ */
  O.refImage = async f => {
    if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) { const pdf = await O.pdfDoc(await f.arrayBuffer()); return (await O.pdfPage(pdf, 1, 2.4)).toDataURL('image/png'); }
    if (/\.docx$/i.test(f.name)) throw new Error('ไฟล์ Word ให้กด "บันทึกเป็น PDF" ก่อน แล้วค่อยอัปโหลด');
    return O.dataUrl(f);
  };
  O.save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  O.fileName = s => String(s || 'เอกสาร').replace(/[\\/:*?"<>|#&']+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'เอกสาร';
  const loadImg = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  O.loadImg = loadImg;

  /* ---------- ครอปจากเอกสารเก่า: ลากกรอบ แล้วเลือกว่าใช้เป็นอะไร ---------- */
  O.cropSheet = function (src, roles, onPick) {
    AKP.sheet('ลากกรอบส่วนที่ต้องการ', `<p class="note" style="margin-bottom:8px">${th('ใช้นิ้วหรือเมาส์ลากคลุมส่วนที่ต้องการ เช่น หัวกระดาษทั้งแถบ ตรา/โลโก้ หรือลายเซ็น แล้วกดปุ่มด้านล่าง')}</p>
      <div id="ofcrop" style="position:relative;touch-action:none;user-select:none;border:1.5px solid var(--line);border-radius:12px;overflow:hidden"><img src="${esc(src)}" style="width:100%;display:block" draggable="false"><div id="ofsel" style="position:absolute;border:3px solid #C9A66B;background:rgba(201,166,107,.18);display:none"></div></div>
      <label class="chk" style="margin:10px 0;font-weight:600"><input type="checkbox" id="ofwhite" style="width:20px;height:20px"> ${th('ทำพื้นขาวให้โปร่งใส (เหมาะกับตราและลายเซ็น)')}</label>
      <div style="display:grid;gap:8px">${roles.map(([k, l]) => `<button class="btn ${k === roles[0][0] ? '' : 'soft'}" data-role="${k}">${l}</button>`).join('')}</div>`, sh => {
      const box = sh.querySelector('#ofcrop'), sel = sh.querySelector('#ofsel'), img = box.querySelector('img'); let a = null, r = null;
      const pt = e => { const b = box.getBoundingClientRect(); return {x: Math.max(0, Math.min(b.width, e.clientX - b.left)), y: Math.max(0, Math.min(b.height, e.clientY - b.top))}; };
      box.addEventListener('pointerdown', e => { a = pt(e); box.setPointerCapture(e.pointerId); r = {x: a.x, y: a.y, w: 0, h: 0}; draw(); });
      box.addEventListener('pointermove', e => { if (!a) return; const p = pt(e); r = {x: Math.min(a.x, p.x), y: Math.min(a.y, p.y), w: Math.abs(p.x - a.x), h: Math.abs(p.y - a.y)}; draw(); });
      box.addEventListener('pointerup', () => { a = null; });
      function draw() { if (!r) return; Object.assign(sel.style, {display: 'block', left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px'}); }
      sh.querySelectorAll('[data-role]').forEach(b => b.onclick = async () => {
        if (!r || r.w < 10 || r.h < 10) return AKP.toast('ลากกรอบก่อน');
        const i = await loadImg(src), k = i.naturalWidth / box.getBoundingClientRect().width, c = document.createElement('canvas');
        const sw = r.w * k, sh2 = r.h * k, sc = Math.min(1, 1800 / sw); c.width = Math.round(sw * sc); c.height = Math.round(sh2 * sc);
        const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, r.x * k, r.y * k, sw, sh2, 0, 0, c.width, c.height);
        const white = sh.querySelector('#ofwhite').checked;
        if (white) { const d = g.getImageData(0, 0, c.width, c.height); for (let p = 0; p < d.data.length; p += 4) { const m = Math.min(d.data[p], d.data[p + 1], d.data[p + 2]); if (m > 225) d.data[p + 3] = Math.max(0, (255 - m) * 8); } g.putImageData(d, 0, 0); }
        const url = white ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .88);
        AKP.closeSheet(); onPick(b.dataset.role, url, c.width / c.height);
      });
    });
  };
  /* สร้างหัวกระดาษจากโลโก้ + ข้อความ เป็นรูปแถบเดียว (ใช้เหมือนครอปมา) */
  O.buildBand = async function (k) {
    try { await document.fonts.load('700 40px Sarabun'); } catch (e) {}
    const W = 1700, c = document.createElement('canvas'), g = c.getContext('2d'), lines = (k.lines || []).filter(Boolean), logo = k.logo ? await loadImg(k.logo) : null;
    const H = Math.max(220, 70 + lines.length * 52); c.width = W; c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    let x = 0; if (logo) { const h = H - 40, w = logo.width * h / logo.height; g.drawImage(logo, 0, 20, w, h); x = w + 40; }
    g.fillStyle = '#1F2A44'; g.textBaseline = 'top';
    lines.forEach((t, i) => { g.font = (i === 0 ? '700 50px' : '400 36px') + ' Sarabun, "IBM Plex Sans Thai", sans-serif'; g.fillText(t, x, 26 + (i === 0 ? 0 : 20 + i * 46)); });
    g.fillStyle = k.color || '#8A6D3F'; g.fillRect(0, H - 8, W, 6);
    return c.toDataURL('image/jpeg', .9);
  };

  /* ---------- หน้าจัดการหัวกระดาษ (ทุกโปรแกรมเรียกใช้) ---------- */
  O.kitView = function () {
    const ks = D().kits;
    return `<div class="card"><div class="sec-h" style="margin-top:0"><h2>หัวกระดาษองค์กร</h2><button class="btn sm" data-ok="new">+ เพิ่ม</button></div>
      <p class="muted" style="margin-bottom:10px">${th('อัปโหลดเอกสารเก่าของหน่วยงาน (PDF หรือรูป) แล้วลากเลือกหัวกระดาษ ตรา และลายเซ็น เอกสารทุกใบ ที่ทำในหมวดนี้ จะออกมาหน้าตา เหมือนขององค์กรคุณ · ใช้ร่วมกันทุกโปรแกรม')}</p>
      ${ks.map(k => `<div class="li" style="align-items:flex-start"><div class="b"><b>${th(k.name || 'หัวกระดาษ')}</b>${D().kit === k.id || (!D().kit && k === ks[0]) ? ' <span class="st ok">ใช้เป็นหลัก</span>' : ''}
        ${k.band ? `<img src="${esc(k.band)}" alt="" style="width:100%;max-height:90px;object-fit:contain;object-position:left;margin-top:6px;border:1px solid var(--line);border-radius:8px;background:#fff">` : ''}
        <div class="m">${th([k.logo ? 'มีตรา/โลโก้' : '', k.foot ? 'มีท้ายกระดาษ' : '', k.sign && k.sign.img ? 'มีลายเซ็น ' + (k.sign.name || '') : ''].filter(Boolean).join(' · ') || 'ยังไม่มีรูป')}</div></div>
        <button class="btn sm soft" data-ok="edit" data-id="${k.id}">แก้</button></div>`).join('') || `<div class="empty">${th('ยังไม่มีหัวกระดาษ · กด "+ เพิ่ม" แล้วอัปโหลดเอกสารเก่า 1 ไฟล์')}</div>`}</div>`;
  };
  function kitSheet(k) {
    const isNew = !k; k = k ? JSON.parse(JSON.stringify(k)) : {id: uid(), name: '', band: '', foot: '', logo: '', lines: ['', '', ''], color: '#8A6D3F', sign: {img: '', name: '', pos: ''}, taxId: ''};
    const img = (u, h) => u ? `<img src="${esc(u)}" alt="" style="max-width:100%;max-height:${h}px;display:block;border:1px solid var(--line);border-radius:8px;background:#fff">` : '<span class="note">ยังไม่มี</span>';
    const body = () => `<label class="f"><span>ชื่อเรียก (เช่น ชื่อหน่วยงาน/บริษัท)</span><input class="in" id="kn" value="${esc(k.name)}"></label>
      <div class="card" style="box-shadow:none;border:2px dashed #C9B79C;text-align:center"><b>${th('ทางลัด: อัปโหลดเอกสารเก่า 1 ไฟล์')}</b><p class="note">${th('PDF หรือรูปถ่าย/สแกนเอกสารที่มีหัวกระดาษของหน่วยงาน · ไฟล์ Word ให้บันทึกเป็น PDF ก่อน')}</p><button class="btn" id="kref">📄 เลือกเอกสารเก่า</button></div>
      <span class="pill">หัวกระดาษ (แถบบนสุด)</span><div style="margin:8px 0 14px">${img(k.band, 120)}</div>
      <span class="pill">ตรา / โลโก้ (ใช้ในบันทึกข้อความ หนังสือราชการ)</span><div style="margin:8px 0 14px">${img(k.logo, 90)}</div>
      <span class="pill">ท้ายกระดาษ (ไม่ใส่ก็ได้)</span><div style="margin:8px 0 14px">${img(k.foot, 70)}</div>
      <details style="margin-bottom:14px"><summary style="font-weight:700;cursor:pointer">${th('ไม่มีเอกสารเก่า? สร้างหัวกระดาษเองจากโลโก้ + ข้อความ')}</summary>
        <button class="btn sm soft" id="klogo" style="margin:10px 0">อัปโหลดรูปโลโก้</button>
        ${[0, 1, 2, 3].map(i => `<input class="in" data-kl="${i}" style="margin-bottom:6px" value="${esc(k.lines[i] || '')}" placeholder="${['ชื่อบริษัท / หน่วยงาน', 'ที่อยู่', 'โทร / อีเมล', 'เลขประจำตัวผู้เสียภาษี'][i]}">`).join('')}
        <button class="btn sm" id="kbuild">สร้างหัวกระดาษจากข้อมูลนี้</button></details>
      <div class="card" style="box-shadow:none;border:1.5px solid var(--line)"><span class="pill">ผู้ลงนาม</span><div style="margin:8px 0">${img(k.sign.img, 70)}</div>
        <div class="grid2"><button class="btn sm soft" id="ksig">อัปโหลดลายเซ็น</button><button class="btn sm soft" id="kdraw">เซ็นบนจอ</button></div>
        <div class="grid2" style="margin-top:8px"><label class="f"><span>ชื่อ (ในวงเล็บ)</span><input class="in" id="ksn" value="${esc(k.sign.name)}"></label><label class="f"><span>ตำแหน่ง</span><input class="in" id="ksp" value="${esc(k.sign.pos)}"></label></div></div>
      <button class="btn block" id="kok">บันทึก</button>
      ${isNew ? '' : `<div class="grid2" style="margin-top:10px"><button class="btn soft" id="kdef">ใช้เป็นหลัก</button><button class="btn rose" id="kdel">ลบ</button></div>`}`;
    AKP.sheet(isNew ? 'เพิ่มหัวกระดาษ' : 'แก้หัวกระดาษ', body(), sh => {
      const keep = () => { k.name = sh.querySelector('#kn').value.trim(); sh.querySelectorAll('[data-kl]').forEach(i => k.lines[+i.dataset.kl] = i.value.trim()); k.sign.name = sh.querySelector('#ksn').value.trim(); k.sign.pos = sh.querySelector('#ksp').value.trim(); };
      const redraw = () => { const y = sh.querySelector('.sheet-b').scrollTop; sh.querySelector('.sheet-b').innerHTML = body(); sh.querySelector('.sheet-b').scrollTop = y; };
      const reopen = () => kitSheet(k);
      sh.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return; keep();
        if (b.id === 'kref') { const [f] = await O.pick('application/pdf,image/*'); if (!f) return; let src; try { b.textContent = 'กำลังเปิดไฟล์…'; src = await O.refImage(f); } catch (err) { AKP.toast(err.message); b.textContent = '📄 เลือกเอกสารเก่า'; return; }
          const go = () => O.cropSheet(src, [['band', 'ใช้เป็นหัวกระดาษ'], ['logo', 'ใช้เป็นตรา / โลโก้'], ['foot', 'ใช้เป็นท้ายกระดาษ'], ['sign', 'ใช้เป็นลายเซ็น']], (role, url) => { if (role === 'sign') k.sign.img = url; else k[role] = url; AKP.toast('ได้แล้ว ลากเลือกส่วนอื่นต่อได้'); setTimeout(() => AKP.sheet('เลือกต่อไหม', `<div style="display:grid;gap:8px"><button class="btn" id="more">ลากเลือกส่วนอื่นจากเอกสารเดิม</button><button class="btn soft" id="done">เสร็จแล้ว กลับไปบันทึก</button></div>`, s2 => { s2.querySelector('#more').onclick = () => { AKP.closeSheet(); go(); }; s2.querySelector('#done').onclick = () => { AKP.closeSheet(); reopen(); }; }), 50); });
          AKP.closeSheet(); go(); return; }
        if (b.id === 'klogo') { const [f] = await O.pick('image/*'); if (f) { k.logo = await O.dataUrl(f); redraw(); } return; }
        if (b.id === 'kbuild') { if (!k.lines[0]) return AKP.toast('ใส่ชื่อบริษัทก่อน'); k.band = await O.buildBand(k); redraw(); AKP.toast('สร้างหัวกระดาษแล้ว'); return; }
        if (b.id === 'ksig') { const [f] = await O.pick('image/*'); if (!f) return; const src = await O.dataUrl(f); AKP.closeSheet(); O.cropSheet(src, [['sign', 'ใช้เป็นลายเซ็น']], (r, url) => { k.sign.img = url; reopen(); }); return; }
        if (b.id === 'kdraw') { AKP.closeSheet(); O.drawSign(url => { k.sign.img = url; reopen(); }); return; }
        if (b.id === 'kok') { if (!k.name) k.name = k.lines[0] || 'หัวกระดาษ ' + (D().kits.length + 1); const i = D().kits.findIndex(x => x.id === k.id); if (i >= 0) D().kits[i] = k; else D().kits.push(k); if (!D().kit) D().kit = k.id; AKP.save(); AKP.closeSheet(); AKP.rerender(); AKP.toast('บันทึกหัวกระดาษแล้ว'); return; }
        if (b.id === 'kdef') { D().kit = k.id; AKP.save(); AKP.closeSheet(); AKP.rerender(); return; }
        if (b.id === 'kdel') AKP.confirm('ลบหัวกระดาษนี้', () => { D().kits = D().kits.filter(x => x.id !== k.id); if (D().kit === k.id) D().kit = ''; AKP.save(); AKP.rerender(); });
      });
    });
  }
  O.drawSign = function (cb) {
    AKP.sheet('เซ็นบนจอ', `<canvas id="sg" width="900" height="360" style="width:100%;border:2px dashed var(--line);border-radius:14px;background:#fff;touch-action:none"></canvas><div class="grid2" style="margin-top:10px"><button class="btn soft" id="sclr">ล้าง</button><button class="btn" id="sok">ใช้ลายเซ็นนี้</button></div>`, sh => {
      const c = sh.querySelector('#sg'), g = c.getContext('2d'); g.lineWidth = 6; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#1B2A6B'; let on = false;
      const p = e => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; };
      c.onpointerdown = e => { on = true; c.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...p(e)); };
      c.onpointermove = e => { if (!on) return; g.lineTo(...p(e)); g.stroke(); };
      c.onpointerup = () => on = false;
      sh.querySelector('#sclr').onclick = () => g.clearRect(0, 0, c.width, c.height);
      sh.querySelector('#sok').onclick = () => { AKP.closeSheet(); cb(c.toDataURL('image/png')); };
    });
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ok]'); if (!b || b.closest('#akp-sheet')) return;
    if (b.dataset.ok === 'new') kitSheet(null);
    if (b.dataset.ok === 'edit') kitSheet(D().kits.find(k => k.id === b.dataset.id));
  });

  /* ================= ตัวสร้างเอกสาร: แบบเดียว → HTML (พรีวิว/พิมพ์) + DOCX ================= */
  /* model = {kit, band:true, margin:{t,r,b,l} (ซม.), font:'sarabun', blocks:[…]}
     block: {t:'p', s|runs:[{s,b,u}], a:'left|center|right|justify', b, sz(pt TH Sarabun), ind(ซม. บรรทัดแรก), li(ซม. ซ้าย), after(pt)}
            {t:'tab', left:runs|s, right:runs|s, pos(ซม.)} · {t:'table', cols:[{w,a}], head:[], rows:[[]], foot:[[]], sz, border}
            {t:'img', src, w, h, a} · {t:'sign', img, name, pos, x(ซม.)} · {t:'gap', pt} · {t:'br'} */
  const CM_PX = 37.8, PT_HTML = .75;   // TH SarabunPSK 16pt ≈ Sarabun 12pt
  const runsOf = b => b.runs || [{s: b.s == null ? '' : b.s, b: b.b, u: b.u}];
  const ht = s => esc(String(s == null ? '' : s)).replace(/\n/g, '<br>');
  function runHtml(r, dig) { const s = dig ? O.thDigits(r.s) : r.s; let h = ht(s); if (r.b) h = '<b>' + h + '</b>'; if (r.u) h = '<u>' + h + '</u>'; if (r.sz) h = `<span style="font-size:${r.sz * PT_HTML}pt">${h}</span>`; return h; }
  O.html = function (m) {
    const k = m.kit || {}, mg = Object.assign({t: 2.5, r: 2, b: 2, l: 3}, m.margin), dig = m.thaiDigits;
    const css = `font-family:Sarabun,'TH SarabunPSK','TH Sarabun New',sans-serif;color:#000;line-height:1.45`;
    const blk = b => {
      const sz = (b.sz || 16) * PT_HTML;
      if (b.t === 'p') return `<p style="margin:${(b.before || 0) * PT_HTML}pt 0 ${(b.after || 0) * PT_HTML}pt ${(b.li || 0)}cm;text-indent:${b.ind || 0}cm;text-align:${b.a === 'justify' ? 'justify' : b.a || 'left'};font-size:${sz}pt;${b.b ? 'font-weight:700;' : ''}">${runsOf(b).map(r => runHtml(r, dig)).join('') || '&nbsp;'}</p>`;
      if (b.t === 'tab') { const L = typeof b.left === 'string' ? [{s: b.left}] : b.left || [], R = typeof b.right === 'string' ? [{s: b.right}] : b.right || []; return `<div style="display:flex;font-size:${sz}pt;margin-bottom:${(b.after || 0) * PT_HTML}pt"><div style="width:${b.pos || 8}cm;flex:none">${L.map(r => runHtml(r, dig)).join('')}</div><div>${R.map(r => runHtml(r, dig)).join('')}</div></div>`; }
      if (b.t === 'gap') return `<div style="height:${(b.pt || 8) * PT_HTML}pt"></div>`;
      if (b.t === 'lt') return `<div style="position:relative;min-height:${b.w || 1.5}cm;margin-bottom:${(b.after || 4) * PT_HTML}pt">${b.src ? `<img src="${esc(b.src)}" style="position:absolute;left:0;top:0;height:${b.w || 1.5}cm">` : ''}<div style="text-align:center;font-weight:700;font-size:${(b.sz || 29) * PT_HTML}pt;line-height:${b.w || 1.5}cm">${ht(b.s)}</div></div>`;
      if (b.t === 'br') return `<div class="ofbreak" style="page-break-after:always;break-after:page;border-top:1px dashed #ccc;margin:10px 0"></div>`;
      if (b.t === 'img') return `<div style="text-align:${b.a || 'left'}"><img src="${esc(b.src)}" style="width:${b.w ? b.w + 'cm' : 'auto'};height:${b.h ? b.h + 'cm' : 'auto'};display:inline-block"></div>`;
      if (b.t === 'sign') return `<div style="margin:${(b.before || 18) * PT_HTML}pt 0 0 ${b.x == null ? 7.5 : b.x}cm;width:8cm;text-align:center;font-size:${sz}pt">${b.img ? `<img src="${esc(b.img)}" style="height:1.6cm;display:block;margin:0 auto -2px">` : '<div style="height:1.4cm"></div>'}${b.line !== false ? '<div>(ลงชื่อ)..................................</div>' : ''}<div>(${ht(b.name || '')})</div>${b.pos ? `<div>${ht(b.pos)}</div>` : ''}${b.date ? `<div>${ht(b.date)}</div>` : ''}</div>`;
      if (b.t === 'table') {
        const bd = b.border === false ? 'none' : '1px solid #444', cell = (c, i, tag) => { const o = typeof c === 'object' && c !== null ? c : {s: c}; const col = b.cols[i] || {}; return `<${tag} ${o.span ? `colspan="${o.span}"` : ''} style="border:${bd};padding:2pt 5pt;text-align:${o.a || col.a || 'left'};vertical-align:top;${o.b || tag === 'th' ? 'font-weight:700;' : ''}${tag === 'th' ? 'background:#F2F2F2;' : ''}">${ht(dig ? O.thDigits(o.s == null ? '' : o.s) : (o.s == null ? '' : o.s))}</${tag}>`; };
        return `<table style="border-collapse:collapse;width:100%;font-size:${((b.sz || 14) * PT_HTML)}pt;margin-bottom:${(b.after || 6) * PT_HTML}pt"><colgroup>${b.cols.map(c => `<col style="width:${c.w}cm">`).join('')}</colgroup>${b.head ? `<thead><tr>${b.head.map((c, i) => cell(c, i, 'th')).join('')}</tr></thead>` : ''}<tbody>${(b.rows || []).map(r => `<tr>${r.map((c, i) => cell(c, i, 'td')).join('')}</tr>`).join('')}${(b.foot || []).map(r => `<tr>${r.map((c, i) => cell(Object.assign({b: true}, typeof c === 'object' && c ? c : {s: c}), i, 'td')).join('')}</tr>`).join('')}</tbody></table>`;
      }
      return '';
    };
    return {css, mg, head: m.band !== false && k.band ? `<img src="${esc(k.band)}" style="width:100%;display:block">` : '', foot: m.band !== false && k.foot ? `<img src="${esc(k.foot)}" style="width:100%;display:block">` : '', body: m.blocks.map(blk).join('')};
  };
  /* พรีวิวกระดาษ A4 บนจอ */
  O.preview = function (m) {
    const h = O.html(m);
    return `<div class="ofpaper" style="background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.12);border-radius:6px;width:21cm;min-height:29.7cm;padding:${h.head ? .6 : h.mg.t}cm ${h.mg.r}cm ${h.mg.b}cm ${h.mg.l}cm;transform-origin:top left;${h.css}">${h.head ? `<div style="margin:0 ${-h.mg.r + .6}cm .5cm ${-h.mg.l + .6}cm">${h.head}</div>` : ''}${h.body}${h.foot ? `<div style="margin:1cm ${-h.mg.r + .6}cm 0 ${-h.mg.l + .6}cm">${h.foot}</div>` : ''}</div>`;
  };
  O.fitPreview = root => { (root || document).querySelectorAll('.ofwrap').forEach(w => { const p = w.querySelector('.ofpaper'); if (!p) return; const s = Math.min(1, w.clientWidth / p.offsetWidth); p.style.transform = `scale(${s})`; w.style.height = p.offsetHeight * s + 'px'; }); };
  window.addEventListener('resize', () => O.fitPreview());
  /* พิมพ์ / บันทึกเป็น PDF ผ่านหน้าต่างพิมพ์ของเครื่อง · หัว-ท้ายกระดาษซ้ำทุกหน้า */
  O.print = function (m, title) {
    const h = O.html(m), f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    const top = h.head ? 3.6 : h.mg.t, bot = h.foot ? 2.6 : h.mg.b;
    f.contentDocument.open();
    f.contentDocument.write(`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><title>${esc(title || 'เอกสาร')}</title><link href="https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap" rel="stylesheet">
      <style>@page{size:A4;margin:${top}cm ${h.mg.r}cm ${bot}cm ${h.mg.l}cm}body{margin:0;${h.css}}.hd{position:fixed;top:-${top - .5}cm;left:-${h.mg.l - .6}cm;right:-${h.mg.r - .6}cm}.ft{position:fixed;bottom:-${bot - .4}cm;left:-${h.mg.l - .6}cm;right:-${h.mg.r - .6}cm}.ofbreak{border:0!important;margin:0!important}table{page-break-inside:auto}tr{page-break-inside:avoid}thead{display:table-header-group}</style></head>
      <body>${h.head ? `<div class="hd">${h.head}</div>` : ''}${h.foot ? `<div class="ft">${h.foot}</div>` : ''}${h.body}</body></html>`);
    f.contentDocument.close();
    const go = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(() => f.remove(), 60000); };
    (f.contentDocument.fonts ? f.contentDocument.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 400));
  };

  /* ---------- Word (.docx) ของจริง แก้ต่อใน Word ได้ · ฟอนต์ TH SarabunPSK ---------- */
  const X = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const TW = cm => Math.round(cm * 567), EMU = cm => Math.round(cm * 360000);
  O.docx = async function (m) {
    await O.lib('jszip');
    const zip = new JSZip(), k = m.kit || {}, mg = Object.assign({t: 2.5, r: 2, b: 2, l: 3}, m.margin), dig = m.thaiDigits, media = [], rels = {doc: [], hdr: [], ftr: []};
    const FONT = m.font || 'TH SarabunPSK', pageW = 21 - mg.l - mg.r;
    async function addImg(src, part) {
      const i = await loadImg(src); if (!i) return null;
      const ext = /^data:image\/png/.test(src) ? 'png' : 'jpeg', n = media.length + 1, name = 'image' + n + '.' + ext;
      media.push({name, data: src.split(',')[1]}); const rid = 'rIdImg' + n; rels[part].push(`<Relationship Id="${rid}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${name}"/>`);
      return {rid, ratio: i.naturalHeight / i.naturalWidth, n};
    }
    const drawing = (im, wcm, hcm) => `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${EMU(wcm)}" cy="${EMU(hcm)}"/><wp:docPr id="${im.n}" name="ภาพ ${im.n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${im.n}" name="ภาพ ${im.n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${im.rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${EMU(wcm)}" cy="${EMU(hcm)}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    const rPr = (r, sz) => { sz = r.sz || sz; return `<w:rPr>${r.b ? '<w:b/><w:bCs/>' : ''}${r.u ? '<w:u w:val="single"/>' : ''}<w:sz w:val="${sz * 2}"/><w:szCs w:val="${sz * 2}"/></w:rPr>`; };
    const run = (r, sz) => (dig ? O.thDigits(r.s) : String(r.s == null ? '' : r.s)).split('\n').map((t, i) => `${i ? '<w:r><w:br/></w:r>' : ''}<w:r>${rPr(r, sz)}<w:t xml:space="preserve">${X(t)}</w:t></w:r>`).join('');
    const jc = a => a === 'justify' ? 'thaiDistribute' : a === 'right' ? 'right' : a === 'center' ? 'center' : 'left';
    const P = (inner, o) => `<w:p><w:pPr>${o.tabs ? `<w:tabs><w:tab w:val="${o.tabType || 'left'}" w:pos="${TW(o.tabs)}"/></w:tabs>` : ''}<w:spacing w:before="${(o.before || 0) * 20}" w:after="${(o.after || 0) * 20}" w:line="240" w:lineRule="auto"/><w:ind w:left="${TW(o.li || 0)}" w:firstLine="${TW(o.ind || 0)}"/><w:jc w:val="${jc(o.a)}"/></w:pPr>${inner}</w:p>`;
    async function blk(b) {
      const sz = b.sz || 16;
      if (b.t === 'p') return P(runsOf(b).map(r => run(Object.assign({b: b.b}, r), sz)).join(''), b);
      if (b.t === 'tab') { const L = typeof b.left === 'string' ? [{s: b.left}] : b.left || [], R = typeof b.right === 'string' ? [{s: b.right}] : b.right || []; return P(L.map(r => run(r, sz)).join('') + '<w:r><w:tab/></w:r>' + R.map(r => run(r, sz)).join(''), Object.assign({}, b, {tabs: b.pos || 8})); }
      if (b.t === 'gap') return P('', {after: b.pt || 8});
      if (b.t === 'lt') { let inner = ''; if (b.src) { const im = await addImg(b.src, 'doc'); if (im) inner = drawing(im, (b.w || 1.5) / im.ratio, b.w || 1.5); } return P(inner + '<w:r><w:tab/></w:r>' + run({s: b.s, b: true}, b.sz || 29), {tabs: pageW / 2, tabType: 'center', after: b.after || 4}); }
      if (b.t === 'br') return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      if (b.t === 'img') { const im = await addImg(b.src, 'doc'); if (!im) return ''; const w = b.w || (b.h ? b.h / im.ratio : 4), h = b.h || w * im.ratio; return P(drawing(im, w, h), {a: b.a}); }
      if (b.t === 'sign') { const x = b.x == null ? 7.5 : b.x, o = {li: x, a: 'center', before: 0}; let s = P('', {after: b.before || 18}); if (b.img) { const im = await addImg(b.img, 'doc'); if (im) s += `<w:p><w:pPr><w:ind w:left="${TW(x)}" w:right="${TW(Math.max(0, pageW - x - 8))}"/><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>${drawing(im, 1.6 / im.ratio, 1.6)}</w:p>`; }
        const lines = [b.line !== false ? '(ลงชื่อ)..................................' : null, '(' + (b.name || '') + ')', b.pos, b.date].filter(v => v != null && v !== '');
        return s + lines.map(t => `<w:p><w:pPr><w:ind w:left="${TW(x)}" w:right="${TW(Math.max(0, pageW - x - 8))}"/><w:jc w:val="center"/><w:spacing w:after="0"/></w:pPr>${run({s: t}, sz)}</w:p>`).join(''); }
      if (b.t === 'table') {
        const tsz = b.sz || 14, total = b.cols.reduce((a, c) => a + c.w, 0), sc = Math.min(1, pageW / total), bd = b.border === false ? 'nil' : 'single';
        const cell = (c, i, head, bold) => { const o = typeof c === 'object' && c !== null ? c : {s: c}; const col = b.cols[i] || {}; return `<w:tc><w:tcPr><w:tcW w:w="${TW(col.w * sc)}" w:type="dxa"/>${o.span ? `<w:gridSpan w:val="${o.span}"/>` : ''}${head ? '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>' : ''}</w:tcPr>${P(run({s: o.s == null ? '' : o.s, b: o.b || head || bold}, tsz), {a: o.a || col.a})}</w:tc>`; };
        const row = (r, head, bold) => `<w:tr>${head ? '<w:trPr><w:tblHeader/></w:trPr>' : ''}${r.map((c, i) => cell(c, i, head, bold)).join('')}</w:tr>`;
        return `<w:tbl><w:tblPr><w:tblW w:w="${TW(total * sc)}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="${bd}" w:sz="4" w:space="0" w:color="444444"/>`).join('')}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${b.cols.map(c => `<w:gridCol w:w="${TW(c.w * sc)}"/>`).join('')}</w:tblGrid>${b.head ? row(b.head, true) : ''}${(b.rows || []).map(r => row(r)).join('')}${(b.foot || []).map(r => row(r, false, true)).join('')}</w:tbl>` + P('', {after: b.after || 6});
      }
      return '';
    }
    let body = ''; for (const b of m.blocks) body += await blk(b);
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
    let hdr = '', ftr = '', top = mg.t, bot = mg.b;
    if (m.band !== false && k.band) { const im = await addImg(k.band, 'hdr'); if (im) { const w = 21 - 1.2, h = w * im.ratio; top = Math.max(mg.t, h + 0.9); hdr = `<w:hdr ${NS}><w:p><w:pPr><w:ind w:left="${-TW(mg.l - .6)}" w:right="${-TW(mg.r - .6)}"/><w:spacing w:after="0"/></w:pPr>${drawing(im, w, h)}</w:p></w:hdr>`; } }
    if (m.band !== false && k.foot) { const im = await addImg(k.foot, 'ftr'); if (im) { const w = 21 - 1.2, h = w * im.ratio; bot = Math.max(mg.b, h + .8); ftr = `<w:ftr ${NS}><w:p><w:pPr><w:ind w:left="${-TW(mg.l - .6)}" w:right="${-TW(mg.r - .6)}"/><w:spacing w:after="0"/></w:pPr>${drawing(im, w, h)}</w:p></w:ftr>`; } }
    const sect = `<w:sectPr>${hdr ? '<w:headerReference w:type="default" r:id="rIdH"/>' : ''}${ftr ? '<w:footerReference w:type="default" r:id="rIdF"/>' : ''}<w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="${TW(top)}" w:right="${TW(mg.r)}" w:bottom="${TW(bot)}" w:left="${TW(mg.l)}" w:header="${TW(.5)}" w:footer="${TW(.4)}" w:gutter="0"/></w:sectPr>`;
    zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>${hdr ? '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>' : ''}${ftr ? '<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>' : ''}</Types>`);
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>');
    zip.file('word/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${FONT}" w:hAnsi="${FONT}" w:eastAsia="${FONT}" w:cs="${FONT}"/><w:sz w:val="32"/><w:szCs w:val="32"/><w:lang w:val="th-TH" w:bidi="th-TH"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style></w:styles>`);
    zip.file('word/document.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}${sect}</w:body></w:document>`);
    zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdS" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>${hdr ? '<Relationship Id="rIdH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>' : ''}${ftr ? '<Relationship Id="rIdF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' : ''}${rels.doc.join('')}</Relationships>`);
    if (hdr) { zip.file('word/header1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` + hdr); zip.file('word/_rels/header1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.hdr.join('')}</Relationships>`); }
    if (ftr) { zip.file('word/footer1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` + ftr); zip.file('word/_rels/footer1.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels.ftr.join('')}</Relationships>`); }
    media.forEach(x => zip.file('word/media/' + x.name, x.data, {base64: true}));
    return zip.generateAsync({type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  };
  /* Excel */
  O.xlsx = async function (sheets, name) {
    await O.lib('xlsx'); const wb = XLSX.utils.book_new();
    sheets.forEach(s => { const ws = XLSX.utils.aoa_to_sheet(s.rows); if (s.widths) ws['!cols'] = s.widths.map(w => ({wch: w})); XLSX.utils.book_append_sheet(wb, ws, String(s.name || 'Sheet1').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31)); });
    O.save(new Blob([XLSX.write(wb, {bookType: 'xlsx', type: 'array'})], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}), O.fileName(name) + '.xlsx');
  };
  /* ปุ่มส่งออก 3 แบบ ใช้ซ้ำทุกโปรแกรม */
  O.exportBar = id => `<div class="grid2" style="grid-template-columns:repeat(3,1fr);margin-top:12px"><button class="btn" data-ox="print" data-id="${id}">🖨️ พิมพ์ / PDF</button><button class="btn soft" data-ox="docx" data-id="${id}">⬇ Word</button><button class="btn soft" data-ox="xlsx" data-id="${id}">⬇ Excel</button></div>`;
  O.onExport = function (getModel) {
    document.addEventListener('click', async e => {
      const b = e.target.closest('[data-ox]'); if (!b || b.closest('#akp-sheet') && !b.closest('.ofx-ok')) return;
      const r = getModel(b.dataset.id, b.dataset.ox); if (!r) return;
      try {
        if (b.dataset.ox === 'print') O.print(r.model, r.name);
        if (b.dataset.ox === 'docx') { const t = b.textContent; b.textContent = 'กำลังทำ…'; O.save(await O.docx(r.model), O.fileName(r.name) + '.docx'); b.textContent = t; }
        if (b.dataset.ox === 'xlsx') { if (!r.sheets) return AKP.toast('เอกสารนี้ไม่มีตาราง'); await O.xlsx(r.sheets, r.name); }
      } catch (err) { AKP.toast(err.message || 'ทำไฟล์ไม่สำเร็จ'); }
    });
  };
  O.noKitNote = () => D().kits.length ? '' : `<div class="card" style="background:#FFF4E6;border:1.5px solid #E8CFA6"><b>${th('ยังไม่มีหัวกระดาษองค์กร')}</b><p class="muted">${th('ไปที่แท็บ "หัวกระดาษ" อัปโหลดเอกสารเก่า 1 ไฟล์ เอกสารจะออกมาหน้าตาเหมือนของหน่วยงานคุณ')}</p></div>`;
  O.kitPick = (cur, attr) => D().kits.length > 1 ? `<label class="f"><span>หัวกระดาษ</span><select class="in" ${attr}>${D().kits.map(k => `<option value="${k.id}"${k.id === (cur || D().kit) ? ' selected' : ''}>${esc(k.name)}</option>`).join('')}<option value="none"${cur === 'none' ? ' selected' : ''}>ไม่ใช้หัวกระดาษ</option></select></label>` : '';

  /* ---------- ตัวอย่าง (โหมดทดลอง) ---------- */
  O.demoKit = async function () {
    const k = {id: 'kdemo', name: 'บริษัท ตัวอย่าง จำกัด', logo: '', lines: ['บริษัท ตัวอย่าง จำกัด (สำนักงานใหญ่)', '99/9 ถนนสุขุมวิท แขวงคลองเตย เขตคลองเตย กรุงเทพฯ 10110', 'โทร 02-000-0000 · อีเมล sales@example.co.th', 'เลขประจำตัวผู้เสียภาษี 0105500000000'], color: '#8A6D3F', sign: {img: '', name: 'สมศรี ใจดี', pos: 'ผู้จัดการฝ่ายขาย'}};
    const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'); g.fillStyle = '#5B4330'; g.beginPath(); g.arc(150, 150, 140, 0, 7); g.fill(); g.fillStyle = '#F3D9A6'; g.font = '700 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ตย', 150, 160);
    k.logo = c.toDataURL('image/png'); k.band = await O.buildBand(k);
    const sc = document.createElement('canvas'); sc.width = 600; sc.height = 220; const sg = sc.getContext('2d'); sg.strokeStyle = '#1B2A6B'; sg.lineWidth = 7; sg.lineCap = sg.lineJoin = 'round'; sg.beginPath(); sg.moveTo(40, 150);
    [[90, 40, 140, 170], [190, 60, 230, 160], [270, 70, 310, 140], [350, 40, 400, 160], [450, 90, 520, 120]].forEach(([a, b, c2, d]) => sg.bezierCurveTo(a, b, c2, d, c2 + 10, d - 30)); sg.stroke(); sg.beginPath(); sg.moveTo(60, 185); sg.lineTo(540, 170); sg.stroke();
    k.sign.img = sc.toDataURL('image/png'); return k;
  };

  /* ---------- AI ช่วยเขียน (ใช้โควตา AI ของหมวดออฟฟิศ) ---------- */
  O.ai = async function (kind, payload) {
    if (AKP.demo) return {ok: false, demo: true};
    return AKP.post('t_ai', Object.assign({kind}, payload));
  };
  /* ---------- งานเสร็จ (ใช้ร่วม): งานประจำสร้างรอบถัดไปให้เอง ---------- */
  O.finishTask = function (t) {
    t.status = 'done'; t.doneAt = new Date().toISOString();
    if (t.repeat && t.due && !t.nextId) {
      const due = t.repeat === 'week' ? O.addDays(t.due, 7) : O.addMonths(t.due, 1), n = Object.assign({}, t, {id: uid(), due, status: 'todo', created: new Date().toISOString(), note: ''});
      delete n.doneAt; delete n.nextId; t.nextId = n.id; D().tasks.push(n); AKP.toast('รอบถัดไป ' + O.thDate(due, true) + ' เพิ่มให้แล้ว');
    }
    const done = D().tasks.filter(x => x.status === 'done').sort((a, b) => (a.doneAt || '').localeCompare(b.doneAt || ''));
    if (done.length > 600) { const cut = new Set(done.slice(0, done.length - 600).map(x => x.id)); D().tasks = D().tasks.filter(x => !cut.has(x.id)); }
  };

  /* ---------- น้องชูป้ายวิ่งเตือน (พลอยสั่ง 13 ธ.ค. แทนการเตือนทางไลน์) ----------
     มีงานเลยกำหนด / วันนี้ / พรุ่งนี้ → น้องการ์ตูนวิ่งไปมาด้านล่างจอ ในทุกโปรแกรมหมวดออฟฟิศ
     แตะน้อง = ดูรายการและกดเสร็จได้ · × = ซ่อนถึงพรุ่งนี้ */
  const NAG_CSS = `#ofnag{position:fixed;left:0;right:0;bottom:6px;height:240px;overflow:hidden;z-index:40;pointer-events:none}
#ofnag .run{position:absolute;bottom:0;left:8px;width:210px;display:flex;flex-direction:column;align-items:center;pointer-events:auto;cursor:pointer;animation:ofrun 16s linear infinite alternate}
#ofnag .guy{position:relative;display:block;width:210px;height:210px;animation:offlip 32s steps(1) infinite}
#ofnag .bobw{position:absolute;inset:0;animation:ofbob .36s ease-in-out infinite alternate}
#ofnag .guy img{width:100%;height:100%;object-fit:contain;display:block}
#ofnag .board{position:absolute;left:55.5%;top:29%;width:38.5%;height:27.5%;display:flex;align-items:center;justify-content:center;animation:offlip 32s steps(1) infinite}
#ofnag .bin{transform:rotate(4deg);text-align:center;line-height:1.05;color:#4A3826;animation:ofbin 1.2s ease-in-out infinite}
#ofnag .bin b{display:block;font-size:30px;font-family:Inter,'IBM Plex Sans Thai',sans-serif}#ofnag .bin small{display:block;font-size:12px;font-weight:700;white-space:nowrap}
#ofnag .bin.late b,#ofnag .bin.late small{color:#9A4B45}
#ofnag .tap{margin-top:-6px;background:#FFF8EC;border:1.5px solid #D8C3A0;border-radius:999px;padding:2px 12px;font-size:13px;font-weight:700;color:#6B5848;white-space:nowrap}
#ofnag .x{position:absolute;right:10px;bottom:4px;height:44px;padding:0 16px;border-radius:999px;background:#fff;border:1.5px solid #D8CDBB;color:#4A3826;font-weight:700;font-size:15px;pointer-events:auto;box-shadow:0 2px 8px rgba(0,0,0,.12)}
body.has-ofnag{padding-bottom:250px}
#ofnag .run:hover,#ofnag .run:hover *{animation-play-state:paused}
@keyframes ofrun{from{left:8px}to{left:calc(100% - 330px)}}
@media(max-width:500px){@keyframes ofrun{from{left:4px}to{left:calc(100% - 184px)}}#ofnag{height:205px}body.has-ofnag{padding-bottom:215px}#ofnag .run{width:176px}#ofnag .guy{width:176px;height:176px}#ofnag .bin b{font-size:25px}#ofnag .bin small{font-size:10.5px}#ofnag .x{bottom:auto;top:-6px;right:8px;height:38px;padding:0 12px;font-size:14px}}
@keyframes offlip{0%{transform:scaleX(1)}50%{transform:scaleX(-1)}}
@keyframes ofbob{from{transform:translateY(0)}to{transform:translateY(-4px)}}
@keyframes ofleg{from{transform:rotate(-22deg)}to{transform:rotate(22deg)}}
@keyframes ofcheer{from{transform:translate(-50%,-50%) scale(.6);opacity:0}to{transform:translate(-50%,-50%) scale(1);opacity:1}}
.ofcheer{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:90;display:flex;flex-direction:column;align-items:center;gap:4px;background:#FFF8EC;border:2.5px solid #8A6D3F;border-radius:24px;padding:14px 26px 16px;box-shadow:0 12px 40px rgba(40,25,10,.25);animation:ofcheer .35s cubic-bezier(.2,1.4,.4,1);transition:opacity .45s;pointer-events:none}
.ofcheer img{width:130px;height:130px;object-fit:contain}.ofcheer b{font-size:22px;color:#4A3826;white-space:nowrap}.ofcheer span{font-size:16px;color:#6B5848;white-space:nowrap}.ofcheer.out{opacity:0}
@keyframes ofbin{0%,100%{transform:rotate(2deg)}50%{transform:rotate(6deg)}}
@keyframes ofwave{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
@media(prefers-reduced-motion:reduce){#ofnag .run,#ofnag .guy,#ofnag .bobw,#ofnag .board,#ofnag .bin,.ofcheer{animation:none}}`;
  /* ตัวการ์ตูนออกแบบเอง: น้องแฟ้มเอกสารสีครีม-น้ำตาล ใส่หมวกเหลือง */
  /* น้องแฟ้ม (ตัวการ์ตูนจากพี่อุ่นใหญ่ 13 ธ.ค.) — รูปอยู่ที่ apps/office-mascot/ : run cheer relax wave */
  const MBASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') + 'office-mascot/';
  O.mascot = n => MBASE + n + '.png';

  function cheer(msg) {   // งานเสร็จ → น้องปรบมือดีใจ แป๊บเดียว
    const c = document.createElement('div'); c.className = 'ofcheer';
    const m = String(msg || 'เก่งมาก!').split('! '); c.innerHTML = `<img src="${O.mascot('cheer')}" alt=""><b>${esc(m[0] + (m.length > 1 ? '!' : ''))}</b>${m[1] ? `<span>${esc(m[1])}</span>` : ''}`;
    document.body.appendChild(c); setTimeout(() => c.classList.add('out'), 1300); setTimeout(() => c.remove(), 1800);
  }
  O.cheer = cheer;
  const nagKey = () => 'akp_ofnag_off';
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  O.dueTasks = () => {
    const L = (D() && D().tasks || []).filter(t => t.status !== 'done' && t.due), n = t => O.daysFrom(t.due);
    return {late: L.filter(t => n(t) < 0), today: L.filter(t => n(t) === 0), soon: L.filter(t => n(t) === 1)};
  };
  let nagSig = null;
  function nag() {
    if (!AKP.data || !Array.isArray(AKP.data.tasks)) return;
    const g = O.dueTasks(), off = lsGet(nagKey()) === O.today(), total = g.late.length + g.today.length + g.soon.length;
    const sig = off + '|' + g.late.length + '|' + g.today.length + '|' + g.soon.length;
    if (sig === nagSig) return; nagSig = sig;
    let el = document.getElementById('ofnag');
    if (!total || off) { if (el) el.remove(); document.body.classList.remove('has-ofnag'); return; }
    if (!document.getElementById('ofnag-css')) { const st = document.createElement('style'); st.id = 'ofnag-css'; st.textContent = NAG_CSS; document.head.appendChild(st); }
    if (!el) { el = document.createElement('div'); el.id = 'ofnag'; document.body.appendChild(el); }
    const k = g.late.length ? ['late', g.late.length, 'เลยกำหนด'] : g.today.length ? ['', g.today.length, 'ต้องส่งวันนี้'] : ['', g.soon.length, 'ส่งพรุ่งนี้'];
    el.innerHTML = `<div class="run" role="button" tabindex="0" aria-label="มีงานที่ใกล้กำหนด แตะเพื่อดู"><span class="guy"><span class="bobw"><img src="${O.mascot('run')}" alt="" draggable="false"><span class="board"><span class="bin ${k[0]}"><b>${k[1]}</b><small>${k[2]}</small></span></span></span></span><span class="tap">แตะดูงาน</span></div><button class="x" aria-label="ซ่อนถึงพรุ่งนี้">✕ ซ่อน</button>`;
    document.body.classList.add('has-ofnag');
    el.querySelector('.run').onclick = nagSheet;
    el.querySelector('.run').onkeydown = e => { if (e.key === 'Enter') nagSheet(); };
    el.querySelector('.x').onclick = () => { lsSet(nagKey(), O.today()); nagSig = null; nag(); AKP.toast('ซ่อนถึงพรุ่งนี้ · งานยังอยู่ครบในโปรแกรมตามงาน'); };
  }
  function nagSheet() {
    const g = O.dueTasks(), row = t => `<div class="tk"><div class="b"><b>${th(t.title)}</b><div class="m">${t.who ? th('👤 ' + t.who) : ''}${t.src ? th(' · 📌 ' + t.src) : ''}</div></div><button class="btn sm" data-nd="${t.id}">✓ เสร็จ</button></div>`;
    const sec = (L, label, cls) => L.length ? `<div class="grp"><span class="pill ${cls}">${th(label)}</span><b>${L.length}</b></div>${L.map(row).join('')}` : '';
    const list = sec(g.late, 'เลยกำหนด', 'rose') + sec(g.today, 'ต้องส่งวันนี้', 'sand') + sec(g.soon, 'พรุ่งนี้', 'sage');
    AKP.sheet('งานที่ต้องรีบทำ', list ? `<div style="display:flex;align-items:center;gap:12px;margin-bottom:8px"><img src="${O.mascot('wave')}" alt="" style="width:76px;height:76px;object-fit:contain"><b style="font-size:17px">${th('มาเคลียร์งานกันค่ะ')}</b></div>` + list
      : `<div class="empty"><img src="${O.mascot('relax')}" alt="" style="width:130px;height:130px;object-fit:contain;display:block;margin:0 auto 8px"><b>${th('ไม่มีงานค้างแล้ว พักจิบชาได้เลย')}</b></div>`, sh => {
      sh.querySelectorAll('[data-nd]').forEach(b => b.onclick = () => { const t = D().tasks.find(x => x.id === b.dataset.nd); if (t) { O.finishTask(t); AKP.save(); } cheer('เก่งมาก! เสร็จไปอีกงาน'); nagSig = null; nag(); if (AKP.rerender) AKP.rerender(); nagSheet(); });
    });
  }
  O.nag = () => { nagSig = null; nag(); };

  /* ---------- ธีมสี (พลอยสั่ง 13 ธ.ค.): เรียบ / พาสเทล / เข้ม — เปลี่ยนเฉพาะหน้าจอโปรแกรม เอกสารที่พิมพ์ออกยังเป็นแบบทางการ
     ตัวหนังสือเข้ม-อ่านง่ายทุกธีม · เลือกครั้งเดียวใช้ทุกโปรแกรมในชุด (เก็บใน conf.theme + จำในเครื่องให้ขึ้นทันที) */
  const TH = {
    plain: {g: 'เรียบ', n: 'เรียบ (ค่าเริ่มต้น)', v: null},
    paper: {g: 'เรียบ', n: 'ขาวสะอาด', v: {bg: '#F7F7F5', card: '#FFFFFF', ink: '#1E1E1E', ink2: '#3A3A3A', mute: '#5C5C5C', line: '#E2E2DE', accent: '#3F4A5A', soft: '#E6E8EC'}},
    peach: {g: 'พาสเทล', n: 'พีช', v: {bg: '#FDF1EA', card: '#FFFBF8', ink: '#3A2620', ink2: '#54382F', mute: '#76574C', line: '#F1DACE', accent: '#B5654A', soft: '#F8E0D4'}},
    sakura: {g: 'พาสเทล', n: 'ชมพูซากุระ', v: {bg: '#FCEFF3', card: '#FFFAFC', ink: '#3A2030', ink2: '#56324A', mute: '#7A5469', line: '#F0D6E0', accent: '#B0567A', soft: '#F7DDE7'}},
    sky: {g: 'พาสเทล', n: 'ฟ้าใส', v: {bg: '#EDF4FB', card: '#FAFDFF', ink: '#1C2A3A', ink2: '#2F4458', mute: '#4F6579', line: '#D5E3F1', accent: '#3F74A8', soft: '#DCEAF7'}},
    mint: {g: 'พาสเทล', n: 'มิ้นต์', v: {bg: '#ECF7F2', card: '#FAFFFD', ink: '#1B3229', ink2: '#2C4A3E', mute: '#4C6B5E', line: '#D3EAE0', accent: '#3C8467', soft: '#D9F0E5'}},
    lavender: {g: 'พาสเทล', n: 'ลาเวนเดอร์', v: {bg: '#F2EFFA', card: '#FCFBFF', ink: '#2A2340', ink2: '#40365C', mute: '#615679', line: '#E0DAF0', accent: '#6E5BA8', soft: '#E6E0F6'}},
    butter: {g: 'พาสเทล', n: 'ครีมเนย', v: {bg: '#FBF6E6', card: '#FFFDF6', ink: '#33291A', ink2: '#4E3F27', mute: '#706048', line: '#EFE4C6', accent: '#9A7A2E', soft: '#F4EACB'}},
    night: {g: 'เข้ม', n: 'กลางคืน', dark: 1, v: {bg: '#161A24', card: '#212735', ink: '#F2F4F8', ink2: '#D6DAE4', mute: '#AEB5C6', line: '#343C4E', accent: '#7F95D6', soft: '#2C3448'}},
    choco: {g: 'เข้ม', n: 'ช็อกโกแลต', dark: 1, v: {bg: '#1E1713', card: '#2B221C', ink: '#F7EFE7', ink2: '#E3D5C6', mute: '#BFAE9C', line: '#43362C', accent: '#C79A62', soft: '#3A2E25'}},
    forest: {g: 'เข้ม', n: 'ป่าสน', dark: 1, v: {bg: '#131C19', card: '#1D2925', ink: '#EEF5F1', ink2: '#D2E1D9', mute: '#A7BDB2', line: '#2F3F39', accent: '#6FB397', soft: '#26362F'}}
  };
  O.themes = TH;
  function themeCss(id) {
    const t = TH[id]; if (!t || !t.v) return '';
    const v = t.v, d = t.dark;
    let c = `:root{--bg:${v.bg};--card:${v.card};--ink:${v.ink};--ink2:${v.ink2};--mute:${v.mute};--line:${v.line};--accent:${v.accent};--accent-soft:${v.soft}}
.app-top{background:${v.bg}EB}.in,select.in,textarea.in,.chips button,.tiles button,.ofhits button,.tk .done{background:${v.card}}
.btn.soft,.pill{color:${d ? v.ink : v.ink2}}.how{background:${v.soft}}`;
    if (d) c += `
.btn,.tab.on,.chips button.on,.pill.solid{color:#14161C}.tab.on .b{color:#14161C;background:rgba(0,0,0,.15)}
.pill.sage,.pill.sand,.pill.rose{filter:brightness(.92)}.low{background:#4A3A28!important}
.card[style*="background:#"]{color:#1D2232}.card[style*="background:#"] .muted,.card[style*="background:#"] .note{color:#4A4F60}
.sheet .ofpaper,.ofwrap{color:#000}.tk.ok .done{background:#5E9B72}
input[type=date],input[type=month]{color-scheme:dark}
[style*="color:#7E3B3B"]{color:#F2AAA2!important}[style*="color:#2F5546"]{color:#A3DCB8!important}
.icon-btn{background:${v.soft};color:${v.ink}}.sheet-bg{background:rgba(0,0,0,.55)}`;
    return c;
  }
  O.setTheme = function (id, save) {
    if (!TH[id]) id = 'plain';
    let st = document.getElementById('ofth'); if (!st) { st = document.createElement('style'); st.id = 'ofth'; document.head.appendChild(st); }
    st.textContent = themeCss(id); lsSet('akp_of_theme', id);
    const meta = document.querySelector('meta[name=theme-color]'); if (meta && TH[id].v) meta.content = TH[id].v.bg;
    if (save && AKP.data && AKP.data.conf) { AKP.data.conf.theme = id; AKP.save(); }
  };
  O.setTheme(lsGet('akp_of_theme') || 'plain');   // ขึ้นทันทีตอนเปิด ไม่กะพริบ
  function themeSheet() {
    const cur = (AKP.data && AKP.data.conf && AKP.data.conf.theme) || lsGet('akp_of_theme') || 'plain';
    const sw = id => { const t = TH[id], v = t.v || {bg: '#F2F3F7', card: '#fff', accent: '#4F5F8F', ink: '#1D2232', line: '#DCE0EA'};
      return `<button data-th="${id}" style="display:flex;flex-direction:column;gap:6px;align-items:stretch;padding:8px;border-radius:16px;border:2.5px solid ${id === cur ? '#4A3826' : 'transparent'};background:transparent">
        <span style="display:block;height:62px;border-radius:12px;background:${v.bg};border:1px solid ${v.line};padding:8px;position:relative"><span style="display:block;height:100%;border-radius:8px;background:${v.card};box-shadow:0 1px 3px rgba(0,0,0,.08)"></span><span style="position:absolute;right:14px;bottom:14px;width:22px;height:22px;border-radius:50%;background:${v.accent}"></span><span style="position:absolute;left:16px;top:16px;width:40%;height:6px;border-radius:3px;background:${v.ink}"></span></span>
        <b style="font-size:15px;text-align:center">${esc(t.n)}${id === cur ? ' ✓' : ''}</b></button>`; };
    const groups = ['เรียบ', 'พาสเทล', 'เข้ม'];
    AKP.sheet('เลือกธีมสี', `<p class="muted" style="margin-bottom:10px">${th('เปลี่ยนเฉพาะหน้าจอโปรแกรม ใช้กับทุกโปรแกรมในชุดออฟฟิศ · เอกสารที่พิมพ์หรือบันทึกออกไปยังเป็นแบบทางการเหมือนเดิม')}</p>
      ${groups.map(g => `<div class="grp" style="margin-top:12px"><span class="pill">${th(g === 'เข้ม' ? 'โทนเข้ม (ถนอมสายตา)' : g === 'พาสเทล' ? 'โทนพาสเทล' : 'โทนเรียบ')}</span></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px">${Object.keys(TH).filter(k => TH[k].g === g).map(sw).join('')}</div>`).join('')}`, sh => {
      sh.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { O.setTheme(b.dataset.th, true); AKP.toast('เปลี่ยนเป็นธีม ' + TH[b.dataset.th].n); themeSheet(); });
    });
  }
  O.themeSheet = themeSheet;
  let thSynced = false;
  function themeBtn() {
    const w = document.querySelector('.app-top .wrap');
    if (w && !document.getElementById('ofthb')) {
      const b = document.createElement('button'); b.id = 'ofthb'; b.type = 'button'; b.setAttribute('aria-label', 'เลือกธีมสี'); b.title = 'เลือกธีมสี';
      b.style.cssText = 'flex:none;height:40px;padding:0 14px;border-radius:999px;border:1.5px solid var(--line);background:var(--card);font-weight:700;font-size:15px;display:flex;align-items:center;gap:6px;color:var(--ink)';
      b.innerHTML = '🎨 <span class="ofthl">ธีมสี</span>'; b.onclick = themeSheet;
      const sv = w.querySelector('.save-state'); w.insertBefore(b, sv || null);
    }
    if (!thSynced && AKP.data && AKP.data.conf) { thSynced = true; const t = AKP.data.conf.theme; if (t && t !== lsGet('akp_of_theme')) O.setTheme(t); }
  }
  if (!document.getElementById('ofthb-css')) { const st = document.createElement('style'); st.id = 'ofthb-css'; st.textContent = '@media(max-width:520px){.ofthl{display:none}#ofthb{padding:0 10px!important}.save-state span{display:none}}'; document.head.appendChild(st); }
  setInterval(themeBtn, 800); document.addEventListener('DOMContentLoaded', themeBtn);
  setInterval(nag, 2500);   // เช็กเบาๆ ทุก 2.5 วินาที — เพิ่ม/ปิดงานในโปรแกรมไหน น้องก็อัปเดตตาม
  window.OFFICE = O;
})();
