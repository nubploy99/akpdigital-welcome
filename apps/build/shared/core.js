/* AKP suite core: shared data, login, records, photos and BOQ maths for AKP หน้างาน / คุมงบ / การเงิน.
   Projects come from AKP BOQ (table projects / localStorage cms-boq-v1). Everything the new modules write
   goes to table records (one row per report, expense, bill ...) so the BOQ app and the site phone never overwrite each other. */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>window.crypto&&crypto.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36);
const r2=x=>Math.round((x+Number.EPSILON)*100)/100;
const fm=(x,d=2)=>(+x||0).toLocaleString('th-TH',{minimumFractionDigits:d,maximumFractionDigits:d});
const fq=x=>(+x||0).toLocaleString('th-TH',{maximumFractionDigits:2});
const num=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:0};
const ds=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const today=()=>ds(new Date());
const addDays=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return ds(new Date(y,m-1,d+n))};
const MTH=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const thDate=s=>{if(!s)return'';const[y,m,d]=s.split('-').map(Number);return d+' '+MTH[m-1]+' '+(y+543)};
const thMonth=k=>{const[y,m]=k.split('-').map(Number);return MTH[m-1]+' '+String(y+543).slice(2)};
const DOW=['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
const thDay=s=>{const[y,m,d]=s.split('-').map(Number);return 'วัน'+DOW[new Date(y,m-1,d).getDay()]+'ที่ '+thDate(s)};
const pct=x=>(+x||0).toLocaleString('th-TH',{maximumFractionDigits:1});
function bahtText(n){n=r2(Math.abs(n));const b=Math.floor(n),s=Math.round((n-b)*100);
 const D=['','หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า'],U=['','สิบ','ร้อย','พัน','หมื่น','แสน'];
 const rd=(x,ed)=>{const t=String(x),L=t.length;let o='';for(let i=0;i<L;i++){const k=+t[i],p=L-i-1;if(!k)continue;if(p===1&&k===1)o+='สิบ';else if(p===1&&k===2)o+='ยี่สิบ';else if(p===0&&k===1&&(L>1||ed))o+='เอ็ด';else o+=D[k]+U[p]}return o};
 const full=(x,ed)=>x<1e6?rd(x,ed):full(Math.floor(x/1e6),false)+'ล้าน'+rd(x%1e6,true);
 if(!b&&!s)return'ศูนย์บาทถ้วน';return(b?full(b,false)+'บาท':'')+(s?full(s,false)+'สตางค์':'ถ้วน')}

/* ---------- BOQ maths (same rules as AKP BOQ) ---------- */
const CATS=['งานเตรียมการและรื้อถอน','งานโครงสร้าง','งานสถาปัตยกรรม','งานสุขภัณฑ์และอุปกรณ์','งานระบบไฟฟ้าและแสงสว่าง','งานระบบประปาและสุขาภิบาล','งานระบบปรับอากาศ','งานตกแต่งภายในและบิวท์อิน','งานภายนอกและภูมิทัศน์','ค่าใช้จ่ายหน้างานทั่วไป'];
const FF=[[.5,1.3073],[1,1.3049],[2,1.3034],[5,1.3002],[10,1.2942],[15,1.2519],[20,1.2516],[25,1.2247],[30,1.2163],[40,1.2159],[50,1.2158],[60,1.2050],[70,1.2049],[80,1.2048],[90,1.2047],[100,1.2046],[150,1.2012],[200,1.2011],[250,1.2010],[300,1.1950],[350,1.1837],[400,1.1835],[500,1.1834]];
function factorF(cost){const m=cost/1e6;if(m<=.5)return FF[0][1];if(m>500)return 1.1787;for(let i=1;i<FF.length;i++)if(m<=FF[i][0]){const[a,fa]=FF[i-1],[b,fb]=FF[i];return fa+(fb-fa)*(m-a)/(b-a)}return 1.1834}
function line(it){const q=num(it.qty),w=num(it.waste)/100;const m=q*num(it.mat)*(1+w),l=q*num(it.lab);return{m,l,t:m+l}}
function totals(p){let m=0,l=0;const cats=(p.cats||[]).map(c=>{let cm=0,cl=0;(c.items||[]).forEach(it=>{const x=line(it);cm+=x.m;cl+=x.l});m+=cm;l+=cl;return{id:c.id,name:c.name,m:cm,l:cl,t:cm+cl,n:(c.items||[]).length}});return{m,l,direct:m+l,cats}}
function pricing(p){const t=totals(p),pr=p.pricing||{mode:'mk',oh:10,ct:3,pf:15,vat:false};let k;
 if(pr.mode==='ff')k=factorF(t.direct)/1.07;else k=1+(num(pr.oh)+num(pr.ct)+num(pr.pf))/100;
 let net=0;(p.cats||[]).forEach(c=>(c.items||[]).forEach(it=>{const w=num(it.waste)/100,q=num(it.qty);net+=r2(q*r2(num(it.mat)*(1+w)*k))+r2(q*r2(num(it.lab)*k))}));
 net=r2(net);const vat=pr.vat?r2(net*.07):0;return{...t,k,net,vat,grand:r2(net+vat)}}
const contractGrand=p=>{const R=p.revs||[];return R.length?R[R.length-1].grand:pricing(p).grand};
const vatOn=p=>!!(p.pricing&&p.pricing.vat);
function coTot(p,co){const vat=vatOn(p);let add=0,ded=0,cost=0;(co.items||[]).forEach(x=>{const a=r2(num(x.q)*num(x.sell));const c=num(x.q)*num(x.cost);if(x.t==='-'){ded+=a;cost-=c}else{add+=a;cost+=c}});const net=r2(add-ded);const v=vat?r2(net*.07):0;return{add:r2(add),ded:r2(ded),net,vat:v,grand:r2(net+v),cost}}
const coApproved=p=>(p.cos||[]).filter(c=>c.st==='อนุมัติแล้ว');
function payAmounts(pay,grand){const L=pay.map(x=>r2(grand*num(x.p)/100));const s=pay.reduce((a,x)=>a+num(x.p),0);if(Math.abs(s-100)<.001&&L.length)L[L.length-1]=r2(grand-L.slice(0,-1).reduce((a,b)=>a+b,0));return L}
const contractTotal=p=>r2(contractGrand(p)+coApproved(p).reduce((s,c)=>s+coTot(p,c).grand,0));
const costBudget=p=>totals(p).direct+coApproved(p).reduce((s,c)=>s+coTot(p,c).cost,0);

/* ---------- state ---------- */
const CFG=window.AKP_CONFIG||{};
const SB=CFG.supabaseUrl&&CFG.supabaseAnonKey&&window.supabase?window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey):null;
const S={store:'local',user:null,comps:[],cid:null,admin:true,crew:false,ro:false,company:{},projects:[],recs:[],cur:null,mod:null,name:'',pending:0};
const LSB='cms-boq-v1',LSR='akp-rec-v1',LSO='akp-outbox-v1';
const lsJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||'null')??d}catch{return d}};
const lsW=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
try{S.name=localStorage.getItem('akp-name')||''}catch{}
try{S.cur=localStorage.getItem('akp-cur')}catch{}

const MODS=[
 {k:'home',n:'หน้ารวม',href:'../home/index.html'},
 {k:'approve',n:'อนุมัติ',href:'../approve/index.html'},
 {k:'dash',n:'แดชบอร์ด',href:'../dash/index.html'},
 {k:'crm',n:'ลูกค้า',href:'../crm/index.html'},
 {k:'boq',n:'BOQ',href:'../app/index.html',ext:'https://claude.ai/artifact/DSdqxotoYofUmKFQZr8ZK6'},
 {k:'price',n:'คลังราคา',href:'../price/index.html'},
 {k:'contract',n:'สัญญา',href:'../contract/index.html'},
 {k:'plan',n:'แผนงาน',href:'../plan/index.html'},
 {k:'site',n:'หน้างาน',href:'../site/index.html'},
 {k:'buy',n:'จัดซื้อ',href:'../buy/index.html'},
 {k:'crew',n:'ทีมช่าง',href:'../crew/index.html'},
 {k:'budget',n:'คุมงบ',href:'../budget/index.html'},
 {k:'finance',n:'การเงิน',href:'../finance/index.html'},
 {k:'handover',n:'ส่งมอบ',href:'../handover/index.html'}];
const LOGO='<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="2" y="2" width="36" height="36" rx="9" fill="#3A281B"/><path d="M11 28V18l9-7 9 7v10" fill="none" stroke="#C9A066" stroke-width="2.6" stroke-linejoin="round"/><path d="M15 23h10M15 27h10" stroke="#fff" stroke-width="2"/></svg>';

/* ---------- small UI ---------- */
function toast(t){let e=$('#toast');if(!e){e=document.createElement('div');e.id='toast';e.className='toast';e.setAttribute('role','status');document.body.appendChild(e)}e.textContent=t;e.classList.add('on');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('on'),2600)}
let dlg=null;
function openDlg(title,html,onClose){if(!dlg){dlg=document.createElement('dialog');dlg.innerHTML='<div class="dh"><h3 id="dlgT"></h3><button class="ib" id="dlgX" aria-label="ปิด">✕</button></div><div class="db" id="dlgB"></div>';document.body.appendChild(dlg);dlg.querySelector('#dlgX').onclick=()=>closeDlg();dlg.addEventListener('close',()=>{const f=dlg._oc;dlg._oc=null;if(f)f()})}
 dlg.querySelector('#dlgT').textContent=title;const B0=dlg.querySelector('#dlgB');B0.onclick=B0.onchange=B0.oninput=null;B0.innerHTML=html;dlg._oc=onClose||null;try{if(!dlg.open)dlg.showModal()}catch{dlg.setAttribute('open','')}hydrate(dlg);return dlg.querySelector('#dlgB')}
function closeDlg(){if(dlg&&dlg.open)dlg.close()}
/* yes/no inside the page (confirm() is blocked in artifacts) */
function ask(q,yes='ตกลง',danger){return new Promise(ok=>{let done=false;const b=openDlg('ยืนยัน',`<p>${q}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-a="n">ยกเลิก</button><button class="btn ${danger?'d':'g'}" data-a="y">${esc(yes)}</button></div>`,()=>{if(!done)ok(false)});b.onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;done=true;closeDlg();ok(a.dataset.a==='y')}})}
/* ask for a short text (reason for a rejection etc.) inside the page; resolves null when closed */
function askText(q,ph,yes='ตกลง',need){return new Promise(ok=>{let done=false;const b=openDlg('ใส่เหตุผล',`<p>${q}</p><label class="f"><span class="sr" style="position:absolute;left:-9999px">เหตุผล</span><textarea id="askT" style="min-height:70px" placeholder="${esc(ph||'')}"></textarea></label><div class="row" style="justify-content:flex-end"><button class="btn" data-a="n">ยกเลิก</button><button class="btn d" data-a="y">${esc(yes)}</button></div>`,()=>{if(!done)ok(null)});setTimeout(()=>b.querySelector('#askT')?.focus(),50);
 b.onclick=e=>{const a=e.target.closest('[data-a]');if(!a)return;const v=b.querySelector('#askT').value.trim();if(a.dataset.a==='y'&&need&&!v){toast('ใส่เหตุผลสั้น ๆ ให้คนขอรู้ว่าต้องแก้อะไร');return}done=true;closeDlg();ok(a.dataset.a==='y'?v:null)}})}
