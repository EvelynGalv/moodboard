(() => {
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const deck = $('#deck'), app = $('#app');
const S = $$('section.slide', deck), N = S.length;
const COARSE = matchMedia('(pointer:coarse)').matches;
const IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let cur = -1, busy = false, SCALE = 1, DW = 1920, ROT = false, PH = false, forceRot = false, ready = false;

/* ---------- escala ---------- */
function fit(){
  const w = innerWidth, h = innerHeight;
  PH = h > w && Math.min(w,h) <= 900 && COARSE;
  ROT = PH && forceRot;
  const W = ROT ? h : w, H = ROT ? w : h;
  app.style.width = W+'px'; app.style.height = H+'px';
  app.style.transform = ROT ? `translateX(${w}px) rotate(90deg)` : 'none';
  const r = W/H;
  DW = r > 16/9 ? Math.min(Math.round(1080*r), 2700) : 1920;
  const DH = r < 16/9 ? Math.min(Math.round(1920/r), 1500) : 1080;
  deck.style.width = DW+'px'; deck.style.height = DH+'px'; deck.style.setProperty('--dh', DH+'px');
  SCALE = Math.min(W/DW, H/DH);
  deck.style.transform = `translate(${(W-DW*SCALE)/2}px,${(H-DH*SCALE)/2}px) scale(${SCALE})`;
}
const note = $('#rotnote');
function updNote(){ (ready && PH && !forceRot) ? note.classList.remove('hidden') : note.classList.add('hidden'); }
function refit(){ fit(); updNote(); }
addEventListener('resize', refit); addEventListener('orientationchange', () => setTimeout(refit, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
fit();

/* ---------- palabras de los títulos ---------- */
$$('[data-split]').forEach(el => {
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3){
      const f = document.createDocumentFragment();
      c.textContent.split(/(\s+)/).forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.appendChild(document.createTextNode(' ')); else { const w = document.createElement('span'); w.className = 'w'; w.innerHTML = `<span class="wi">${p}</span>`; f.appendChild(w); } });
      c.replaceWith(f);
    } else if (c.nodeType === 1 && c.tagName !== 'BR') walk(c);
  });
  walk(el);
});
const fmt = (el, v) => v.toLocaleString('es-CL', {minimumFractionDigits:+(el.dataset.dec||0), maximumFractionDigits:+(el.dataset.dec||0)});

/* ---------- entrada de cada lámina ---------- */
const TL = new Array(N).fill(null), LOOPS = new Array(N).fill(null);
function enter(sec){
  const tl = gsap.timeline({defaults:{ease:'expo.out'}});
  const bgi = $$('.bg .bgi', sec);
  if (bgi.length) tl.fromTo(bgi, {scale:1.12}, {scale:1, duration:2.4}, 0);
  let t = .2;
  $$('[data-split],[data-up],[data-pop],[data-wipe],[data-stag],[data-rise]', sec).forEach(el => {
    if (el.matches('[data-split]')){
      const ws = $$('.wi', el);
      tl.from(ws, {yPercent:110, duration:1.1, stagger:.05}, t); t += .2 + ws.length*.035;
    } else if (el.matches('[data-wipe]')){
      tl.fromTo(el, {clipPath:'inset(100% 0% 0% 0%)'}, {clipPath:'inset(0% 0% 0% 0%)', duration:1.4, ease:'expo.inOut'}, Math.max(.05, t-.4));
      const im = el.matches('img') ? null : $('img', el); if (im) tl.from(im, {scale:1.2, duration:2}, Math.max(.05, t-.4));
    } else if (el.matches('[data-pop]')){
      tl.from(el, {opacity:0, scale:.9, duration:1.3}, t); t += .15;
    } else if (el.matches('[data-rise]')){
      tl.from(el, {opacity:0, y:70, duration:1.3}, Math.max(.1, t-.3)); t += .12;
    } else if (el.matches('[data-stag]')){
      const kids = [...el.children];
      tl.from(kids, {opacity:0, y:40, duration:1, stagger:.08}, t); t += .15 + kids.length*.05;
    } else {
      tl.from(el, {opacity:0, y:26, duration:1}, t); t += .08;
    }
  });
  // texto manuscrito que se escribe letra por letra
  $$('svg[data-hand]', sec).forEach(svg => {
    const ps = $$('path', svg), st = .055;
    tl.fromTo(ps, {strokeDashoffset:1, fillOpacity:0}, {strokeDashoffset:0, duration:.32, stagger:st, ease:'none'}, t);
    tl.to(ps, {fillOpacity:1, duration:.35, stagger:st, ease:'power1.out'}, t + .22);
    t += ps.length*st + .35;
  });
  // logo del cierre
  const cm = $('.close-mark', sec);
  if (cm){
    tl.fromTo(cm, {opacity:0, scale:.55, rotate:-10, filter:'blur(14px)'}, {opacity:1, scale:1, rotate:0, filter:'blur(0px)', duration:1.6, ease:'elastic.out(1,.6)'}, .1);
    tl.to(cm, {y:-10, duration:2.4, ease:'sine.inOut', repeat:-1, yoyo:true}, 1.8);
  }
  // notas manuscritas y flechas
  const anns = $$('[data-ann]', sec), pens = $$('[data-pen]', sec);
  if (anns.length) tl.from(anns, {opacity:0, y:10, duration:.8, stagger:.25, ease:'power2.out'}, t + .1);
  if (pens.length) tl.fromTo(pens, {strokeDashoffset:100}, {strokeDashoffset:0, duration:.9, stagger:.12, ease:'power2.inOut'}, t + .2);
  // contadores
  $$('[data-count]', sec).forEach(el => {
    const v = parseFloat(el.dataset.count), o = {v:0};
    tl.to(o, {v, duration:2, ease:'power3.out', onUpdate:() => el.textContent = fmt(el, o.v), onComplete:() => el.textContent = fmt(el, v)}, Math.min(t, 1.2));
    el.textContent = fmt(el, 0);
  });
  // barras del gráfico
  $$('[data-bar]', sec).forEach((b, i) => tl.fromTo(b, {height:'0%'}, {height:b.dataset.bar+'%', duration:1.4}, 1 + i*.05));
  return tl;
}
// pantallas que se desplazan solas dentro de las ventanas y teléfonos
function startLoops(sec, i){
  const tls = [];
  $$('[data-scroll]', sec).forEach(img => {
    const go = () => {
      const box = img.parentElement, dist = img.offsetHeight - box.offsetHeight;
      if (dist <= 10) return;
      const d = dist / +img.dataset.scroll / 4;
      const l = gsap.timeline({repeat:-1, delay:1.6});
      l.to(img, {y:-dist, duration:d, ease:'sine.inOut'}).to(img, {y:-dist, duration:1.2}).to(img, {y:0, duration:Math.min(2.4, d/3), ease:'power3.inOut'}).to(img, {y:0, duration:1});
      tls.push(l);
    };
    img.complete ? go() : img.addEventListener('load', go, {once:true});
  });
  $$('video', sec).forEach(v => { try { v.currentTime = 0; v.play().catch(()=>{}); } catch(e){} });
  $$('iframe[data-src]', sec).forEach(f => { if (f.getAttribute('src') !== f.dataset.src) f.src = f.dataset.src; });
  LOOPS[i] = tls;
}
function stopLoops(sec, i){
  (LOOPS[i]||[]).forEach(l => l.kill()); LOOPS[i] = null;
  $$('[data-scroll]', sec).forEach(img => gsap.set(img, {y:0}));
  $$('video', sec).forEach(v => v.pause());
  $$('iframe[data-src]', sec).forEach(f => f.removeAttribute('src'));
}

