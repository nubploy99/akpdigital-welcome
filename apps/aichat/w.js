/*! AKP admin AI chat widget - built from w.src.js */
/*!
 */
(function () {
  if (window.__akpChat) return; window.__akpChat = 1;
  const me = document.currentScript || [...document.querySelectorAll('script[src*="aichat/w.js"]')].pop();
  if (!me) return;
  const ID = me.getAttribute('data-id') || '', API = me.getAttribute('data-api') || '', DEMO = me.getAttribute('data-demo') === '1';
  if (!ID || (!API && !DEMO)) return;
  const KEY = 'akpwc_' + ID;
  let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  if (!/^[A-Za-z0-9]{16,32}$/.test(st.cust || '')) { const a = new Uint8Array(12); (window.crypto || {getRandomValues: x => x.map(() => Math.random() * 256)}).getRandomValues(a); st.cust = [...a].map(b => 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'[b % 57]).join('') + 'w' + Date.now().toString(36).slice(-5); }
  st.msgs = Array.isArray(st.msgs) ? st.msgs.slice(-60) : []; st.seen = st.seen || 0;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  let cfg = {title: '\u0e41\u0e0a\u0e15\u0e01\u0e31\u0e1a\u0e23\u0e49\u0e32\u0e19', greet: '\u0e2a\u0e27\u0e31\u0e2a\u0e14\u0e35\u0e04\u0e48\u0e30 \u0e2a\u0e2d\u0e1a\u0e16\u0e32\u0e21\u0e44\u0e14\u0e49\u0e40\u0e25\u0e22\u0e19\u0e30\u0e04\u0e30 \ud83d\ude0a', color: '#6E7FA3', pos: 'right', name: '', ai: true, hours: ''}, open = false, busy = false, timer = null, closed = false;

  const get = q => fetch(API + '?action=t_wc&' + new URLSearchParams(Object.assign({id: ID}, q))).then(r => r.json());
  const post = b => fetch(API + '?action=t_wc', {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(Object.assign({id: ID, cust: st.cust}, b))}).then(r => r.json());
  function demoKb() { try { return (JSON.parse(localStorage.getItem('akp_demo_aichat_widget') || '{}').kb) || {}; } catch (e) { return {}; } }
  function demoReply(t) {
    const k = demoKb(), hand = String(k.handoff || '\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19').split(',').map(x => x.trim()).filter(Boolean);
    if (hand.some(h => t.includes(h))) return k.handoffMsg || '\u0e23\u0e31\u0e1a\u0e17\u0e23\u0e32\u0e1a\u0e04\u0e48\u0e30 \u0e40\u0e14\u0e35\u0e4b\u0e22\u0e27\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e21\u0e32\u0e15\u0e2d\u0e1a\u0e40\u0e2d\u0e07\u0e19\u0e30\u0e04\u0e30 \ud83d\ude4f';
    const f = (k.faqs || []).find(x => x.q && x.a && t.includes(x.q.slice(0, 4))); if (f) return f.a;
    const p = (k.products || []).find(x => String(x.name || '').split(/\s+/).some(w => w.length > 2 && t.includes(w.slice(0, 4))));
    if (p) return p.name + ' \u0e23\u0e32\u0e04\u0e32 ' + p.price + ' \u0e1a\u0e32\u0e17\u0e04\u0e48\u0e30 ' + (p.stock ? '(' + p.stock + ')' : '');
    if (/\u0e2a\u0e48\u0e07|\u0e01\u0e35\u0e48\u0e27\u0e31\u0e19/.test(t) && k.shipping) return k.shipping + ' \u0e04\u0e48\u0e30';
    if (/\u0e42\u0e2d\u0e19|\u0e08\u0e48\u0e32\u0e22|\u0e1b\u0e25\u0e32\u0e22\u0e17\u0e32\u0e07/.test(t) && k.payment) return k.payment + ' \u0e04\u0e48\u0e30';
    return '(\u0e15\u0e31\u0e27\u0e2d\u0e22\u0e48\u0e32\u0e07) \u0e02\u0e2d\u0e07\u0e08\u0e23\u0e34\u0e07 AI \u0e08\u0e30\u0e15\u0e2d\u0e1a\u0e08\u0e32\u0e01\u0e02\u0e49\u0e2d\u0e21\u0e39\u0e25\u0e23\u0e49\u0e32\u0e19\u0e17\u0e35\u0e48\u0e2a\u0e2d\u0e19\u0e44\u0e27\u0e49 \u0e16\u0e49\u0e32\u0e44\u0e21\u0e48\u0e23\u0e39\u0e49 \u0e08\u0e30\u0e1a\u0e2d\u0e01\u0e25\u0e39\u0e01\u0e04\u0e49\u0e32\u0e27\u0e48\u0e32\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e08\u0e30\u0e21\u0e32\u0e15\u0e2d\u0e1a\u0e04\u0e48\u0e30';
  }
  async function loadCfg() {
    if (DEMO) { const k = demoKb(), w = k.widget || {}; Object.assign(cfg, {title: w.title || cfg.title, greet: w.greet || cfg.greet, color: w.color || cfg.color, pos: w.pos || 'right', name: k.shopName || '', hours: k.hours || '', ai: k.aiMode !== 'off'}); return true; }
    try { const r = await get({op: 'cfg'}); if (!r.ok) { closed = true; return false; } Object.assign(cfg, r.cfg); return true; } catch (e) { return false; }
  }
  function add(list) { const have = new Set(st.msgs.map(m => m.id)); (list || []).forEach(m => { if (!have.has(m.id)) st.msgs.push(m); }); st.msgs = st.msgs.slice(-60); save(); }
  async function poll() {
    if (DEMO || busy || !st.msgs.length) return;
    const last = st.msgs.filter(m => m.d !== 'in').pop();
    try { const r = await get({op: 'poll', cust: st.cust, since: last ? last.t : ''}); if (r.ok) { const n = st.msgs.length; add(r.msgs); if (st.msgs.length !== n) paint(); } } catch (e) {}
  }
  function schedule() { clearInterval(timer); timer = setInterval(poll, open ? 6000 : 30000); }

  const host = document.createElement('div'); host.style.cssText = 'position:fixed;z-index:2147483000;bottom:0;' + 'right:0'; document.body.appendChild(host);
  const root = host.attachShadow ? host.attachShadow({mode: 'open'}) : host;
  function css() {
    const c = cfg.color, side = cfg.pos === 'left' ? 'left' : 'right';
    host.style.left = side === 'left' ? '0' : ''; host.style.right = side === 'right' ? '0' : '';
    return `:host{all:initial}*{box-sizing:border-box;font-family:'IBM Plex Sans Thai',system-ui,-apple-system,'Segoe UI',sans-serif}
    .fab{position:fixed;${side}:20px;bottom:20px;width:62px;height:62px;border-radius:50%;background:${c};color:#fff;border:0;box-shadow:0 8px 24px rgba(0,0,0,.22);cursor:pointer;display:grid;place-items:center}
    .fab svg{width:30px;height:30px}.fab .dot{position:absolute;top:4px;right:4px;width:15px;height:15px;border-radius:50%;background:#D0584E;border:2px solid #fff}
    .pan{position:fixed;${side}:20px;bottom:94px;width:370px;max-width:calc(100vw - 24px);height:560px;max-height:calc(100vh - 120px);background:#fff;border-radius:22px;box-shadow:0 18px 50px rgba(0,0,0,.25);display:flex;flex-direction:column;overflow:hidden}
    @media (max-width:520px){.pan{${side}:8px;bottom:86px;width:calc(100vw - 16px);height:calc(100vh - 110px)}}
    .hd{background:${c};color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}
    .hd>div{min-width:0}.hd b{display:block;font-size:17px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hd span{font-size:13.5px;opacity:.92}.hd button{margin-left:auto;background:rgba(255,255,255,.18);border:0;color:#fff;width:36px;height:36px;border-radius:50%;font-size:20px;cursor:pointer}
    .bd{flex:1;overflow:auto;padding:14px;background:#F3F4F7;display:flex;flex-direction:column;gap:8px}
    .m{max-width:84%;padding:9px 13px;border-radius:16px;font-size:16px;line-height:1.55;color:#1F2430;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere}
    .m.in{align-self:flex-end;background:${c};color:#fff;border-bottom-right-radius:5px}
    .m.ai,.m.admin{align-self:flex-start;background:#fff;border-bottom-left-radius:5px;box-shadow:0 1px 4px rgba(0,0,0,.06)}
    .m small{display:block;font-size:12px;opacity:.6;margin-top:2px}
    .sys{align-self:center;font-size:13.5px;color:#5A5F6B;background:#E6E8EE;border-radius:999px;padding:5px 12px;text-align:center}
    .ft{display:flex;gap:8px;padding:10px;border-top:1px solid #E6E8EE;background:#fff}
    .ft textarea{flex:1;resize:none;border:1.5px solid #D9DCE3;border-radius:14px;padding:10px 12px;font-size:16px;line-height:1.4;height:46px;max-height:110px;color:#1F2430;outline:none}
    .ft textarea:focus{border-color:${c}}
    .ft button{background:${c};color:#fff;border:0;border-radius:14px;padding:0 16px;font-weight:700;font-size:16px;cursor:pointer}.ft button:disabled{opacity:.5}
    .by{font-size:11.5px;color:#8A8F99;text-align:center;padding:0 0 8px;background:#fff}`;
  }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M9 10.5h.01M12 10.5h.01M15 10.5h.01"/></svg>';
  function build() {
    root.innerHTML = `<style>${css()}</style><button class="fab" aria-label="\u0e40\u0e1b\u0e34\u0e14\u0e41\u0e0a\u0e15">${ICON}</button>`;
    root.querySelector('.fab').onclick = toggle; paintDot();
  }
  function paintDot() {
    const fab = root.querySelector('.fab'); if (!fab) return;
    const unread = st.msgs.filter(m => m.d !== 'in' && m.t > (st.seenT || '')).length && !open;
    let d = fab.querySelector('.dot'); if (unread && !d) { d = document.createElement('span'); d.className = 'dot'; fab.appendChild(d); } else if (!unread && d) d.remove();
  }
  function toggle() {
    open = !open; let p = root.querySelector('.pan');
    if (!open) { if (p) p.remove(); paintDot(); schedule(); return; }
    p = document.createElement('div'); p.className = 'pan'; p.setAttribute('role', 'dialog');
    p.innerHTML = `<div class="hd"><div><b></b><span></span></div><button aria-label="\u0e1b\u0e34\u0e14">\u00d7</button></div><div class="bd"></div><div class="ft"><textarea rows="1" maxlength="500" placeholder="\u0e1e\u0e34\u0e21\u0e1e\u0e4c\u0e02\u0e49\u0e2d\u0e04\u0e27\u0e32\u0e21\u2026"></textarea><button>\u0e2a\u0e48\u0e07</button></div><div class="by">\u0e15\u0e2d\u0e1a\u0e42\u0e14\u0e22\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19 AI \u00b7 AKP</div>`;
    p.querySelector('.hd b').textContent = cfg.title + (cfg.name ? ' \u00b7 ' + cfg.name : '');
    p.querySelector('.hd span').textContent = cfg.ai ? '\u0e15\u0e2d\u0e1a\u0e17\u0e31\u0e19\u0e17\u0e35\u0e14\u0e49\u0e27\u0e22 AI \u00b7 \u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e14\u0e39\u0e41\u0e25\u0e15\u0e48\u0e2d' : ('\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e08\u0e30\u0e15\u0e2d\u0e1a' + (cfg.hours ? ' ' + cfg.hours : '\u0e42\u0e14\u0e22\u0e40\u0e23\u0e47\u0e27\u0e17\u0e35\u0e48\u0e2a\u0e38\u0e14'));
    p.querySelector('.hd button').onclick = toggle;
    const ta = p.querySelector('textarea'), sb = p.querySelector('.ft button');
    sb.onclick = () => send(ta);
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(ta); } });
    root.appendChild(p); paint(); schedule(); poll();
    if (matchMedia('(min-width:760px)').matches) ta.focus();
  }
  const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', {granularity: 'word'}) : null;
  function words(el, text) { if (!SEG) { el.textContent = text; return; } [...SEG.segment(String(text))].forEach((z, i) => { if (i) el.appendChild(document.createElement('wbr')); el.appendChild(document.createTextNode(z.segment)); }); }
  function paint(extra) {
    const bd = root.querySelector('.bd'); if (!bd) { paintDot(); return; }
    bd.innerHTML = '';
    const line = (cls, text, sub) => { const d = document.createElement('div'); d.className = cls; words(d, text); if (sub) { const s = document.createElement('small'); s.textContent = sub; d.appendChild(s); } bd.appendChild(d); };
    line('m ai', cfg.greet);
    st.msgs.forEach(m => line('m ' + m.d, m.x, m.d === 'admin' ? '\u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19' : ''));
    if (extra) line(extra.cls, extra.text);
    bd.scrollTop = bd.scrollHeight;
    const last = st.msgs.filter(m => m.d !== 'in').pop(); if (last) { st.seenT = last.t; save(); }
  }
  async function send(ta) {
    const text = ta.value.replace(/\s+/g, ' ').trim(); if (!text || busy) return;
    busy = true; ta.value = ''; const sb = root.querySelector('.ft button'); sb.disabled = true;
    const mine = {id: 'u' + Date.now(), d: 'in', x: text, t: new Date().toISOString()}; st.msgs.push(mine); save(); paint({cls: 'sys', text: '\u0e01\u0e33\u0e25\u0e31\u0e07\u0e1e\u0e34\u0e21\u0e1e\u0e4c\u2026'});
    try {
      let r;
      if (DEMO) { await new Promise(z => setTimeout(z, 700)); r = {ok: true, msgs: [{id: 'a' + Date.now(), d: 'ai', x: demoReply(text), t: new Date().toISOString()}]}; }
      else r = await post({op: 'send', text});
      if (r.ok) { add(r.msgs); paint(r.wait ? {cls: 'sys', text: '\u0e2a\u0e48\u0e07\u0e16\u0e36\u0e07\u0e23\u0e49\u0e32\u0e19\u0e41\u0e25\u0e49\u0e27 \u0e41\u0e2d\u0e14\u0e21\u0e34\u0e19\u0e08\u0e30\u0e15\u0e2d\u0e1a' + (r.hours ? ' (' + r.hours + ')' : '\u0e40\u0e23\u0e47\u0e27\u0e46 \u0e19\u0e35\u0e49') + ' \u0e40\u0e1b\u0e34\u0e14\u0e2b\u0e19\u0e49\u0e32\u0e19\u0e35\u0e49\u0e04\u0e49\u0e32\u0e07\u0e44\u0e27\u0e49 \u0e2b\u0e23\u0e37\u0e2d\u0e01\u0e25\u0e31\u0e1a\u0e21\u0e32\u0e14\u0e39\u0e20\u0e32\u0e22\u0e2b\u0e25\u0e31\u0e07\u0e44\u0e14\u0e49'} : null); }
      else { st.msgs = st.msgs.filter(m => m !== mine); save(); paint({cls: 'sys', text: r.error || '\u0e2a\u0e48\u0e07\u0e44\u0e21\u0e48\u0e44\u0e14\u0e49 \u0e25\u0e2d\u0e07\u0e43\u0e2b\u0e21\u0e48\u0e2d\u0e35\u0e01\u0e04\u0e23\u0e31\u0e49\u0e07'}); ta.value = text; }
    } catch (e) { paint({cls: 'sys', text: '\u0e2a\u0e48\u0e07\u0e44\u0e21\u0e48\u0e44\u0e14\u0e49 \u0e40\u0e0a\u0e47\u0e01\u0e2d\u0e34\u0e19\u0e40\u0e17\u0e2d\u0e23\u0e4c\u0e40\u0e19\u0e47\u0e15\u0e41\u0e25\u0e49\u0e27\u0e25\u0e2d\u0e07\u0e43\u0e2b\u0e21\u0e48'}); }
    busy = false; sb.disabled = false;
  }
  loadCfg().then(ok => { if (!ok || closed) { host.remove(); return; } build(); schedule(); if (st.msgs.length) poll(); });
})();
