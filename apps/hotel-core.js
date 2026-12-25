/*! hotel-core.js — ส่วนกลางของ 4 โปรแกรมโรงแรม/บ้านพัก (ผังห้อง & จอง · แม่บ้าน & ซ่อม · ราคาตามฤดูกาล · ของใช้ & ผ้า)
 * ทั้งหมดใช้ข้อมูลชุดเดียวกัน (store 'hotel') — ตั้งห้องครั้งเดียว ใช้ได้ทุกโปรแกรม
 */
(function () {
  const {esc, th, baht, uid, today} = AKP;
  const D = () => AKP.data;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (key, n) => { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); };
  const nightsOf = (a, b) => Math.max(0, Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5));
  const HK = {clean: ['ok', 'สะอาด พร้อมขาย'], dirty: ['bad', 'ต้องทำความสะอาด'], inspect: ['wait', 'รอตรวจ']};
  const ACTIVE = ['pending', 'confirmed', 'in'];

  function blank() {
    return {v: 1, public: {name: '', promptpay: '', accName: '', phone: '', bookOn: true, cover: '', logo: '', intro: '', theme: 'sage', checkin: '14:00', checkout: '12:00', map: '', line: '', types: [], rates: {}, avail: {start: '', types: {}}, hk: {}, hkAt: '', rooms: []},
      types: [], rooms: [], bookings: [], hk: {}, issues: [], maids: [], hklog: [],
      rates: {weekendDays: [5, 6], seasons: [], holidays: [], packages: [], depositNights: 1},
      amen: [], kits: {}, used: [], linen: [], laundry: [], seen: []};
  }
  function migrate(d) {
    const b = blank(); d = d || b;
    d.public = Object.assign(b.public, d.public || {}); d.rates = Object.assign(b.rates, d.rates || {});
    Object.keys(b).forEach(k => { if (d[k] == null) d[k] = b[k]; });
    d.types.forEach(t => { if (!Array.isArray(t.imgs)) t.imgs = t.img ? [t.img] : []; delete t.img; });
    return d;
  }
  function demo() {
    const d = blank(), t = today();
    const pic = f => { try { return new URL('../hotel-demo/' + f, location.href).href; } catch (e) { return ''; } };
    Object.assign(d.public, {name: 'บ้านริมเขา รีสอร์ต', promptpay: '0812345678', accName: 'สมศรี ใจดี', phone: '081-234-5678', cover: pic('cover.jpg'), logo: pic('logo.jpg'), theme: 'sage',
      intro: 'บ้านพักกลางหุบเขา อากาศเย็นทั้งปี ตื่นมาเจอทะเลหมอก มีอาหารเช้าฝีมือแม่ครัวบ้านเรา', map: 'https://maps.google.com/?q=Khao+Yai', line: '@baanrimkhao'});
    d.types = [{id: 'std', name: 'ห้องมาตรฐาน', cap: 2, base: 990, weekend: 1290, desc: 'เตียงใหญ่ วิวสวน', imgs: [pic('std.jpg')]}, {id: 'dlx', name: 'ห้องดีลักซ์ วิวเขา', cap: 2, base: 1490, weekend: 1890, desc: 'ระเบียงส่วนตัว', imgs: [pic('dlx.jpg'), pic('std.jpg')]}, {id: 'fam', name: 'บ้านครอบครัว', cap: 4, base: 2490, weekend: 2990, desc: '2 ห้องนอน', imgs: [pic('fam.jpg')]}];
    ['101', '102', '103', '104'].forEach(n => d.rooms.push({id: 'r' + n, name: n, type: 'std'}));
    ['201', '202', '203'].forEach(n => d.rooms.push({id: 'r' + n, name: n, type: 'dlx'}));
    ['V1', 'V2'].forEach(n => d.rooms.push({id: 'r' + n, name: n, type: 'fam'}));
    const B = (room, type, guest, phone, f, n, status, extra) => d.bookings.push(Object.assign({id: uid(), code: 'BK' + Math.floor(1000 + Math.random() * 9000), room, type, guest, phone, from: addDays(t, f), to: addDays(t, f + n), adults: 2, status, deposit: 0, paid: 0, note: '', pkg: [], src: 'manual'}, extra || {}));
    B('r101', 'std', 'คุณมานพ', '0811112222', -2, 2, 'in'); B('r102', 'std', 'คุณวิภา', '0822223333', -1, 3, 'in'); B('r201', 'dlx', 'คุณเจน', '0833334444', 0, 2, 'confirmed');
    B('rV1', 'fam', 'ครอบครัวสุขใจ', '0844445555', 0, 1, 'confirmed', {adults: 4}); B('r103', 'std', 'คุณนนท์', '0855556666', 2, 2, 'confirmed'); B('r202', 'dlx', 'คุณอร', '0866667777', 3, 3, 'confirmed');
    B('', 'dlx', 'คุณภูมิ', '0877778888', 6, 2, 'pending', {src: 'web', note: 'ขอเตียงเสริม'}); B('r104', 'std', 'คุณกิ๊ก', '0888889999', -3, 3, 'out');
    d.bookings.forEach(b => { b.total = stayPrice(d, b.type, b.from, b.to); if (b.status !== 'pending') { b.deposit = nightPrice(d, b.type, b.from); b.paid = b.status === 'out' ? b.total : b.deposit; } });
    d.rooms.forEach(r => d.hk[r.id] = 'clean'); d.hk.r104 = 'dirty'; d.hk.r203 = 'inspect';
    d.issues = [{id: uid(), room: 'r203', text: 'แอร์มีน้ำหยด', status: 'new', created: new Date(Date.now() - 36e5).toISOString(), by: 'แม่บ้านจอย', cost: 0}];
    d.maids = [{id: 'm1', name: 'จอย', pin: AKPPIN('1234')}, {id: 'm2', name: 'แดง', pin: AKPPIN('1234')}];
    d.rates.seasons = [{id: uid(), name: 'ไฮซีซั่นปลายปี', from: t.slice(0, 4) + '-12-20', to: (Number(t.slice(0, 4)) + 1) + '-01-05', pct: 30}];
    d.rates.holidays = [{id: uid(), date: t.slice(0, 4) + '-12-31', name: 'คืนส่งท้ายปี', pct: 50}];
    d.rates.packages = [{id: 'bf', name: 'อาหารเช้า', price: 150, per: 'person-night'}, {id: 'bed', name: 'เตียงเสริม', price: 300, per: 'night'}, {id: 'late', name: 'เช็กเอาต์บ่าย 2', price: 300, per: 'stay'}];
    const A = (name, unit, stock, min, cost) => ({id: uid(), name, unit, stock, min, cost});
    d.amen = [A('สบู่ก้อน', 'ก้อน', 120, 40, 6), A('แชมพู', 'ขวด', 90, 40, 9), A('น้ำดื่ม', 'ขวด', 60, 48, 5), A('แปรงสีฟัน', 'ชุด', 35, 40, 8), A('กาแฟซอง', 'ซอง', 80, 30, 4)];
    const k = n => d.amen.find(a => a.name === n).id;
    d.kits.std = [{amen: k('สบู่ก้อน'), qty: 2}, {amen: k('แชมพู'), qty: 2}, {amen: k('น้ำดื่ม'), qty: 2}, {amen: k('แปรงสีฟัน'), qty: 2}];
    d.kits.dlx = d.kits.std.concat([{amen: k('กาแฟซอง'), qty: 2}]); d.kits.fam = d.kits.std.map(x => ({amen: x.amen, qty: x.qty * 2}));
    const L = (name, total, laundry) => ({id: uid(), name, total, laundry: laundry || 0, lost: 0});
    d.linen = [L('ผ้าปูที่นอน', 40, 8), L('ปลอกหมอน', 80, 16), L('ผ้าห่ม', 30, 2), L('ผ้าเช็ดตัว', 60, 12)];
    d.laundry = [{id: uid(), date: addDays(t, -1), items: {[d.linen[0].id]: 8, [d.linen[1].id]: 16, [d.linen[3].id]: 12, [d.linen[2].id]: 2}, status: 'sent'}];
    syncPublic(d);
    return d;
  }

  /* ---------- ราคา ---------- */
  function nightPrice(d, typeId, date) {
    const ty = d.types.find(x => x.id === typeId); if (!ty) return 0;
    const R = d.rates, dow = new Date(date + 'T12:00:00').getDay();
    let p = (R.weekendDays || []).includes(dow) && Number(ty.weekend) ? Number(ty.weekend) : Number(ty.base) || 0;
    (R.seasons || []).forEach(s => { if (date >= s.from && date <= s.to && (!s.types || !s.types.length || s.types.includes(typeId))) p = p * (1 + (Number(s.pct) || 0) / 100); });
    (R.holidays || []).forEach(h => { if (h.date === date) p = p * (1 + (Number(h.pct) || 0) / 100); });
    return Math.round(p / 10) * 10;
  }
  function stayPrice(d, typeId, from, to) { let s = 0; for (let k = from; k < to; k = addDays(k, 1)) s += nightPrice(d, typeId, k); return s; }
  function pkgPrice(d, pkgIds, b) {
    const n = nightsOf(b.from, b.to);
    return (pkgIds || []).reduce((a, id) => { const p = (d.rates.packages || []).find(x => x.id === id); if (!p) return a; return a + (p.per === 'person-night' ? p.price * n * (Number(b.adults) || 1) : p.per === 'night' ? p.price * n : p.price); }, 0);
  }

  /* ---------- ห้องว่าง ---------- */
  const overlaps = (b, from, to) => ACTIVE.includes(b.status) && b.from < to && b.to > from;
  function roomFree(d, roomId, from, to, except) { return !d.bookings.some(b => b.id !== except && b.room === roomId && overlaps(b, from, to)); }
  function freeRooms(d, typeId, from, to, except) { return d.rooms.filter(r => r.type === typeId && roomFree(d, r.id, from, to, except)); }
  function freeCount(d, typeId, date) {   // ห้องว่างของประเภทนี้ในคืนนั้น (นับการจองที่ยังไม่ระบุห้องด้วย)
    const rooms = d.rooms.filter(r => r.type === typeId).length, n = addDays(date, 1);
    return Math.max(0, rooms - d.bookings.filter(b => b.type === typeId && overlaps(b, date, n)).length);
  }

  /* ส่วนที่หน้าสาธารณะเห็น: ประเภทห้อง ราคา ห้องว่าง 180 วัน · สถานะห้องสำหรับแม่บ้าน (ไม่มีชื่อแขก) */
  function syncPublic(d) {
    d = d || D();
    const P = d.public, t = today();
    P.types = d.types.map(x => ({id: x.id, name: x.name, cap: x.cap, base: x.base, weekend: x.weekend, desc: x.desc || '', imgs: (x.imgs || []).slice(0, 3)}));
    P.rates = {weekendDays: d.rates.weekendDays, seasons: d.rates.seasons.map(s => ({from: s.from, to: s.to, pct: s.pct, types: s.types || []})), holidays: d.rates.holidays.map(h => ({date: h.date, pct: h.pct})), packages: d.rates.packages.map(p => ({id: p.id, name: p.name, price: p.price, per: p.per})), depositNights: d.rates.depositNights};
    P.avail = {start: t, types: {}};
    d.types.forEach(ty => { const a = []; for (let i = 0; i < 180; i++) a.push(freeCount(d, ty.id, addDays(t, i))); P.avail.types[ty.id] = a; });
    P.rooms = d.rooms.map(r => ({id: r.id, name: r.name}));
    P.hk = {}; d.rooms.forEach(r => { P.hk[r.id] = d.hk[r.id] || 'clean'; });
    P.hkAt = new Date().toISOString();
    P.maids = d.maids.map(m => ({id: m.id, name: m.name}));
    P.inspect = !!P.inspect;
    P.due = d.bookings.filter(b => b.status === 'in' && b.to === t && b.room).map(b => b.room);
  }
  function save() { syncPublic(); AKP.save(); }
  function persistDemo() { if (AKP.demo) save(); }

  /* ---------- เช็กเอาต์: ห้องเป็น "ต้องทำความสะอาด" + ตัดของใช้ตามชุดของประเภทห้อง ---------- */
  function checkout(b) {
    b.status = 'out'; b.outAt = new Date().toISOString();
    if (b.room) D().hk[b.room] = 'dirty';
    const kit = D().kits[b.type] || [];
    if (kit.length) {
      kit.forEach(k => { const a = D().amen.find(x => x.id === k.amen); if (a) a.stock = Math.max(0, (Number(a.stock) || 0) - (Number(k.qty) || 0)); });
      D().used.push({id: uid(), date: today(), booking: b.id, room: b.room, type: b.type});
      if (D().used.length > 2000) D().used = D().used.slice(-1500);
    }
    D().hklog.push({t: new Date().toISOString(), room: b.room, to: 'dirty', by: 'เช็กเอาต์'});
  }

  /* ---------- ดึงจากกล่องข้อความ (การจองจากเว็บ · แม่บ้านอัปเดตห้อง) — โปรแกรมไหนเปิดก่อนก็ดึงให้ ---------- */
  async function pull() {
    let box;
    if (AKP.demo) { try { box = JSON.parse(localStorage.getItem('akp_demo_hotel_inbox') || '[]'); } catch (e) { box = []; } }
    else { const j = await AKP.call('t_inbox').catch(() => ({})); box = j.ok ? j.inbox : null; }
    if (!box) return {n: 0, box: []};
    const seen = new Set(D().seen); let n = 0;
    box.slice().reverse().forEach(x => {
      if (seen.has(x.id) || !x.data) return; const v = x.data;
      if (v.kind === 'book') {
        D().bookings.push({id: x.id, code: 'BK' + String(x.id).slice(-4).toUpperCase(), room: '', type: v.type, guest: String(v.name || '').slice(0, 60), phone: String(v.phone || '').slice(0, 20), from: v.from, to: v.to,
          adults: Number(v.adults) || 1, pkg: Array.isArray(v.pkg) ? v.pkg.slice(0, 10) : [], note: String(v.note || '').slice(0, 300), status: 'pending', deposit: 0, paid: 0, slip: v.slip ? x.id : '', src: 'web',
          total: stayPrice(D(), v.type, v.from, v.to)});
        n++;
      }
      if (v.kind === 'hk') {
        if (v.room && HK[v.to]) { D().hk[v.room] = v.to; D().hklog.push({t: new Date(x.time).toISOString(), room: v.room, to: v.to, by: v.maidName || 'แม่บ้าน'}); }
        if (v.issue) D().issues.push({id: x.id, room: v.room, text: String(v.issue).slice(0, 300), photo: v.photo ? x.id : '', status: 'new', created: new Date(x.time).toISOString(), by: v.maidName || 'แม่บ้าน', cost: 0});
        n++;
      }
      D().seen.push(x.id);
    });
    if (D().seen.length > 3000) D().seen = D().seen.slice(-2000);
    if (D().hklog.length > 1500) D().hklog = D().hklog.slice(-1000);
    if (n) save();
    return {n, box};
  }

  /* ---------- ตั้งประเภทห้อง & ห้อง & ข้อมูลที่พัก (ใช้ร่วมกัน) ---------- */
  function setupView() {
    const P = D().public;
    return `<div class="card"><div class="sec-h" style="margin-top:0"><h2>ข้อมูลที่พัก</h2></div>
      <label class="f"><span>ชื่อที่พัก</span><input class="in" data-hp="name" value="${esc(P.name)}"></label>
      <div class="grid2"><label class="f"><span>พร้อมเพย์ (รับมัดจำ)</span><input class="in" data-hp="promptpay" value="${esc(P.promptpay)}"></label><label class="f"><span>ชื่อบัญชี</span><input class="in" data-hp="accName" value="${esc(P.accName)}"></label></div>
      <label class="f"><span>เบอร์โทร</span><input class="in" data-hp="phone" value="${esc(P.phone)}"></label></div>
      ${lookView()}
      <div class="sec-h"><h2>ประเภทห้อง & ห้อง</h2><div class="row" style="gap:6px"><button class="btn sm soft" data-hc="addt">+ ประเภท</button><button class="btn sm" data-hc="addr">+ ห้อง</button></div></div>
      <p class="muted" style="margin-bottom:10px">${th('ตั้งครั้งเดียว ใช้ได้ทุกโปรแกรมโรงแรมของ AKP · ราคาตั้งที่โปรแกรมราคาตามฤดูกาล หรือในประเภทห้อง')}</p>
      ${D().types.map(ty => { const rs = D().rooms.filter(r => r.type === ty.id); return `<div class="card"><div class="row" style="justify-content:space-between"><span class="pill">${esc(ty.name)} · ${rs.length} ห้อง</span><button class="btn sm soft" data-hc="editt" data-id="${ty.id}">แก้</button></div>
        <p class="note" style="margin:6px 0">${th('ธรรมดา ' + baht(ty.base) + ' · สุดสัปดาห์ ' + baht(ty.weekend || ty.base) + ' · พักได้ ' + ty.cap + ' ท่าน')}</p>
        <div class="row" style="gap:6px;flex-wrap:wrap">${rs.map(r => `<button class="btn sm soft" data-hc="editr" data-id="${r.id}">${esc(r.name)}</button>`).join('') || '<span class="note">ยังไม่มีห้อง</span>'}</div></div>`; }).join('') || `<div class="card empty">${th('เริ่มจากเพิ่มประเภทห้อง เช่น ห้องมาตรฐาน ห้องวิวทะเล บ้านเดี่ยว')}</div>`}`;
  }
  /* หน้าตาหน้าที่แขกเห็น: รูปปก โลโก้ คำแนะนำ โทนสี เวลาเช็กอิน แผนที่ */
  const THEMES = {sage: ['เขียวเสจ', '#4F7A6B'], sand: ['ทรายนวล', '#8A6D3F'], slate: ['ฟ้าหม่น', '#4F5F8F'], rose: ['ชมพูกลีบ', '#9A6268'], plum: ['ม่วงหม่น', '#6E5E8E']};
  function lookView() {
    const P = D().public, img = (k, w, h, r) => P[k] ? `<img src="${esc(P[k])}" alt="" style="width:${w};height:${h};object-fit:cover;border-radius:${r};display:block">` : `<div style="width:${w};height:${h};border-radius:${r};background:#EEE7DA;display:grid;place-items:center;color:var(--mute);font-weight:700">ยังไม่มีรูป</div>`;
    return `<div class="card"><div class="sec-h" style="margin-top:0"><h2>หน้าตาที่แขกเห็น</h2></div>
      <p class="muted" style="margin-bottom:10px">${th('ใส่รูปของที่พักเอง หน้าจองจะเป็นรูปและสีของที่พักคุณ ไม่ใช่ของ AKP')}</p>
      <span class="pill">รูปปก (แนวนอน)</span><div style="margin:8px 0">${img('cover', '100%', '170px', '16px')}</div>
      <div class="grid2" style="margin-bottom:14px"><button class="btn sm" data-hl="cover">${P.cover ? 'เปลี่ยนรูปปก' : 'ใส่รูปปก'}</button>${P.cover ? '<button class="btn sm soft" data-hl="xcover">เอารูปปกออก</button>' : ''}</div>
      <div class="row" style="gap:12px;align-items:center;margin-bottom:14px">${img('logo', '72px', '72px', '50%')}<button class="btn sm soft" data-hl="logo">${P.logo ? 'เปลี่ยนโลโก้' : 'ใส่โลโก้'}</button>${P.logo ? '<button class="btn sm soft" data-hl="xlogo">เอาออก</button>' : ''}</div>
      <label class="f"><span>แนะนำที่พักสั้นๆ</span><textarea class="in" data-hp="intro" maxlength="220" rows="3" placeholder="เช่น บ้านพักริมทะเล เดินถึงหาดใน 2 นาที">${esc(P.intro)}</textarea></label>
      <span class="pill">โทนสีหน้าจอง</span><div class="row" style="gap:8px;flex-wrap:wrap;margin:8px 0 14px">${Object.entries(THEMES).map(([k, v]) => `<button class="btn sm ${P.theme === k ? '' : 'soft'}" data-ht="${k}"><i style="width:14px;height:14px;border-radius:50%;background:${v[1]};display:inline-block"></i>${v[0]}</button>`).join('')}</div>
      <div class="grid2"><label class="f"><span>เวลาเช็กอิน</span><input class="in" type="time" data-hp="checkin" value="${esc(P.checkin)}"></label><label class="f"><span>เวลาเช็กเอาต์</span><input class="in" type="time" data-hp="checkout" value="${esc(P.checkout)}"></label></div>
      <div class="grid2"><label class="f"><span>ลิงก์ Google Maps</span><input class="in" data-hp="map" value="${esc(P.map)}" placeholder="https://maps.app.goo.gl/…"></label><label class="f"><span>LINE ที่พัก (@ไอดี)</span><input class="in" data-hp="line" value="${esc(P.line)}" placeholder="@yourhotel"></label></div>
      <a class="btn soft block" href="${esc(pubFile('htdesk'))}" target="_blank" rel="noopener">ดูหน้าจองที่แขกเห็น</a></div>`;
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-hl],[data-ht]'); if (!b || b.closest('#akp-sheet')) return;
    const P = D().public;
    if (b.dataset.ht) { P.theme = b.dataset.ht; save(); AKP.rerender(); return; }
    const k = b.dataset.hl;
    if (k === 'xcover' || k === 'xlogo') { P[k.slice(1)] = ''; save(); AKP.rerender(); return; }
    const u = await AKP.pickImage(k === 'cover' ? 1200 : 320, k === 'cover' ? .64 : .8); if (!u) return;
    P[k] = u; save(); AKP.rerender(); AKP.toast('ใส่รูปแล้ว');
  });
  function typeSheet(ty) {
    const isNew = !ty, x = ty ? Object.assign({}, ty, {imgs: (ty.imgs || []).slice()}) : {name: '', cap: 2, base: '', weekend: '', desc: '', imgs: []};
    const pics = () => `<span class="pill">รูปห้อง ${x.imgs.length}/3</span><div class="row" style="gap:8px;margin:8px 0 14px;flex-wrap:wrap">${x.imgs.map((u, i) => `<div style="position:relative"><img src="${esc(u)}" alt="" style="width:96px;height:72px;object-fit:cover;border-radius:12px;display:block"><button class="btn sm rose" data-rm="${i}" style="position:absolute;top:-8px;right:-8px;min-height:0;padding:2px 9px">×</button></div>`).join('')}${x.imgs.length < 3 ? '<button class="btn sm soft" id="pic" style="width:96px;height:72px;border-radius:12px">+ รูป</button>' : ''}</div>`;
    AKP.sheet(isNew ? 'ประเภทห้องใหม่' : 'แก้ ' + ty.name, `<div id="pics">${pics()}</div>
      <label class="f"><span>ชื่อประเภท</span><input class="in" id="tn" value="${esc(x.name)}"></label>
      <div class="grid2"><label class="f"><span>ราคาวันธรรมดา/คืน</span><input class="in" type="number" id="tb" value="${esc(x.base)}"></label><label class="f"><span>ราคาสุดสัปดาห์/คืน</span><input class="in" type="number" id="tw" value="${esc(x.weekend)}"></label></div>
      <div class="grid2"><label class="f"><span>พักได้ (ท่าน)</span><input class="in" type="number" id="tc" value="${esc(x.cap)}"></label></div>
      <label class="f"><span>คำอธิบายสั้นๆ</span><input class="in" id="td" value="${esc(x.desc)}"></label>
      <button class="btn block" id="ok">บันทึก</button>${isNew ? '' : '<button class="btn rose block" id="del" style="margin-top:10px">ลบประเภทนี้</button>'}`, sh => {
      sh.querySelector('#pics').onclick = async ev => {
        const rm = ev.target.closest('[data-rm]'); if (rm) { x.imgs.splice(Number(rm.dataset.rm), 1); sh.querySelector('#pics').innerHTML = pics(); return; }
        if (ev.target.closest('#pic')) { const u = await AKP.pickImage(820, .62); if (u) { x.imgs.push(u); sh.querySelector('#pics').innerHTML = pics(); } }
      };
      sh.querySelector('#ok').onclick = () => {
        Object.assign(x, {name: sh.querySelector('#tn').value.trim(), base: Number(sh.querySelector('#tb').value) || 0, weekend: Number(sh.querySelector('#tw').value) || 0, cap: Number(sh.querySelector('#tc').value) || 2, desc: sh.querySelector('#td').value.trim()});
        if (!x.name) return AKP.toast('ใส่ชื่อประเภทก่อน');
        if (isNew) { x.id = uid(); D().types.push(x); } else Object.assign(ty, x);
        save(); AKP.closeSheet(); AKP.rerender();
      };
      const del = sh.querySelector('#del'); if (del) del.onclick = () => { if (D().rooms.some(r => r.type === ty.id)) return AKP.toast('ย้าย/ลบห้องของประเภทนี้ก่อน'); D().types = D().types.filter(z => z !== ty); save(); AKP.closeSheet(); AKP.rerender(); };
    });
  }
  function roomSheet(r) {
    const isNew = !r, x = r ? Object.assign({}, r) : {name: '', type: (D().types[0] || {}).id};
    AKP.sheet(isNew ? 'เพิ่มห้อง' : 'แก้ห้อง ' + r.name, `<label class="f"><span>เลขห้อง / ชื่อห้อง</span><input class="in" id="rn" value="${esc(x.name)}"></label>
      <label class="f"><span>ประเภท</span><select class="in" id="rt">${D().types.map(ty => `<option value="${ty.id}"${ty.id === x.type ? ' selected' : ''}>${esc(ty.name)}</option>`).join('')}</select></label>
      ${isNew ? `<label class="f"><span>เพิ่มหลายห้องทีเดียว (คั่นด้วยเว้นวรรค)</span><input class="in" id="many" placeholder="101 102 103"></label>` : ''}
      <button class="btn block" id="ok">บันทึก</button>${isNew ? '' : '<button class="btn rose block" id="del" style="margin-top:10px">ลบห้อง</button>'}`, sh => {
      sh.querySelector('#ok').onclick = () => {
        const name = sh.querySelector('#rn').value.trim(), type = sh.querySelector('#rt').value, many = isNew ? sh.querySelector('#many').value.split(/\s+/).filter(Boolean) : [];
        if (!many.length && !name) return AKP.toast('ใส่ชื่อห้องก่อน');
        if (isNew) (many.length ? many : [name]).forEach(n => { const id = uid(); D().rooms.push({id, name: n, type}); D().hk[id] = 'clean'; });
        else Object.assign(r, {name, type});
        save(); AKP.closeSheet(); AKP.rerender();
      };
      const del = sh.querySelector('#del'); if (del) del.onclick = () => { if (D().bookings.some(b => b.room === r.id && ACTIVE.includes(b.status))) return AKP.toast('ห้องนี้มีการจองอยู่'); D().rooms = D().rooms.filter(z => z !== r); save(); AKP.closeSheet(); AKP.rerender(); };
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-hc]'); if (!b || b.closest('#akp-sheet')) return;
    const k = b.dataset.hc;
    if (k === 'addt') typeSheet(null);
    if (k === 'editt') typeSheet(D().types.find(x => x.id === b.dataset.id));
    if (k === 'addr') { if (!D().types.length) return AKP.toast('เพิ่มประเภทห้องก่อน'); roomSheet(null); }
    if (k === 'editr') roomSheet(D().rooms.find(x => x.id === b.dataset.id));
  });
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.hp && !t.closest('#akp-sheet')) { D().public[t.dataset.hp] = t.value.trim(); save(); } });

  const css = document.createElement('style');
  css.textContent = `.money{font-family:Inter,'IBM Plex Sans Thai';font-weight:700}.note{font-size:14px;color:var(--mute)}
    .st{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;font-weight:700;font-size:13.5px;white-space:nowrap}
    .st.ok{background:#E3EDE8;color:#2F5546}.st.wait{background:#F5E8D6;color:#7A4E1E}.st.bad{background:#F3E2E2;color:#7E3B3B}.st.info{background:#E7E8F3;color:#3D4470}
    .tbl{width:100%;border-collapse:collapse;font-size:15px}.tbl th{text-align:left;font-size:13.5px;color:var(--mute);font-weight:700;padding:8px 6px;border-bottom:1.5px solid var(--line);white-space:nowrap}
    .tbl td{padding:9px 6px;border-bottom:1px dashed var(--line)}.tbl td.n{text-align:right;font-family:Inter,'IBM Plex Sans Thai';font-weight:600;white-space:nowrap}.scroll{overflow-x:auto}
    .li{display:flex;gap:10px;align-items:center;padding:12px 0;border-bottom:1px dashed var(--line)}.li:last-child{border:0}.li .b{flex:1}.li .b b{font-size:16.5px}.li .m{font-size:14.5px;color:var(--mute)}
    @media print{body *{visibility:hidden}#printarea,#printarea *{visibility:visible}#printarea{position:absolute;inset:0;padding:20px}}`;
  document.head.appendChild(css);
  function printHtml(html) { let a = document.getElementById('printarea'); if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); } a.innerHTML = html; a.hidden = false; setTimeout(() => { window.print(); a.hidden = true; }, 60); }
  const pubFile = (app, extra) => { const base = new URL('../' + app + '/p.html', location.href).href.split('?')[0]; return (AKP.demo ? base + '?demo=1' : base + '?id=' + encodeURIComponent(AKP.info.pub || '')) + (extra || ''); };
  const qr = (text, px) => { if (!window.qrcode) return ''; const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({cellSize: 4, margin: 2, scalable: true}).replace('<svg ', `<svg style="width:${px || 140}px;height:${px || 140}px" `); };
  const room = id => D().rooms.find(r => r.id === id) || {name: '—', id};
  const type = id => D().types.find(t => t.id === id) || {name: '—', id};

  window.HOTEL = {blank, migrate, demo, nightPrice, stayPrice, pkgPrice, roomFree, freeRooms, freeCount, syncPublic, save, persistDemo, checkout, pull, setupView, typeSheet, roomSheet, printHtml, pubFile, qr, room, type, addDays, nightsOf, ymd, HK, ACTIVE};
})();