/* ---------- navegación: cortina de papel mural ---------- */
const curtain = $('#curtain'), strips = $$('#curtain i'), cLogo = $('#curtain img'), hud = $('#hud'), bd = $('#bd');
const DARK = new Set(['portada','looks','shopify','resumen']);
function setHud(i){
  hud.classList.toggle('off', i === 0);
  hud.classList.toggle('dark', DARK.has(S[i].dataset.name));
  $('#hudN').textContent = String(i).padStart(2,'0') + ' / ' + String(N-1).padStart(2,'0');
}
function go(i, back){
  i = Math.max(0, Math.min(N-1, i));
  if (i === cur || busy) return;
  if (back === undefined) back = i < cur;
  busy = true;
  const prev = S[cur], s = S[i], pIdx = cur; cur = i;
  const show = () => {
    if (prev){ prev.classList.remove('active'); stopLoops(prev, pIdx); if (TL[pIdx]){ TL[pIdx].revert(); TL[pIdx] = null; } }
    s.classList.add('active');
    if (TL[i]){ TL[i].revert(); TL[i] = null; }
    TL[i] = enter(s); startLoops(s, i); setHud(i);
    const im = $('.bg .bgi, .bg video', s); bd.style.backgroundImage = im ? `url("${im.poster || im.src}")` : 'none';
  };
  if (!prev){ show(); gsap.fromTo(s, {opacity:0}, {opacity:1, duration:.9}); busy = false; }
  else {
    const from = back ? 'end' : 'start';
    const tl = gsap.timeline({onComplete:() => { gsap.set(curtain, {visibility:'hidden'}); busy = false; }});
    tl.set(curtain, {visibility:'visible'}).set(strips, {transformOrigin:'top', scaleY:0}).set(cLogo, {opacity:0, scale:.85})
      .to(strips, {scaleY:1, duration:.5, ease:'power3.inOut', stagger:{each:.025, from}}, 0)
      .to(cLogo, {opacity:1, scale:1, duration:.4, ease:'power2.out'}, .38)
      .add(show, .62)
      .set(strips, {transformOrigin:'bottom'}, .62)
      .to(cLogo, {opacity:0, duration:.3}, .82)
      .to(strips, {scaleY:0, duration:.55, ease:'power3.inOut', stagger:{each:.025, from}}, .86);
  }
  history.replaceState(null, '', '#'+(s.dataset.name||i));
}
const next = () => go(cur+1, false), prev = () => go(cur-1, true);
addEventListener('keydown', e => {
  if (['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(e.key)){ e.preventDefault(); next(); }
  else if (['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); prev(); }
  else if (e.key === 'Home') go(0, true); else if (e.key === 'End') go(N-1);
  else if (e.key.toLowerCase() === 'f') fs();
  wake();
});
$('#stage').addEventListener('click', e => {
  if (e.target.closest('button,a')) return;
  if (swallow){ swallow = false; return; }
  if (cur === 0){ next(); return; }
  (ROT ? e.clientY < innerHeight*.3 : e.clientX < innerWidth*.3) ? prev() : next();
});
let wheelLock = 0;
addEventListener('wheel', e => { const n = Date.now(); if (n < wheelLock || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 20) return; wheelLock = n + 1300; (e.deltaY || e.deltaX) > 0 ? next() : prev(); }, {passive:true});
let t0 = null, q0 = 0, dd = 0, ts = 0, swallow = false, axis = null;
const P = t => ROT ? t.clientY : t.clientX, Q = t => ROT ? t.clientX : t.clientY;
addEventListener('touchstart', e => { wake(); if (!note.classList.contains('hidden') || e.touches.length > 1){ t0 = null; return; } t0 = P(e.touches[0]); q0 = Q(e.touches[0]); dd = 0; axis = null; ts = performance.now(); }, {passive:true});
addEventListener('touchmove', e => {
  if (t0 === null || busy) return;
  const t = e.touches[0]; dd = P(t) - t0; const dq = Q(t) - q0;
  if (!axis && (Math.abs(dd) > 8 || Math.abs(dq) > 8)) axis = Math.abs(dd) >= Math.abs(dq) ? 'x' : 'y';
  if (axis !== 'x') return;
  const edge = (cur === 0 && dd > 0) || (cur === N-1 && dd < 0);
  gsap.set(S[cur], {x: dd*(edge ? .1 : .25)/SCALE});
}, {passive:true});
addEventListener('touchend', () => {
  if (t0 === null) return;
  const v = Math.abs(dd)/Math.max(1, performance.now()-ts);
  if (Math.abs(dd) > 10) swallow = true;
  const ok = axis === 'x' && (Math.abs(dd) > 55 || (v > .35 && Math.abs(dd) > 22));
  gsap.to(S[cur], {x:0, duration:.4, ease:'power3.out'});
  if (ok) dd < 0 ? next() : prev();
  t0 = null; mobileFS();
});
let triedFS = false;
function mobileFS(){
  if (triedFS || !COARSE) return; triedFS = true;
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({navigationUI:'hide'}).then(() => { try { screen.orientation.lock('landscape').catch(()=>{}); } catch(e){} }).catch(()=>{});
}
function fs(){ document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
$('#bPrev').onclick = e => { e.stopPropagation(); prev(); };
$('#bNext').onclick = e => { e.stopPropagation(); next(); };
$('#bFs').onclick = e => { e.stopPropagation(); fs(); };
$('#rotok').addEventListener('click', e => { e.stopPropagation(); forceRot = true; refit(); });
$('#rnsteps').innerHTML = IOS
  ? '<li>Abre el <b>Centro de control</b>: desliza hacia abajo desde la esquina superior derecha.</li><li>Toca el <b>candado de rotación</b> para desactivarlo.</li><li>Gira el teléfono.</li>'
  : '<li>Desliza hacia abajo desde arriba para abrir los <b>ajustes rápidos</b>.</li><li>Activa <b>Girar automáticamente</b>.</li><li>Gira el teléfono.</li>';

/* ---------- parallax ---------- */
if (!COARSE) addEventListener('mousemove', e => {
  const mx = e.clientX/innerWidth - .5, my = e.clientY/innerHeight - .5, s = S[cur]; if (!s) return;
  $$('[data-par]', s).forEach(im => gsap.to(im, {x:-mx*24, y:-my*16, duration:1.2, ease:'power3.out', overwrite:'auto'}));
});
const ctrl = $('#ctrl'); let idle;
function wake(){ ctrl.classList.remove('hide'); clearTimeout(idle); idle = setTimeout(() => ctrl.classList.add('hide'), 3000); }
addEventListener('mousemove', wake); wake();

/* ---------- carga ---------- */
const imgs = [...new Set($$('img').map(i => i.src))];
let done = 0; const fill = $('#loader .fill');
const loadAll = imgs.map(src => new Promise(r => { const im = new Image(); im.onload = im.onerror = () => { done++; fill.style.width = Math.round(done/imgs.length*100)+'%'; r(); }; im.src = src; }));
const h = location.hash.slice(1), startAt = h ? Math.max(0, S.findIndex(s => s.dataset.name === h)) : 0;
Promise.race([Promise.all([document.fonts.ready, ...loadAll]), new Promise(r => setTimeout(r, 9000))]).then(() => {
  $('#loader').classList.add('done');
  setTimeout(() => go(startAt, false), 300);
  setTimeout(() => { ready = true; updNote(); }, 1400);
});
})();