async function saveFile(filename,data){const w=window.claude;const d=w&&w.use?await w.use('downloads').catch(()=>null):null;
 if(d){try{await d.save({filename,data});toast('บันทึกไฟล์แล้ว')}catch(e){if(e&&e.code!=='declined')toast('บันทึกไฟล์ไม่ได้ในหน้านี้')}return}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;document.body.appendChild(a);a.click();a.remove()}catch{toast('บันทึกไฟล์ไม่ได้ในหน้านี้')}}
const safe=s=>String(s||'').replace(/[\\/:*?"<>|]+/g,' ').trim().slice(0,60)||'AKP';
async function copyText(t){try{await navigator.clipboard.writeText(t);toast('คัดลอกแล้ว ไปวางใน LINE ได้เลย');return true}catch{toast('คัดลอกไม่ได้ กดค้างที่ข้อความแล้วคัดลอกเอง');return false}}

/* ---------- documents (same layout as AKP BOQ) ---------- */
function docHead(p,title,en,meta){const co=S.company;const logo=co.logo?`<img src="${esc(co.logo)}" alt="" style="height:54px;width:auto;max-width:170px;object-fit:contain">`:'';
 return`<div class="qh"><div class="ql">${logo}<div><div class="cn">${esc(co.name||'ชื่อบริษัท (ตั้งค่าในโปรแกรม BOQ)')}</div><div class="ca">${esc([co.addr,co.phone?'โทร '+co.phone:'',co.email,co.tax?'เลขประจำตัวผู้เสียภาษี '+co.tax+(co.branch?' ('+co.branch+')':''):''].filter(Boolean).join('\n'))}</div></div></div>
 <div class="qt"><h1>${title}</h1><div class="en">${en}</div><table>${meta.map(([k,v])=>`<tr><td>${k}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table></div></div>
 ${p?`<div class="cust"><div><b>ลูกค้า</b> ${esc(p.customer||'-')}</div><div><b>โทร</b> ${esc(p.phone||'-')}</div><div><b>งาน</b> ${esc(p.name)}</div><div><b>สถานที่</b> ${esc(p.site||'-')}</div>${p.caddr?`<div style="grid-column:1/-1"><b>ที่อยู่ลูกค้า</b> ${esc(p.caddr)}</div>`:''}${p.ctax?`<div style="grid-column:1/-1"><b>เลขประจำตัวผู้เสียภาษีลูกค้า</b> ${esc(p.ctax)}</div>`:''}</div>`:''}`}
const sig=(a,b)=>`<div class="sig"><div>${a}<br>วันที่ ........../........../..........</div><div>${b}<br>วันที่ ........../........../..........</div></div>`;
const foot=()=>`<div class="ft">${esc(S.company.name||'')} · จัดทำด้วยโปรแกรม AKP</div>`;
async function fontData(f){try{const b=await (await fetch('../app/fonts/'+f)).arrayBuffer();let s='';const u=new Uint8Array(b);for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return'data:font/woff2;base64,'+btoa(s)}catch{return null}}
let qcss=null;
async function docCss(){if(qcss)return qcss;try{const t=await (await fetch('../shared/core.css')).text();qcss=t.slice(t.indexOf('/* printable'))}catch{qcss=''}return qcss}
/* show a document in a dialog with a download button (prints to PDF from the downloaded file) */
function showDoc(title,inner,filename){const b=openDlg(title,`<div class="row"><button class="btn g" data-a="dl">ดาวน์โหลด แล้วพิมพ์เป็น PDF</button><span class="muted small">เปิดไฟล์ที่ได้ แล้วกดปุ่มพิมพ์ด้านบนของไฟล์</span></div><div class="paper"><div class="zq">${inner}</div></div>`);
 const fit=()=>{const z=b.querySelector('.zq'),q=z&&z.firstElementChild;if(!q)return;const w=b.querySelector('.paper').clientWidth-28;const s=Math.min(1,w/794);q.style.transform=`scale(${s})`;z.style.height=(q.offsetHeight*s)+'px'};requestAnimationFrame(fit);
 b.onclick=e=>{if(e.target.closest('[data-a=dl]'))dlDoc(inner,title,filename)}}
async function dlDoc(inner,title,filename){toast('กำลังเตรียมไฟล์…');saveFile(filename,await docFile(inner,title,true))}
/* one self-contained document page (fonts and photos inside); print button optional */
async function docFile(inner,title,pb){const[rg,bd,css]=await Promise.all([fontData('lineseed-th-Rg.woff2'),fontData('lineseed-th-Bd.woff2'),docCss()]);
 const ff=rg&&bd?`@font-face{font-family:"LINE Seed Sans TH";src:url(${rg}) format("woff2");font-weight:400 500}@font-face{font-family:"LINE Seed Sans TH";src:url(${bd}) format("woff2");font-weight:600 800}`:'';
 // photos stored online become data: so the file works offline
 const box=document.createElement('div');box.innerHTML=inner;for(const im of box.querySelectorAll('img[data-ph]')){try{im.src=await toDataURL(await photoUrl(im.dataset.ph))}catch{}im.removeAttribute('data-ph')}
 const html=`<!DOCTYPE html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&display=swap" rel="stylesheet"><style>${ff}body{margin:0;background:#d8d2c6;padding:24px 0}.pb{text-align:center;margin-bottom:16px;font-family:sans-serif}.pb button{font:700 15px sans-serif;padding:10px 22px;border-radius:99px;border:0;background:#C9A066;cursor:pointer}${css}@page{size:A4;margin:0}@media print{body{background:#fff;padding:0}.pb{display:none}.q{box-shadow:none;width:auto;min-height:0}.q .it tr{break-inside:avoid}}</style></head><body>${pb?'<div class="pb"><button onclick="print()">พิมพ์ หรือบันทึกเป็น PDF</button></div>':''}${box.innerHTML}</body></html>`;
 return html}

/* ---------- photos ---------- */
async function shrink(file,max=1600,q=.72){const u=URL.createObjectURL(file);try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u});
 const sc=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*sc);c.height=Math.round(im.naturalHeight*sc);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 return await new Promise(ok=>c.toBlob(ok,'image/jpeg',q))}finally{URL.revokeObjectURL(u)}}
const blobURL=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(b)});
async function toDataURL(src){if(!src||src.startsWith('data:'))return src;return blobURL(await (await fetch(src)).blob())}
/* a picked photo becomes a ref: "data:..." in the trial mode, "sb:<path>" once uploaded to Supabase storage */
async function addPhoto(file,pid){const local=S.store!=='sb';const b=await shrink(file,local?900:1600,local?.6:.72);
 if(local)return blobURL(b);
 const path=`${S.cid}/${pid||'company'}/${uid()}.jpg`;
 try{const r=await SB.storage.from('site').upload(path,b,{contentType:'image/jpeg',upsert:false});if(r.error)throw r.error;return 'sb:'+path}
 catch(e){if(!navigator.onLine||/fetch|network/i.test(String(e&&e.message||e))){const d=await blobURL(b);outPush({t:'up',path,d});return 'sb:'+path}throw e}}
const signed={};
async function photoUrl(ref){if(!ref)return'';if(!ref.startsWith('sb:'))return ref;const path=ref.slice(3);const ob=lsJ(LSO,[]).find(o=>o.t==='up'&&o.path===path);if(ob)return ob.d;
 if(signed[path]&&signed[path].t>Date.now())return signed[path].u;const r=await SB.storage.from('site').createSignedUrl(path,6*3600);if(r.error)throw r.error;signed[path]={u:r.data.signedUrl,t:Date.now()+5*3600e3};return r.data.signedUrl}
/* render <img data-ph="ref"> anywhere, then call hydrate(root) */
function hydrate(root){(root||document).querySelectorAll('img[data-ph]:not([src])').forEach(im=>{photoUrl(im.dataset.ph).then(u=>{if(u)im.src=u}).catch(()=>{im.alt='โหลดรูปไม่ได้'})})}
document.addEventListener('click',e=>{const im=e.target.closest('img[data-ph]');if(!im||im.closest('.q')||e.target.closest('[data-noview]'))return;openDlg('รูปหน้างาน',`<img src="${esc(im.src)}" alt="" style="width:100%;height:auto;border-radius:10px">`)});

/* ---------- outbox: site phones lose signal, nothing typed should be lost ---------- */
function outPush(o){const L=lsJ(LSO,[]);if(o.t==='rec')for(let i=L.length-1;i>=0;i--)if(L[i].t==='rec'&&L[i].row.id===o.row.id)L.splice(i,1);L.push(o);if(!lsW(LSO,L))toast('เครื่องเต็ม เก็บรายการรอส่งไม่ได้');syncBadge()}
let flushing=false;
/* ask the server to send LINE messages for this record (it decides what, and never sends twice); only when the company linked LINE */
const NOTIFYK=['expense','insp','adv','pr','issue','report','claim','contract'];
function notify(id){if(S.store!=='sb'||(!S.lineOn&&!S.crew))return;const r=S.recs.find(x=>x.id===id);if(r&&!NOTIFYK.includes(r.kind))return;SB.functions.invoke('line-notify',{body:{record_id:id}}).catch(()=>{})}
async function flush(){if(S.store!=='sb'||flushing||!navigator.onLine)return;let L=lsJ(LSO,[]);if(!L.length)return;flushing=true;
 try{while(L.length){const o=L[0];
  if(o.t==='up'){const b=await (await fetch(o.d)).blob();const r=await SB.storage.from('site').upload(o.path,b,{contentType:'image/jpeg',upsert:true});if(r.error)throw r.error}
  else if(o.t==='rec'){const r=await SB.from('records').upsert(o.row);if(r.error)throw r.error;notify(o.row.id)}
  else if(o.t==='del'){const r=await SB.from('records').delete().eq('id',o.id);if(r.error)throw r.error}
  L=lsJ(LSO,[]);L.shift();lsW(LSO,L)}
  toast('ส่งข้อมูลที่ค้างไว้ครบแล้ว')}catch(e){}finally{flushing=false;syncBadge()}}
function syncBadge(){const n=S.store==='sb'?lsJ(LSO,[]).length:0;S.pending=n;const e=$('#sync');if(!e)return;
 e.textContent=S.store==='local'?'โหมดทดลองในเครื่อง':n?`รอส่ง ${n} รายการ (ไม่มีสัญญาณ)`:'บันทึกแล้ว';e.classList.toggle('warn',!!n)}
window.addEventListener('online',flush);setInterval(flush,30000);

/* ---------- records ---------- */
const recOut=r=>({id:r.id,company_id:S.cid,project_id:r.project_id||null,module:r.module,kind:r.kind,d:r.d||null,status:r.status||null,data:r.data||{}});
function recs(kind,pid){return S.recs.filter(r=>(!kind||r.kind===kind)&&(pid===undefined||r.project_id===pid))}
/* crew trial mode holds a filtered copy: write one record into the full list */
const lsMerge=r=>{const L=lsJ(LSR,{}).recs||[];const i=L.findIndex(x=>x.id===r.id);if(i>=0)L[i]=r;else L.push(r);return L};
async function saveRec(r){r.id=r.id||uid();r.data=r.data||{};const now=new Date().toISOString();r.updated_at=now;if(!r.created_at){r.created_at=now;r.data.by=r.data.by||S.name||(S.user&&S.user.email||'').split('@')[0]||'ผู้ใช้'}
 const i=S.recs.findIndex(x=>x.id===r.id);if(i>=0)S.recs[i]=r;else S.recs.push(r);
 if(S.store==='local'){if(!lsW(LSR,{recs:S.crew?lsMerge(r):S.recs}))toast('พื้นที่ในเบราว์เซอร์เต็ม ลองลบรูปเก่าออก หรือเชื่อมระบบออนไลน์');return r}
 if(S.ro){toast('หมดช่วงใช้งาน การแก้ไขจะไม่ถูกบันทึก');return r}
 const row=recOut(r);
 try{if(!navigator.onLine)throw new Error('offline');const q=await SB.from('records').upsert(row);if(q.error)throw q.error;notify(r.id)}
 catch(e){const m=String(e&&e.message||e);if(m==='offline'||/fetch|network/i.test(m))outPush({t:'rec',row});else{toast('บันทึกไม่สำเร็จ: '+thErr(m));throw e}}
 syncBadge();return r}
