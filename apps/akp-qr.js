/*!
 * akp-qr.js — สร้าง QR พร้อมเพย์ พร้อมยอดเงิน (มาตรฐาน EMVCo แบบเดียวกับบอท AKP Pay)
 * ต้องโหลด qrcode-generator ก่อน: https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js
 * AKPQR.payload(id, amount) · AKPQR.svg(id, amount, size) · AKPQR.png(id, amount, title) → dataURL
 */
(function () {
  function crc16(s) {
    let crc = 0xFFFF;
    for (let i = 0; i < s.length; i++) { crc ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1); crc &= 0xFFFF; }
    return ('000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function payload(id, amount) {
    id = String(id || '').replace(/[^0-9]/g, '');
    if (id.length < 9) return '';
    const f = (tag, val) => tag + ('0' + val.length).slice(-2) + val;
    const acc = id.length >= 13 ? f('02', id) : f('01', ('0066' + id.replace(/^0/, '')).slice(-13));
    const amt = Number(amount) > 0 ? Number(amount).toFixed(2) : '';
    const p = f('00', '01') + f('01', amt ? '12' : '11') + f('29', f('00', 'A000000677010111') + acc) + f('58', 'TH') + f('53', '764') + (amt ? f('54', amt) : '') + '6304';
    return p + crc16(p);
  }
  function qr(text) { const q = window.qrcode(0, 'M'); q.addData(text); q.make(); return q; }
  window.AKPQR = {
    payload,
    ok: id => payload(id, 1) !== '',
    svg(id, amount, size) {
      const p = payload(id, amount); if (!p || !window.qrcode) return '';
      const q = qr(p), n = q.getModuleCount(), cell = (size || 240) / (n + 8);
      let r = '';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) r += `M${(x + 4) * cell} ${(y + 4) * cell}h${cell}v${cell}h-${cell}z`;
      const S = (n + 8) * cell;
      return `<svg viewBox="0 0 ${S} ${S}" width="${size || 240}" height="${size || 240}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="QR พร้อมเพย์"><rect width="${S}" height="${S}" fill="#fff"/><path d="${r}" fill="#1D2232"/></svg>`;
    },
    png(id, amount, title, sub) {
      const p = payload(id, amount); if (!p || !window.qrcode) return '';
      const q = qr(p), n = q.getModuleCount(), W = 720, H = 900, c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1D2232'; g.textAlign = 'center';
      g.font = '700 40px "IBM Plex Sans Thai", sans-serif'; g.fillText(title || 'สแกนจ่ายด้วยพร้อมเพย์', W / 2, 80);
      const cell = Math.floor(560 / n), off = (W - cell * n) / 2;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect(off + x * cell, 120 + y * cell, cell, cell);
      g.font = '700 52px Inter, sans-serif'; g.fillText('฿' + Number(amount).toLocaleString('en-US', {minimumFractionDigits: 0, maximumFractionDigits: 2}), W / 2, 120 + cell * n + 80);
      if (sub) { g.font = '400 30px "IBM Plex Sans Thai", sans-serif'; g.fillStyle = '#565E75'; g.fillText(sub, W / 2, 120 + cell * n + 130); }
      return c.toDataURL('image/png');
    }
  };
})();
