/*! resto-core.js — ส่วนกลางของ 5 โปรแกรมร้านอาหาร (สั่งอาหาร QR · ต้นทุนเมนู · คิว · สะสมแต้ม · จัดกะ)
 * ทั้งหมดใช้ข้อมูลชุดเดียวกัน (store 'resto') — ตั้งเมนูครั้งเดียว ใช้ได้ทุกโปรแกรม
 */
(function () {
  const {esc, th, baht, uid, today} = AKP;
  const D = () => AKP.data;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  function blank() {
    return {v: 1, public: {name: '', promptpay: '', accName: '', phone: '', orderOn: true, queueOn: true, cats: [], menu: [], tables: [], queue: {date: '', called: [], done: [], cancel: []}, rewards: [], rate: 25},
      cats: ['อาหารจานเดียว', 'กับข้าว', 'เครื่องดื่ม', 'ของหวาน'], menu: [], tables: [], orders: [], bills: [],
      ings: [], recipes: {}, used: {}, members: [], rewards: [], rate: 25,
      team: [], shiftDefs: [{id: 'M', name: 'เช้า', start: '08:00', end: '16:00'}, {id: 'A', name: 'บ่าย', start: '14:00', end: '22:00'}, {id: 'F', name: 'เต็มวัน', start: '09:00', end: '21:00'}],
      shifts: {}, tips: [], queue: [], seen: []};
  }
  function tkey() { const c = 'abcdefghjkmnpqrstuvwxyz23456789', r = new Uint8Array(8); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(r) : r.forEach((_, i) => r[i] = Math.random() * 256); let s = ''; r.forEach(x => s += c[x % c.length]); return s; }
  const qrLink = t => '&t=' + encodeURIComponent(t.id) + (t.k ? '&k=' + t.k : '');
  function migrate(d) {
    const b = blank(); d = d || b;
    d.public = Object.assign(b.public, d.public || {});
    Object.keys(b).forEach(k => { if (d[k] == null) d[k] = b[k]; });
    d.public.queue = Object.assign(b.public.queue, d.public.queue || {});
    (d.tables || []).forEach(t => { if (!t.k) t.k = tkey(); });   // รหัสลับต่อโต๊ะ (อยู่ใน QR) — กันสั่งจากนอกร้านด้วยการเดาเลขโต๊ะ
    return d;
  }
  function demo() {
    const d = blank(), now = new Date();
    Object.assign(d.public, {name: 'ครัวคุณแม่ คาเฟ่', promptpay: '0812345678', accName: 'สมศรี ใจดี', phone: '081-234-5678'});
    const M = (name, price, cat, desc) => ({id: uid(), name, price, cat, desc: desc || '', on: true});
    d.menu = [M('ข้าวกะเพราหมูสับ ไข่ดาว', 65, 'อาหารจานเดียว', 'เผ็ดได้ตามชอบ'), M('ข้าวผัดปู', 90, 'อาหารจานเดียว'), M('ผัดไทยกุ้งสด', 85, 'อาหารจานเดียว'), M('ข้าวมันไก่', 55, 'อาหารจานเดียว'),
      M('ต้มยำกุ้งน้ำข้น', 150, 'กับข้าว'), M('ไข่เจียวหมูสับ', 60, 'กับข้าว'), M('ผัดผักบุ้งไฟแดง', 60, 'กับข้าว'),
      M('ชาไทยเย็น', 45, 'เครื่องดื่ม'), M('อเมริกาโน่เย็น', 55, 'เครื่องดื่ม'), M('น้ำมะพร้าวปั่น', 50, 'เครื่องดื่ม'),
      M('บัวลอยไข่หวาน', 45, 'ของหวาน'), M('ข้าวเหนียวมะม่วง', 80, 'ของหวาน', 'ตามฤดูกาล')];
    d.menu[11].on = false;
    for (let i = 1; i <= 8; i++) d.tables.push({id: 't' + i, name: 'โต๊ะ ' + i});
    const I = (name, unit, cost, stock, min) => ({id: uid(), name, unit, cost, stock, min});
    d.ings = [I('ข้าวสาร', 'กก.', 32, 25, 10), I('หมูสับ', 'กก.', 140, 4, 3), I('ไข่ไก่', 'ฟอง', 4.2, 90, 60), I('ใบกะเพรา', 'กำ', 10, 6, 5), I('เนื้อปู', 'กก.', 520, 1.2, 1),
      I('กุ้งสด', 'กก.', 300, 2.5, 2), I('เส้นจันท์', 'กก.', 60, 3, 1), I('ไก่', 'กก.', 85, 6, 3), I('ใบชาไทย', 'กก.', 260, 0.8, 0.5), I('นมข้นจืด', 'กระป๋อง', 22, 10, 6), I('น้ำมันพืช', 'ลิตร', 55, 6, 3)];
    const g = n => d.ings.find(x => x.name === n).id;
    d.recipes[d.menu[0].id] = [{ing: g('ข้าวสาร'), qty: .12}, {ing: g('หมูสับ'), qty: .1}, {ing: g('ไข่ไก่'), qty: 1}, {ing: g('ใบกะเพรา'), qty: .3}, {ing: g('น้ำมันพืช'), qty: .03}];
    d.recipes[d.menu[1].id] = [{ing: g('ข้าวสาร'), qty: .15}, {ing: g('เนื้อปู'), qty: .06}, {ing: g('ไข่ไก่'), qty: 1}, {ing: g('น้ำมันพืช'), qty: .03}];
    d.recipes[d.menu[2].id] = [{ing: g('เส้นจันท์'), qty: .12}, {ing: g('กุ้งสด'), qty: .08}, {ing: g('ไข่ไก่'), qty: 1}, {ing: g('น้ำมันพืช'), qty: .03}];
    d.recipes[d.menu[3].id] = [{ing: g('ข้าวสาร'), qty: .12}, {ing: g('ไก่'), qty: .12}];
    d.recipes[d.menu[7].id] = [{ing: g('ใบชาไทย'), qty: .015}, {ing: g('นมข้นจืด'), qty: .15}];
    const t = new Date(now); t.setMinutes(t.getMinutes() - 25);
    const o = (table, items, mins, status) => { const tt = new Date(now - mins * 6e4); d.orders.push({id: uid(), table, items: items.map(([i, q, n]) => ({m: d.menu[i].id, name: d.menu[i].name, price: d.menu[i].price, qty: q, note: n || ''})), time: tt.toISOString(), status, src: 'qr'}); };
    o('t2', [[0, 2, 'เผ็ดน้อย'], [7, 2]], 22, 'served'); o('t5', [[4, 1], [6, 1], [3, 3]], 9, 'cooking'); o('t2', [[10, 2]], 3, 'new'); o('t7', [[2, 1], [8, 1]], 1, 'new');
    for (let k = 1; k <= 6; k++) { const dd = new Date(now); dd.setDate(dd.getDate() - k); d.bills.push({id: uid(), table: 't' + (k % 8 + 1), items: [{m: d.menu[k % 10].id, name: d.menu[k % 10].name, price: d.menu[k % 10].price, qty: 2 + k % 3}], total: d.menu[k % 10].price * (2 + k % 3), paid: true, time: dd.toISOString(), pay: 'qr'}); }
    d.rewards = [{id: uid(), name: 'ชาไทยเย็น ฟรี 1 แก้ว', pts: 10}, {id: uid(), name: 'ส่วนลด 50 บาท', pts: 20}, {id: uid(), name: 'ข้าวเหนียวมะม่วง ฟรี', pts: 30}];
    d.members = [{id: uid(), phone: '0812223333', name: 'คุณเมย์', points: 18, visits: 7, last: ymd(now), log: []}, {id: uid(), phone: '0899998888', name: 'คุณต้น', points: 4, visits: 2, last: ymd(now), log: []}];
    d.team = [{id: 'e1', name: 'ใจ', role: 'ครัว'}, {id: 'e2', name: 'ภา', role: 'บาริสต้า'}, {id: 'e3', name: 'ต้น', role: 'เสิร์ฟ'}, {id: 'e4', name: 'มล', role: 'แคชเชียร์'}];
    const ws = weekStart(today());
    d.shifts[ws] = {};
    for (let k = 0; k < 7; k++) { const day = addDays(ws, k); d.shifts[ws][day] = {e1: k === 1 ? '' : 'F', e2: k % 2 ? 'M' : 'A', e3: k === 3 ? '' : 'A', e4: k === 0 ? '' : 'M'}; }
    const yd = addDays(today(), -1); d.tips.push({id: uid(), date: yd, amount: 640, mode: 'hours', split: {e1: 240, e2: 133, e3: 133, e4: 134}});
    const qd = today(); d.queue = [{id: 'q1', no: 1, name: 'คุณแพร', size: 2, time: new Date(now - 30 * 6e4).toISOString()}, {id: 'q2', no: 2, name: 'คุณนัท', size: 4, time: new Date(now - 18 * 6e4).toISOString()}, {id: 'q3', no: 3, name: 'คุณบี', size: 3, time: new Date(now - 6 * 6e4).toISOString()}];
    d.public.queue = {date: qd, called: ['q1'], done: ['q1'], cancel: []};
    d.rate = 25;
    syncPublic(d);
    return d;
  }
  function weekStart(key) { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d); }
  function addDays(key, n) { const d = new Date(key + 'T12:00:00'); d.setDate(d.getDate() + n); return ymd(d); }

  /* ส่วนที่หน้าสาธารณะเห็น: เมนู (ไม่มีต้นทุน) · โต๊ะ · สถานะคิว · ของรางวัล */
  function syncPublic(d) {
    d = d || D();
    const P = d.public;
    P.cats = d.cats.slice();
    P.menu = d.menu.map(m => ({id: m.id, name: m.name, price: Number(m.price) || 0, cat: m.cat, desc: m.desc || '', img: m.img || '', on: m.on !== false}));
    P.tables = d.tables.map(t => ({id: t.id, name: t.name, k: t.k || ''}));   // k ไม่ถูกส่งออกหน้าลูกค้า (บอทตัดออก) ใช้ตรวจตอนสั่ง
    P.rewards = d.rewards.map(r => ({name: r.name, pts: r.pts}));
    P.rate = Number(d.rate) || 25;
  }
  function save() { syncPublic(); AKP.save(); }
  const menuOf = id => D().menu.find(m => m.id === id);
  const tableOf = id => D().tables.find(t => t.id === id) || {name: id};
  const pubFile = (app, extra) => { const base = new URL('../' + app + '/p.html', location.href).href.split('?')[0]; return (AKP.demo ? base + '?demo=1' : base + '?id=' + encodeURIComponent(AKP.info.pub || '')) + (extra || ''); };
  const qr = (text, px) => { if (!window.qrcode) return ''; const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({cellSize: 4, margin: 2, scalable: true}).replace('<svg ', `<svg style="width:${px || 140}px;height:${px || 140}px" `); };

  /* ---------- เมนู (ใช้ร่วมกัน) ---------- */
  function menuView() {
    const cats = D().cats;
    return `<div class="sec-h" style="margin-top:0"><h2>เมนู ${D().menu.length} รายการ</h2><div class="row" style="gap:6px"><button class="btn sm soft" data-rc="cats">หมวด</button><button class="btn sm" data-rc="addm">+ เมนู</button></div></div>
      <p class="muted" style="margin-bottom:10px">${th('ตั้งเมนูครั้งเดียว ใช้ได้ทั้งหน้าสั่งอาหาร QR และคิดต้นทุน · แตะ "หมด" เมื่อของหมด ลูกค้าจะสั่งไม่ได้ทันที')}</p>
      ${cats.map(c => { const ms = D().menu.filter(m => m.cat === c); return ms.length ? `<div class="card"><span class="pill">${esc(c)}</span>${ms.map(m => `<div class="mrow${m.on === false ? ' off' : ''}">
        ${m.img ? `<img src="${esc(m.img)}" alt="">` : ''}<div class="b"><b>${th(m.name)}</b><span class="money">${baht(m.price)}</span></div>
        <button class="btn sm ${m.on === false ? 'rose' : 'soft'}" data-rc="toggle" data-id="${m.id}">${m.on === false ? 'หมด' : 'มีขาย'}</button><button class="btn sm soft" data-rc="editm" data-id="${m.id}">แก้</button></div>`).join('')}</div>` : ''; }).join('')}
      ${D().menu.filter(m => !cats.includes(m.cat)).length ? `<div class="card"><span class="pill rose">ไม่มีหมวด</span>${D().menu.filter(m => !cats.includes(m.cat)).map(m => `<div class="mrow"><div class="b"><b>${esc(m.name)}</b></div><button class="btn sm soft" data-rc="editm" data-id="${m.id}">แก้</button></div>`).join('')}</div>` : ''}`;
  }
  function menuSheet(m) {
    const isNew = !m, x = m ? Object.assign({}, m) : {name: '', price: '', cat: D().cats[0] || '', desc: '', img: '', on: true};
    AKP.sheet(isNew ? 'เพิ่มเมนู' : 'แก้เมนู', `
      <div class="row" style="margin-bottom:12px">${x.img ? `<img id="mi" src="${esc(x.img)}" style="width:72px;height:72px;border-radius:14px;object-fit:cover">` : ''}<button class="btn sm soft" id="pic">${x.img ? 'เปลี่ยนรูป' : 'ใส่รูปเมนู (ไม่ใส่ก็ได้)'}</button></div>
      <label class="f"><span>ชื่อเมนู</span><input class="in" id="mn" value="${esc(x.name)}"></label>
      <div class="grid2"><label class="f"><span>ราคา (บาท)</span><input class="in" type="number" id="mp" value="${esc(x.price)}"></label>
      <label class="f"><span>หมวด</span><select class="in" id="mc">${D().cats.map(c => `<option${c === x.cat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></label></div>
      <label class="f"><span>คำอธิบายสั้นๆ</span><input class="in" id="md" value="${esc(x.desc)}"></label>
      <button class="btn block" id="ok">บันทึก</button>${isNew ? '' : '<button class="btn rose block" id="del" style="margin-top:10px">ลบเมนู</button>'}`, sh => {
      sh.querySelector('#pic').onclick = async () => { const u = await AKP.pickImage(360, .6); if (u) { x.img = u; sh.querySelector('#pic').textContent = 'ใส่รูปแล้ว ✓'; } };
      sh.querySelector('#ok').onclick = () => {
        Object.assign(x, {name: sh.querySelector('#mn').value.trim(), price: Number(sh.querySelector('#mp').value) || 0, cat: sh.querySelector('#mc').value, desc: sh.querySelector('#md').value.trim()});
        if (!x.name) return AKP.toast('ใส่ชื่อเมนูก่อน');
        if (isNew) { x.id = uid(); D().menu.push(x); } else Object.assign(m, x);
        save(); AKP.closeSheet(); AKP.rerender();
      };
      const del = sh.querySelector('#del'); if (del) del.onclick = () => AKP.confirm('ลบเมนู ' + m.name, () => { D().menu = D().menu.filter(z => z !== m); delete D().recipes[m.id]; save(); AKP.rerender(); });
    });
  }
  function catsSheet() {
    AKP.sheet('หมวดเมนู', `<p class="muted" style="margin-bottom:10px">${th('บรรทัดละหมวด เรียงตามที่อยากให้ลูกค้าเห็น')}</p><textarea class="in" id="cs" style="min-height:180px">${esc(D().cats.join('\n'))}</textarea><button class="btn block" id="ok" style="margin-top:12px">บันทึก</button>`, sh => {
      sh.querySelector('#ok').onclick = () => { const c = sh.querySelector('#cs').value.split('\n').map(s => s.trim()).filter(Boolean); if (!c.length) return; D().cats = [...new Set(c)]; save(); AKP.closeSheet(); AKP.rerender(); };
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rc]'); if (!b || b.closest('#akp-sheet')) return;
    const k = b.dataset.rc;
    if (k === 'addm') menuSheet(null);
    if (k === 'editm') menuSheet(menuOf(b.dataset.id));
    if (k === 'cats') catsSheet();
    if (k === 'toggle') { const m = menuOf(b.dataset.id); m.on = m.on === false; save(); AKP.rerender(); }
  });

  /* ---------- ข้อมูลร้าน (ใช้ร่วมกัน) ---------- */
  function shopView() {
    const P = D().public;
    return `<div class="card"><div class="sec-h" style="margin-top:0"><h2>ข้อมูลร้าน</h2></div>
      <label class="f"><span>ชื่อร้าน</span><input class="in" data-rp="name" value="${esc(P.name)}"></label>
      <div class="grid2"><label class="f"><span>พร้อมเพย์</span><input class="in" data-rp="promptpay" value="${esc(P.promptpay)}"></label><label class="f"><span>ชื่อบัญชี</span><input class="in" data-rp="accName" value="${esc(P.accName)}"></label></div>
      <label class="f"><span>เบอร์โทรร้าน</span><input class="in" data-rp="phone" value="${esc(P.phone)}"></label>
      <p class="note">${th('ข้อมูลร้านใช้ร่วมกัน ทุกโปรแกรมร้านอาหารของ AKP')}</p></div>`;
  }
  document.addEventListener('input', e => { const t = e.target; if (t.dataset.rp && !t.closest('#akp-sheet')) { D().public[t.dataset.rp] = t.value.trim(); save(); } });

  const css = document.createElement('style');
  css.textContent = `.mrow{display:flex;gap:10px;align-items:center;padding:10px 0;border-bottom:1px dashed var(--line)}.mrow:last-child{border:0}
    .mrow img{width:46px;height:46px;border-radius:12px;object-fit:cover}.mrow .b{flex:1}.mrow .b b{display:block;font-size:16.5px;line-height:1.4}.mrow.off{opacity:.55}
    .money{font-family:Inter,'IBM Plex Sans Thai';font-weight:700}.note{font-size:14px;color:var(--mute)}
    .st{display:inline-flex;align-items:center;padding:4px 11px;border-radius:999px;font-weight:700;font-size:13.5px;white-space:nowrap}
    .st.ok{background:#E3EDE8;color:#2F5546}.st.wait{background:#F5E8D6;color:#7A4E1E}.st.bad{background:#F3E2E2;color:#7E3B3B}.st.info{background:#E7E8F3;color:#3D4470}
    .tbl{width:100%;border-collapse:collapse;font-size:15px}.tbl th{text-align:left;font-size:13.5px;color:var(--mute);font-weight:700;padding:8px 6px;border-bottom:1.5px solid var(--line);white-space:nowrap}
    .tbl td{padding:9px 6px;border-bottom:1px dashed var(--line)}.tbl td.n{text-align:right;font-family:Inter,'IBM Plex Sans Thai';font-weight:600;white-space:nowrap}.scroll{overflow-x:auto}
    .stk{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.stk div{background:#fff;border:1.5px dashed var(--line);border-radius:14px;padding:10px;text-align:center;font-weight:700}
    @media print{body *{visibility:hidden}#printarea,#printarea *{visibility:visible}#printarea{position:absolute;inset:0;padding:20px}.stk div{break-inside:avoid}}`;
  document.head.appendChild(css);
  function printHtml(html) { let a = document.getElementById('printarea'); if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); } a.innerHTML = html; a.hidden = false; setTimeout(() => { window.print(); a.hidden = true; }, 60); }
  async function inbox() {
    if (AKP.demo) { try { return JSON.parse(localStorage.getItem('akp_demo_resto_inbox') || '[]'); } catch (e) { return []; } }
    const j = await AKP.call('t_inbox').catch(() => ({})); return j.ok ? j.inbox : null;
  }

  /* โหมดตัวอย่าง: เก็บข้อมูลตัวอย่างลงเครื่องตั้งแต่เปิด หน้าที่ลูกค้าเห็น (เมนู/บิล/คิว) จะได้ใช้ข้อมูลชุดเดียวกัน */
  function persistDemo() { if (AKP.demo) { syncPublic(); AKP.save(); } }
  window.RESTO = {tkey, qrLink, persistDemo, blank, migrate, demo, syncPublic, save, menuOf, tableOf, pubFile, qr, menuView, shopView, printHtml, inbox, weekStart, addDays, ymd, pad};
})();