async function delRec(r){S.recs=S.recs.filter(x=>x.id!==r.id);if(S.store==='local'){lsW(LSR,{recs:S.crew?(lsJ(LSR,{}).recs||[]).filter(x=>x.id!==r.id):S.recs});return}
 try{const q=await SB.from('records').delete().eq('id',r.id);if(q.error)throw q.error}catch(e){const m=String(e&&e.message||e);if(/fetch|network/i.test(m)||!navigator.onLine)outPush({t:'del',id:r.id});else toast('ลบไม่สำเร็จ: '+thErr(m))}}

/* ---------- things every module needs ---------- */
const P=()=>S.projects.find(p=>p.id===S.cur);
const activeWorkers=()=>recs('worker').filter(w=>!w.data.off).sort((a,b)=>String(a.data.name).localeCompare(String(b.data.name),'th'));
const worker=id=>S.recs.find(r=>r.id===id&&r.kind==='worker');
const otRate=w=>num(w.data.ot)||r2(num(w.data.rate)/8*1.5);
/* labour cost of one attendance sheet */
function attCost(a){return(a.data.rows||[]).reduce((s,x)=>{const w=worker(x.w);const rate=num(x.rate??(w&&w.data.rate));const ot=num(x.otr??(w?otRate(w):rate/8*1.5));return s+num(x.s)*rate+num(x.ot)*ot},0)}
/* latest progress per BOQ category from daily reports, and overall % weighted by cost */
function progress(p){const t=totals(p);const last={};recs('report',p.id).slice().sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:(a.created_at<b.created_at?-1:1)).forEach(r=>{Object.entries(r.data.prog||{}).forEach(([k,v])=>{last[k]=num(v)})});
 let w=0,done=0;t.cats.forEach(c=>{const wt=c.t>0?c.t:num(((p.cats||[]).find(x=>x.id===c.id)||{}).w);if(wt<=0)return;w+=wt;done+=wt*(last[c.id]||0)/100});return{cat:last,all:w?Math.round(done/w*100):0,any:Object.keys(last).length>0}}
/* money spent on a project: approved expenses + labour from attendance + legacy entries typed in AKP BOQ */
function spend(p){const ex=recs('expense',p.id).filter(e=>e.status!=='no');const ok=ex.filter(e=>e.status!=='req');
 const byCat={};const add=(c,v)=>{byCat[c]=(byCat[c]||0)+v};ok.forEach(e=>add(e.data.c||'oth',exBase(e)));
 (p.actual||[]).forEach(a=>add(a.c||'oth',num(a.amt)));
 // subcontract work that passed inspection is a cost from the day it passed
 let sub=0;recs('insp',p.id).filter(i=>i.status==='ok').forEach(i=>{const j=jobOf(i);const v=inspGross(i);sub+=v;add(j&&j.data.c||'oth',v)});
 // goods received against a purchase order
 let mat2=0;recs('recv',p.id).forEach(r=>{const v=recvValue(r);mat2+=v;const pr=S.recs.find(x=>x.id===r.data.pr);(pr&&pr.data.items||[]).forEach((it,k)=>{const q=num((r.data.q||[])[k]);if(q)add(it.c||'oth',q*itemPrice(pr,k))})});
 const lab=recs('att',p.id).reduce((s,a)=>s+attCost(a),0);
 const mat=Object.values(byCat).reduce((a,b)=>a+b,0);
 return{byCat,lab,sub,exp:mat,total:mat+lab,pend:ex.filter(e=>e.status==='req').reduce((s,e)=>s+exBase(e),0),pendN:ex.filter(e=>e.status==='req').length}}
/* ---------- requests that wait for an owner's decision ---------- */
const jobOf=i=>S.recs.find(x=>x.id===i.data.job&&x.kind==='job');
const subOf=id=>S.recs.find(x=>x.id===id&&x.kind==='sub');
function inspGross(i){const j=jobOf(i);if(!j)return num(i.data.amt);const st=(j.data.stages||[])[i.data.stage];return r2(num(i.data.amt)||num(j.data.amt)*num(st&&st.pct)/100)}
/* price per unit of item k in the chosen quote, VAT taken out when the shop charges VAT */
function itemPrice(pr,k){const q=(pr.data.quotes||[])[pr.data.pick??-1];if(!q)return 0;const v=num((q.p||[])[k]);return q.vat?r2(v/1.07):v}
const prTotal=pr=>{const q=(pr.data.quotes||[])[pr.data.pick??-1];if(!q)return 0;const t=(pr.data.items||[]).reduce((s,it,k)=>s+num(it.q)*num((q.p||[])[k]),0);return r2(t+num(q.ship))};
const recvValue=r=>{const pr=S.recs.find(x=>x.id===r.data.pr);if(!pr)return 0;return(pr.data.items||[]).reduce((s,it,k)=>s+num((r.data.q||[])[k])*itemPrice(pr,k),0)};
/* advance money given to a subcontractor (job) or a worker, minus what was already taken back */
function advLeft(o){const A0=recs('adv').filter(a=>a.status==='ok'&&a.data.paid&&(o.job?a.data.job===o.job:a.data.w===o.w)).reduce((s,a)=>s+num(a.data.amt),0);
 const back=o.job?recs('insp').filter(i=>i.data.job===o.job&&i.data.pay).reduce((s,i)=>s+num(i.data.pay.adv),0):recs('wage').reduce((s,g)=>s+(g.data.rows||[]).filter(x=>x.w===o.w).reduce((a,x)=>a+num(x.adv),0),0);return r2(A0-back)}

/* money for one passed inspection: retention kept, tax withheld, advance taken back */
function inspPay(i){const j=jobOf(i);const g=inspGross(i);const ret=r2(g*num(j&&j.data.ret)/100);const wht=r2(g*num(j&&j.data.whr)/100);const adv=Math.max(0,Math.min(advLeft({job:i.data.job}),g-ret-wht));return{g,ret,wht,adv,net:r2(g-ret-wht-adv)}}
const CHK={0:['รื้อถอนครบตามรายการ','ขนเศษวัสดุออกเรียบร้อย','ไม่ทำความเสียหายกับส่วนที่เก็บไว้'],1:['ขนาดและตำแหน่งตรงตามแบบ','เหล็กเสริมครบตามแบบก่อนเท','ผิวคอนกรีตไม่เป็นโพรง'],2:['ระดับเรียบ เคาะไม่เป็นโพรง','ยาแนวเต็ม แนวตรง','พื้นเอียงลงท่อระบายน้ำ','สีเรียบ ไม่เป็นคราบ'],3:['ติดตั้งแน่น ไม่โยก','ทดลองใช้งานได้ ไม่รั่วซึม','ซิลิโคนเรียบร้อย'],4:['ทดสอบทุกจุดใช้งานได้','เบรกเกอร์กันดูดตัดได้','สายไฟเก็บในท่อเรียบร้อย'],5:['ทดสอบแรงดันน้ำไม่รั่ว','น้ำทิ้งไหลสะดวก ไม่ย้อน','ท่อยึดแน่น มีที่ดักกลิ่น'],6:['เครื่องเย็นปกติ ไม่มีเสียงดัง','ท่อน้ำทิ้งไม่รั่ว','หุ้มฉนวนท่อน้ำยาครบ'],7:['ขนาดตรงตามแบบ','บานเปิดปิดสนิท','ขอบเรียบ ไม่มีรอย'],8:['ระดับและความลาดถูกต้อง','ไม่มีน้ำขัง'],9:['เก็บความสะอาดหน้างาน']};
const COMMON=['งานตรงตามแบบและสเปกที่ตกลง','เก็บความสะอาดหลังทำงาน'];
function checklistFor(p,c){const i=(p.cats||[]).findIndex(x=>x.id===c);return(CHK[i]||[]).concat(COMMON)}

const REQK=['expense','insp','adv','pr'];
const pendingAll=()=>S.recs.filter(r=>REQK.includes(r.kind)&&r.status==='req');
/* approved but not yet paid: inspections passed, advances approved, purchase orders not paid */
const toPay=()=>S.recs.filter(r=>r.status==='ok'&&((r.kind==='expense'&&r.data.pay==='own'&&!r.data.reimb)||(r.kind==='insp'&&!r.data.pay)||(r.kind==='adv'&&!r.data.paid)||(r.kind==='pr'&&!r.data.paid&&r.data.po)));
function logStep(r,act,note){r.data.log=(r.data.log||[]).concat([{at:new Date().toISOString(),by:S.name||(S.user&&S.user.email)||'ผู้ใช้',act,note:note||''}])}
/* approve or reject one request: status, who and when, the reason, and a line in its history */
async function decideRec(r,ok,reason){r.status=ok?'ok':'no';const by=S.name||(S.user&&S.user.email)||'ผู้ใช้';r.data.dec={by,at:new Date().toISOString(),reason:reason||''};if(ok)r.data.okby=by;else r.data.reason=reason||'';
 const L={expense:['อนุมัติ','ไม่อนุมัติ'],insp:['ตรวจผ่าน','ไม่ผ่าน'],adv:['อนุมัติเบิก','ไม่อนุมัติ'],pr:['อนุมัติซื้อ','ไม่อนุมัติ']}[r.kind]||['อนุมัติ','ไม่อนุมัติ'];logStep(r,ok?L[0]:L[1],reason);await saveRec(r);return r}
/* short text for LINE about one request */
function lineText(r){const p=S.projects.find(x=>x.id===r.project_id);const who=r.data.by||'';const st=r.status==='req'?'รออนุมัติ':r.status==='ok'?'อนุมัติแล้ว':'ไม่อนุมัติ';
 const what=r.kind==='expense'?`ขอเบิก ${r.data.what||''} ${fm(num(r.data.amt))} บาท`:r.kind==='insp'?`ขอตรวจงาน ${(jobOf(r)||{data:{}}).data.title||''} งวด ${num(r.data.stage)+1} ${fm(inspGross(r))} บาท`:r.kind==='adv'?`ขอเบิกล่วงหน้า ${fm(num(r.data.amt))} บาท ${r.data.why||''}`:r.kind==='pr'?`ขอซื้อ ${(r.data.items||[]).map(x=>x.n).join(', ')}${prTotal(r)?' '+fm(prTotal(r))+' บาท':''}`:'';
 return`[${st}] ${what}\nโครงการ: ${p?p.name:'-'}\nโดย: ${who} ${thDate(r.d||today())}${r.data.reason&&r.status==='no'?'\nเหตุผล: '+r.data.reason:''}`}
