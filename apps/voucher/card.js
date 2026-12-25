/* วาดบัตรคูปองเป็นรูป (ใช้ทั้งหน้าจัดการ และหน้าที่ลูกค้าเห็น) */
window.VoucherCard = {
  html(v, shop, t) {
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
    const th = s => esc(s).split(/ +/).filter(Boolean).map(w => '<span style="white-space:nowrap">' + w + '</span>').join(' ');
    return `<div style="display:flex;border-radius:22px;overflow:hidden;background:${t.soft};box-shadow:0 8px 22px rgba(40,52,90,.10);color:#1D2232">
      <div style="width:16px;background:${t.c}"></div>
      <div style="flex:1;padding:18px 18px 16px">
        <div style="font-weight:700;font-size:14px;color:${t.c}">${th(shop || 'คูปองส่วนลด')}</div>
        <div style="font-weight:700;font-size:28px;line-height:1.3;margin:4px 0">${th(v.title || 'ส่วนลด')}</div>
        ${v.detail ? `<div style="font-size:15.5px;color:#3A4156">${th(v.detail)}</div>` : ''}
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px">
          <span style="border:2px dashed ${t.c};border-radius:12px;padding:6px 14px;font-family:Inter,monospace;font-weight:700;font-size:20px;letter-spacing:.06em;background:#fff">${esc(v.code)}</span>
          <span style="font-size:14px;color:#565E75">${v.end ? 'ใช้ได้ถึง ' + esc(VoucherCard.date(v.end)) : 'ไม่มีวันหมดอายุ'}${v.min ? ' · ขั้นต่ำ ฿' + Number(v.min).toLocaleString('en-US') : ''}</span>
        </div></div></div>`;
  },
  date(s) { const m = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], d = new Date(s + 'T00:00:00'); return isNaN(d) ? s : d.getDate() + ' ' + m[d.getMonth()] + ' ' + (d.getFullYear() + 543); },
  async png(v, shop, t) {
    try { await document.fonts.load('700 40px "IBM Plex Sans Thai"'); await document.fonts.load('400 30px "IBM Plex Sans Thai"'); } catch (e) {}
    const W = 1080, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'), F = (w, s) => `${w} ${s}px "IBM Plex Sans Thai", sans-serif`;
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.fillStyle = '#F4F5F8'; g.fillRect(0, 0, W, H);
    rr(30, 30, W - 60, H - 60, 44); g.fillStyle = t.soft; g.fill();
    g.save(); rr(30, 30, W - 60, H - 60, 44); g.clip(); g.fillStyle = t.c; g.fillRect(30, 30, 36, H - 60); g.restore();
    const wrap = (text, x, y, maxW, lh, font, color, maxLines) => {
      g.font = font; g.fillStyle = color; const words = String(text || '').split(/ +/); let line = '', n = 0;
      for (const w of words) { const test = line ? line + ' ' + w : w; if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = test; }
      if (line) { g.fillText(line, x, y); y += lh; } return y;
    };
    let y = 120; g.textBaseline = 'alphabetic';
    g.font = F(700, 34); g.fillStyle = t.c; g.fillText(shop || 'คูปองส่วนลด', 110, y); y += 86;
    y = wrap(v.title || 'ส่วนลด', 110, y, W - 200, 82, F(700, 70), '#1D2232', 2);
    if (v.detail) y = wrap(v.detail, 110, y + 4, W - 200, 46, F(400, 34), '#3A4156', 2);
    g.font = F(400, 30); g.fillStyle = '#565E75';
    g.fillText((v.end ? 'ใช้ได้ถึง ' + this.date(v.end) : 'ไม่มีวันหมดอายุ') + (v.min ? ' · ขั้นต่ำ ฿' + Number(v.min).toLocaleString('en-US') : ''), 110, Math.min(H - 170, y + 6));
    const cy = Math.min(H - 150, y + 36);
    g.font = '700 46px Inter, monospace'; const cw = g.measureText(v.code).width + 60;
    rr(110, cy, cw, 82, 18); g.fillStyle = '#fff'; g.fill(); g.setLineDash([12, 9]); g.lineWidth = 4; g.strokeStyle = t.c; g.stroke(); g.setLineDash([]);
    g.fillStyle = '#1D2232'; g.fillText(v.code, 140, cy + 58);
    return c.toDataURL('image/png');
  }
};
