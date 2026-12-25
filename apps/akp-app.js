/*!
 * akp-app.js — ระบบกลางของทุกโปรแกรม AKP Tools
 *  - เช็กสิทธิ์: เปิดจาก "โปรแกรมของฉัน" (ลิงก์มี ?akp=…) → ได้ sess ใช้ต่อได้ 7 วันในเครื่องนั้น
 *  - เก็บข้อมูลออนไลน์ที่บอท AKP Pay (Google Sheet) · บันทึกอัตโนมัติ · กันเขียนทับกันระหว่างหลายเครื่อง
 *  - โหมดตัวอย่าง: ยังไม่ใส่ api ใน config.js หรือเปิดด้วย ?demo=1 → ใช้ข้อมูลตัวอย่างในเครื่อง
 * ใช้งาน: AKP.start({tool, name, color, icon, blank(), demo(), render()})
 */
(function () {
  const CFG = window.AKP_CFG || {};
  const Q = new URLSearchParams(location.search);
  const mem = {};
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return mem[k] ?? null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { mem[k] = v; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { delete mem[k]; } }
  };
  /* เก็บสำเนาในเครื่อง (IndexedDB — ใหญ่กว่า localStorage): ข้อมูลล่าสุด + งานที่ยังไม่ได้บันทึก → เปิดได้ตอนเน็ตหลุด และไม่หายถ้าปิดแอปก่อนบันทึก */
  const idb = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('akp_local', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
    const tx = (mode, fn) => open().then(db => new Promise((res, rej) => { const t = db.transaction('kv', mode), st = t.objectStore('kv'), r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
    return {get: k => tx('readonly', st => st.get(k)).catch(() => null), set: (k, v) => tx('readwrite', st => st.put(v, k)).catch(() => null), del: k => tx('readwrite', st => st.delete(k)).catch(() => null)};
  })();
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  /* ข้อความไทย: ขึ้นบรรทัดใหม่เฉพาะตรงช่องว่าง */
/* ก้อนข้อความยาว (ไม่มีช่องว่าง เช่นข้อความที่ลูกค้าพิมพ์เอง) ตัดเป็นวลี ตรงขอบเขตคำเท่านั้น — กันล้นจอมือถือ ไม่ตัดกลางคำ
     ตัดก่อนคำขึ้นต้นวลี (ที่ ใน ประจำ สรุป …) · คำที่ต้องติดคำถัดไป (ค่า การ ความ …) ไม่แยก */
  const nwSeg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', {granularity: 'word'}) : null;
  const NW_START = new Set(['ที่','ใน','และ','ของ','ให้','ได้','แม้','จาก','กับ','แล้ว','ประจำ','สำหรับ','เพื่อ','โดย','แบบ','ทุก','หรือ','จะ','ไม่','ก็','ว่า','ตาม','ถึง','ต่อ','เมื่อ','ซึ่ง','อย่าง','กด','สรุป','แยก','พร้อม','ส่ง','เช่น','ทั้ง','แต่','เพราะ','ถ้า']);
  const NW_GLUE = new Set(['ค่า','การ','ความ','ผู้','นัก','ใบ','เครื่อง','ห้อง','ร้าน','คณะ','ราย','ตัว','หน้า','ฝ่าย']);
  const nwOne = w => { if (w.length <= 16 || !nwSeg || w.indexOf('<') >= 0 || w.indexOf('&') >= 0) return '<span class="nw">' + w + '</span>';
    const seg = [...nwSeg.segment(w)].map(s => s.segment), parts = []; let cur = [];
    seg.forEach((s, i) => { if (i && NW_START.has(s) && cur.join('').length >= 2 && !NW_GLUE.has(cur[cur.length - 1])) { parts.push(cur); cur = []; } cur.push(s); }); parts.push(cur);
    const g = [];
    parts.forEach(p => { const t = p.join(''); if (t.length <= 22) return g.push(t); let c = '', last = ''; p.forEach(s => { if (c && c.length + s.length > 14 && !NW_GLUE.has(last)) { g.push(c); c = ''; } c += s; last = s; }); if (c) g.push(c); });
    for (let i = g.length - 1; i > 0; i--) if (g[i].length <= 3) { g[i - 1] += g[i]; g.splice(i, 1); }
    return g.map(x => '<span class="nw">' + x + '</span>').join('<wbr>'); };
  const th = s => esc(s).split(/ +/).filter(Boolean).map(nwOne).join(' ');
  const baht = n => '฿' + Number(n || 0).toLocaleString('en-US', {maximumFractionDigits: 2});
  const nf = n => Number(n || 0).toLocaleString('en-US', {maximumFractionDigits: 2});
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const pad = n => String(n).padStart(2, '0');
  const today = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const TH_M = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const dateTh = (t, withTime) => {
    const d = new Date(t);
    if (isNaN(d)) return '';
    return d.getDate() + ' ' + TH_M[d.getMonth()] + ' ' + String(d.getFullYear() + 543).slice(2) + (withTime ? ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) : '');
  };

  const THEMES = {slate:{name:'ฟ้าหม่น', c:'#4F5F8F', soft:'#E2E6F1'}, sage:{name:'เขียวเสจ', c:'#4F7A6B', soft:'#E3EDE8'}, rose:{name:'ชมพูกลีบ', c:'#9A6268', soft:'#F3E7E8'}, sand:{name:'ทรายนวล', c:'#8A6D3F', soft:'#F2EBDD'}, plum:{name:'ม่วงหม่น', c:'#6E5E8E', soft:'#ECE8F3'}};
  const A = {esc, th, baht, nf, uid, today, dateTh, TH_M, THEMES, data: null, demo: false, info: {}};
  let opts = {}, sess = '', rev = 0, timer = null, dirty = false, saving = false;

  /* ---------- แจ้งเตือน / แผ่นฟอร์ม ---------- */
  A.toast = (t, ms) => {
    let el = document.getElementById('akp-toast');
    if (!el) { el = document.createElement('div'); el.id = 'akp-toast'; el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on');
    clearTimeout(A.toast.t); A.toast.t = setTimeout(() => el.classList.remove('on'), ms || 2400);
  };
  A.sheet = (title, html, mount) => {
    let bg = document.getElementById('akp-sheet-bg'), sh = document.getElementById('akp-sheet');
    if (!bg) {
      bg = document.createElement('div'); bg.id = 'akp-sheet-bg'; bg.className = 'sheet-bg'; bg.onclick = A.closeSheet;
      sh = document.createElement('div'); sh.id = 'akp-sheet'; sh.className = 'sheet'; sh.setAttribute('role', 'dialog');
      document.body.append(bg, sh);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') A.closeSheet(); });
    }
    else { const n = sh.cloneNode(false); sh.replaceWith(n); sh = n; void sh.offsetWidth; }   // ใบใหม่ทุกครั้ง — listener ของฟอร์มก่อนหน้าไม่ค้างมาทำงานซ้ำ
    sh.innerHTML = `<div class="sheet-h"><h3>${th(title)}</h3><button class="icon-btn" aria-label="ปิด" data-close>×</button></div><div class="sheet-b">${html}</div>`;
    sh.querySelector('[data-close]').onclick = A.closeSheet;
    bg.classList.add('on'); sh.classList.add('on'); sh.scrollTop = 0;
    if (mount) mount(sh);
    const f = sh.querySelector('input:not([type=checkbox]),textarea'); if (f && matchMedia('(min-width:760px)').matches) f.focus();
    return sh;
  };
  A.closeSheet = () => { ['akp-sheet-bg', 'akp-sheet'].forEach(id => { const el = document.getElementById(id); el && el.classList.remove('on'); }); };
  A.confirm = (msg, yes, label) => A.sheet('ยืนยัน', `<p style="margin-bottom:16px">${th(msg)}</p><div class="grid2"><button class="btn soft" data-close>ยกเลิก</button><button class="btn rose" id="akp-yes">${esc(label || 'ลบ')}</button></div>`,
    sh => { sh.querySelectorAll('[data-close]').forEach(b => b.onclick = A.closeSheet); sh.querySelector('#akp-yes').onclick = () => { A.closeSheet(); yes(); }; });
  A.copy = (text, done) => {
    const ok = () => A.toast(done || 'คัดลอกแล้ว');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
    function fallback() { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { A.toast('คัดลอกไม่ได้ กดค้างที่ข้อความเพื่อคัดลอก'); } t.remove(); }
  };
  A.download = (name, text, type) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + text], {type: type || 'text/csv;charset=utf-8'}));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  /* เลือกรูปจากเครื่อง แล้วย่อเป็น JPEG เล็ก (เก็บในข้อมูลได้) */
  A.pickImage = (maxW = 900, q = 0.72) => new Promise(res => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0]; if (!f) return res('');
      const img = new Image(), url = URL.createObjectURL(f);
      img.onload = () => {
        const sc = Math.min(1, maxW / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url); const out = c.toDataURL('image/jpeg', q);
        try { if (A.data && JSON.stringify(A.data).length + out.length > 1800000) { A.toast('พื้นที่เก็บข้อมูลใกล้เต็ม (2 MB) — ลบรูปที่ไม่ใช้ก่อน แล้วค่อยเพิ่มรูปใหม่', 6000); return res(''); } } catch (e) {}
        res(out);
      };
      img.onerror = () => { A.toast('เปิดรูปนี้ไม่ได้'); res(''); };
      img.src = url;
    };
    inp.click();
  });
  A.themePick = cur => `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px">${Object.entries(THEMES).map(([k, t]) => `<button data-theme="${k}" style="border-radius:16px;padding:12px 6px;font-weight:700;font-size:14px;background:${t.soft};color:${t.c};border:2.5px solid ${cur === k ? 'var(--ink)' : 'transparent'}">${t.name}</button>`).join('')}</div>`;
  A.pubUrl = (file = 'p.html') => {
    const base = new URL(file, location.href).href.split('?')[0];
    return A.demo ? base + '?demo=1' : base + '?id=' + encodeURIComponent(A.info.pub || '');
  };
  A.csv = rows => rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n');

  /* ---------- หัวโปรแกรม ---------- */
  function header() {
    const top = document.getElementById('top');
    if (!top) return;
    const sub = A.demo ? 'โหมดตัวอย่าง' : (A.info.plan === 'monthly' ? 'ใช้ได้ถึง ' + (A.info.expires_th || '') : 'ใช้ได้ตลอด');
    top.className = 'app-top';
    top.innerHTML = `<div class="wrap"><div class="app-icon" style="background:${opts.color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${opts.icon || ''}</svg></div>
      <div class="app-name">${th(opts.name)}<small>${th(sub)}</small></div><div class="sp"></div>
      <button type="button" id="akp-undo" class="akp-bk" aria-label="ย้อนกลับ" title="ย้อนกลับ (Ctrl+Z)" ${undoStack.length ? '' : 'disabled'}>↶</button>
      <button type="button" id="akp-bk" class="akp-bk" aria-label="สำรอง / ดาวน์โหลดข้อมูล" title="สำรอง / ดาวน์โหลดข้อมูล">💾</button>
      <div class="save-state" id="akp-save"><i></i><span>${A.demo ? 'เก็บในเครื่องนี้' : 'บันทึกแล้ว'}</span></div></div>`;
    const bk = document.getElementById('akp-bk'); if (bk) bk.onclick = backupSheet;
    const un = document.getElementById('akp-undo'); if (un) un.onclick = A.undo;
    if (A.demo) top.insertAdjacentHTML('beforebegin', `<div class="demo-bar">${th('โหมดตัวอย่าง — ข้อมูลเก็บในเครื่องนี้เท่านั้น')} · <a href="../../tools-th.html?tool=${encodeURIComponent(opts.tool)}" style="color:inherit;font-weight:700;white-space:nowrap">กลับหน้าขาย</a></div>`);
  }
  /* ---------- สำรอง / นำข้อมูลกลับ (ทุกโปรแกรม) ----------
     ดาวน์โหลดเป็นไฟล์เก็บไว้ในเครื่อง · นำกลับ = แทนที่ข้อมูลทั้งหมดด้วยไฟล์สำรอง (ถามยืนยันก่อน) */
  function backupSheet() {
    const name = (opts.store || opts.tool), stamp = new Date().toISOString().slice(0, 10), size = (JSON.stringify(A.data || {}).length / 1048576);
    A.sheet('สำรอง / นำข้อมูลกลับ', `<p class="muted" style="margin-bottom:12px">${th('เก็บไฟล์สำรองไว้ในเครื่อง เผื่อลบผิดหรือย้ายเครื่อง · ข้อมูลตอนนี้ใช้พื้นที่ ' + size.toFixed(2) + ' จาก 2 MB')}</p>
      <div style="height:10px;border-radius:6px;background:var(--line);margin-bottom:16px"><div style="height:10px;border-radius:6px;width:${Math.min(100, size / 2 * 100)}%;background:${size > 1.6 ? '#B9646C' : 'var(--accent)'}"></div></div>
      <button class="btn block" id="akp-bk-dl">⬇ ดาวน์โหลดไฟล์สำรอง</button>
      <button class="btn block soft" id="akp-bk-xl" style="margin-top:10px">⬇ ดาวน์โหลดเป็น Excel (เปิดดู/พิมพ์ได้)</button>
      <button class="btn block soft" id="akp-bk-up" style="margin-top:10px">⬆ นำข้อมูลกลับจากไฟล์สำรอง</button>
      <p class="note" style="margin-top:10px">${th('นำข้อมูลกลับ = แทนที่ข้อมูลทั้งหมดตอนนี้ ด้วยข้อมูลในไฟล์ · ใช้ได้กับไฟล์สำรอง ของโปรแกรมชุดเดียวกัน เท่านั้น')}</p>`, sh => {
      sh.querySelector('#akp-bk-dl').onclick = () => { A.download('สำรอง-AKP-' + name + '-' + stamp + '.json', JSON.stringify({akp: 1, store: name, at: new Date().toISOString(), data: A.data}), 'application/json'); A.toast('ดาวน์โหลดแล้ว เก็บไฟล์ไว้ให้ดีนะคะ'); };
      sh.querySelector('#akp-bk-xl').onclick = () => exportXlsx(name, stamp);
      sh.querySelector('#akp-bk-up').onclick = () => {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = async () => {
          const f = inp.files && inp.files[0]; if (!f) return;
          let j = null; try { j = JSON.parse((await f.text()).replace(/^\ufeff/, "")); } catch (e) {}
          if (!j || j.akp !== 1 || !j.data || typeof j.data !== 'object') return A.toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของ AKP Tools');
          if (j.store !== name) return A.toast('ไฟล์นี้เป็นของโปรแกรมอื่น นำกลับไม่ได้');
          A.confirm('แทนที่ข้อมูลทั้งหมดด้วยไฟล์สำรองวันที่ ' + String(j.at || '').slice(0, 10) + ' ?', () => {
            A.data = opts.migrate ? opts.migrate(j.data) : j.data; A.save(); opts.render(); A.toast('นำข้อมูลกลับแล้ว');
          }, 'นำข้อมูลกลับ');
        };
        inp.click();
      };
    });
  }
  /* ---------- ดาวน์โหลดข้อมูลทั้งหมดเป็น Excel (ทุกโปรแกรม) ----------
     ทุกรายการ (array ของ object) ในข้อมูล = 1 ชีต · หัวคอลัมน์แปลเป็นไทยตามคำที่ใช้บ่อย · รูปภาพไม่ใส่ (ขึ้นว่า [รูป]) */
  const TH_KEY = {name: 'ชื่อ', title: 'หัวข้อ', price: 'ราคา', cost: 'ต้นทุน', qty: 'จำนวน', amount: 'ยอดเงิน', total: 'รวม', note: 'หมายเหตุ', notes: 'หมายเหตุ', date: 'วันที่', time: 'เวลา', at: 'เวลา', created: 'สร้างเมื่อ', updated: 'แก้ไขเมื่อ',
    phone: 'เบอร์โทร', tel: 'เบอร์โทร', email: 'อีเมล', line: 'LINE', address: 'ที่อยู่', status: 'สถานะ', type: 'ประเภท', cat: 'หมวด', category: 'หมวด', unit: 'หน่วย', stock: 'สต๊อก', sku: 'รหัสสินค้า', code: 'รหัส', id: 'รหัสระบบ',
    room: 'ห้อง', rent: 'ค่าเช่า', deposit: 'มัดจำ', due: 'กำหนด', paid: 'จ่ายแล้ว', start: 'เริ่ม', end: 'สิ้นสุด', from: 'จาก', to: 'ถึง', day: 'วัน', month: 'เดือน', year: 'ปี', desc: 'รายละเอียด', detail: 'รายละเอียด', q: 'คำถาม', a: 'คำตอบ',
    customer: 'ลูกค้า', cust: 'ลูกค้า', guest: 'แขก', staff: 'พนักงาน', dept: 'แผนก', vendor: 'ผู้ขาย', supplier: 'ผู้ขาย', table: 'โต๊ะ', menu: 'เมนู', points: 'แต้ม', rate: 'อัตรา', fee: 'ค่าธรรมเนียม', discount: 'ส่วนลด', min: 'ขั้นต่ำ', max: 'สูงสุด',
    link: 'ลิงก์', url: 'ลิงก์', text: 'ข้อความ', msg: 'ข้อความ', tags: 'แท็ก', done: 'เสร็จแล้ว', owner: 'ผู้รับผิดชอบ', who: 'ผู้รับผิดชอบ', pay: 'การจ่าย', method: 'วิธี', ref: 'อ้างอิง', no: 'เลขที่', size: 'ไซซ์', color: 'สี', in: 'เข้า', out: 'ออก', hours: 'ชั่วโมง', wage: 'ค่าแรง',
    why: 'เหตุผล', nick: 'ชื่อเล่น', pos: 'ตำแหน่ง', emp: 'พนักงาน', pts: 'แต้ม', on: 'เปิดใช้', extra: 'ค่าใช้จ่ายเพิ่ม', common: 'ค่าส่วนกลาง', t: 'เวลา', d: 'วันที่', v: 'จำนวน', n: 'จำนวน', c: 'ลูกค้า', x: 'ข้อความ', water: 'ค่าน้ำ', elec: 'ค่าไฟ', remark: 'หมายเหตุ', reason: 'เหตุผล', place: 'สถานที่', agenda: 'วาระ', topic: 'เรื่อง', body: 'เนื้อหา', place2: 'สถานที่', shop: 'ร้าน', channel: 'ช่องทาง', ch: 'ช่องทาง', slot: 'รอบ', people: 'จำนวนคน', size2: 'ขนาด', bank: 'ธนาคาร', plan: 'แพ็กเกจ', limit: 'จำกัด', left: 'คงเหลือ', bal: 'คงเหลือ', tenant: 'ผู้เช่า', items: 'รายการ', src: 'ที่มา', vars: 'ตัวเลือก', edu: 'การศึกษา', tech: 'ช่าง', fixes: 'แจ้งซ่อม'};
  const SKIP_KEY = /^(.+Id|id|token|k|key|sid|rid|bid|tid|uid|img|imgs|photo|photos|logo|sign|seal|stamp|thumb|pic|pics|avatar|qr|hash|rev|_.*)$/;
  const KEY_SHEET = {items: 'รายการ', products: 'สินค้า', orders: 'ออร์เดอร์', customers: 'ลูกค้า', rooms: 'ห้อง', tenants: 'ผู้เช่า', bills: 'บิล', bookings: 'การจอง', staff: 'พนักงาน', emps: 'พนักงาน', tasks: 'งาน', menus: 'เมนู', menu: 'เมนู', tables: 'โต๊ะ', members: 'สมาชิก',
    links: 'ลิงก์', posts: 'โพสต์', reviews: 'รีวิว', faqs: 'คำถามที่พบบ่อย', moves: 'เคลื่อนไหว', sales: 'ยอดขาย', expenses: 'รายจ่าย', incomes: 'รายรับ', logs: 'บันทึก', log: 'บันทึก', history: 'ประวัติ', vouchers: 'บัตร', cards: 'บัตร', quotes: 'ใบเสนอราคา', docs: 'เอกสาร', repairs: 'แจ้งซ่อม', leases: 'สัญญา', shifts: 'กะ', buildings: 'อาคาร', events: 'ลงเวลา', leaves: 'วันลา', sup: 'วัสดุ', kits: 'หัวกระดาษ', rewards: 'ของรางวัล', guests: 'แขก', stays: 'การเข้าพัก', issues: 'แจ้งปัญหา', linen: 'ผ้า', amen: 'ของใช้', seasons: 'ฤดูกาล', pkgs: 'แพ็กเกจ', queue: 'คิว', ings: 'วัตถุดิบ', meetings: 'การประชุม', depts: 'แผนก', cats: 'หมวด', inbox: 'กล่องข้อความ', fixes: 'แจ้งซ่อม'};
  function exportXlsx(name, stamp) {
    const sheets = [], used = new Set();
    const cell = v => v == null ? '' : typeof v === 'string' ? (/^data:/.test(v) ? '[รูป]' : v.slice(0, 32000)) : typeof v === 'object' ? (Array.isArray(v) ? (v.every(x => typeof x !== 'object') ? v.join(', ') : v.map(x => x && typeof x === 'object' ? [x.name || x.title || '', x.qty || x.n ? '×' + (x.qty || x.n) : ''].join(' ').trim() : '').filter(Boolean).join(', ') || v.length + ' รายการ') : '[ข้อมูลย่อย]') : v;
    const walk = (obj, path, depth) => {
      if (!obj || typeof obj !== 'object' || depth > 2) return;
      Object.keys(obj).forEach(k => {
        const v = obj[k];
        if (/^(pub|public|cache|_)/.test(k) || k === 'kits') return;   // สำเนาที่แสดงหน้าลูกค้า / ข้อมูลระบบ ไม่ต้องใส่ซ้ำ
        if (Array.isArray(v) && v.length && v.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
          const cols = []; v.forEach(r => Object.keys(r).forEach(c => { if (cols.includes(c) || SKIP_KEY.test(c) || (c.length <= 2 && !TH_KEY[c])) return; if (v.every(x => x[c] == null || x[c] === '' || (typeof x[c] === 'string' && /^(data:|https?:\/\/\S+\.(png|jpe?g|webp|gif))/i.test(x[c])))) return; cols.push(c); }));
          if (!cols.length) return;
          let nm = (KEY_SHEET[k] || TH_KEY[k] || k) + (path ? ' (' + path + ')' : ''); nm = nm.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28); let n2 = nm, i = 2; while (used.has(n2)) n2 = nm.slice(0, 25) + ' ' + i++; used.add(n2);
          sheets.push({name: n2, rows: [cols.map(c => TH_KEY[c] || c)].concat(v.map(r => cols.map(c => cell(r[c]))))});
        } else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, path ? path + '.' + k : k, depth + 1);
      });
    };
    walk(A.data, '', 0);
    if (!sheets.length) return A.toast('ยังไม่มีรายการให้ดาวน์โหลด');
    A.toast('กำลังเตรียมไฟล์ Excel…');
    const go = () => { const X = window.XLSX, wb = X.utils.book_new(); sheets.forEach(sh => { const ws = X.utils.aoa_to_sheet(sh.rows); ws['!cols'] = sh.rows[0].map((h, ci) => ({wch: Math.min(40, Math.max(8, ...sh.rows.slice(0, 50).map(r => String(r[ci] ?? '').length)))})); X.utils.book_append_sheet(wb, ws, sh.name); });
      X.writeFile(wb, 'ข้อมูล-' + name + '-' + stamp + '.xlsx'); A.toast('ดาวน์โหลด Excel แล้ว (' + sheets.length + ' ชีต)'); };
    if (window.XLSX) return go();
    const sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js'; sc.onload = go; sc.onerror = () => A.toast('โหลดตัวสร้าง Excel ไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'); document.head.appendChild(sc);
  }

  /* ---------- ย้อนกลับ (ทุกโปรแกรม) ----------
     จำสภาพข้อมูลก่อนแก้ ทุกครั้งที่บันทึก (รวมการพิมพ์ต่อเนื่องเป็นครั้งเดียว) · ย้อนได้ 30 ครั้ง · ลบผิด กด ↶ ได้เลย */
  const undoStack = []; let snap = null, snapT = null, undoing = false;
  function snapNow() {
    clearTimeout(snapT); snapT = null; if (snap == null) return;
    const now = JSON.stringify(A.data); if (now === snap) return;
    undoStack.push(snap); let tot = 0; for (let i = undoStack.length - 1; i >= 0; i--) { tot += undoStack[i].length; if (tot > 12e6 || undoStack.length - i > 30) { undoStack.splice(0, i + 1); break; } }
    snap = now; const b = document.getElementById('akp-undo'); if (b) b.disabled = !undoStack.length;
  }
  A.undo = () => {
    if (snapT) snapNow();
    const prev = undoStack.pop(); if (prev == null) return A.toast('ไม่มีอะไรให้ย้อนกลับ');
    const d = JSON.parse(prev); Object.keys(A.data).forEach(k => delete A.data[k]); Object.assign(A.data, opts.migrate ? opts.migrate(d) : d);
    snap = JSON.stringify(A.data); undoing = true; A.save(); undoing = false;
    const b = document.getElementById('akp-undo'); if (b) b.disabled = !undoStack.length;
    opts.render(); A.toast('ย้อนกลับแล้ว' + (undoStack.length ? ' · กดอีกครั้งเพื่อย้อนต่อ' : ''));
  };
  document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && !(document.activeElement || {}).isContentEditable && undoStack.length) { e.preventDefault(); A.undo(); } });

  function saveState(kind, text) {
    const el = document.getElementById('akp-save'); if (!el) return;
    el.className = 'save-state' + (kind ? ' ' + kind : ''); el.querySelector('span').textContent = text;
  }
  function gate(title, text, spin, soft) {
    const root = document.getElementById('app');
    const apps = CFG.apps ? CFG.apps + (CFG.apps.indexOf('?') < 0 ? '?' : '&') + 'tool=' + encodeURIComponent(opts.tool) : '';
    root.innerHTML = `<div class="gate"><div class="card">${spin ? '<div class="spin"></div>' : soft ? '<span class="pill">🛠 กำลังปรับปรุง</span>' : '<span class="pill rose">ต้องมีสิทธิ์ก่อนใช้งาน</span>'}
      <h2>${th(title)}</h2><p class="muted">${th(text || '')}</p>
      ${!spin && apps ? `<a class="btn block" style="margin-top:18px" href="${esc(apps)}">ไปที่ โปรแกรมของฉัน</a>` : ''}</div></div>`;
  }

  /* ---------- เชื่อมบอท ---------- */
  async function get(action, extra) {
    const q = new URLSearchParams(Object.assign({action, tool: opts.tool}, extra || {}));
    const r = await fetch(CFG.api + '?' + q.toString());
    return r.json();
  }
  async function post(action, body) {
    const r = await fetch(CFG.api + '?action=' + action, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(body)});
    return r.json();
  }
  A.call = (action, extra) => A.demo ? Promise.resolve({ok: false, demo: true}) : get(action, Object.assign({sess}, extra || {}));
  A.post = (action, body) => A.demo ? Promise.resolve({ok: false, demo: true}) : post(action, Object.assign({sess, tool: opts.tool}, body || {})).catch(() => ({ok: false, error: 'เชื่อมต่อไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'}));

  /* ---------- บันทึก ---------- */
  let pendT = null;
  A.save = () => {
    if (!undoing && snap != null) { clearTimeout(snapT); snapT = setTimeout(snapNow, 700); }
    dirty = true;
    if (A.demo) { store.set('akp_demo_' + (opts.store || opts.tool), JSON.stringify(A.data)); dirty = false; return; }
    saveState('busy', 'กำลังบันทึก…');
    clearTimeout(timer); timer = setTimeout(flush, 900);
    clearTimeout(pendT); pendT = setTimeout(() => idb.set('pend_' + opts.tool, {rev, base, data: JSON.stringify(A.data), at: Date.now()}), 300);   // กันงานหายถ้าปิดแอป/เน็ตหลุดก่อนบันทึกขึ้นระบบ
  };
  /* รวมข้อมูล 3 ทาง (ของเดิมที่โหลดมา · ที่แก้ในเครื่องนี้ · ที่อีกเครื่อง/อีกโปรแกรมบันทึกไปก่อน)
     สำคัญกับโปรแกรมที่ใช้ข้อมูลชุดเดียวกัน (หอพัก ร้านอาหาร โรงแรม ออฟฟิศ) ที่เปิดหลายแท็บพร้อมกัน — ไม่ทิ้งงานของใคร
     รายการที่มี id รวมกันตาม id · ช่องที่แก้ทั้งสองฝั่ง ฝั่งเครื่องนี้ชนะ */
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  const idList = x => Array.isArray(x) && x.length > 0 && x.every(i => isObj(i) && i.id != null);
  function merge3(b, l, s) {
    if (same(l, b)) return s;
    if (same(s, b) || same(l, s)) return l;
    if (isObj(l) && isObj(s)) {
      const out = {}, B = isObj(b) ? b : {};
      new Set([...Object.keys(l), ...Object.keys(s)]).forEach(k => {
        const inL = k in l, inS = k in s, inB = k in B;
        if (inL && inS) out[k] = merge3(B[k], l[k], s[k]);
        else if (inL) { if (!(inB && same(l[k], B[k]))) out[k] = l[k]; }       // อีกฝั่งลบไป: เก็บไว้เฉพาะถ้าเครื่องนี้แก้
        else if (!(inB && same(s[k], B[k]))) out[k] = s[k];                      // เครื่องนี้ลบไป: เก็บไว้เฉพาะถ้าอีกฝั่งแก้
      });
      return out;
    }
    if ((idList(l) || idList(s)) && (Array.isArray(l) && Array.isArray(s))) {
      const m = a => { const o = new Map(); (Array.isArray(a) ? a : []).forEach(i => isObj(i) && i.id != null && o.set(String(i.id), i)); return o; };
      const B = m(b), L = m(l), S = m(s), out = [];
      l.forEach(i => { const id = isObj(i) && i.id != null ? String(i.id) : null;
        if (id == null) return out.push(i);
        if (S.has(id)) out.push(merge3(B.get(id), i, S.get(id)));
        else if (!B.has(id) || !same(i, B.get(id))) out.push(i);   // ใหม่ในเครื่องนี้ หรืออีกฝั่งลบแต่เครื่องนี้แก้
      });
      s.forEach(i => { const id = isObj(i) && i.id != null ? String(i.id) : null;
        if (id == null || L.has(id)) return;
        if (!B.has(id) || !same(i, B.get(id))) out.push(i);          // ใหม่จากอีกฝั่ง (เครื่องนี้ไม่ได้ลบ)
      });
      return out;
    }
    return l;
  }
  let base = null;   // ข้อมูลล่าสุดที่ตรงกับบนเซิร์ฟเวอร์ (ใช้รวมเมื่อชนกัน)
  async function flush() {
    if (saving) { clearTimeout(timer); timer = setTimeout(flush, 600); return; }
    if (!dirty) return;
    saving = true; dirty = false;
    const sent = JSON.stringify(A.data);
    if (sent.length > 1900000) { saving = false; dirty = true; saveState('err', 'ข้อมูลเต็ม'); A.toast('ข้อมูลใกล้เต็ม (เกือบ 2 MB) — ลบรูปที่ไม่ใช้ หรือรายการเก่า แล้วระบบจะบันทึกให้เอง', 6000); return; }
    try {
      const j = await post('t_save', {sess, rev, data: JSON.parse(sent)});
      if (j.ok) { rev = j.rev; base = sent; saveState(dirty ? 'busy' : '', dirty ? 'กำลังบันทึก…' : 'บันทึกแล้ว'); offline = false;
        idb.set('cache_' + opts.tool, {rev, base: sent, info: infoLite(), at: Date.now()}); if (!dirty) { clearTimeout(pendT); idb.del('pend_' + opts.tool); } }
      else if (j.conflict) {
        const srv = j.data || opts.blank(), merged = base ? merge3(JSON.parse(base), A.data, srv) : A.data;
        rev = j.rev; base = JSON.stringify(srv);
        A.data = opts.migrate ? opts.migrate(merged) : merged;
        dirty = true; clearTimeout(timer); timer = setTimeout(flush, 300);
        A.toast('รวมข้อมูลที่แก้จากอีกเครื่อง/อีกโปรแกรมเข้ามาแล้ว', 3000);
        opts.render();
      } else if (j.auth === false) { dirty = true; saveState('err', 'ยังไม่ได้บันทึก'); gate(j.expired ? 'สิทธิ์หมดอายุแล้ว' : 'กรุณาเปิดใหม่', j.error); }
      else if (/ใหญ่/.test(j.error || '')) { dirty = true; saveState('err', 'ข้อมูลเต็ม'); A.toast('ข้อมูลเต็ม บันทึกไม่ได้ — ลบรูปที่ไม่ใช้ หรือรายการเก่า แล้วลองอีกครั้ง', 6000); }
      else { dirty = true; saveState('err', 'ยังไม่ได้บันทึก'); timer = setTimeout(flush, 5000); }
    } catch (e) { dirty = true; saveState('err', 'ออฟไลน์ · เก็บในเครื่องไว้ก่อน'); timer = setTimeout(flush, 5000); }
    saving = false;
  }
  let offline = false;
  const infoLite = () => { const o = Object.assign({}, A.info || {}); delete o.data; return o; };
  window.addEventListener('online', () => { if (dirty && !A.demo) { clearTimeout(timer); flush(); } });
  A._merge3 = merge3;
  window.addEventListener('beforeunload', e => { if (dirty && !A.demo) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- เริ่ม ---------- */
  A.start = async o => {
    opts = o;
    A.demo = !CFG.api || Q.has('demo');
    if (A.demo) {
      const saved = store.get('akp_demo_' + (o.store || o.tool));   // store: หลายโปรแกรมใช้ข้อมูลชุดเดียวกัน (เช่น หอพัก)
      try { A.data = saved ? JSON.parse(saved) : o.demo(); } catch (e) { A.data = o.demo(); }
      if (o.migrate) A.data = o.migrate(A.data);
      snap = JSON.stringify(A.data);
      header(); o.render(); return;
    }
    gate('กำลังเปิดโปรแกรม…', '', true);
    const key = 'akp_sess_' + o.tool, t = Q.get('akp');
    try {
      if (t) {
        Q.delete('akp');
        try { history.replaceState(null, '', location.pathname + (Q.toString() ? '?' + Q : '') + location.hash); } catch (e) {}
        const v = await get('t_verify', {t});
        if (v.ok) { sess = v.sess; store.set(key, sess); }
        else if (v.expired || !store.get(key)) return gate(v.expired ? 'สิทธิ์หมดอายุแล้ว' : 'เปิดไม่ได้', v.error);
        else sess = store.get(key);   // ลิงก์ใช้ไปแล้ว แต่เครื่องนี้เคยเปิดไว้ → ใช้ต่อได้
      } else sess = store.get(key) || '';
      if (!sess) return gate('เปิดโปรแกรมนี้จาก "โปรแกรมของฉัน" ใน LINE', 'สิทธิ์ผูกกับ LINE ของคนซื้อ');
      const j = await get('t_load', {sess});
      if (!j.ok) { if (j.maint) return gate('ปิดปรับปรุงชั่วคราว', j.error, false, true); if (j.auth === false) store.del(key); return gate(j.expired ? 'สิทธิ์หมดอายุแล้ว' : 'กรุณาเปิดใหม่', j.error); }
      A.info = j; rev = j.rev || 0; base = JSON.stringify(j.data || null);
      A.data = j.data || o.blank();
      idb.set('cache_' + o.tool, {rev, base, info: infoLite(), at: Date.now()});
      // งานที่แก้ไว้ครั้งก่อนแต่ยังไม่ได้บันทึกขึ้นระบบ (ปิดแอป/เน็ตหลุด) → กู้กลับ รวมกับของบนระบบ ไม่ทับงานจากเครื่องอื่น
      const pend = await idb.get('pend_' + o.tool); let recovered = false;
      snap = JSON.stringify(o.migrate ? o.migrate(JSON.parse(base) || o.blank()) : A.data);   // ย้อนกลับได้ถึงข้อมูลบนระบบ ถ้าไม่อยากได้งานที่กู้มา
      if (pend && pend.data && pend.data !== base) {
        try { const pd = JSON.parse(pend.data); A.data = pend.rev === rev ? pd : merge3(pend.base ? JSON.parse(pend.base) : null, pd, A.data); recovered = true; } catch (e) {}
      }
      if (o.migrate) A.data = o.migrate(A.data);
      if (!recovered) snap = JSON.stringify(A.data);
      header(); o.render();
      if (recovered) { A.save(); A.toast('กู้งานที่ยังไม่ได้บันทึกจากครั้งก่อนกลับมาแล้ว', 4000); }
    } catch (e) {
      // เน็ตหลุดตอนเปิด → เปิดจากสำเนาล่าสุดในเครื่องได้ แก้ได้ตามปกติ ระบบบันทึกขึ้นให้เองเมื่อเน็ตกลับมา
      const c = sess && await idb.get('cache_' + o.tool);
      if (!c) return gate('เชื่อมต่อไม่ได้', 'เช็กอินเทอร์เน็ต แล้วลองเปิดใหม่อีกครั้ง');
      const pend = await idb.get('pend_' + o.tool);
      A.info = c.info || {}; rev = c.rev || 0; base = c.base;
      try { A.data = JSON.parse(pend && pend.data ? pend.data : c.base) || o.blank(); } catch (x) { A.data = o.blank(); }
      if (o.migrate) A.data = o.migrate(A.data);
      snap = JSON.stringify(A.data); offline = true;
      header(); o.render();
      saveState('err', 'ออฟไลน์ · เก็บในเครื่องไว้ก่อน');
      A.toast('เน็ตหลุด — เปิดจากข้อมูลล่าสุดในเครื่อง แก้ได้ตามปกติ ระบบจะบันทึกขึ้นให้เองเมื่อเน็ตกลับมา', 6000);
      if (pend && pend.data) { dirty = true; timer = setTimeout(flush, 5000); }
    }
  };

  window.AKP = A;
})();