/* the company price list (shared with AKP BOQ); null means the built-in starting list */
async function saveCatalog(list){S.catalog=list;if(S.store==='local'){const b=lsJ(LSB,{});b.catalog=list;return lsW(LSB,b)}
 if(!S.admin){toast('แก้คลังราคาได้เฉพาะเจ้าของหรือแอดมิน');return false}const r=await SB.from('companies').update({catalog:list}).eq('id',S.cid);if(r.error){toast('บันทึกไม่ได้: '+thErr(r.error));return false}return true}
/* a new project for AKP BOQ, the same shape AKP BOQ makes (used by CRM when a lead becomes a job) */
async function newProject(f){const n=S.projects.length+1,d=today();const p={id:uid(),name:f.name||'โครงการใหม่',customer:f.customer||'',phone:f.phone||'',site:f.site||'',area:'',date:d,valid:30,status:'ร่าง',
 no:'QT-'+String(new Date().getFullYear()+543).slice(2)+String(new Date().getMonth()+1).padStart(2,'0')+'-'+String(n).padStart(3,'0'),pricing:{mode:'mk',oh:10,ct:3,pf:15,vat:false},qstyle:'split',kind:f.kind||'renov',
 pay:[{t:'มัดจำเมื่อเซ็นสัญญา',p:30},{t:'งวดที่ 2',p:30},{t:'งวดที่ 3',p:30},{t:'เมื่อส่งมอบงาน',p:10}],plans:[],na:{},terms:'ราคานี้รวมค่าวัสดุและค่าแรงตามรายการที่ระบุ\nงานที่เพิ่มหรือลดจากรายการนี้ คิดตามใบสั่งงานเพิ่ม-ลด ที่ลูกค้าอนุมัติเป็นลายลักษณ์อักษร\nสี รุ่น และยี่ห้อวัสดุ เป็นไปตามที่ตกลงกันก่อนเริ่มงาน',
 cats:CATS.map(n=>({id:uid(),name:n,items:[]})),updated:Date.now(),lead:f.lead||null};
 if(S.store==='local'){const b=lsJ(LSB,{projects:[]});b.projects=(b.projects||[]).concat([p]);lsW(LSB,b);S.projects.push(p);return p}
 const r=await SB.from('projects').insert({id:p.id,company_id:S.cid,name:p.name,data:p});if(r.error){toast('สร้างโครงการไม่ได้: '+thErr(r.error));return null}S.projects.push(p);return p}
/* finger signature box: returns {get():dataURL|'' , clear()} */
function sigPad(cv){const c=cv.getContext('2d');const R=()=>{const w=cv.clientWidth||600,h=cv.clientHeight||160;cv.width=w*2;cv.height=h*2;c.scale(2,2);c.lineWidth=2.2;c.lineCap='round';c.lineJoin='round';c.strokeStyle='#14213D'};R();let on=false,used=false,last=null;
 const pt=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 cv.style.touchAction='none';cv.onpointerdown=e=>{on=true;used=true;last=pt(e);cv.setPointerCapture(e.pointerId)};cv.onpointermove=e=>{if(!on)return;const q=pt(e);c.beginPath();c.moveTo(...last);c.lineTo(...q);c.stroke();last=q};cv.onpointerup=cv.onpointercancel=()=>{on=false};
 return{get:()=>used?cv.toDataURL('image/png'):'',clear:()=>{c.clearRect(0,0,cv.width,cv.height);used=false}}}
const thTime=iso=>{try{const d=new Date(iso);return thDate(ds(d))+' '+d.toLocaleTimeString('th-TH',{hour:'2-digit',minute:'2-digit'})}catch{return''}};
const trail=r=>(r.data.log||[]).length?`<ol class="trail">${r.data.log.map(l=>`<li><b>${esc(l.act)}</b> · ${esc(l.by)} · ${esc(thTime(l.at))}${l.note?`<br><span class="muted">${esc(l.note)}</span>`:''}</li>`).join('')}</ol>`:'';
/* cost of an expense without the VAT we can claim back */
const exBase=e=>r2(num(e.data.amt)-num(e.data.vat));
/* installments + approved change orders, with status from finance records (falls back to what AKP BOQ saved) */
function bills(p){const g=contractGrand(p),A=payAmounts(p.pay||[],g);const L=(p.pay||[]).map((x,i)=>({key:'pay'+i,no:i+1,label:'งวดที่ '+(i+1),desc:x.t,pct:num(x.p),amt:A[i]}));
 coApproved(p).forEach(c=>{const t=coTot(p,c);if(t.grand>0)L.push({key:'co'+c.id,no:c.no,co:true,label:'งานเพิ่ม CO'+String(c.no).padStart(2,'0'),desc:c.title||'งานเพิ่มตามใบสั่งงาน',amt:t.grand})});
 const vat=vatOn(p);
 return L.map(b=>{const rec=recs('bill',p.id).find(r=>r.data.key===b.key);const old=(p.bill||{})[b.key]||{};const st=rec?rec.data:{inv:old.inv,paid:old.paid,method:old.method};
  const pre=vat?r2(b.amt/1.07):b.amt;const v=r2(b.amt-pre);const w=p.wht?r2(pre*.03):0;return{...b,pre,vat:v,wht:w,net:r2(b.amt-w),st,rec}})}
function billNo(p,b,kind){const k=b.co?'C'+String(b.no||0).padStart(2,'0'):'P'+String(b.no).padStart(2,'0');return(kind==='rc'?'RC-':'IV-')+String(p.no||'').replace(/^QT-/,'')+'-'+k}
const EXT={mat:'ค่าวัสดุ',lab:'ค่าแรงเหมา/ช่างนอก',eq:'เช่าเครื่องมือ/ขนส่ง',oth:'อื่นๆ'};
const PAYM={float:'เงินสำรองหน้างาน',own:'ออกเงินเองก่อน ขอคืน',co:'บริษัทโอนจ่ายเอง'};
const catName=(p,id)=>id==='co'?'งานเพิ่ม-ลด':id==='oth'||!id?'อื่นๆ นอก BOQ':((p.cats||[]).find(c=>c.id===id)||{}).name||'อื่นๆ นอก BOQ';
const catOptions=(p,sel)=>(p.cats||[]).map(c=>`<option value="${esc(c.id)}"${c.id===sel?' selected':''}>${esc(c.name)}</option>`).join('')+`<option value="co"${sel==='co'?' selected':''}>งานเพิ่ม-ลด</option><option value="oth"${sel==='oth'?' selected':''}>อื่นๆ นอก BOQ</option>`;
/* petty cash the foreman holds */
function floatBal(p){const tops=recs('float',p.id).reduce((s,r)=>s+num(r.data.amt),0);const used=recs('expense',p.id).filter(e=>e.data.pay==='float'&&e.status!=='no').reduce((s,e)=>s+num(e.data.amt),0);return{tops,used,bal:tops-used}}



/* ---------- form pieces shared by every page ---------- */
const thumbs=(L,n)=>L&&L.length?`<div class="thumbs" style="margin-top:6px">${L.slice(0,n||12).map(r=>`<img data-ph="${esc(r)}" alt="รูป" loading="lazy">`).join('')}</div>`:'';
function photoBox(list,id){id=id||'phs';return`<div class="thumbs" id="${id}">${list.map((r,i)=>`<span class="t"><img data-ph="${esc(r)}" alt="รูปที่ ${i+1}" data-noview="1"><button type="button" data-rm="${i}" aria-label="เอารูปออก">✕</button></span>`).join('')}<label class="add">+ รูป<input type="file" accept="image/*" multiple hidden></label></div>`}
function bindPhotos(box,list,pid,id){id=id||'phs';const el=()=>box.querySelector('#'+id);const redraw=()=>{el().outerHTML=photoBox(list,id);hydrate(box);bind()};
 const bind=()=>{el().querySelector('input[type=file]').onchange=async e=>{const fs=[...e.target.files];if(!fs.length)return;toast('กำลังย่อรูป '+fs.length+' รูป…');for(const f of fs){try{list.push(await addPhoto(f,pid))}catch(err){toast('ใส่รูปไม่ได้: '+(err.message||err))}}redraw()};
  el().querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{list.splice(+b.dataset.rm,1);redraw()})};bind()}
const seg=(name,opts,cur)=>`<div class="seg" data-seg="${name}">${Object.entries(opts).map(([k,v])=>`<button type="button" data-k="${esc(k)}" aria-pressed="${String(k)===String(cur)}">${esc(v)}</button>`).join('')}</div>`;
function bindSeg(box,store){box.querySelectorAll('[data-seg]').forEach(s=>s.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b)return;store[s.dataset.seg]=b.dataset.k;s.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b))}))}
const projName=id=>(S.projects.find(p=>p.id===id)||{}).name||'';
const statusChip=r=>{const I=r.kind==='insp';return r.status==='req'?`<span class="chip warn">${I?'รอตรวจ':'รออนุมัติ'}</span>`:r.status==='no'?`<span class="chip bad">${I?'ไม่ผ่าน':'ไม่อนุมัติ'}</span>`:r.status==='ok'?`<span class="chip ok">${I?'ตรวจผ่าน':'อนุมัติแล้ว'}</span>`:''};
/* hash actions: other pages open a form here with ../crew/index.html#insp */
const hashAct=()=>String(location.hash||'').slice(1);
const clearHash=()=>{try{history.replaceState(null,'',location.pathname+location.search)}catch{location.hash=''}};

/* ---------- schedule (AKP แผนงาน) ---------- */
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const dayDiff=(a,b)=>Math.round((pd(b)-pd(a))/864e5);
const planOf=p=>recs('plan',p.id)[0]||null;
function cal(p){const pl=planOf(p);const sun=pl?pl.data.sun!==false:true;const hol=new Set((pl&&pl.data.hol)||[]);
 const work=d=>!(sun&&pd(d).getDay()===0)&&!hol.has(d);
 const nextWork=d=>{let x=d,i=0;while(!work(x)&&i++<60)x=addDays(x,1);return x};
 const endOf=(st,n)=>{let x=nextWork(st),k=1,i=0;while(k<Math.max(1,n)&&i++<4000){x=addDays(x,1);if(work(x))k++}return x};
 const between=(a,b)=>{if(b<a)return 0;let n=0,x=a,i=0;while(x<=b&&i++<4000){if(work(x))n++;x=addDays(x,1)}return n};
 return{work,nextWork,endOf,between,sun}}
function schedule(p){const C=cal(p);const T=recs('task',p.id).slice().sort((a,b)=>(num(a.data.order)-num(b.data.order))||(a.created_at<b.created_at?-1:1));const pr=progress(p);const td=today();
 const byId={};T.forEach(t=>byId[t.id]=t);const memo={};
 const st=t=>{if(memo[t.id])return memo[t.id];memo[t.id]={s:t.data.start||td,e:t.data.start||td};const dep=t.data.dep&&byId[t.data.dep];let s0=t.data.start||planOf(p)?.data.start||td;
  if(dep&&dep.id!==t.id){const pe=st(dep).e;s0=C.nextWork(addDays(pe,1+num(t.data.lag)))}s0=C.nextWork(s0);const e=C.endOf(s0,num(t.data.days)||1);return memo[t.id]={s:s0,e}};
 const rows=T.map(t=>{const{s,e}=st(t);const n=Math.max(1,num(t.data.days)||1);const prog=t.data.c&&pr.cat[t.data.c]!==undefined?pr.cat[t.data.c]:num(t.data.pct);
  const exp=td<s?0:td>e?100:Math.min(100,C.between(s,td)/n*100);
  const lateDays=prog<100&&td>e?C.between(addDays(e,1),td):0;const behind=prog<100&&exp-prog>=20;
  const status=prog>=100?'done':lateDays?'late':behind?'behind':td<s?'wait':'doing';
  return{t,id:t.id,name:t.data.name,c:t.data.c,s,e,n,prog,exp,lateDays,status,auto:!!(t.data.c&&pr.cat[t.data.c]!==undefined)}});
 const W=rows.reduce((a,r)=>a+r.n,0);const act=W?rows.reduce((a,r)=>a+r.n*r.prog,0)/W:0,exp=W?rows.reduce((a,r)=>a+r.n*r.exp,0)/W:0;
 const start=rows.length?rows.map(r=>r.s).sort()[0]:null,end=rows.length?rows.map(r=>r.e).sort().pop():null;
 const total=start?C.between(start,end):0;const behindDays=Math.max(0,Math.round((exp-act)/100*total));
 return{rows,start,end,act,exp,total,behindDays,today:rows.filter(r=>r.s<=td&&r.e>=td&&r.prog<100),cal:C}}


