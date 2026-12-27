/* AKP — ติดตามการตลาดของหน้าอีบุ๊ก (Google Analytics 4: G-Z1EV02L2ND)
   ใส่ไฟล์นี้ไฟล์เดียว ได้ทั้งหมดนี้อัตโนมัติ:
   - page_view ทุกหน้า (ถ้าหน้านั้นยังไม่ได้ใส่ gtag เอง)
   - กดซื้อที่ Gumroad  → begin_checkout (มีชื่อเล่ม ราคา ภาษา)
   - กดลิงก์ LINE / สมัครรับข่าวทางอีเมล (Gumroad subscribe) → generate_lead
   - กดแชร์ LINE / Facebook / คัดลอกลิงก์ → share
   - ส่งต่อ utm_source / utm_medium / utm_campaign / utm_content / utm_term ที่ติดมากับลิงก์โฆษณา ไปถึงลิงก์ Gumroad
     (ยอดขายใน Gumroad จะบอกได้ว่ามาจากโฆษณาหรือโพสต์ไหน)
   หน้าเว็บเรียกเองได้: AKPTrack('ชื่อ event', {ข้อมูล}) */
(function () {
  const ID = 'G-Z1EV02L2ND';
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', ID);
    const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    (document.head || document.documentElement).appendChild(s);
  }
  const lang = () => window.AKP_BOOK_LANG || window.AKP_LANG || document.documentElement.lang || '';
  window.AKPTrack = (ev, p) => { try { gtag('event', ev, Object.assign({ page_lang: lang() }, p || {})); } catch (e) {} };
  (window.AKPQ || []).forEach(x => AKPTrack(x[0], x[1])); window.AKPQ = [];

  /* เก็บ utm จากลิงก์ที่ลูกค้ากดเข้ามา (ใช้ได้ตลอดการเข้าชมครั้งนั้น) */
  const KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  const q = new URLSearchParams(location.search), got = {};
  KEYS.forEach(k => { if (q.get(k)) got[k] = q.get(k).slice(0, 100); });
  try {
    if (Object.keys(got).length) sessionStorage.setItem('akp_utm', JSON.stringify(got));
    else Object.assign(got, JSON.parse(sessionStorage.getItem('akp_utm') || '{}'));
  } catch (e) {}

  /* สินค้าที่รู้จัก (ลิงก์ Gumroad → ชื่อเล่ม / ราคา USD) */
  const ITEMS = {
    yhykr: { id: 'rainbow-flipbook', name: 'A Letter from the Rainbow Bridge (Flipbook)', price: 39.9 },
    nzwglt: { id: 'rainbow-pdf', name: 'A Letter from the Rainbow Bridge (PDF)', price: 29.9 }
  };
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    let href = a.getAttribute('href') || '';
    if (/gumroad\.com\/(subscribe|follow)/i.test(href)) AKPTrack('generate_lead', { method: 'email_subscribe', item_id: a.getAttribute('data-notify') || '' });
    else if (/gumroad\.com\//i.test(href)) {
      const slug = (href.match(/\/l\/([^/?#]+)/) || [])[1] || '', it = ITEMS[slug] || { id: slug, name: slug, price: 0 };
      AKPTrack('begin_checkout', { currency: 'USD', value: it.price, items: [{ item_id: it.id, item_name: it.name, price: it.price }], link_url: href });
      if (Object.keys(got).length) {
        try {
          const u = new URL(href, location.href);
          Object.keys(got).forEach(k => { if (!u.searchParams.has(k)) u.searchParams.set(k, got[k]); });
          a.setAttribute('href', u.toString());
        } catch (x) {}
      }
    } else if (/social-plugins\.line\.me|lineit\/share/i.test(href)) AKPTrack('share', { method: 'line' });
    else if (/facebook\.com\/sharer/i.test(href)) AKPTrack('share', { method: 'facebook' });
    else if (/line\.me\//i.test(href)) AKPTrack('generate_lead', { method: 'line', link_text: (a.textContent || '').trim().slice(0, 60) });
  }, true);
  /* ปุ่มคัดลอกลิงก์ (ปุ่มที่มีคำว่า คัดลอกลิงก์ / Copy link) */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (b && /คัดลอกลิงก์|copy link/i.test(b.textContent || '')) AKPTrack('share', { method: 'copy_link' });
  }, true);
})();
