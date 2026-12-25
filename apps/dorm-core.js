/*! dorm-core.js — ส่วนกลางของ 4 โปรแกรมหอพัก (บิล · สัญญา · แจ้งซ่อม · รายรับรายจ่าย)
 * ทั้ง 4 ตัวใช้ข้อมูลชุดเดียวกัน (store 'dorm') — ตั้งห้องครั้งเดียว ใช้ได้ทุกโปรแกรม
 */
(function () {
  const {esc, th, baht, uid, today, dateTh, TH_M} = AKP;
  const D = () => AKP.data;
  const pad = n => String(n).padStart(2, '0');
  const ym = d => d.getFullYear() + '-' + pad(d.getMonth() + 1);
  const prevM = m => { const [y, mo] = m.split('-').map(Number); return ym(new Date(y, mo - 2, 1)); };
  const nextM = m => { const [y, mo] = m.split('-').map(Number); return ym(new Date(y, mo, 1)); };
  const monthTh = m => { const [y, mo] = m.split('-').map(Number); return TH_M[mo - 1] + ' ' + (y + 543); };
  const tok = () => { const c = 'abcdefghjkmnpqrstuvwxyz23456789', r = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 256); let s = ''; for (let i = 0; i < 16; i++) s += c[r[i] % c.length]; return s; };   // ลิงก์บิลเดาไม่ได้ (สุ่มแบบเข้ารหัส)

  function blank() {
    return {v: 1, public: {name: '', promptpay: '', accName: '', phone: '', fixOn: true, rooms: [], bills: {}},
      buildings: [{id: 'b1', name: 'ตึก A'}], rooms: [], tenants: [], meters: {}, bills: [],
      rates: {water: 18, waterMin: 0, elec: 7, common: 0, dueDay: 5, lateFee: 0}, fixes: [], techs: [], cash: [], cats: ['ค่าซ่อม', 'ค่าน้ำค่าไฟส่วนกลาง', 'ค่าจ้างแม่บ้าน', 'ภาษีโรงเรือน', 'อื่นๆ']};
  }
  function migrate(d) {
    const b = blank(); d = d || b;
    d.public = Object.assign(b.public, d.public || {}); d.rates = Object.assign(b.rates, d.rates || {});
    ['buildings', 'rooms', 'tenants', 'bills', 'fixes', 'techs', 'cash', 'cats', 'seen'].forEach(k => d[k] = d[k] || b[k] || []);
    d.meters = d.meters || {};
    return d;
  }
  function demo() {
    const d = blank(), now = new Date(), m = ym(now), pm = prevM(m), ppm = prevM(pm);
    Object.assign(d.public, {name: 'บ้านสวนอพาร์ตเมนต์', promptpay: '0812345678', accName: 'สมศรี ใจดี', phone: '081-234-5678'});
    d.buildings = [{id: 'b1', name: 'ตึก A'}, {id: 'b2', name: 'ตึก B'}];
    const names = ['สมชาย','วิไล','ณัฐ','พิมพ์','อนุชา','กานต์','ปวีณา','ธีระ','มาลี'];
    for (let i = 0; i < 10; i++) {
      const b = i < 6 ? 'b1' : 'b2', no = (i < 6 ? 'A' : 'B') + (101 + (i < 6 ? i : i - 6));
      d.rooms.push({id: 'r' + i, b, name: no, rent: i < 6 ? 3500 : 4200, common: 200, w0: 100 + i * 7, e0: 2000 + i * 113});
    }
    d.rooms.forEach((r, i) => {
      if (i === 9) return;  // ห้องว่าง
      const s = new Date(now.getFullYear(), now.getMonth() - 3 - i, 1), e = new Date(s); e.setFullYear(e.getFullYear() + 1);
      const t = {id: 't' + i, name: names[i] + ' ' + ['รักดี','มีสุข','ใจงาม','ศรีสุข','ทองดี','บุญมา','แสงทอง','วงศ์ใหญ่','สายใจ'][i], phone: '08' + (10000000 + i * 1234567).toString().slice(0, 8), line: '',
        room: r.id, start: s.toISOString().slice(0, 10), end: e.toISOString().slice(0, 10), deposit: r.rent * 2, advance: r.rent, emergency: '', note: '', status: 'active'};
      if (i === 2) { const ee = new Date(now); ee.setDate(ee.getDate() + 25); t.end = ee.toISOString().slice(0, 10); }
      d.tenants.push(t);
    });
    [ppm, pm, m].forEach((mm, k) => { d.meters[mm] = {}; d.rooms.forEach((r, i) => { d.meters[mm][r.id] = {w: r.w0 + (k + 1) * (5 + i % 4), e: r.e0 + (k + 1) * (90 + i * 11)}; }); });
    if (now.getDate() < 25) d.rooms.slice(7).forEach(r => delete d.meters[m][r.id]);
    makeBills(d, pm); d.bills.forEach((b, i) => { if (i !== 3) { b.status = 'paid'; b.paidAt = pm + '-0' + (3 + i % 5); } });
    makeBills(d, m); d.bills.filter(b => b.month === m).slice(0, 2).forEach(b => { b.status = 'paid'; b.paidAt = today(); });
    d.fixes = [{id: uid(), room: 'r1', title: 'แอร์ไม่เย็น', detail: 'เปิดแล้วมีแต่ลม', phone: '', status: 'new', created: new Date(now - 864e5).toISOString(), tech: '', cost: 0, src: 'qr'},
      {id: uid(), room: 'r7', title: 'ก๊อกน้ำรั่ว', detail: 'อ่างล้างหน้า', status: 'doing', created: new Date(now - 3 * 864e5).toISOString(), tech: 'ช่างเอก', cost: 350, src: 'qr'},
      {id: uid(), room: 'r4', title: 'หลอดไฟห้องน้ำขาด', detail: '', status: 'done', created: new Date(now - 9 * 864e5).toISOString(), done: new Date(now - 8 * 864e5).toISOString(), tech: 'ช่างเอก', cost: 120, src: 'manual'}];
    d.techs = ['ช่างเอก 089-111-2222', 'ช่างแอร์ ป.เย็นฉ่ำ'];
    d.cash.push({id: uid(), ref: d.fixes[2].id, b: 'b1', date: d.fixes[2].done.slice(0, 10), type: 'out', cat: 'ค่าซ่อม', amt: 120, note: 'A105 หลอดไฟห้องน้ำขาด'});
    d.cash = (d.cash || []).concat([{id: uid(), b: 'b1', date: pm + '-15', type: 'out', cat: 'ค่าจ้างแม่บ้าน', amt: 3000, note: ''}, {id: uid(), b: 'b2', date: pm + '-20', type: 'out', cat: 'ค่าน้ำค่าไฟส่วนกลาง', amt: 1850, note: ''},
      {id: uid(), b: 'b1', date: m + '-02', type: 'in', cat: 'ค่าที่จอดรถ', amt: 600, note: '2 คัน'}]);
    syncPublic(d);
    return d;
  }

  /* ---------- ตัวช่วย ---------- */
  const room = (id, d) => (d || D()).rooms.find(r => r.id === id) || {name: '(ลบแล้ว)', id};
  const bldg = (id, d) => (d || D()).buildings.find(b => b.id === id) || {name: '-', id};
  const tenantOf = (roomId, d) => (d || D()).tenants.find(t => t.room === roomId && t.status === 'active');
  const roomsOf = b => D().rooms.filter(r => !b || r.b === b).sort((a, c) => a.name.localeCompare(c.name, 'th', {numeric: true}));
  function reading(d, m, roomId) {   // เลขมิเตอร์ ก่อนหน้า (เดือนก่อน หรือ ค่าเริ่มของห้อง) และเดือนนี้
    const r = room(roomId, d), cur = (d.meters[m] || {})[roomId] || {};
    let pm = prevM(m), prev = null;
    for (let i = 0; i < 24 && !prev; i++) { const x = (d.meters[pm] || {})[roomId]; if (x) prev = x; pm = prevM(pm); }
    return {prevW: prev ? prev.w : Number(r.w0) || 0, prevE: prev ? prev.e : Number(r.e0) || 0, w: cur.w, e: cur.e};
  }
  function calc(d, m, roomId) {
    const R = d.rates, r = room(roomId, d), x = reading(d, m, roomId);
    const wu = x.w == null ? null : Math.max(0, x.w - x.prevW), eu = x.e == null ? null : Math.max(0, x.e - x.prevE);
    const wAmt = wu == null ? 0 : Math.max(Number(R.waterMin) || 0, Math.round(wu * (Number(R.water) || 0)));
    const eAmt = eu == null ? 0 : Math.round(eu * (Number(R.elec) || 0));
    const common = r.common != null && r.common !== '' ? Number(r.common) || 0 : Number(R.common) || 0;
    return {x, wu, eu, wAmt, eAmt, common, rent: Number(r.rent) || 0, ready: wu != null && eu != null};
  }
  function makeBills(d, m) {   // สร้าง/อัปเดตบิล ของห้องที่มีผู้เช่า + จดมิเตอร์ครบ (บิลที่จ่ายแล้ว ไม่แตะ)
    let n = 0;
    d.rooms.forEach(r => {
      const t = tenantOf(r.id, d); if (!t) return;
      const c = calc(d, m, r.id); if (!c.ready) return;
      let b = d.bills.find(x => x.room === r.id && x.month === m);
      if (b && b.status === 'paid') return;
      if (!b) { b = {id: uid(), token: tok(), room: r.id, month: m, status: 'unpaid', extra: []}; d.bills.push(b); }
      const [y, mo] = nextM(m).split('-');
      Object.assign(b, {tenant: t.name, tenantId: t.id, rent: c.rent, common: c.common,
        w: {prev: c.x.prevW, cur: c.x.w, units: c.wu, amt: c.wAmt}, e: {prev: c.x.prevE, cur: c.x.e, units: c.eu, amt: c.eAmt},
        due: y + '-' + mo + '-' + pad(Math.min(28, Number(d.rates.dueDay) || 5))});
      b.total = billTotal(b); n++;
    });
    syncPublic(d);
    return n;
  }
  const billTotal = b => (b.rent || 0) + (b.common || 0) + (b.w ? b.w.amt : 0) + (b.e ? b.e.amt : 0) + (b.extra || []).reduce((a, x) => a + (Number(x.amt) || 0), 0);
  function billItems(b, d) {
    const R = (d || D()).rates, it = [{t: 'ค่าเช่าห้อง', amt: b.rent}];
    if (b.w) it.push({t: 'ค่าน้ำ', d: b.w.prev + ' → ' + b.w.cur + ' = ' + b.w.units + ' หน่วย × ' + R.water, amt: b.w.amt});
    if (b.e) it.push({t: 'ค่าไฟ', d: b.e.prev + ' → ' + b.e.cur + ' = ' + b.e.units + ' หน่วย × ' + R.elec, amt: b.e.amt});
    if (b.common) it.push({t: 'ค่าส่วนกลาง', amt: b.common});
    (b.extra || []).forEach(x => Number(x.amt) && it.push({t: x.t || 'อื่นๆ', amt: Number(x.amt)}));
    return it;
  }
  /* ส่วนที่หน้าสาธารณะเห็น: รายชื่อห้อง (ให้แจ้งซ่อม) + บิลรายห้อง (เปิดได้เฉพาะคนที่มีลิงก์ของบิลนั้น) */
  function syncPublic(d) {
    d = d || D();
    d.public.rooms = d.rooms.map(r => ({id: r.id, name: r.name, b: bldg(r.b, d).name})).sort((a, c) => a.name.localeCompare(c.name, 'th', {numeric: true}));
    const keep = {}, cut = prevM(prevM(prevM(ym(new Date()))));
    d.bills.filter(b => b.status !== 'paid' || b.month >= cut).forEach(b => {
      keep[b.token] = {room: room(b.room, d).name, tenant: b.tenant, month: b.month, items: billItems(b, d), total: b.total, due: b.due, status: b.status, paidAt: b.paidAt || ''};
    });
    d.public.bills = keep;
  }
  function save() { syncPublic(); AKP.save(); }
  const billUrl = b => { const base = new URL('../dormbill/p.html', location.href).href.split('?')[0]; return AKP.demo ? base + '?demo=1&b=' + b.token : base + '?id=' + encodeURIComponent(AKP.info.pub || '') + '&b=' + b.token; };
  const fixUrl = roomId => { const base = new URL('../dormfix/p.html', location.href).href.split('?')[0]; return (AKP.demo ? base + '?demo=1' : base + '?id=' + encodeURIComponent(AKP.info.pub || '')) + (roomId ? '&room=' + roomId : ''); };

  /* ---------- ตั้งค่าห้อง (ใช้ร่วมกันทุกโปรแกรม) ---------- */
  function roomsView() {
    return `<div class="sec-h" style="margin-top:0"><h2>ตึก & ห้อง</h2><div class="row" style="gap:6px"><button class="btn sm soft" data-dorm="addb">+ ตึก</button><button class="btn sm" data-dorm="addr">+ ห้อง</button></div></div>
      <p class="muted" style="margin-bottom:10px">${th('ตั้งห้องครั้งเดียว ใช้ได้ทุกโปรแกรมหอพักของ AKP (บิล · สัญญา · แจ้งซ่อม · รายรับรายจ่าย)')}</p>
      ${D().buildings.map(b => `<div class="card"><div class="row" style="justify-content:space-between"><span class="pill">${esc(b.name)} · ${roomsOf(b.id).length} ห้อง</span><button class="btn sm soft" data-dorm="editb" data-id="${b.id}">แก้ชื่อตึก</button></div>
        ${roomsOf(b.id).map(r => { const t = tenantOf(r.id); return `<div class="dr"><b>${esc(r.name)}</b><span class="m">${th(baht(r.rent) + '/เดือน · ' + (t ? t.name : 'ห้องว่าง'))}</span><button class="btn sm soft" data-dorm="editr" data-id="${r.id}">แก้</button></div>`; }).join('') || `<div class="empty">${th('ยังไม่มีห้อง')}</div>`}</div>`).join('')}`;
  }
  function roomSheet(r) {
    const isNew = !r, x = r ? Object.assign({}, r) : {name: '', b: D().buildings[0] && D().buildings[0].id, rent: '', common: '', w0: '', e0: ''};
    AKP.sheet(isNew ? 'เพิ่มห้อง' : 'แก้ห้อง ' + r.name, `
      <div class="grid2"><label class="f"><span>เลขห้อง</span><input class="in" id="rn" value="${esc(x.name)}" placeholder="เช่น A101"></label>
      <label class="f"><span>ตึก</span><select class="in" id="rb">${D().buildings.map(b => `<option value="${b.id}"${b.id === x.b ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label></div>
      <div class="grid2"><label class="f"><span>ค่าเช่า/เดือน</span><input class="in" type="number" id="rr" value="${esc(x.rent)}"></label>
      <label class="f"><span>ค่าส่วนกลาง (ว่าง = ใช้ค่ากลาง)</span><input class="in" type="number" id="rc" value="${esc(x.common)}"></label></div>
      <div class="grid2"><label class="f"><span>เลขมิเตอร์น้ำ เริ่มต้น</span><input class="in" type="number" id="rw" value="${esc(x.w0)}"></label>
      <label class="f"><span>เลขมิเตอร์ไฟ เริ่มต้น</span><input class="in" type="number" id="re" value="${esc(x.e0)}"></label></div>
      ${isNew ? `<label class="f"><span>เพิ่มหลายห้องทีเดียว (เลขห้อง คั่นด้วยเว้นวรรค · ไม่ต้องใส่ถ้าเพิ่มห้องเดียว)</span><input class="in" id="rmany" placeholder="A101 A102 A103"></label>` : ''}
      <button class="btn block" id="ok">${isNew ? 'เพิ่มห้อง' : 'บันทึก'}</button>${isNew ? '' : '<button class="btn rose block" id="del" style="margin-top:10px">ลบห้อง</button>'}`, sh => {
      sh.querySelector('#ok').onclick = () => {
        const v = id => sh.querySelector(id).value.trim();
        const base = {b: v('#rb'), rent: Number(v('#rr')) || 0, common: v('#rc') === '' ? '' : Number(v('#rc')) || 0, w0: Number(v('#rw')) || 0, e0: Number(v('#re')) || 0};
        const many = isNew ? v('#rmany').split(/\s+/).filter(Boolean) : [];
        if (!many.length && !v('#rn')) return AKP.toast('ใส่เลขห้องก่อน');
        if (isNew) (many.length ? many : [v('#rn')]).forEach(n => D().rooms.push(Object.assign({id: uid(), name: n}, base)));
        else Object.assign(r, base, {name: v('#rn')});
        save(); AKP.closeSheet(); AKP.rerender();
      };
      const del = sh.querySelector('#del');
      if (del) del.onclick = () => { if (tenantOf(r.id)) return AKP.toast('ห้องนี้มีผู้เช่าอยู่ ย้ายออกก่อน'); AKP.confirm('ลบห้อง ' + r.name, () => { D().rooms = D().rooms.filter(z => z !== r); save(); AKP.rerender(); }); };
    });
  }
  function bldgSheet(b) {
    AKP.sheet(b ? 'แก้ชื่อตึก' : 'เพิ่มตึก', `<label class="f"><span>ชื่อตึก</span><input class="in" id="bn" value="${esc(b ? b.name : '')}"></label><button class="btn block" id="ok">บันทึก</button>
      ${b && D().buildings.length > 1 ? '<button class="btn rose block" id="del" style="margin-top:10px">ลบตึก</button>' : ''}`, sh => {
      sh.querySelector('#ok').onclick = () => { const n = sh.querySelector('#bn').value.trim(); if (!n) return; if (b) b.name = n; else D().buildings.push({id: uid(), name: n}); save(); AKP.closeSheet(); AKP.rerender(); };
      const del = sh.querySelector('#del');
      if (del) del.onclick = () => { if (roomsOf(b.id).length) return AKP.toast('ย้าย/ลบห้องในตึกนี้ก่อน'); D().buildings = D().buildings.filter(z => z !== b); save(); AKP.closeSheet(); AKP.rerender(); };
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-dorm]'); if (!b) return;
    const k = b.dataset.dorm;
    if (k === 'addr') { if (!D().buildings.length) return AKP.toast('เพิ่มตึกก่อน'); roomSheet(null); }
    if (k === 'editr') roomSheet(room(b.dataset.id));
    if (k === 'addb') bldgSheet(null);
    if (k === 'editb') bldgSheet(bldg(b.dataset.id));
  });
  const css = document.createElement('style');
  css.textContent = `.dr{display:flex;gap:10px;align-items:center;padding:11px 0;border-bottom:1px dashed var(--line)}.dr:last-child{border:0}.dr b{min-width:64px;font-size:17px}.dr .m{flex:1;color:var(--mute);font-size:15px}
    .seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;background:var(--accent-soft);padding:5px;border-radius:999px;margin-bottom:14px}
    .seg button{padding:9px 4px;border-radius:999px;font-weight:700;font-size:14.5px;color:#2E3A63}.seg button.on{background:#fff;box-shadow:var(--shadow)}
    .st{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;font-weight:700;font-size:13.5px;white-space:nowrap}
    .st.ok{background:#E3EDE8;color:#2F5546}.st.wait{background:#F5E8D6;color:#7A4E1E}.st.bad{background:#F3E2E2;color:#7E3B3B}.st.info{background:#E7E8F3;color:#3D4470}
    .money{font-family:Inter,'IBM Plex Sans Thai';font-weight:700}.note{font-size:14px;color:var(--mute)}
    .tbl{width:100%;border-collapse:collapse;font-size:15px}.tbl th{text-align:left;font-size:13.5px;color:var(--mute);font-weight:700;padding:8px 6px;border-bottom:1.5px solid var(--line);white-space:nowrap}
    .tbl td{padding:9px 6px;border-bottom:1px dashed var(--line);vertical-align:middle}.tbl td.n{text-align:right;font-family:Inter,'IBM Plex Sans Thai';font-weight:600;white-space:nowrap}.scroll{overflow-x:auto}
    .mbar{display:flex;gap:8px;align-items:center;margin-bottom:12px}.mbar .in{flex:1}
    @media print{body *{visibility:hidden}#printarea,#printarea *{visibility:visible}#printarea{position:absolute;inset:0;padding:20px}}`;
  document.head.appendChild(css);
  function printHtml(html) {
    let a = document.getElementById('printarea');
    if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); }
    a.innerHTML = html; a.hidden = false; setTimeout(() => { window.print(); a.hidden = true; }, 60);
  }
  const lineShare = text => 'https://line.me/R/share?text=' + encodeURIComponent(text);

  /* โหมดตัวอย่าง: เก็บข้อมูลตัวอย่างลงเครื่องตั้งแต่เปิด หน้าที่ลูกค้าเห็น (เมนู/บิล/คิว) จะได้ใช้ข้อมูลชุดเดียวกัน */
  function persistDemo() { if (AKP.demo) { syncPublic(); AKP.save(); } }
  window.DORM = {persistDemo, blank, migrate, demo, room, bldg, tenantOf, roomsOf, reading, calc, makeBills, billTotal, billItems, syncPublic, save, billUrl, fixUrl,
    roomsView, roomSheet, printHtml, lineShare, ym, prevM, nextM, monthTh, pad, tok};
})();
