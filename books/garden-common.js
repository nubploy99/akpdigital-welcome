/* Memory Garden — ของใช้ร่วมกันของ garden.html และ garden-me.html
   ข้อความภาษาอังกฤษของทั้ง 2 หน้าอยู่ใน GEN ด้านล่าง (แปลเองด้วย gt() ไม่ส่งให้ lang.js
   เพื่อไม่ให้คำในเรื่องราว/จดหมายที่ลูกค้าเขียนเอง ถูกแปลทับไปด้วย) */
(function () {
  const G = window.AKPG = {};
  G.api = window.AKP_MW_API || '';
  G.line = '@akpdigital';
  G.en = () => window.AKP_LANG === 'en';
  /* คีย์ที่ลงท้าย ·xxx ใช้แยกคำไทยเดียวกันที่แปลต่างกัน (เช่น บันทึก = Diary / Save) · ภาษาไทยตัดท้ายออก */
  G.t = s => (G.en() && GEN[s] != null) ? GEN[s] : String(s).replace(/·\w+$/, '');
  G.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  G.$ = id => document.getElementById(id);
  G.lineLink = text => 'https://line.me/R/oaMessage/' + encodeURIComponent(G.line) + '/?' + encodeURIComponent(text);
  /* ไทย: ให้ตัดบรรทัดได้เฉพาะตรงช่องว่าง ไม่ให้คำหรือวลีขาดกลาง */
  G.nb = s => {
    s = G.t(s);
    if (G.en()) return G.esc(s);
    return String(s).split(' ').map(w => '<span class="nb">' + G.esc(w) + '</span>').join(' ');
  };
  G.date = d => {
    if (!d) return '';
    const x = new Date(String(d).length === 10 ? d + 'T12:00:00+07:00' : d);
    if (isNaN(x)) return '';
    return x.toLocaleDateString(G.en() ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  G.multiline = s => G.esc(s).replace(/\n/g, '<br>');
  G.post = async body => {
    const r = await fetch(G.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    return r.json();
  };
  G.token = {
    get: () => { try { return localStorage.getItem('akp_g_t') || ''; } catch (e) { return ''; } },
    set: v => { try { v ? localStorage.setItem('akp_g_t', v) : localStorage.removeItem('akp_g_t'); } catch (e) {} }
  };
  /* ย่อรูปในเครื่องก่อนส่ง (ด้านยาวสุด 1600px) */
  G.resize = (file, max = 1600) => new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(); };
    img.src = url;
  });
  G.THEMES = {
    rose:   { th: 'สวนกุหลาบ', en: 'Rose garden' },
    meadow: { th: 'ทุ่งดอกไม้ป่า', en: 'Wildflower meadow' },
    dusk:   { th: 'สวนยามเย็น', en: 'Evening garden' },
    sky:    { th: 'สวนฟ้าใส', en: 'Clear-sky garden' }
  };
  G.themeName = k => (G.THEMES[k] || G.THEMES.rose)[G.en() ? 'en' : 'th'];
  /* วันสำคัญของน้อง (วันนี้ตามเวลาไทย) */
  G.special = g => {
    const md = new Date(Date.now() + 7 * 36e5).toISOString().slice(5, 10);
    if (g.born && g.born.slice(5) === md) return 'born';
    if (g.kind === 'rainbow' && g.rainbow && g.rainbow.slice(5) === md) return 'rainbow';
    return '';
  };
  /* อายุน้อง และอีกกี่วันถึงวันเกิด (น้องที่ยังอยู่) */
  G.age = born => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(born || '')) return '';
    const now = new Date(Date.now() + 7 * 36e5), [y, m, d] = born.split('-').map(Number);
    let mo = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() + 1 - m) - (now.getUTCDate() < d ? 1 : 0);
    if (mo < 0) return '';
    const Y = Math.floor(mo / 12), M = mo % 12;
    if (G.en()) return [Y ? Y + (Y > 1 ? ' years' : ' year') : '', M ? M + (M > 1 ? ' months' : ' month') : '', !Y && !M ? 'under a month' : ''].filter(Boolean).join(' ') + ' old';
    return 'อายุ ' + ([Y ? Y + ' ปี' : '', M ? M + ' เดือน' : ''].filter(Boolean).join(' ') || 'ยังไม่ถึงเดือน');
  };
  G.toBirthday = born => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(born || '')) return -1;
    const now = new Date(Date.now() + 7 * 36e5), t0 = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const [, m, d] = born.split('-').map(Number);
    let nx = Date.UTC(now.getUTCFullYear(), m - 1, d); if (nx < t0) nx = Date.UTC(now.getUTCFullYear() + 1, m - 1, d);
    return Math.round((nx - t0) / 864e5);
  };
  let tt; G.toast = s => { const t = G.$('toast'); if (!t) return; t.textContent = s; t.style.display = 'block'; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 2600); };

  /* ---------- ข้อความภาษาอังกฤษ ---------- */
  const GEN = window.AKPG_EN = {
    /* เฉพาะหน้าสวน */
    'กำลังเปิดสวนของน้อง...': 'Opening the garden...',
    'ไม่พบสวนนี้': 'We couldn\u2019t find this garden',
    'ลิงก์อาจไม่ครบ หรือสวนนี้ถูกปิดไปแล้ว': 'The link may be incomplete, or this garden has been closed.',
    'สวนนี้เป็นสวนส่วนตัว': 'This garden is private',
    'เจ้าของสวนเปิดให้เห็นเฉพาะตัวเองค่ะ': 'Only its owner can visit for now.',
    'ไปที่ Memory Wall': 'Go to Memory Wall',
    'สวนตัวอย่าง': 'Sample garden',
    'นี่คือสวนตัวอย่าง ให้เห็นว่าสวนของน้องจะเป็นแบบไหน': 'This is a sample, to show what a little one\u2019s garden can look like',
    'สวนนี้ปลูกด้วยความรักจาก': 'Planted with love by',
    'เกิด': 'Born',
    'เรื่องราว': 'Story',
    'อัลบั้ม': 'Album',
    'จดหมาย': 'Letters',
    'สมุดเยี่ยม': 'Guestbook',
    'เรื่องราวของน้อง': 'Their story',
    'อัลบั้มของน้อง': 'Their album',
    'จดหมายถึงน้อง': 'Letters to them',
    'อ่านต่อ': 'Read more',
    'ย่อลง': 'Show less',
    'ฝากข้อความถึงน้อง': 'Leave a few words for them',
    'ชื่อของคุณ': 'Your name',
    'ข้อความถึงน้อง': 'Your message',
    'ฝากไว้ ♡': 'Leave it ♡',
    'กำลังส่ง...': 'Sending...',
    'ฝากข้อความแล้ว ขอบคุณที่แวะมาหาน้องนะ': 'Your words are here now. Thank you for visiting',
    'กรุณาใส่ชื่อและข้อความ': 'Please add your name and a message',
    'ส่งไม่สำเร็จ ลองใหม่อีกครั้งนะคะ': 'Couldn\u2019t send \u2014 please try again',
    'ยังไม่มีข้อความ เป็นคนแรกที่ฝากถึงน้องได้นะ': 'No messages yet \u2014 you could be the first to write',
    'สมุดเยี่ยมปิดอยู่': 'The guestbook is closed',
    'ส่งหัวใจให้น้อง': 'Send a heart',
    'จุดเทียนให้น้อง': 'Light a candle',
    'ส่งหัวใจให้น้องแล้ว ♡': 'Heart sent ♡',
    'จุดเทียนให้น้องแล้ว': 'Candle lit',
    'ส่งสวนของน้อง ให้คนที่รักน้องได้แวะมาด้วยกัน': 'Send this garden to everyone who loves them',
    'คัดลอกลิงก์': 'Copy link',
    'คัดลอกลิงก์แล้ว': 'Link copied',
    'การ์ดของน้อง': 'Their card',
    'บันทึกรูป': 'Save image',
    'แชร์การ์ด': 'Share card',
    'อยากมีสวนเล็กๆ แบบนี้ ให้น้องของคุณบ้างไหม': 'Would you like a little garden like this for your own?',
    'รู้จัก Memory Garden': 'About Memory Garden',
    'แก้ไขสวนนี้': 'Edit this garden',
    'สุขสันต์วันเกิดนะ': 'Happy birthday,',
    'วันนี้เป็นวันเกิดของน้อง ส่งหัวใจให้น้องสักดวงนะ': 'It\u2019s their birthday today \u2014 send them a little heart',
    'วันนี้คือวันที่น้องเดินทางไปรอที่สะพานสายรุ้ง': 'On this day, they went ahead to wait at the Rainbow Bridge',
    'จุดเทียนให้น้องสักดวง บอกน้องว่ายังคิดถึงเสมอ': 'Light a candle and tell them they\u2019re still missed',
    'ปิด': 'Close',
    'สวนนี้ยังไม่มีเรื่องราว': 'No story here yet',
    'บันทึก·diary': 'Diary',
    'บันทึกของน้อง': 'Their diary',
    'ฝากความรักถึงน้อง': 'Leave some love for them',
    'ยังไม่มีข้อความ เป็นคนแรกที่ฝากความรักถึงน้องได้นะ': 'No messages yet \u2014 you could be the first to send some love',
    'อีก {n} วันถึงวันเกิด': '{n} days until their birthday',
    'พรุ่งนี้วันเกิดน้อง': 'Their birthday is tomorrow',
    'สวนของน้องที่ยังอยู่': 'A garden for a little one still with us',
    'สวนของน้องที่สะพานสายรุ้ง': 'A garden for a little one at the Rainbow Bridge',
    'น้อง': '',
    /* เจ้าของสวน */
    'สวนของน้อง': 'Your garden',
    'เข้าสู่ Memory Garden': 'Sign in to Memory Garden',
    'ใส่อีเมลของคุณ เราจะส่งรหัส 6 หลักไปให้': 'Enter your email and we\u2019ll send you a 6-digit code',
    'อีเมล': 'Email',
    'ส่งรหัสให้ฉัน': 'Send me a code',
    'รหัส 6 หลักจากอีเมล': '6-digit code from your email',
    'เข้าสู่สวน': 'Enter',
    'ส่งรหัสไปที่': 'We sent a code to',
    'ไม่เห็นอีเมล ลองดูในกล่องจดหมายขยะนะคะ': 'Can\u2019t see it? Please check your spam folder',
    'ใช้อีเมลอื่น': 'Use another email',
    'อีเมลไม่ถูกต้อง': 'That email doesn\u2019t look right',
    'ขอรหัสบ่อยเกินไป ลองใหม่ในอีก 1 ชั่วโมง': 'Too many codes requested \u2014 please try again in an hour',
    'รหัสไม่ถูกต้อง': 'That code isn\u2019t right',
    'รหัสหมดอายุแล้ว ขอรหัสใหม่ได้เลย': 'The code has expired \u2014 please ask for a new one',
    'ใส่ผิดหลายครั้งเกินไป ขอรหัสใหม่ได้เลย': 'Too many tries \u2014 please ask for a new code',
    'ระบบยังไม่เปิดใช้งาน': 'The system isn\u2019t switched on yet',
    'ระบบขัดข้องชั่วคราว ลองใหม่อีกครั้งนะคะ': 'Something went wrong \u2014 please try again',
    'ออกจากระบบ': 'Sign out',
    'สวนของฉัน': 'My gardens',
    'สวนใหม่ ยังไม่ได้ตั้งชื่อ': 'New garden, not named yet',
    'ตลอดไป': 'Forever',
    'ถึง': 'Until',
    'ครบกำหนดแล้ว': 'Ended',
    'แก้ไข': 'Edit',
    'ดูสวน': 'View garden',
    'มีโค้ดสวนของน้อง': 'Have a garden code?',
    'ใส่โค้ดที่ได้จาก LINE หลังชำระเงิน': 'Enter the code you received on LINE after paying',
    'สร้างสวนใหม่': 'Plant a new garden',
    'ต่ออายุสวนของ': 'Renew the garden of',
    'ใช้โค้ด': 'Use code',
    'โค้ดไม่ถูกต้อง ตรวจตัวสะกดอีกครั้งนะคะ': 'That code isn\u2019t right \u2014 please check it again',
    'โค้ดนี้ถูกใช้ไปแล้ว': 'This code has already been used',
    'สร้างสวนให้น้องแล้ว ♡': 'Your garden is ready ♡',
    'ต่ออายุสวนแล้ว ♡': 'Garden renewed ♡',
    'ยังไม่มีสวน': 'No garden yet',
    'ปลูกสวนเล็กๆ ให้น้อง': 'Plant a little garden for them',
    'แบบครั้งเดียว อยู่ตลอดไป': 'One-time, forever',
    'แบบรายปี': 'Yearly',
    'สั่งซื้อผ่าน LINE ชำระด้วยพร้อมเพย์ แล้วรับโค้ดได้ทันที': 'Order on LINE, pay by PromptPay, and get your code right away',
    'กลับไปที่สวนทั้งหมด': 'Back to all gardens',
    'ข้อมูลน้อง': 'About them',
    'ตั้งค่า': 'Settings',
    'ชื่อน้อง': 'Their name',
    'ตอนนี้น้อง': 'Right now, they are',
    'ยังอยู่ข้างกัน': 'Still by my side',
    'รออยู่ที่สะพานสายรุ้ง': 'Waiting at the Rainbow Bridge',
    'วันเกิดน้อง': 'Birthday',
    'วันที่น้องไปรอที่สะพานสายรุ้ง': 'The day they went to the Rainbow Bridge',
    'ชื่อคนปลูกสวน (แสดงในหน้าสวน)': 'Planted by (shown on the garden)',
    'เช่น แม่พลอย': 'e.g. Mum',
    'วันสำคัญจะทำให้สวนแต่งดอกไม้ในวันนั้น และส่งอีเมลเตือนคุณตอนเช้า': 'On these days the garden is decorated, and we send you a gentle email that morning',
    'บันทึก': 'Save',
    'กำลังบันทึก...': 'Saving...',
    'บันทึกแล้ว': 'Saved',
    'เล่าเรื่องของน้อง': 'Tell their story',
    'น้องเป็นเด็กแบบไหน ชอบอะไร มีเรื่องไหนที่อยากเก็บไว้': 'What are they like? What do they love? What would you like to keep?',
    'ช่วงเวลาสำคัญ': 'Special moments',
    'เพิ่มช่วงเวลา': 'Add a moment',
    'เมื่อไหร่': 'When',
    'เช่น ฤดูร้อน 2562': 'e.g. Summer 2019',
    'หัวข้อ': 'Title',
    'เล่าสั้นๆ': 'A few words',
    'เพิ่มรูปน้อง': 'Add photos',
    'เลือกได้ทีละหลายรูป': 'You can pick several at once',
    'กำลังอัปโหลด': 'Uploading',
    'คำบรรยายรูป': 'Caption',
    'ตั้งเป็นรูปหน้าสวน': 'Use as cover',
    'รูปหน้าสวน': 'Cover',
    'ลบ': 'Delete',
    'ลบรูปนี้ไหม': 'Delete this photo?',
    'อัลบั้มเต็มแล้ว': 'The album is full',
    'ยังไม่มีรูป': 'No photos yet',
    'เขียนจดหมายใหม่': 'Write a new letter',
    'เขียนบันทึกใหม่': 'Write a new diary entry',
    'สุขภาพ': 'Health',
    'สมุดสุขภาพของน้อง': 'Health record',
    'เห็นเฉพาะคุณ ไม่แสดงในหน้าสวน': 'Only you can see this \u2014 it never appears on the garden',
    'เพิ่มรายการ': 'Add a record',
    'แก้ไขรายการ': 'Edit record',
    'วัคซีน': 'Vaccine',
    'ตรวจสุขภาพ': 'Check-up',
    'ยา / ถ่ายพยาธิ': 'Medicine / deworming',
    'อื่นๆ': 'Other',
    'วันที่': 'Date',
    'เช่น วัคซีนรวม 5 โรค': 'e.g. 5-in-1 vaccine',
    'คลินิก / โรงพยาบาล': 'Clinic / hospital',
    'หมายเหตุ': 'Notes',
    'นัดครั้งถัดไป': 'Next appointment',
    'รูปใบวัคซีน / ใบเสร็จ (ถ้ามี)': 'Photo of vaccine card / receipt (optional)',
    'เก็บรายการ': 'Save record',
    'ลบรายการนี้ไหม': 'Delete this record?',
    'ยังไม่มีบันทึกสุขภาพ': 'No health records yet',
    'นัดถัดไป': 'Next',
    'นัดที่ใกล้ที่สุด': 'Coming up',
    'วันนี้': 'Today',
    'อีก {n} วัน': 'In {n} days',
    'เลยนัดมาแล้ว': 'Overdue',
    'อีเมลเตือนนัดของน้อง': 'Appointment reminder emails',
    'ส่งอีเมลก่อนนัด 3 วัน และเช้าวันนัด เหมาะกับวันที่คุณไม่ได้อยู่บ้าน': 'An email 3 days before and on the morning of each appointment \u2014 handy when you\u2019re away',
    'เดือนของรูป': 'Month',
    'แก้ไขบันทึก': 'Edit diary entry',
    'วันนี้น้อง...': 'Today, they...',
    'เก็บบันทึก': 'Keep entry',
    'ลบบันทึกนี้ไหม': 'Delete this entry?',
    'ยังไม่มีบันทึก': 'No diary entries yet',
    'ใส่รูป': 'Add a photo',
    'เอารูปออก': 'Remove photo',
    'เช่น วันแรกที่มาอยู่บ้าน': 'e.g. Their first day home',
    'วันสำคัญจะทำให้สวนแต่งพิเศษในวันนั้น': 'On these days the garden is specially decorated',
    'เปลี่ยนสวนของน้องเป็นสวนที่สะพานสายรุ้งนะคะ รูป เรื่องราว และบันทึกทั้งหมดจะยังอยู่ครบ หน้าสวนจะเปลี่ยนเป็นโทนคิดถึง และปุ่มหัวใจจะเปลี่ยนเป็นจุดเทียน': 'This will turn their garden into a Rainbow Bridge garden. All photos, stories and diary entries stay. The garden takes on a gentler, remembering tone, and the heart button becomes a candle.',
    'หัวเรื่อง (ไม่ใส่ก็ได้)': 'Title (optional)',
    'ถึงน้อง...': 'Dear little one...',
    'ให้คนอื่นอ่านได้': 'Others can read it',
    'เก็บไว้อ่านคนเดียว': 'Just for me',
    'เก็บจดหมาย': 'Keep letter',
    'แก้ไขจดหมาย': 'Edit letter',
    'ยกเลิก': 'Cancel',
    'ลบจดหมายนี้ไหม': 'Delete this letter?',
    'ยังไม่มีจดหมาย': 'No letters yet',
    'ส่วนตัว': 'Private',
    'ทุกคนอ่านได้': 'Shared',
    'ซ่อน': 'Hide',
    'แสดง': 'Show',
    'ซ่อนอยู่': 'Hidden',
    'ข้อความที่ซ่อนไว้ จะไม่แสดงในหน้าสวน': 'Hidden messages don\u2019t appear on the garden',
    'ยังไม่มีใครฝากข้อความ': 'No messages yet',
    'ธีมสวน': 'Garden theme',
    'ใครเห็นสวนนี้ได้บ้าง': 'Who can visit',
    'ทุกคน': 'Everyone',
    'ทุกคนเข้าได้ และสวนอาจแสดงในหน้า Memory Wall': 'Anyone can visit, and it may appear on the Memory Wall',
    'เฉพาะคนที่มีลิงก์': 'Only people with the link',
    'ไม่แสดงที่ไหน คนที่คุณส่งลิงก์ให้เท่านั้นที่เข้าได้': 'Not listed anywhere \u2014 only people you send the link to',
    'เห็นคนเดียว': 'Only me',
    'เปิดได้เฉพาะตอนคุณเข้าสู่ระบบ': 'Opens only when you\u2019re signed in',
    'เปิดสมุดเยี่ยม': 'Open the guestbook',
    'ให้คนที่แวะมา ฝากข้อความถึงน้องได้': 'Let visitors leave a few words for them',
    'อีเมลวันสำคัญ': 'Special-day emails',
    'ส่งอีเมลเตือนในวันเกิดน้อง และวันที่น้องไปรอที่สะพานสายรุ้ง': 'A gentle email on their birthday and Rainbow Bridge day',
    'สมาชิก': 'Membership',
    'แบบครั้งเดียว อยู่ตลอดไป ไม่ต้องต่ออายุ': 'One-time \u2014 forever, nothing to renew',
    'แบบรายปี ถึงวันที่': 'Yearly, until',
    'ต่ออายุ': 'Renew',
    'เปลี่ยนเป็นแบบตลอดไป': 'Change to forever',
    'สวนรายปีของน้องครบกำหนดแล้ว': 'This yearly garden has ended',
    'หน้าสวนยังเปิดให้ทุกคนเข้ามาหาน้องได้ตามเดิม ต่ออายุเมื่อไหร่ ก็เพิ่มและแก้ไขได้อีกครั้ง': 'The garden stays open for everyone to visit. Renew whenever you\u2019re ready to add and edit again.',
    'สวนครบกำหนดแล้ว ต่ออายุก่อนแก้ไขนะคะ': 'This garden has ended \u2014 please renew to make changes',
    'ใส่โค้ดต่ออายุได้ที่หน้าสวนทั้งหมด': 'Enter a renewal code on the main page',
    'ชื่อน้องยังว่างอยู่': 'Their name is still empty',
    'แก้แล้วยังไม่ได้บันทึก ออกจากหน้านี้เลยไหม': 'You have unsaved changes. Leave anyway?'
  };
})();
