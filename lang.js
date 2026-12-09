/* AKP Digital — ระบบ 2 ภาษา (ไทย / English)
   - คนที่ตั้งเครื่องเป็นภาษาไทย เห็นภาษาไทย / คนอื่นเห็นภาษาอังกฤษ
   - กดปุ่มสลับภาษาได้ ระบบจำค่าที่เลือกไว้ในเครื่องนั้น
   แต่ละหน้าใส่ window.AKP_I18N = {src:'th'|'en', el:{ข้อความทั้งก้อน:HTML}, t:{ข้อความ:คำแปล}, title:'...'}
*/
(function () {
  var D = window.AKP_I18N || {};
  var src = D.src || 'en';
  var NAMES = { th: 'ไทย', en: 'EN', ja: '日本語', zh: '中文', ko: '한국어', es: 'ES', fr: 'FR', de: 'DE', pt: 'PT', it: 'IT', vi: 'VI', id: 'ID', ms: 'MS' };
  (function () { var st = document.createElement('style'); st.textContent = '@media (max-width:860px){div#akp-lang,button#akp-lang{position:absolute!important;top:12px!important;right:12px!important;left:auto!important;bottom:auto!important}}'; (document.head || document.documentElement).appendChild(st); })();
  if (D.keys) return keyed();
  function keyed() {
    var langs = Object.keys(D.keys);
    var s = null; try { s = localStorage.getItem('akp_lang'); } catch (e) {}
    var lg = (s && D.keys[s]) ? s : null;
    if (!lg) {
      var nl = navigator.languages || [navigator.language || ''];
      for (var i = 0; i < nl.length && !lg; i++) { var c = (nl[i] || '').toLowerCase().split('-')[0]; if (D.keys[c]) lg = c; }
    }
    if (!lg) lg = D.keys.en ? 'en' : langs[0];
    document.documentElement.lang = lg;
    function go() {
      var K = D.keys[lg] || {}, F = D.keys[D.src || 'en'] || {};
      var els = document.querySelectorAll('[data-i]');
      for (var i = 0; i < els.length; i++) { var k = els[i].getAttribute('data-i'); var v = K[k] != null ? K[k] : F[k]; if (v != null) els[i].innerHTML = v; }
      if (D.titles && D.titles[lg]) document.title = D.titles[lg];
      var b = document.getElementById('akp-lang');
      if (!b) { b = document.createElement('div'); b.id = 'akp-lang'; b.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99999;display:flex;gap:4px;padding:5px;border-radius:999px;background:rgba(44,31,20,.85);box-shadow:0 4px 14px rgba(0,0,0,.25)'; document.body.appendChild(b); }
      b.innerHTML = '';
      langs.forEach(function (l) {
        var x = document.createElement('button'); x.type = 'button'; x.textContent = NAMES[l] || l.toUpperCase();
        x.style.cssText = 'border:0;border-radius:999px;padding:7px 13px;cursor:pointer;font:600 13px/1 "Noto Sans Thai",sans-serif;' + (l === lg ? 'background:#F2D7A6;color:#2C1F14' : 'background:transparent;color:#F5E3C3');
        x.onclick = function () { try { localStorage.setItem('akp_lang', l); } catch (e) {} location.reload(); };
        b.appendChild(x);
      });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
  function stored() { try { return localStorage.getItem('akp_lang'); } catch (e) { return null; } }
  function pick() {
    var s = stored();
    if (s === 'th' || s === 'en') return s;
    var l = (navigator.languages || [navigator.language || '']).join(',').toLowerCase();
    return /(^|,)th/.test(l) ? 'th' : 'en';
  }
  var lang = pick();
  document.documentElement.lang = lang;
  var on = lang !== src;
  var E = D.el || {}, T = D.t || {};
  var OK = { SPAN: 1, BR: 1, B: 1, I: 1, EM: 1, STRONG: 1, SMALL: 1 };
  var SEL = 'h1,h2,h3,h4,p,a,button,li,label,span,b,small,div,strong,option';
  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim(); }
  function leafy(el) {
    for (var i = 0; i < el.children.length; i++) if (!OK[el.children[i].tagName]) return false;
    return true;
  }
  function doEl(root) {
    if (!root.querySelectorAll) return;
    var list = [root].concat([].slice.call(root.querySelectorAll(SEL)));
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el.matches || !el.matches(SEL) || el.getAttribute('data-i18n') || !leafy(el)) continue;
      var k = norm(el.textContent);
      if (Object.prototype.hasOwnProperty.call(E, k)) { el.innerHTML = E[k]; el.setAttribute('data-i18n', '1'); }
    }
  }
  function doText(root) {
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false), n, todo = [];
    while ((n = w.nextNode())) todo.push(n);
    for (var i = 0; i < todo.length; i++) {
      n = todo[i];
      var p = n.parentNode && n.parentNode.nodeName;
      if (p === 'SCRIPT' || p === 'STYLE') continue;
      var k = norm(n.nodeValue);
      if (k && Object.prototype.hasOwnProperty.call(T, k)) {
        var m = n.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/);
        n.nodeValue = m[1] + T[k] + m[2];
      }
    }
  }
  function doAttr(root) {
    if (!root.querySelectorAll) return;
    var as = ['alt', 'placeholder', 'title', 'aria-label'];
    var els = [root].concat([].slice.call(root.querySelectorAll('[alt],[placeholder],[title],[aria-label]')));
    for (var i = 0; i < els.length; i++) for (var j = 0; j < as.length; j++) {
      var el = els[i], v = el.getAttribute && el.getAttribute(as[j]);
      if (v && Object.prototype.hasOwnProperty.call(T, norm(v))) el.setAttribute(as[j], T[norm(v)]);
    }
  }
  function apply(root) {
    if (!on || !root) return;
    doEl(root); doText(root); doAttr(root);
  }
  function title() {
    if (!on) return;
    if (D.title) document.title = D.title;
    else if (T[norm(document.title)]) document.title = T[norm(document.title)];
    var md = document.querySelector('meta[name=description]');
    if (md && D.desc) md.setAttribute('content', D.desc);
  }
  function button() {
    var label = lang === 'th' ? 'EN' : 'ไทย';
    var b = document.getElementById('akp-lang');
    if (!b) {
      b = document.createElement('button');
      b.id = 'akp-lang';
      b.type = 'button';
      b.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:99999;padding:9px 16px;border-radius:999px;border:1px solid #C9A96E;background:rgba(44,31,20,.88);color:#F5E3C3;font:600 14px/1 "Noto Sans Thai",sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)';
      document.body.appendChild(b);
    }
    b.textContent = '🌐 ' + label;
    b.setAttribute('aria-label', lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย');
    b.onclick = function (e) {
      e.preventDefault();
      try { localStorage.setItem('akp_lang', lang === 'th' ? 'en' : 'th'); } catch (x) {}
      location.reload();
    };
  }
  function start() {
    if (on && lang === 'th') {
      var st = document.createElement('style');
      st.textContent = 'body *{letter-spacing:normal!important}';
      document.head.appendChild(st);
    }
    title(); apply(document.body); button();
    if (on && window.MutationObserver) {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) {
          var n = ms[i].addedNodes[j];
          if (n.id === 'akp-lang') continue;
          if (n.nodeType === 3) {
            var k = norm(n.nodeValue);
            if (T[k] != null) n.nodeValue = T[k];
          } else if (n.nodeType === 1) apply(n);
        }
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