/* build a first plan from the BOQ: categories in the usual site order, systems in parallel, length by labour cost */
const PHASES=[[0],[1],[4,5,6],[2],[3,7],[8]];
function genTasks(p,start,days){const t=totals(p);const cats=t.cats.map((c,i)=>({...c,i})).filter(c=>c.n>0&&c.i!==9&&c.t>0);const w=c=>c.l>0?c.l:c.t*.4;
 const ph=PHASES.map(ix=>cats.filter(c=>ix.includes(c.i))).filter(x=>x.length).concat(cats.filter(c=>!PHASES.flat().includes(c.i)&&c.i!==9).map(c=>[c]));
 const pw=ph.map(g=>Math.max(...g.map(w)));const W=pw.reduce((a,b)=>a+b,0)||1;const usable=Math.max(ph.length,days-1);
 const out=[];let prev=null,o=0;ph.forEach((g,k)=>{const pdays=Math.max(1,Math.round(usable*pw[k]/W));const mx=Math.max(...g.map(w));let longest=null;
  g.forEach(c=>{const n=Math.max(1,Math.round(pdays*w(c)/mx));const task={id:uid(),name:c.name,c:c.id,days:n,start,dep:prev?prev.id:'',order:++o};out.push(task);if(!longest||n>longest.days)longest=task});prev=longest});
 out.push({id:uid(),name:'ตรวจรับและส่งมอบงาน',c:'',days:1,start,dep:prev?prev.id:'',order:++o,pct:0});return out}

/* ---------- login (shared with AKP BOQ: same Supabase, same session on the same website) ---------- */
function thErr(m){m=String(m||'');if(/Invalid login/i.test(m))return'อีเมลหรือรหัสผ่านไม่ถูกต้อง';if(/already registered/i.test(m))return'อีเมลนี้สมัครแล้ว ลองเข้าสู่ระบบ';if(/at least 6|Password should/i.test(m))return'รหัสผ่านต้องยาวอย่างน้อย 6 ตัว';if(/row-level|permission|42501/i.test(m))return'ไม่มีสิทธิ์ทำรายการนี้ (หมดช่วงใช้งาน หรือยังไม่ได้เปิดโปรแกรมนี้)';if(/fetch|network/i.test(m))return'ไม่มีสัญญาณอินเทอร์เน็ต';if(/records|relation/i.test(m))return'ฐานข้อมูลยังไม่ได้อัปเดต ให้ผู้ดูแลรันไฟล์ schema ใหม่';return m}
function compState(c){if(!c)return{ok:true};if(c.plan==='active'&&(!c.paid_until||new Date(c.paid_until)>new Date()))return{ok:true,paid:true};if(c.plan==='trial'&&new Date(c.trial_ends)>new Date())return{ok:true,trial:true,left:Math.max(0,Math.ceil((new Date(c.trial_ends)-new Date())/864e5))};return{ok:false}}
const hasMod=(c,m)=>!c||!Array.isArray(c.modules)||['home','approve'].includes(m)||c.modules.includes(m);
function authView(mode,msg){const main=$('#main');const f=(id,l,t='text',ac='')=>`<label class="f">${l}<input id="${id}" type="${t}" autocomplete="${ac}" required></label>`;
 main.innerHTML=`<div class="authw"><form class="authc" id="authf"><div class="logo" style="color:var(--ch)">${LOGO}<div>${esc(S.modName)}<small>ผลิตภัณฑ์ของ AKP Digital</small></div></div>
 ${mode==='onboard'?`<h2>ตั้งชื่อบริษัท</h2>${f('acn','ชื่อบริษัทหรือร้าน')}`:`<h2>${mode==='up'?'สมัครใช้งาน':'เข้าสู่ระบบ'}</h2><p class="muted small">ใช้บัญชีเดียวกับโปรแกรม AKP ทุกตัว</p>${f('aem','อีเมล','email','email')}${f('apw','รหัสผ่าน','password',mode==='up'?'new-password':'current-password')}`}
 ${msg?`<p class="amsg err">${esc(msg)}</p>`:''}<button class="btn d w" type="submit">${mode==='onboard'?'เริ่มใช้งาน':mode==='up'?'สมัครและทดลองใช้ฟรี':'เข้าสู่ระบบ'}</button>
 ${mode==='onboard'?'':`<button class="btn w" type="button" id="aswap">${mode==='up'?'มีบัญชีแล้ว เข้าสู่ระบบ':'ยังไม่มีบัญชี สมัครใช้งาน'}</button>`}</form></div>`;
 const sw=$('#aswap');if(sw)sw.onclick=()=>authView(mode==='up'?'in':'up');
 $('#authf').onsubmit=async e=>{e.preventDefault();const bt=e.target.querySelector('[type=submit]');bt.disabled=true;
  try{if(mode==='onboard'){const r=await SB.rpc('create_company',{p_name:$('#acn').value.trim()});if(r.error)throw r.error;try{localStorage.setItem('akp-cid',r.data)}catch{}return afterLogin(S.user)}
   const em=$('#aem').value.trim(),pw=$('#apw').value;const r=mode==='up'?await SB.auth.signUp({email:em,password:pw}):await SB.auth.signInWithPassword({email:em,password:pw});if(r.error)throw r.error;
   if(!r.data.session)return authView('in','สมัครแล้ว เปิดอีเมลแล้วกดลิงก์ยืนยัน จากนั้นกลับมาเข้าสู่ระบบ');await afterLogin(r.data.user)}
  catch(err){authView(mode,thErr(err.message||err))}}}
async function afterLogin(user){S.user=user;S.store='sb';$('#main').innerHTML='<p class="wrap sec muted">กำลังโหลดข้อมูลบริษัท…</p>';
 try{await SB.rpc('accept_invites')}catch{}
 const r=await SB.from('members').select('role,company_id,companies(*)').eq('user_id',user.id);
 if(r.error){$('#main').innerHTML=`<p class="wrap sec amsg err">${esc(thErr(r.error.message))}</p>`;return}
 S.comps=(r.data||[]).filter(x=>x.companies).map(x=>({...x.companies,role:x.role}));
 if((r.data||[]).some(x=>x.role==='crew'&&!x.companies)){const k=await SB.rpc('crew_companies');(k.data||[]).forEach(c=>{if(!S.comps.find(x=>x.id===c.id))S.comps.push({...c,role:'crew'})})}if(!S.comps.length)return authView('onboard');
 let cid=null;try{cid=localStorage.getItem('akp-cid')}catch{}if(!S.comps.find(c=>c.id===cid))cid=S.comps[0].id;await loadCompany(cid)}
async function loadCompany(cid){const c=S.comps.find(x=>x.id===cid);S.cid=cid;try{localStorage.setItem('akp-cid',cid)}catch{}
 S.admin=c.role==='owner'||c.role==='admin';S.crew=c.role==='crew';document.body.classList.toggle('crew',S.crew);S.ro=!compState(c).ok;S.company={...(c.settings||{}),name:c.name};S.catalog=Array.isArray(c.catalog)&&c.catalog.length?c.catalog:null;
 if(crewBlock())return;
 if(!hasMod(c,S.mod)&&S.mod!=='home'){$('#main').innerHTML=`<div class="wrap empty"><h2>${esc(c.name)} ยังไม่ได้เปิดใช้ ${esc(S.modName)}</h2><p class="muted">โปรแกรม AKP ซื้อแยกเป็นตัวได้ ติดต่อ AKP Digital เพื่อเปิดใช้โปรแกรมนี้ ข้อมูลโครงการเดิมใช้ต่อได้ทันที</p><a class="btn g" href="https://akpdigital.com">ติดต่อ AKP Digital</a></div>`;return}
 S.lineOn=false;if(!S.crew)SB.from('line_targets').select('id',{count:'exact',head:true}).eq('company_id',cid).then(r=>{S.lineOn=!!r.count}).catch(()=>{});
 await reload();boot2()}
async function reload(){if(S.store==='local'){const b=lsJ(LSB,{});S.projects=(b.projects||[]).filter(p=>p&&p.cats);S.company=b.company||{};S.catalog=Array.isArray(b.catalog)&&b.catalog.length?b.catalog:null;S.recs=(lsJ(LSR,{}).recs)||[];
  S.crew=localStorage.getItem('akp-crew')==='1';S.admin=!S.crew;document.body.classList.toggle('crew',S.crew);if(S.crew)crewLocal();return}
 const[a,b,w]=await Promise.all([S.crew?SB.rpc('crew_projects',{cid:S.cid}):SB.from('projects').select('id,data,updated_at').eq('company_id',S.cid),SB.from('records').select('*').eq('company_id',S.cid).order('created_at'),S.crew?SB.rpc('crew_workers',{cid:S.cid}):Promise.resolve({data:[]})]);
 if(a.error)toast(thErr(a.error.message));if(b.error)toast(thErr(b.error.message));
 S.projects=(a.data||[]).map(x=>({...x.data,id:x.id}));S.recs=b.data||[];if(S.crew)S.recs=S.recs.filter(x=>x.kind!=='worker').concat((w.data||[]).map(x=>({id:x.id,project_id:null,module:'site',kind:'worker',d:null,status:null,data:x.data,created_at:'',updated_at:''})));
 // keep what is still waiting to be sent visible
 lsJ(LSO,[]).forEach(o=>{if(o.t==='rec'){const i=S.recs.findIndex(x=>x.id===o.row.id);const r={...o.row,updated_at:new Date().toISOString(),created_at:(S.recs[i]||{}).created_at||new Date().toISOString()};if(i>=0)S.recs[i]=r;else S.recs.push(r)}if(o.t==='del')S.recs=S.recs.filter(x=>x.id!==o.id)})}

/* ---------- page shell ---------- */
/* ---------- crew role: site staff who must not see money ---------- */
const CREW_MODS=['home','approve','plan','site','handover'];
const CREWK=['report','att','issue','plan','task','defect','claim'];
/* trial mode copy of what the database gives a crew account (crew_projects / crew_workers / records policy) */
function crewLocal(){S.projects=S.projects.map(p=>{const t=totals(p);return{id:p.id,name:p.name,customer:p.customer,site:p.site,status:p.status,kind:p.kind,demo:p.demo,updated:p.updated,cats:(p.cats||[]).map(c=>{const x=t.cats.find(y=>y.id===c.id);return{id:c.id,name:c.name,items:[],w:t.direct?Math.round(x.t/t.direct*1000)/10:0}})}});S.catalog=null;
 const me=S.name||'ผู้ใช้';S.recs=S.recs.filter(r=>CREWK.includes(r.kind)||r.kind==='worker'||(r.data&&r.data.by===me)).map(r=>r.kind==='worker'?{...r,data:{name:r.data.name,trade:r.data.trade,off:r.data.off}}:r);
 const c=S.company||{};S.company={name:c.name,addr:c.addr,phone:c.phone,tax:c.tax}}
