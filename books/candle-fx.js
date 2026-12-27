/* แอนิเมชันจุดเทียน (ใช้ร่วม memory-wall.html และ garden.html)
   AKPCandle.play('ข้อความใต้เทียน') — เทียนค่อยๆ ขยายขึ้นมา เปลวไฟติด แสงวาบอุ่นๆ แล้วค่อยๆ จางหาย */
(function () {
  const css = `
#akpc{position:fixed;inset:0;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;opacity:0;transition:opacity .45s}
#akpc.on{opacity:1}
#akpc .dim{position:absolute;inset:0;background:radial-gradient(circle at 50% 46%,rgba(60,36,16,.6),rgba(24,14,8,.86))}
#akpc .flash{position:absolute;left:50%;top:46%;width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(255,236,190,.95),rgba(255,190,110,.45) 35%,rgba(255,170,80,0) 70%);opacity:0}
#akpc.go .flash{animation:akpcFlash 1.5s .75s ease-out forwards}
#akpc svg{position:relative;width:min(150px,36vw);height:auto;transform:scale(.25) translateY(40px);opacity:0;filter:drop-shadow(0 10px 30px rgba(0,0,0,.25))}
#akpc.go svg{animation:akpcRise .9s cubic-bezier(.2,1.4,.4,1) forwards}
#akpc .fl{transform-origin:60px 58px;transform:scale(0);opacity:0}
#akpc.go .fl{animation:akpcIgnite .7s .7s cubic-bezier(.3,1.6,.5,1) forwards,akpcFlicker 1.4s 1.5s ease-in-out infinite}
#akpc .halo{opacity:0;transform-origin:60px 58px}
#akpc.go .halo{animation:akpcHalo 1.2s .75s ease-out forwards}
#akpc p{position:relative;margin-top:18px;color:#FFF3DE;font:400 22px 'Itim','Sarabun',sans-serif;text-shadow:0 2px 12px rgba(0,0,0,.5);opacity:0;transform:translateY(8px);transition:all .6s 1.1s;text-align:center;padding:0 20px}
#akpc.go p{opacity:1;transform:none}
@keyframes akpcRise{0%{opacity:0;transform:scale(.25) translateY(40px)}60%{opacity:1}100%{opacity:1;transform:scale(1) translateY(0)}}
@keyframes akpcIgnite{0%{transform:scale(0);opacity:0}60%{opacity:1}100%{transform:scale(1);opacity:1}}
@keyframes akpcFlicker{0%,100%{transform:scale(1) rotate(0)}30%{transform:scale(1.06,.96) rotate(-2deg)}60%{transform:scale(.96,1.05) rotate(2deg)}}
@keyframes akpcHalo{0%{opacity:0;transform:scale(.3)}35%{opacity:1;transform:scale(1.5)}100%{opacity:.75;transform:scale(1)}}
@keyframes akpcFlash{0%{opacity:0;width:10px;height:10px}25%{opacity:1;width:140vmax;height:140vmax}100%{opacity:0;width:160vmax;height:160vmax}}
@media(prefers-reduced-motion:reduce){#akpc *{animation:none!important}#akpc .fl,#akpc .halo,#akpc svg,#akpc p{opacity:1!important;transform:none!important}}`;
  const svg = `<svg viewBox="0 0 120 200" aria-hidden="true">
  <defs>
    <radialGradient id="akpcG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE9B8" stop-opacity=".95"/><stop offset=".45" stop-color="#FFC774" stop-opacity=".45"/><stop offset="1" stop-color="#FFB45A" stop-opacity="0"/></radialGradient>
    <linearGradient id="akpcW" x1="0" x2="1"><stop offset="0" stop-color="#EBDCC6"/><stop offset=".45" stop-color="#FFF8EC"/><stop offset="1" stop-color="#E2CFB4"/></linearGradient>
    <linearGradient id="akpcF" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#F59A3C"/><stop offset=".55" stop-color="#FFCF6B"/><stop offset="1" stop-color="#FFF6D8"/></linearGradient>
  </defs>
  <circle class="halo" cx="60" cy="58" r="56" fill="url(#akpcG)"/>
  <rect x="30" y="84" width="60" height="106" rx="10" fill="url(#akpcW)"/>
  <ellipse cx="60" cy="86" rx="30" ry="7" fill="#F7EEDF"/>
  <path d="M40 86 q3 14 0 22 q-3 6 2 10" stroke="#EFE2CC" stroke-width="5" fill="none" stroke-linecap="round"/>
  <line x1="60" y1="84" x2="60" y2="70" stroke="#5A4332" stroke-width="2.5" stroke-linecap="round"/>
  <g class="fl"><path d="M60 22 C72 40 74 54 60 70 C46 54 48 40 60 22 Z" fill="url(#akpcF)"/><path d="M60 44 C65 52 65 60 60 67 C55 60 55 52 60 44 Z" fill="#FFF9E6"/></g>
</svg>`;
  let box, timer;
  function ensure() {
    if (box) return box;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    box = document.createElement('div'); box.id = 'akpc';
    box.innerHTML = `<div class="dim"></div><div class="flash"></div>${svg}<p></p>`;
    document.body.appendChild(box);
    return box;
  }
  window.AKPCandle = {
    play(text) {
      const b = ensure();
      clearTimeout(timer);
      b.classList.remove('go', 'on'); void b.offsetWidth;
      b.querySelector('p').textContent = text || '';
      b.classList.add('on', 'go');
      timer = setTimeout(() => { b.classList.remove('on'); timer = setTimeout(() => b.classList.remove('go'), 500); }, 3000);
    }
  };
})();
