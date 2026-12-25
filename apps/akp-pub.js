/*!
 * akp-pub.js — ตัวช่วยของหน้าสาธารณะ (p.html) ที่ลูกค้าของร้านเห็น
 * AKPPub.load(tool, demoFn) → ข้อมูลส่วน public ของร้าน · AKPPub.submit(data) → ส่งเข้ากล่องของร้าน
 */
(function () {
  const CFG = window.AKP_CFG || {}, Q = new URLSearchParams(location.search);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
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
  const safeUrl = u => /^(https?:\/\/|data:image\/)/i.test(String(u || '')) ? String(u) : '';
  const demo = !CFG.api || Q.has('demo');
  const THEMES = {slate:{name:'ฟ้าหม่น', c:'#4F5F8F', soft:'#E2E6F1'}, sage:{name:'เขียวเสจ', c:'#4F7A6B', soft:'#E3EDE8'}, rose:{name:'ชมพูกลีบ', c:'#9A6268', soft:'#F3E7E8'}, sand:{name:'ทรายนวล', c:'#8A6D3F', soft:'#F2EBDD'}, plum:{name:'ม่วงหม่น', c:'#6E5E8E', soft:'#ECE8F3'}};
  const P = {esc, th, baht, safeUrl, demo, Q, CFG, THEMES};
  P.theme = k => { const t = THEMES[k] || THEMES.slate; document.documentElement.style.setProperty('--c', t.c); document.documentElement.style.setProperty('--soft', t.soft); };
  P.load = async (tool, demoFn) => {
    if (demo) {
      let d = null; try { d = JSON.parse(localStorage.getItem('akp_demo_' + tool) || 'null'); } catch (e) {}
      d = d || demoFn();
      return {ok: true, page: d.public || {}};
    }
    if (!Q.get('id')) return {ok: false, error: 'ไม่พบหน้านี้'};
    try { const r = await fetch(CFG.api + '?action=t_pub&id=' + encodeURIComponent(Q.get('id')) + (Q.get('b') ? '&b=' + encodeURIComponent(Q.get('b')) : '')); return await r.json(); }
    catch (e) { return {ok: false, error: 'โหลดไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'}; }
  };
  P.submit = async data => {
    if (demo) return {ok: true, demo: true};
    try {
      const r = await fetch(CFG.api + '?action=t_submit', {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({id: Q.get('id'), data})});
      return await r.json();
    } catch (e) { return {ok: false, error: 'ส่งไม่ได้ เช็กอินเทอร์เน็ตแล้วลองใหม่'}; }
  };
  /* ลิงก์แชท: @lineoa → เปิดพร้อมข้อความ · ลิงก์อื่น → เปิดลิงก์ */
  P.chatLink = (target, text) => {
    const t = String(target || '').trim();
    if (/^@[\w.\-]+$/.test(t)) return 'https://line.me/R/oaMessage/' + encodeURIComponent(t) + '/?' + encodeURIComponent(text || '');
    if (/^https?:\/\//i.test(t)) return t;
    if (/^[\w.\-]{3,}$/.test(t)) return 'https://line.me/ti/p/~' + encodeURIComponent(t);
    return '';
  };
  P.copy = (text, el) => {
    const ok = () => { if (el) { const o = el.textContent; el.textContent = 'คัดลอกแล้ว ✓'; setTimeout(() => el.textContent = o, 1600); } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb); else fb();
    function fb() { const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} t.remove(); }
  };
  /* เพิ่มนัด/การจองลงปฏิทินในมือถือลูกค้า (.ics) พร้อมเตือนก่อน 1 วัน และก่อนเวลา — ลดลืมนัด ลดเบี้ยว ไม่ต้องส่ง LINE เตือน
     o: {title, start: 'YYYY-MM-DD' หรือ 'YYYY-MM-DD HH:mm', end?, mins?, place?, note?, file?} */
  P.ics = o => {
    const pad = n => String(n).padStart(2, '0'), allDay = !/\d:\d/.test(o.start);
    const ymd = s => s.slice(0, 10).replace(/-/g, '');
    const loc = s => { const d = new Date(s.replace(' ', 'T') + ':00+07:00'); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + '00Z'; };
    const escI = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
    let st, en;
    if (allDay) { st = 'DTSTART;VALUE=DATE:' + ymd(o.start); en = 'DTEND;VALUE=DATE:' + ymd(o.end || o.start); }
    else { st = 'DTSTART:' + loc(o.start); const e = new Date(new Date(o.start.replace(' ', 'T') + ':00+07:00').getTime() + (o.mins || 60) * 6e4); en = 'DTEND:' + e.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'; }
    const alarm = (trig, txt) => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + escI(txt), 'TRIGGER:' + trig, 'END:VALARM'];
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//AKP Tools//TH', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + Date.now().toString(36) + Math.random().toString(36).slice(2) + '@akpdigital.com',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z', st, en, 'SUMMARY:' + escI(o.title), o.place ? 'LOCATION:' + escI(o.place) : '', o.note ? 'DESCRIPTION:' + escI(o.note) : '']
      .concat(alarm('-P1D', 'พรุ่งนี้: ' + o.title), allDay ? [] : alarm('-PT2H', 'อีก 2 ชั่วโมง: ' + o.title), ['END:VEVENT', 'END:VCALENDAR']).filter(Boolean);
    const blob = new Blob([lines.join('\r\n')], {type: 'text/calendar;charset=utf-8'}), u = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = u; a.download = (o.file || 'นัดหมาย') + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  P.msg = (root, t, s) => { root.innerHTML = `<div class="msg"><b>${th(t)}</b>${th(s || '')}</div>`; };
  window.AKPPub = P;
})();