function crewBlock(){if(!S.crew||CREW_MODS.includes(S.mod))return false;renderFn=()=>{};$('#main').innerHTML=`<div class="wrap empty"><h2>บัญชีช่างใช้หน้านี้ไม่ได้</h2><p class="muted">บัญชีช่างใช้ได้เฉพาะ หน้างาน แผนงาน ส่งมอบ และดูสถานะคำขอของตัวเอง</p><a class="btn g" href="../site/index.html">ไปหน้างาน</a>${S.store==='local'?' <button class="btn" id="crewTg">กลับเป็นมุมมองเจ้าของ</button>':''}</div>`;navCrew();return true}
function navCrew(){if(!S.crew)return;document.querySelectorAll('nav.mods [data-mod]').forEach(a=>{if(!CREW_MODS.includes(a.dataset.mod))a.remove()})}
let renderFn=()=>{};
function shell(){const items=MODS.map(m=>`<a href="${m.href}" data-mod="${m.k}"${m.k===S.mod?' aria-current="page"':''}>${m.n}</a>`).join('');
 document.body.insertAdjacentHTML('afterbegin',`<header class="top"><div class="wrap"><a class="logo" href="../home/index.html">${LOGO}<div>${esc(S.modName)}<small id="sync" class="sync"></small></div></a><div class="pick"><label class="sr" for="proj" style="position:absolute;left:-9999px">โครงการ</label><select id="proj" aria-label="เลือกโครงการ" hidden></select><button class="acct" id="acct" hidden></button></div></div></header><nav class="mods" aria-label="โปรแกรม AKP"><div class="wrap">${items}</div></nav>`);
 // BOQ link: same website when deployed together; inside the artifact viewer it opens the AKP BOQ artifact
 const bq=document.querySelector('[data-mod=boq]');fetch('../app/index.html',{method:'HEAD'}).then(r=>{if(!r.ok)throw 0}).catch(()=>{bq.href=MODS[1].ext;bq.target='_blank';bq.rel='noopener'});
 $('#proj').onchange=e=>{S.cur=e.target.value;try{localStorage.setItem('akp-cur',S.cur)}catch{}renderFn()};
 $('#acct').onclick=openAcct}
function renderPick(){const s=$('#proj');if(!s)return;s.hidden=['home','approve','dash','crm','price'].includes(S.mod)||!S.projects.length;if(!S.projects.find(p=>p.id===S.cur))S.cur=S.projects.slice().sort((a,b)=>(b.updated||0)-(a.updated||0))[0]?.id||null;
 s.innerHTML=S.projects.slice().sort((a,b)=>(b.updated||0)-(a.updated||0)).map(p=>`<option value="${esc(p.id)}"${p.id===S.cur?' selected':''}>${esc(p.name)}${p.customer?' · '+esc(p.customer):''}</option>`).join('');
 const a=$('#acct');a.hidden=S.store!=='sb';if(S.store==='sb'){const c=S.comps.find(x=>x.id===S.cid);a.textContent=c?c.name:'บัญชี'}syncBadge();navBadge()}
function navBadge(){const l=document.querySelector('nav.mods [data-mod=approve]');if(!l)return;const n=pendingAll().length+(S.admin?toPay().length:0);l.innerHTML='อนุมัติ'+(n?` <span class="nb">${n}</span>`:'')}
function openAcct(){const b=openDlg('บัญชีของฉัน',`<p>เข้าสู่ระบบด้วย <b>${esc(S.user?.email||'')}</b></p>${S.admin?'<button class="btn" data-a="team">ทีมงานและสิทธิ์</button>':''}<label class="f">ชื่อที่แสดงในรายงาน<input id="nmx" value="${esc(S.name)}" placeholder="เช่น หัวหน้าช่าง"></label>${S.comps.length>1?`<div class="grid2">${S.comps.map(c=>`<button class="btn${c.id===S.cid?' d':''}" data-cp="${esc(c.id)}">${esc(c.name)}</button>`).join('')}</div>`:''}<div class="row sp"><button class="btn red" data-a="out">ออกจากระบบ</button><button class="btn g" data-a="ok">บันทึก</button></div>`);
 b.onclick=async e=>{const t=e.target.closest('[data-a],[data-cp]');if(!t)return;if(t.dataset.cp){closeDlg();$('#main').innerHTML='<p class="wrap sec muted">กำลังโหลด…</p>';await loadCompany(t.dataset.cp);return}
  if(t.dataset.a==='team'){openTeam();return}if(t.dataset.a==='out'){closeDlg();await SB.auth.signOut();location.reload()}if(t.dataset.a==='ok'){setName($('#nmx').value);closeDlg()}}}
/* team and roles (owner/admin/member/crew); the same tables AKP BOQ uses for invitations */
const ROLE={owner:'เจ้าของ',admin:'ผู้ดูแล (อนุมัติได้)',member:'ทีมงานออฟฟิศ (เห็นตัวเลข ขอได้ อนุมัติไม่ได้)',crew:'ช่าง (ไม่เห็นตัวเลขเงิน)'};
async function openTeam(){if(S.store!=='sb'){openDlg('ทีมงานและสิทธิ์',`<p>เมื่อเชื่อมระบบออนไลน์แล้ว เจ้าของเชิญคนเข้าทีมด้วยอีเมล และเลือกสิทธิ์ได้ 4 แบบ</p><ul>${Object.values(ROLE).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="muted small">ในโหมดทดลองนี้ กด "ลองดูแบบบัญชีช่าง" ที่แถบข้อมูลตัวอย่าง เพื่อดูว่าช่างเห็นอะไรบ้าง</p>`);return}
 const[m,i]=await Promise.all([SB.from('members').select('user_id,email,role').eq('company_id',S.cid),SB.from('invites').select('id,email,role').eq('company_id',S.cid)]);
 const opt=r=>['admin','member','crew'].map(k=>`<option value="${k}"${k===r?' selected':''}>${esc(ROLE[k])}</option>`).join('');
 const b=openDlg('ทีมงานและสิทธิ์',`<table class="tbl stack"><thead><tr><th>อีเมล</th><th>สิทธิ์</th><th></th></tr></thead><tbody>${(m.data||[]).map(x=>`<tr><td>${esc(x.email||'')}</td><td>${x.role==='owner'?ROLE.owner:`<select data-role="${esc(x.user_id)}">${opt(x.role)}</select>`}</td><td>${x.role==='owner'?'':`<button class="btn s red" data-rm="${esc(x.user_id)}">เอาออก</button>`}</td></tr>`).join('')}${(i.data||[]).map(x=>`<tr><td>${esc(x.email)} <span class="chip">รอเข้าระบบ</span></td><td>${esc(ROLE[x.role]||x.role)}</td><td><button class="btn s" data-uninv="${esc(x.id)}">ยกเลิก</button></td></tr>`).join('')}</tbody></table>
 <h3>เชิญคนเข้าทีม</h3><div class="grid2"><label class="f">อีเมล<input id="ie" type="email" inputmode="email"></label><label class="f">สิทธิ์<select id="ir">${opt('crew')}</select></label></div><p class="muted small">คนที่ถูกเชิญสมัครด้วยอีเมลนี้แล้วจะเข้าทีมเอง บัญชีช่างใช้ได้เฉพาะหน้างาน แผนงาน ส่งมอบ และไม่เห็นราคา ค่าแรง หรือยอดเงินใด ๆ (ฐานข้อมูลปิดให้เอง)</p><div class="row" style="justify-content:flex-end"><button class="btn d" data-a="inv">ส่งคำเชิญ</button></div>`);
 const done=r=>{if(r.error){toast(thErr(r.error.message));return false}return true};
 b.onchange=async e=>{const t=e.target.closest('[data-role]');if(!t)return;if(done(await SB.from('members').update({role:t.value}).eq('company_id',S.cid).eq('user_id',t.dataset.role)))toast('เปลี่ยนสิทธิ์แล้ว')};
 b.onclick=async e=>{const t=e.target.closest('[data-rm],[data-uninv],[data-a=inv]');if(!t)return;
  if(t.dataset.rm){if(done(await SB.from('members').delete().eq('company_id',S.cid).eq('user_id',t.dataset.rm)))openTeam();return}
  if(t.dataset.uninv){if(done(await SB.from('invites').delete().eq('id',t.dataset.uninv)))openTeam();return}
  const em=b.querySelector('#ie').value.trim().toLowerCase();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){toast('ใส่อีเมลให้ถูก');return}
  if(done(await SB.from('invites').insert({company_id:S.cid,email:em,role:b.querySelector('#ir').value}))){toast('ส่งคำเชิญแล้ว บอกให้เขาสมัครด้วยอีเมลนี้');openTeam()}}}
/* LINE notifications: link a LINE group with a one-time code, then choose what each chat receives */
const LROUTE={req:'มีคำขอใหม่รออนุมัติ (เบิกเงิน ตรวจงาน เบิกล่วงหน้า ขอซื้อ)',dec:'ผลอนุมัติ / ไม่อนุมัติ และลูกค้าเซ็นสัญญา',pay:'จ่ายเงินแล้ว',issue:'ปัญหาหน้างาน และลูกค้าแจ้งซ่อม',report:'รายงานประจำวันจากหน้างาน',daily:'สรุปเรื่องที่ต้องทำ ทุกเช้า 7 โมง'};
async function openLine(){const steps=`<ol class="small"><li>เพิ่มเพื่อนบอท LINE ของ AKP แล้วเชิญบอทเข้ากลุ่ม LINE ของทีม (หรือคุยกับบอทตรง ๆ)</li><li>กด "สร้างรหัสเชื่อม" ด้านล่าง</li><li>พิมพ์รหัสที่ได้ในกลุ่มนั้น เช่น AKP-1A2B3C บอทจะตอบว่าเชื่อมแล้ว</li><li>เลือกว่าแต่ละกลุ่มจะรับแจ้งเรื่องไหน</li></ol>`;
 if(S.store!=='sb'){openDlg('แจ้งเตือน LINE',`<p>เมื่อเชื่อมระบบออนไลน์แล้ว ทุกเรื่องสำคัญจะเด้งเข้ากลุ่ม LINE ของทีมเอง</p>${steps}<p><b>เรื่องที่แจ้งได้</b></p><ul class="small">${Object.values(LROUTE).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><p class="note small">ตัวอย่างข้อความ:<br>🔔 ขอตรวจงาน รออนุมัติ<br>ปูกระเบื้องพื้นและผนังห้องน้ำ งวด 1 9,000 บาท<br>โครงการ: รีโนเวทห้องน้ำและครัว<br>โดย หัวหน้าช่าง</p>`);return}
 if(!S.admin){toast('ตั้งค่าได้เฉพาะเจ้าของหรือผู้ดูแล');return}
 const r=await SB.from('line_targets').select('id,name,kind,routes').eq('company_id',S.cid).order('created_at');const T=r.data||[];S.lineOn=T.length>0;
 const b=openDlg('แจ้งเตือน LINE',`${T.length?T.map(t=>`<div class="card" style="margin-bottom:8px"><div class="row sp"><b>${esc(t.name||'LINE')}</b><button class="btn s red" data-rmt="${esc(t.id)}">เลิกเชื่อม</button></div><div class="chk">${Object.entries(LROUTE).map(([k,v])=>`<label><input type="checkbox" data-t="${esc(t.id)}" data-r="${k}" ${(t.routes||[]).includes(k)?'checked':''}> ${esc(v)}</label>`).join('')}</div></div>`).join(''):'<p class="note">ยังไม่ได้เชื่อมกลุ่ม LINE</p>'}
 <h3>เชื่อมกลุ่มใหม่</h3>${steps}<div class="row"><button class="btn g" data-a="code">สร้างรหัสเชื่อม</button><b id="lcode" style="font:800 22px Manrope,sans-serif"></b></div><p class="muted small">รหัสใช้ได้ 30 นาที ใช้ครั้งเดียว</p>`);
 b.onchange=async e=>{const t=e.target.closest('[data-t]');if(!t)return;const routes=[...b.querySelectorAll(`[data-t="${t.dataset.t}"]`)].filter(x=>x.checked).map(x=>x.dataset.r);const q=await SB.from('line_targets').update({routes}).eq('id',t.dataset.t);toast(q.error?thErr(q.error.message):'บันทึกแล้ว')};
 b.onclick=async e=>{const t=e.target.closest('[data-rmt],[data-a=code]');if(!t)return;
  if(t.dataset.rmt){const q=await SB.from('line_targets').delete().eq('id',t.dataset.rmt);if(q.error)toast(thErr(q.error.message));else openLine();return}
  const q=await SB.rpc('line_new_code',{cid:S.cid});if(q.error){toast(thErr(q.error.message));return}b.querySelector('#lcode').textContent='AKP-'+q.data;copyText('AKP-'+q.data)}}
