/* ข้อมูลตัวอย่างของ "รวมลิงก์ นายหน้า" (ใช้ทั้งหน้าจัดการ และหน้าสาธารณะในโหมดตัวอย่าง) */
window.LINKHUB_DEMO = function () {
  return {
    v: 1,
    profile: {name: 'ป้ายของดี by มายด์', bio: 'ของใช้ในบ้าน และสกินแคร์ ที่ใช้จริง รีวิวจริง กดลิงก์ไปร้านได้เลย', theme: 'slate'},
    cats: ['ของใช้ในบ้าน', 'สกินแคร์', 'แฟชั่น'],
    items: [
      {id: 'd1', title: 'หม้อทอดไร้น้ำมัน 5 ลิตร', url: 'https://shopee.co.th/', platform: 'shopee', cat: 'ของใช้ในบ้าน', price: 1290, comm: 6, end: new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10), img: '', pin: true, hide: false, note: 'ตัวที่ใช้ในคลิป'},
      {id: 'd2', title: 'เซรั่มวิตามินซี ผิวกระจ่างใส', url: 'https://www.lazada.co.th/', platform: 'lazada', cat: 'สกินแคร์', price: 359, comm: 12, end: '', img: '', pin: true, hide: false, note: ''},
      {id: 'd3', title: 'กล่องเก็บของ พับได้ 3 ใบ', url: 'https://shopee.co.th/', platform: 'shopee', cat: 'ของใช้ในบ้าน', price: 199, comm: 15, end: new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10), img: '', pin: false, hide: false, note: ''},
      {id: 'd4', title: 'กันแดดเนื้อบางเบา SPF50', url: 'https://www.tiktok.com/', platform: 'tiktok', cat: 'สกินแคร์', price: 289, img: '', pin: false, hide: false, note: ''},
      {id: 'd5', title: 'เสื้อเชิ้ต ลินิน โอเวอร์ไซซ์', url: 'https://www.lazada.co.th/', platform: 'lazada', cat: 'แฟชั่น', price: 450, img: '', pin: false, hide: false, note: ''}
    ]
  };
};
window.LINKHUB_THEMES = {
  slate: {name: 'ฟ้าหม่น', c: '#4F5F8F', soft: '#E2E6F1'},
  sage: {name: 'เขียวเสจ', c: '#4F7A6B', soft: '#E3EDE8'},
  rose: {name: 'ชมพูกลีบ', c: '#9A6268', soft: '#F3E7E8'},
  sand: {name: 'ทรายนวล', c: '#8A6D3F', soft: '#F2EBDD'}
};
window.LINKHUB_PLAT = {
  shopee: {t: 'Shopee', c: '#C9674F', soft: '#F6E6E1'},
  lazada: {t: 'Lazada', c: '#5A62A8', soft: '#E6E7F4'},
  tiktok: {t: 'TikTok Shop', c: '#3D4250', soft: '#E7E8EC'},
  other: {t: 'ร้านค้า', c: '#6E7A8C', soft: '#E9ECF1'}
};
window.LINKHUB_DETECT = function (url) {
  const u = String(url || '').toLowerCase();
  if (/shopee\.|shp\.ee/.test(u)) return 'shopee';
  if (/lazada\.|lzd\.co/.test(u)) return 'lazada';
  if (/tiktok\.com/.test(u)) return 'tiktok';
  return 'other';
};