function setName(n){S.name=String(n||'').trim().slice(0,40);try{localStorage.setItem('akp-name',S.name)}catch{}}
function boot2(){if(crewBlock())return;navCrew();renderPick();renderFn();flush()}
function init(mod,name,render){S.mod=mod;S.modName=name;renderFn=render;shell();
 document.addEventListener('visibilitychange',async()=>{if(document.visibilityState!=='visible'||!S.ready)return;if(S.store==='sb'){await flush();await reload()}else await reload();if(!document.querySelector('dialog[open]'))renderFn()});
 if(SB){$('#main').innerHTML='<p class="wrap sec muted">กำลังเปิด…</p>';SB.auth.getSession().then(({data})=>{S.ready=true;if(data.session)afterLogin(data.session.user);else authView('in')})}
 else{S.store='local';reload().then(()=>{S.ready=true;boot2()})}}

/* ---------- sample data for the trial mode (only when the person presses the button) ---------- */
function seedDemo(){const b=lsJ(LSB,{projects:[],company:{}});b.projects=b.projects||[];
 if(!b.company||!b.company.name)b.company={...(b.company||{}),name:'บริษัทตัวอย่าง รับเหมา จำกัด',tax:'0000000000000',addr:'99/9 ถนนตัวอย่าง แขวงตัวอย่าง เขตตัวอย่าง กรุงเทพฯ 10000',phone:'08x-xxx-xxxx',bank:'ธนาคารตัวอย่าง',acct:'xxx-x-xxxxx-x',acctName:'บริษัทตัวอย่าง รับเหมา จำกัด'};
 const d0=addDays(today(),-12),I=(name,qty,unit,mat,lab,waste=0)=>({id:uid(),name,spec:'',qty,unit,mat,lab,waste});
 const cats=CATS.map(n=>({id:uid(),name:n,items:[]}));
 cats[0].items=[I('รื้อถอนกระเบื้องพื้นและผนังเดิม',58,'ตร.ม.',0,120),I('รื้อถอนเคาน์เตอร์ครัวเดิม',1,'เหมา',0,3500),I('ขนย้ายเศษวัสดุไปทิ้ง',4,'เที่ยว',0,1500)];
 cats[2].items=[I('กันซึมพื้นและผนังห้องน้ำ',9,'ตร.ม.',250,150,5),I('ปูกระเบื้องพื้นแกรนิตโต้ 60x60',26,'ตร.ม.',450,250,10),I('ปูกระเบื้องผนังเซรามิก 30x60',32,'ตร.ม.',320,250,10),I('ทาสีผนังภายใน',85,'ตร.ม.',45,40,0)];
 cats[3].items=[I('ชักโครกแบบชิ้นเดียว',1,'ชุด',6500,800),I('อ่างล้างหน้าพร้อมก๊อก',1,'ชุด',2800,600),I('ชุดฝักบัว Rain shower',1,'ชุด',3500,600)];
 cats[4].items=[I('จุดปลั๊กไฟคู่ พร้อมเดินสาย',8,'จุด',380,250),I('โคมดาวน์ไลท์ LED 9W',10,'ชุด',280,100)];
 cats[5].items=[I('จุดน้ำดี ท่อ PPR',5,'จุด',450,350),I('จุดน้ำทิ้ง ท่อ PVC',4,'จุด',400,350)];
 cats[7].items=[I('เคาน์เตอร์ครัวล่าง ท็อปแกรนิต',3.2,'ม.',8500,2500),I('ตู้แขวนครัว',3.2,'ม.',5500,1500)];
 cats[9].items=[I('ทำความสะอาดก่อนส่งมอบ',1,'เหมา',0,2500),I('ค่าน้ำค่าไฟหน้างาน',1,'เดือน',1500,0)];
 const p={id:uid(),name:'รีโนเวทห้องน้ำและครัว (ตัวอย่าง)',customer:'คุณลูกค้า ตัวอย่าง',phone:'08x-xxx-xxxx',site:'หมู่บ้านตัวอย่าง ซอย 5',area:40,date:addDays(d0,-10),valid:30,status:'ได้งาน',no:'QT-6912-901',
  pricing:{mode:'mk',oh:10,ct:3,pf:15,vat:false},qstyle:'split',kind:'renov',pay:[{t:'มัดจำเมื่อเซ็นสัญญา',p:30},{t:'เมื่อรื้อถอนและงานระบบเสร็จ',p:30},{t:'เมื่อปูกระเบื้องและติดตั้งเคาน์เตอร์เสร็จ',p:30},{t:'เมื่อส่งมอบงานเรียบร้อย',p:10}],plans:[],na:{},cats,updated:Date.now(),demo:true};
 p.revs=[{r:0,date:addDays(d0,-10),grand:pricing(p).grand,snap:{}}];
 b.projects.push(p);lsW(LSB,b);
 const R=lsJ(LSR,{recs:[]}).recs||[];const add=(kind,module,d,data,status)=>R.push({id:uid(),project_id:kind==='worker'?null:p.id,module,kind,d,status:status||null,data:{by:'หัวหน้าช่าง',...data},created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
 const W=[['หัวหน้าช่าง (หัวหน้าช่าง)','หัวหน้าช่าง',800],['ช่างเอก','ช่างปูกระเบื้อง',650],['ช่างโต้ง','ช่างไฟ/ประปา',650],['น้องบี','กรรมกร',400]].map(([name,trade,rate])=>{const id=uid();R.push({id,project_id:null,module:'site',kind:'worker',d:null,data:{name,trade,rate,demo:true},created_at:new Date().toISOString(),updated_at:new Date().toISOString()});return id});
 const pc=x=>({[cats[0].id]:x[0],[cats[2].id]:x[1],[cats[4].id]:x[2],[cats[5].id]:x[3]});
 [[0,'เริ่มรื้อกระเบื้องห้องน้ำและเคาน์เตอร์ครัวเดิม',[40,0,0,0]],[1,'รื้อถอนเสร็จ ขนเศษวัสดุไปทิ้ง 2 เที่ยว',[100,0,0,0]],[3,'เดินท่อน้ำดีน้ำทิ้งห้องน้ำ เดินสายไฟจุดปลั๊กครัว',[100,5,50,60]],[5,'ทดสอบแรงดันน้ำผ่าน ทำกันซึมพื้นห้องน้ำ',[100,15,70,100]],[8,'ปูกระเบื้องพื้นห้องน้ำเสร็จ เริ่มผนัง',[100,50,90,100]]].forEach(([n,w,x])=>{const d=addDays(d0,n);
  add('report','site',d,{work:w,weather:n===3?'ฝน':'แดด',tmr:'',prog:pc(x),photos:[]});
  add('att','site',d,{rows:W.map((id,i)=>({w:id,s:i===3&&n===5?0:1,ot:n===8&&i<2?2:0}))})});
 add('float','budget',d0,{amt:20000,note:'เงินสำรองหน้างานรอบแรก',by:'ออฟฟิศ'});
 add('expense','site',addDays(d0,1),{amt:2600,what:'ค่ารถขนเศษวัสดุ 2 เที่ยว',c:cats[0].id,t:'eq',pay:'float',shop:'รถรับจ้าง',photos:[]},'ok');
 add('expense','site',addDays(d0,3),{amt:4850,what:'ท่อ PPR ข้อต่อ วาล์ว',c:cats[5].id,t:'mat',pay:'float',shop:'ร้านวัสดุตัวอย่าง',photos:[]},'ok');
 add('expense','site',addDays(d0,3),{amt:3920,what:'สายไฟ THW บ็อกซ์ ปลั๊ก',c:cats[4].id,t:'mat',pay:'float',shop:'ร้านไฟฟ้าตัวอย่าง',photos:[]},'ok');
 add('expense','budget',addDays(d0,4),{amt:14200,what:'กระเบื้องแกรนิตโต้ 60x60 และกาวซีเมนต์',c:cats[2].id,t:'mat',pay:'co',shop:'ร้านกระเบื้องตัวอย่าง',photos:[],by:'ออฟฟิศ'},'ok');
 add('expense','site',addDays(d0,6),{amt:2350,what:'กันซึม 2 ถัง ตาข่ายไฟเบอร์',c:cats[2].id,t:'mat',pay:'own',shop:'ร้านวัสดุตัวอย่าง',photos:[]},'ok');
 add('expense','budget',addDays(d0,7),{amt:8000,what:'ค่าแรงเหมาช่างติดตั้งเคาน์เตอร์ครัว (งวดแรก)',c:cats[7].id,t:'lab',pay:'co',shop:'ช่างเหมาตัวอย่าง',whr:3,wht:240,photos:[],by:'ออฟฟิศ'},'ok');
 add('expense','site',addDays(d0,8),{amt:1850,what:'กาวยาแนว ปุ่มปรับระดับ',c:cats[2].id,t:'mat',pay:'float',shop:'ร้านวัสดุตัวอย่าง',photos:[]},'req');
 add('issue','site',addDays(d0,6),{title:'ผนังหลังชักโครกชื้น สงสัยท่อเดิมรั่ว',detail:'เจอตอนรื้อกระเบื้อง ต้องเปิดผนังเพิ่มประมาณ 1 ตร.ม. แจ้งลูกค้าแล้ว',sev:'urgent',photos:[]},'open');
 add('issue','site',addDays(d0,2),{title:'ลูกค้าขอย้ายปลั๊กครัวไปฝั่งซ้าย',detail:'ไม่เพิ่มจุด แค่ย้ายตำแหน่ง ไม่คิดเงินเพิ่ม',sev:'normal',photos:[],fixd:addDays(d0,3),fix:'ย้ายเรียบร้อยตอนเดินสาย'},'done');
 add('bill','finance',addDays(d0,-9),{key:'pay0',inv:addDays(d0,-9),paid:addDays(d0,-8),method:'โอนเข้าบัญชี',by:'ออฟฟิศ'});
 add('oexp','finance',addDays(today(),-20),{amt:1200,what:'ค่าโทรศัพท์และอินเทอร์เน็ตออฟฟิศ',t:'office',by:'ออฟฟิศ'});
 R.push({id:uid(),project_id:p.id,module:'plan',kind:'plan',d:d0,data:{start:d0,sun:true,by:'ออฟฟิศ'},created_at:new Date().toISOString(),updated_at:new Date().toISOString()});
 genTasks(p,d0,24).forEach(t=>{const{id,...data}=t;R.push({id,project_id:p.id,module:'plan',kind:'task',d:null,data:{...data,by:'ออฟฟิศ'},created_at:new Date().toISOString(),updated_at:new Date().toISOString()})});
 const RC=(kind,module,d,data,status,log)=>{const r={id:uid(),project_id:p.id,module,kind,d,status:status||null,data:{by:'หัวหน้าช่าง',...data,log:(log||[]).map(([act,by,n,note])=>({at:new Date(Date.parse(addDays(d0,n))+9*36e5).toISOString(),by,act,note:note||''}))},created_at:new Date(Date.parse(d)+10*36e5).toISOString(),updated_at:new Date().toISOString()};R.push(r);return r};
 const sb={id:uid(),project_id:null,module:'crew',kind:'sub',d:null,status:null,data:{name:'ช่างเหมาตัวอย่าง (ทีมกระเบื้อง)',trade:'ปูกระเบื้อง',phone:'08x-xxx-xxxx',type:'p',tax:'',by:'ออฟฟิศ',demo:true},created_at:new Date().toISOString(),updated_at:new Date().toISOString()};R.push(sb);
 const job=RC('job','crew',addDays(d0,4),{sub:sb.id,title:'ปูกระเบื้องพื้นและผนังห้องน้ำ',c:cats[2].id,amt:18000,whr:3,ret:5,stages:[{t:'ปูพื้นเสร็จ',pct:50},{t:'ปูผนังและยาแนวเสร็จ',pct:50}],by:'ออฟฟิศ'});
 RC('adv','crew',addDays(d0,5),{job:job.id,amt:2000,why:'ค่ารถและค่าข้าวทีมช่าง',paid:addDays(d0,5),paym:'เงินสด'},'ok',[['ขอเบิกล่วงหน้า','หัวหน้าช่าง',5,'2,000 บาท'],['อนุมัติเบิก','ออฟฟิศ',5],['จ่ายเงินเบิกแล้ว','ออฟฟิศ',5,'2,000 บาท · เงินสด']]);
 RC('insp','crew',addDays(d0,9),{job:job.id,stage:0,chk:checklistFor(p,cats[2].id).map((t,i)=>({t,ok:i!==1})),photos:[],note:'ปูพื้นเสร็จ เคาะเช็กแล้ว ยาแนวจะทำพร้อมผนัง'},'req',[['ขอตรวจงาน','หัวหน้าช่าง',9,'งวด 1']]);
 RC('adv','crew',addDays(d0,10),{w:W[3],amt:500,why:'ขอเบิกค่ารถกลับบ้าน'},'req',[['ขอเบิกล่วงหน้า','น้องบี',10,'500 บาท']]).data.by='น้องบี';
 RC('pr','buy',addDays(d0,9),{items:[{n:'ปูกระเบื้องผนังเซรามิก 30x60',q:36,u:'ตร.ม.',c:cats[2].id},{n:'กาวซีเมนต์ปูกระเบื้อง',q:12,u:'ถุง',c:cats[2].id}],need:addDays(d0,12),note:'ส่งหน้างานก่อน 8 โมง',quotes:[{shop:'ร้านกระเบื้องตัวอย่าง',p:[310,145],vat:false,ship:300,photos:[]},{shop:'ร้านวัสดุตัวอย่าง',p:[335,150],vat:true,ship:0,photos:[]}],pick:0},'req',[['ขอซื้อ','หัวหน้าช่าง',9,'2 รายการ'],['ใส่ราคาร้าน','ออฟฟิศ',9,'ร้านกระเบื้องตัวอย่าง'],['ใส่ราคาร้าน','ออฟฟิศ',9,'ร้านวัสดุตัวอย่าง']]);
 const pr2=RC('pr','buy',addDays(d0,2),{items:[{n:'จุดปลั๊กไฟคู่ พร้อมเดินสาย',q:8,u:'จุด',c:cats[4].id}],quotes:[{shop:'ร้านไฟฟ้าตัวอย่าง',p:[360],vat:false,ship:0,photos:[]}],pick:0,po:{no:'PO-6912-001',d:addDays(d0,2)}},'ok',[['ขอซื้อ','หัวหน้าช่าง',2],['อนุมัติซื้อ','ออฟฟิศ',2],['ออกใบสั่งซื้อ','ออฟฟิศ',2,'PO-6912-001']]);
 RC('recv','buy',addDays(d0,3),{pr:pr2.id,q:[8],photos:[],note:'ของครบ'});
 const LD=(name,data,stage,n,next)=>R.push({id:uid(),project_id:null,module:'crm',kind:'lead',d:addDays(today(),-n),status:null,data:{name,by:'ออฟฟิศ',demo:true,stage,...data,next:next||null,log:[{at:new Date(Date.now()-n*864e5).toISOString(),by:'ออฟฟิศ',act:'ติดต่อเข้ามา',note:data.src}]},created_at:new Date(Date.now()-n*864e5).toISOString(),updated_at:new Date().toISOString()});
 LD('คุณลูกค้า ตัวอย่าง',{phone:'08x-xxx-xxxx',src:'Facebook',kind:'renov',place:'หมู่บ้านตัวอย่าง ซอย 5',budget:250000,want:'รีโนเวทห้องน้ำและครัว',pid:p.id},'won',30);
 LD('คุณสมมติ ทดลอง',{phone:'08x-xxx-xxxx',src:'LINE',kind:'built',place:'คอนโดตัวอย่าง',budget:120000,want:'ตู้เสื้อผ้าบิวท์อิน 2 ห้อง'},'quote',6,{d:today(),t:'โทรถามผลใบเสนอราคา'});
 LD('คุณตัวอย่าง สอง',{phone:'08x-xxx-xxxx',src:'ลูกค้าเก่าแนะนำ',kind:'build',place:'ที่ดินตัวอย่าง',budget:2500000,want:'สร้างบ้านชั้นเดียว 3 ห้องนอน'},'visit',3,{d:addDays(today(),2),t:'นัดดูหน้างาน 10 โมง'});
 LD('คุณทดสอบ สาม',{phone:'08x-xxx-xxxx',src:'Google/เว็บไซต์',kind:'renov',place:'ทาวน์เฮาส์ตัวอย่าง',want:'ทาสีบ้านทั้งหลัง'},'new',1,{d:today(),t:'โทรกลับนัดดูหน้างาน'});
 LD('คุณสมมติ สี่',{phone:'08x-xxx-xxxx',src:'Facebook',kind:'renov',budget:80000,want:'เปลี่ยนพื้นห้องนอน',lostWhy:'ราคาสูงกว่าเจ้าอื่น'},'lost',20);
 RC('defect','handover',addDays(d0,10),{title:'ยาแนวมุมห้องน้ำไม่เต็ม',room:'ห้องน้ำ',photos:[],by:'ออฟฟิศ'},'open',[['จดจุดที่ต้องแก้','ออฟฟิศ',10]]);
 lsW(LSR,{recs:R});try{localStorage.setItem('akp-cur',p.id)}catch{}S.cur=p.id;return p}
async function clearDemo(){const b=lsJ(LSB,{projects:[]});const ids=new Set((b.projects||[]).filter(p=>p.demo).map(p=>p.id));b.projects=(b.projects||[]).filter(p=>!p.demo);lsW(LSB,b);
 const R=(lsJ(LSR,{recs:[]}).recs||[]).filter(r=>!ids.has(r.project_id)&&!((r.kind==='worker'||r.kind==='sub'||r.kind==='lead')&&r.data.demo));lsW(LSR,{recs:R});await reload();renderPick();renderFn()}
const emptyHTML=what=>`<div class="wrap empty"><h2>ยังไม่มีโครงการ</h2><p class="muted">${what} ใช้โครงการเดียวกับโปรแกรม AKP BOQ สร้างโครงการและ BOQ ที่นั่นก่อน แล้วกลับมาที่นี่${S.store==='local'?' หรือเปิดข้อมูลตัวอย่างเพื่อลองใช้ดูก่อน':''}</p><div class="row" style="justify-content:center">${S.store==='local'?'<button class="btn g" id="demoBtn">เปิดข้อมูลตัวอย่าง</button>':''}<a class="btn" href="${esc(document.querySelector('[data-mod=boq]')?.href||'#')}">ไปที่ AKP BOQ</a></div></div>`;
document.addEventListener('click',async e=>{if(e.target.closest('#demoBtn')){seedDemo();await reload();renderPick();renderFn();toast('เปิดข้อมูลตัวอย่างแล้ว')}if(e.target.closest('#demoClr')){if(await ask('ลบโครงการตัวอย่างและข้อมูลที่ผูกกับมันทั้งหมด?','ลบตัวอย่าง',true))clearDemo()}});
const demoBar=()=>{const p=P();return S.store==='local'&&(p&&p.demo||S.crew)?`<p class="note sec row sp"><span>${S.crew?'กำลังดูแบบ<b>บัญชีช่าง</b> ไม่เห็นตัวเลขเงิน และเข้าได้เฉพาะหน้างาน แผนงาน ส่งมอบ':'นี่คือข้อมูลตัวอย่าง ลองกดเพิ่ม แก้ หรือลบได้ตามสบาย ข้อมูลเก็บในเบราว์เซอร์นี้เท่านั้น'}</span><span class="row"><button class="btn s" id="crewTg">${S.crew?'กลับเป็นมุมมองเจ้าของ':'ลองดูแบบบัญชีช่าง'}</button>${S.crew?'':'<button class="btn s" id="demoClr">ลบข้อมูลตัวอย่าง</button>'}</span></p>`:''};
document.addEventListener('click',e=>{if(e.target.closest('#crewTg')){try{localStorage.setItem('akp-crew',S.crew?'0':'1')}catch{}location.reload()}});

window.AKP={$,seedDemo,openLine,docFile,SB,CFG,CREW_MODS,openTeam,ROLE,esc,uid,r2,fm,fq,num,today,addDays,thDate,thMonth,thDay,pct,bahtText,S,P,CATS,totals,pricing,contractGrand,contractTotal,costBudget,coApproved,coTot,vatOn,
 toast,openDlg,closeDlg,ask,askText,saveCatalog,newProject,sigPad,lsJ,LSB,decideRec,lineText,saveFile,safe,copyText,docHead,sig,foot,showDoc,addPhoto,photoUrl,hydrate,recs,saveRec,delRec,activeWorkers,worker,otRate,attCost,progress,spend,exBase,bills,billNo,
 thumbs,photoBox,bindPhotos,seg,bindSeg,projName,statusChip,hashAct,clearHash,inspPay,checklistFor,schedule,planOf,genTasks,jobOf,subOf,inspGross,itemPrice,prTotal,recvValue,advLeft,pendingAll,toPay,logStep,trail,thTime,navBadge,REQK,cal,dayDiff,EXT,PAYM,catName,catOptions,floatBal,init,setName,emptyHTML,demoBar,renderPick,reload,MTH}
})();
