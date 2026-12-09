(() => {
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const deck = $('#deck'), app = $('#app');
const S = $$('section.slide', deck), N = S.length;
const COARSE = matchMedia('(pointer:coarse)').matches;
const IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let cur = -1, busy = false, SCALE = 1, DW = 1920, ROT = false, PH = false, forceRot = false, ready = false;

/* ---------- idioma ---------- */
let LANG = 'es';
try { LANG = localStorage.getItem('np_lang') || ((navigator.language||'es').startsWith('es') ? 'es' : 'en'); } catch(e) {}
function setLang(l){
  LANG = l; document.documentElement.lang = l;
  try { localStorage.setItem('np_lang', l); } catch(e) {}
  $('#bLang').innerHTML = `<span class="${l==='es'?'on':'off'}">ES</span>&nbsp;/&nbsp;<span class="${l==='en'?'on':'off'}">EN</span>`;
  $$('[data-count]').forEach(el => { if (!el._run) el.textContent = fmt(el, parseFloat(el.dataset.count)); });
  $$('.gbtn').forEach(b => b.classList.toggle('sel', b.dataset.lang === l));
  buildRot();
}
const fmt = (el, v) => {
  const dec = +(el.dataset.dec||0);
  return v.toLocaleString(LANG==='es' ? 'es-CL' : 'en-US', {minimumFractionDigits:dec, maximumFractionDigits:dec});
};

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
  deck.style.width = DW+'px';
  SCALE = Math.min(W/DW, H/1080);
  deck.style.transform = `translate(${(W-DW*SCALE)/2}px,${(H-1080*SCALE)/2}px) scale(${SCALE})`;
}
const note = $('#rotnote');
function updNote(){ (ready && PH && !forceRot) ? note.classList.remove('hidden') : note.classList.add('hidden'); }
function refit(){ fit(); updNote(); }
addEventListener('resize', refit); addEventListener('orientationchange', () => setTimeout(refit, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
fit();

/* ---------- preparación ---------- */
// líneas de velocidad
$$('.speed').forEach(sp => { for (let i=0;i<14;i++){ const l=document.createElement('i'); l.style.top=(4+Math.random()*92)+'%'; l.style.animationDuration=(1.1+Math.random()*1.8)+'s'; l.style.animationDelay=(-Math.random()*3)+'s'; l.style.width=(15+Math.random()*25)+'%'; sp.appendChild(l);} });
// palabras
function splitWords(el){
  const walk = n => {
    [...n.childNodes].forEach(c => {
      if (c.nodeType === 3){
        const parts = c.textContent.split(/(\s+)/); const f = document.createDocumentFragment();
        parts.forEach(p => { if (!p) return; if (/^\s+$/.test(p)) f.appendChild(document.createTextNode(' ')); else { const w=document.createElement('span'); w.className='w'; w.innerHTML=`<span class="wi">${p}</span>`; f.appendChild(w);} });
        c.replaceWith(f);
      } else if (c.nodeType === 1 && c.tagName !== 'BR' && !c.classList.contains('w')) walk(c);
    });
  };
  walk(el);
}
$$('[data-split]').forEach(splitWords);

/* ---------- componentes: pestañas / acordeón ---------- */
const SW = [];
$$('.sw').forEach(root => {
  const sec = root.closest('section');
  const btns = $$('[data-k]', root).filter(b => b.closest('.sw') === root);
  const panes = $$('[data-pane]', root), imgs = $$('[data-img]', root);
  const auto = +(root.dataset.auto||0);
  let k0 = null, timer = null, stopped = false, prog = null;
  function sel(k, instant){
    if (k === k0) return; k0 = k; root.dataset.sel = k;
    btns.forEach(b => b.classList.toggle('on', b.dataset.k === k));
    panes.forEach(p => {
      const on = p.dataset.pane === k; p.classList.toggle('on', on);
      if (on && !instant){ const it = $$('[data-i]', p); gsap.fromTo(it.length ? it : p, {opacity:0, y:22}, {opacity:1, y:0, duration:.6, stagger:.05, ease:'power3.out', overwrite:true}); }
    });
    imgs.forEach(im => { const on = im.dataset.img === k; im.classList.toggle('on', on); if (on && !instant) gsap.fromTo(im, {scale:1.12}, {scale:1, duration:1.6, ease:'expo.out', overwrite:true}); });
    const btn = btns.find(b => b.dataset.k === k);
    if (btn && !instant && COARSE && navigator.vibrate) try{ navigator.vibrate(5); }catch(e){}
    runProg(btn);
  }
  function runProg(btn){
    if (prog) prog.kill(); $$('i', root).forEach(i => { if (i.parentElement.matches('.tab,.rtile')) i.style.width='0'; });
    $$('.it>.bar', root).forEach(b => b.style.width='0');
    if (!auto || stopped || !btn || !sec.classList.contains('active')) return;
    let bar = btn.matches('.it') ? (btn.querySelector(':scope>.bar') || btn.appendChild(Object.assign(document.createElement('div'), {className:'bar'}))) : btn.querySelector(':scope>i');
    if (!bar) return;
    prog = gsap.fromTo(bar, {width:'0%'}, {width:'100%', duration:auto/1000, ease:'none', onComplete:() => { const i = btns.indexOf(btn); sel(btns[(i+1)%btns.length].dataset.k); }});
  }
  const stop = () => { stopped = true; if (prog) prog.kill(); $$('.it>.bar,.tab>i,.rtile>i', root).forEach(b => b.style.width='0'); };
  btns.forEach(b => {
    b.addEventListener('click', e => { e.stopPropagation(); stop(); sel(b.dataset.k); });
    if (root.hasAttribute('data-hover') && !COARSE) b.addEventListener('mouseenter', () => { stop(); sel(b.dataset.k); });
  });
  const def = root.dataset.def || (btns[0] && btns[0].dataset.k);
  sel(def, true);
  SW.push({sec, reset(){ stopped = false; k0 = null; sel(def, true); runProg(btns.find(b=>b.dataset.k===def)); }, stop(){ if (prog) prog.kill(); }});
});

/* ---------- órbita ---------- */
const OR = (() => {
  const el = $('#orbit'); if (!el) return null;
  const C = 490, R = [175, 305, 440];
  const W = [
    [['Convicción','Conviction'],['Conciencia','Awareness'],['Disciplina','Discipline'],['Perseverancia','Perseverance']],
    [['Autonomía','Autonomy'],['Determinación','Determination'],['Velocidad','Speed'],['Visión','Vision'],['Juventud y vitalidad','Youth & vitality'],['Ingenio y curiosidad','Wit & curiosity'],['Vida sana','Healthy life'],['Sensibilidad','Sensitive']],
    [['Valiente','Brave'],['Inconformista','Nonconformist'],['Enérgico','Energetic'],['Obsesivo','Obsessive'],['Seguro de sí','Self-assured'],['Emprendedor','Entrepreneur'],['Maduro','Mature'],['Conectado','Connected'],['Apasionado','Passionate']],
  ];
  const LBL = [['Valores','Values'],['Atributos','Attributes'],['Personalidad','Personality']];
  const rings = [], words = [];
  R.forEach((r, i) => {
    const d = document.createElement('div'); d.className = 'ring'; d.style.width = d.style.height = r*2+'px'; d.style.left = d.style.top = (C-r)+'px'; d.dataset.r = i; el.appendChild(d); rings.push(d);
  });
  const core = document.createElement('div'); core.className = 'core'; core.innerHTML = `<span class="es">Valores</span><span class="en">Values</span>`; el.appendChild(core);
  W.forEach((list, ri) => list.forEach((w, j) => {
    const s = document.createElement('div'); s.className = 'word'; s.dataset.r = ri;
    s.innerHTML = `<span class="es">${w[0]}</span><span class="en">${w[1]}</span>`;
    s._a = (j/list.length)*Math.PI*2 + ri*0.5 - Math.PI/2; s._r = R[ri];
    el.appendChild(s); words.push(s);
  }));
  const ang = [0,0,0], spd = [0.16, -0.1, 0.07];
  let boost = 0, hover = false, raf = null, last = 0, on = false, focus = -1;
  words.forEach(w => {
    w.addEventListener('mouseenter', () => hover = true);
    w.addEventListener('mouseleave', () => hover = false);
    w.addEventListener('click', e => { e.stopPropagation(); w.classList.add('hot'); gsap.fromTo(w, {'--s':1.35}, {'--s':1, duration:.8, ease:'elastic.out(1,.4)'}); setTimeout(()=>w.classList.remove('hot'), 1400); });
  });
  // arrastrar
  let drag = null;
  el.addEventListener('pointerdown', e => { drag = {a: Math.atan2(e.clientY - box().y, e.clientX - box().x)}; el.classList.add('drag'); el.setPointerCapture(e.pointerId); e.stopPropagation(); });
  el.addEventListener('pointermove', e => {
    if (!drag) return; const a = Math.atan2(e.clientY - box().y, e.clientX - box().x);
    let da = a - drag.a; if (da > Math.PI) da -= 2*Math.PI; if (da < -Math.PI) da += 2*Math.PI;
    drag.a = a; ang[0] += da*1.2; ang[1] += da; ang[2] += da*.8; boost = da*40;
  });
  const end = () => { drag = null; el.classList.remove('drag'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('click', e => e.stopPropagation());
  function box(){ const r = el.getBoundingClientRect(); return {x:r.left + r.width/2, y:r.top + r.height/2}; }
  function frame(t){
    const dt = Math.min(.05, (t - last)/1000 || 0); last = t;
    const k = hover || drag ? .12 : 1;
    boost *= .94;
    for (let i=0;i<3;i++) ang[i] += (spd[i]*k + (drag ? 0 : boost*.02*(i===1?-1:1)))*dt;
    words.forEach(w => { const a = w._a + ang[w.dataset.r]; const x = C + Math.cos(a)*w._r, y = C + Math.sin(a)*w._r; w.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) scale(var(--s,1))`; });
    if (on) raf = requestAnimationFrame(frame);
  }
  function setFocus(i){
    focus = (focus === i) ? -1 : i;
    el.classList.toggle('focus', focus >= 0);
    [...rings, ...words].forEach(x => { x.classList.toggle('dim', focus >= 0 && +x.dataset.r !== focus); x.classList.toggle('lit', +x.dataset.r === focus); });
    $$('.legend button').forEach(b => b.classList.toggle('on', +b.dataset.ring === focus));
    const li = focus >= 0 ? focus : 0; core.innerHTML = `<span class="es">${LBL[li][0]}</span><span class="en">${LBL[li][1]}</span>`;
    gsap.fromTo(core, {scale:.7, opacity:0}, {scale:1, opacity:1, duration:.6, ease:'back.out(2)'});
    if (focus >= 0) gsap.fromTo(words.filter(w => +w.dataset.r === focus), {'--s':.6}, {'--s':1, duration:.7, stagger:.04, ease:'back.out(2)'});
  }
  $$('.legend button').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setFocus(+b.dataset.ring); }));
  return {
    start(tl){ on = true; last = performance.now(); frame(last);
      core.innerHTML = `<span class="es">${LBL[0][0]}</span><span class="en">${LBL[0][1]}</span>`; rings.forEach(r => r.classList.remove('dim','lit')); words.forEach(w => w.classList.remove('dim','lit')); el.classList.remove('focus'); focus = -1; $$('.legend button').forEach(b => b.classList.remove('on'));
      tl.from($$('.ring', el), {scale:0, opacity:0, duration:1.4, stagger:.15, ease:'expo.out'}, .3)
        .from(core, {scale:.3, opacity:0, duration:1, ease:'back.out(2)'}, .5)
        .fromTo(words, {opacity:0, '--s':0}, {opacity:1, '--s':1, duration:.7, stagger:.035, ease:'back.out(2.2)'}, .7);
      boost = 18; },
    stop(){ on = false; cancelAnimationFrame(raf); }
  };
})();

/* ---------- animación de entrada por lámina ---------- */
const TL = new Array(N).fill(null);
function enter(sec){
  const tl = gsap.timeline({defaults:{ease:'expo.out'}});
  const bgi = $$('.bg .bgi', sec);
  if (bgi.length) tl.fromTo(bgi, {scale:1.22}, {scale:1, duration:2.2, ease:'expo.out'}, 0);
  let t = .25;
  const els = $$('[data-split],[data-up],[data-pop],[data-wipe],[data-stag]', sec);
  els.forEach(el => {
    if (el.parentElement.closest('[data-stag]') && !el.matches('[data-split]')) {}
    if (el.matches('[data-split]')){
      const vis = $$('.wi', el).filter(w => !w.closest(LANG==='es' ? '.en' : '.es'));
      tl.from(vis, {yPercent:118, rotate:7, duration:1.1, stagger:.045}, t);
      t += .25 + vis.length*.03;
    } else if (el.matches('[data-wipe]')){
      tl.fromTo(el, {clipPath:'inset(0% 100% 0% 0%)'}, {clipPath:'inset(0% 0% 0% 0%)', duration:1.4, ease:'expo.inOut'}, Math.max(.1, t-.5));
      const im = el.matches('img') ? null : $('img', el); if (im) tl.from(im, {scale:1.25, duration:2}, Math.max(.1, t-.5));
    } else if (el.matches('[data-pop]')){
      tl.from(el, {scale:.6, opacity:0, duration:1.1, ease:'back.out(1.7)'}, t); t += .12;
    } else if (el.matches('[data-stag]')){
      const kids = [...el.children];
      tl.from(kids, {y:60, opacity:0, duration:1, stagger:.08, ease:'expo.out'}, t); t += .15 + kids.length*.05;
    } else {
      tl.from(el, {y:36, opacity:0, duration:1}, t); t += .08;
    }
  });
  // contadores
  $$('[data-count]', sec).forEach(el => {
    const target = parseFloat(el.dataset.count), o = {v:0}; el._run = true;
    tl.to(o, {v:target, duration:2.2, ease:'power3.out', onUpdate:() => el.textContent = fmt(el, o.v), onComplete:() => { el._run = false; el.textContent = fmt(el, target); }}, Math.min(t, 1.2));
    el.textContent = fmt(el, 0);
  });
  // barras
  $$('[data-bar]', sec).forEach((b, i) => tl.fromTo(b, {width:'0%'}, {width:b.dataset.bar+'%', duration:1.8, ease:'expo.out'}, .9 + i*.08));
  // cierre: tilt
  if (sec.dataset.fx === 'orbit' && OR) OR.start(tl);
  return tl;
}

/* ---------- navegación: stinger de transmisión con las franjas del logo ---------- */
const bd = $('#bd'), sting = $('#sting'), hud = $('#hud');
const STR = [[3,70,'v'],[13,38,'g'],[19,120,'a'],[33,26,'v'],[38,90,'g'],[51,48,'a'],[58,130,'v'],[73,34,'g'],[78,80,'a'],[90,44,'v']];
const stripes = STR.map(([top,h,c]) => { const d = document.createElement('div'); d.className = 'st'; d.style.top = top+'%'; d.style.height = h+'px'; d._c = c; sting.appendChild(d); return d; });
const stLogo = Object.assign(document.createElement('img'), {className:'lg', src:'a/logo_np.svg', alt:''}); sting.appendChild(stLogo);
const stBd = $('.bd', sting);
function paint(dir){
  const C = {v:'var(--verde)', a:'var(--amarillo)', g:'var(--verde),var(--amarillo)'};
  stripes.forEach(d => { const col = d._c === 'g' ? C.g : `${C[d._c]},${C[d._c]}`;
    d.style.background = `linear-gradient(${dir > 0 ? 90 : 270}deg,${col} 55%,rgba(0,0,0,0))`; });
}
function setHud(i){
  hud.classList.toggle('off', i === 0);
  const n = N-1, k = Math.max(1, i);
  $('#lapN').textContent = String(k).padStart(2,'0') + ' / ' + n;
  const p = i === 0 ? 0 : k/n;
  $$('#sect i').forEach((el, j) => el.style.width = Math.max(0, Math.min(1, (p - j/3)*3))*100 + '%');
}
function go(i, back){
  i = Math.max(0, Math.min(N-1, i));
  if (i === cur || busy) return;
  if (back === undefined) back = i < cur;
  busy = true;
  const prev = S[cur], s = S[i], pIdx = cur; cur = i;
  SW.forEach(w => { if (w.sec === prev) w.stop(); });
  if (prev && prev.dataset.fx === 'orbit' && OR) OR.stop();
  const dir = back ? -1 : 1, X = DW*1.7;
  const show = () => {
    if (prev){ prev.classList.remove('active'); gsap.set(prev, {clearProps:'transform,opacity'}); if (TL[pIdx]){ TL[pIdx].revert(); TL[pIdx] = null; } }
    s.classList.add('active');
    if (TL[i]){ TL[i].revert(); TL[i] = null; }
    SW.forEach(w => { if (w.sec === s) w.reset(); });
    TL[i] = enter(s);
    setHud(i);
    const im = $('.bg .bgi, .bgstack img', s); bd.style.backgroundImage = im ? `url("${im.src}")` : 'none';
  };
  if (!prev){ show(); gsap.fromTo(s, {opacity:0}, {opacity:1, duration:.8}); busy = false; }
  else {
    paint(dir);
    const tl = gsap.timeline({onComplete:() => { gsap.set(sting, {visibility:'hidden'}); busy = false; }});
    tl.set(sting, {visibility:'visible'})
      .set([stBd, ...stripes], {x:dir*X})
      .set(stLogo, {opacity:0})
      .to(prev, {x:-dir*140, duration:.42, ease:'power2.in'}, 0)
      .to(stripes, {x:0, duration:.42, ease:'power3.in', stagger:{each:.018, from:'random'}}, 0)
      .to(stBd, {x:0, duration:.42, ease:'power3.in'}, .07)
      .fromTo(stLogo, {opacity:0, x:dir*260, scaleX:1.5, filter:'blur(8px)'}, {opacity:1, x:0, scaleX:1, filter:'blur(0px)', duration:.3, ease:'expo.out'}, .45)
      .add(show, .5)
      .to(stLogo, {opacity:0, x:-dir*320, scaleX:1.4, filter:'blur(8px)', duration:.3, ease:'power3.in'}, .62)
      .to(stBd, {x:-dir*X, duration:.5, ease:'power3.out'}, .7)
      .to(stripes, {x:-dir*X, duration:.55, ease:'power3.out', stagger:{each:.018, from:'random'}}, .74)
      .fromTo(s, {x:dir*120}, {x:0, duration:.7, ease:'power3.out'}, .7);
  }
  history.replaceState(null, '', '#'+(s.dataset.name||i));
  if (COARSE && navigator.vibrate) try{ navigator.vibrate(8); }catch(e){}
}
const idx = name => Math.max(0, S.findIndex(s => s.dataset.name === name));
const next = () => go(cur+1, false), prev = () => go(cur-1, true);
addEventListener('keydown', e => {
  if (['ArrowRight','ArrowDown','PageDown',' '].includes(e.key)){ e.preventDefault(); next(); }
  else if (['ArrowLeft','ArrowUp','PageUp'].includes(e.key)){ e.preventDefault(); prev(); }
  else if (e.key==='Home') go(0,true); else if (e.key==='End') go(N-1);
  else if (e.key.toLowerCase()==='f') fs();
  else if (e.key.toLowerCase()==='l') setLang(LANG==='es'?'en':'es');
  wake();
});
const INTERACTIVE = 'a,button,.it,.orbit,.word,.pill,.stat,.fact,.br,.chip,[data-k]';
$('#stage').addEventListener('click', e => {
  if (e.target.closest(INTERACTIVE)) return;
  if (swallow){ swallow = false; return; }
  if (cur === 0) return;
  (ROT ? e.clientY < innerHeight*.3 : e.clientX < innerWidth*.3) ? prev() : next();
});
let wheelLock = 0;
addEventListener('wheel', e => { const n = Date.now(); if (n < wheelLock || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 20) return; wheelLock = n + 1100; (e.deltaY || e.deltaX) > 0 ? next() : prev(); }, {passive:true});
// gestos
let t0 = null, q0 = 0, dd = 0, ts = 0, swallow = false, axis = null;
const P = t => ROT ? t.clientY : t.clientX, Q = t => ROT ? t.clientX : t.clientY;
addEventListener('touchstart', e => {
  wake();
  if (!note.classList.contains('hidden') || e.touches.length > 1 || e.target.closest('.orbit')) { t0 = null; return; }
  t0 = P(e.touches[0]); q0 = Q(e.touches[0]); dd = 0; axis = null; ts = performance.now();
}, {passive:true});
addEventListener('touchmove', e => {
  if (t0 === null || busy) return;
  const t = e.touches[0]; dd = P(t) - t0; const dq = Q(t) - q0;
  if (!axis && (Math.abs(dd) > 8 || Math.abs(dq) > 8)) axis = Math.abs(dd) >= Math.abs(dq) ? 'x' : 'y';
  if (axis !== 'x') return;
  const edge = (cur === 0 && dd > 0) || (cur === N-1 && dd < 0) || cur === 0;
  gsap.set(S[cur], {x: dd*(edge ? .1 : .3)/SCALE});
}, {passive:true});
addEventListener('touchend', () => {
  if (t0 === null) return;
  const v = Math.abs(dd)/Math.max(1, performance.now()-ts);
  if (Math.abs(dd) > 10) swallow = true;
  const ok = axis === 'x' && (Math.abs(dd) > 55 || (v > .35 && Math.abs(dd) > 22)) && cur !== 0;
  if (ok) { gsap.set(S[cur], {x:0}); dd < 0 ? next() : prev(); }
  else gsap.to(S[cur], {x:0, duration:.5, ease:'power3.out'});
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
$('#bLang').onclick = e => { e.stopPropagation(); setLang(LANG==='es'?'en':'es'); };
$$('.gbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); setLang(b.dataset.lang); mobileFS(); setTimeout(() => go(1, false), 260); }));
$$('[data-goto]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); const j = idx(b.dataset.goto); go(j, j < cur); }));
$('#rotok').addEventListener('click', e => { e.stopPropagation(); forceRot = true; refit(); });
function buildRot(){
  const es = LANG === 'es';
  $('#rnt').textContent = es ? 'Gira tu teléfono' : 'Rotate your phone';
  $('#rnp').textContent = es ? 'Esta presentación se ve en horizontal y a pantalla completa. Si al girarlo la pantalla no cambia:' : 'This presentation is designed for landscape and full screen. If the screen does not rotate:';
  $('#rotok').textContent = es ? 'Ver en vertical' : 'View in portrait';
  $('#rnsteps').innerHTML = IOS
    ? (es ? '<li>Abre el <b>Centro de control</b>: desliza hacia abajo desde la esquina superior derecha.</li><li>Toca el <b>candado de rotación</b> para desactivarlo.</li><li>Gira el teléfono.</li>' : '<li>Open <b>Control Center</b>: swipe down from the top-right corner.</li><li>Tap the <b>rotation lock</b> to turn it off.</li><li>Rotate your phone.</li>')
    : (es ? '<li>Desliza hacia abajo desde arriba para abrir los <b>ajustes rápidos</b>.</li><li>Activa <b>Girar automáticamente</b>.</li><li>Gira el teléfono.</li>' : '<li>Swipe down from the top to open <b>Quick Settings</b>.</li><li>Turn on <b>Auto-rotate</b>.</li><li>Rotate your phone.</li>');
}

/* ---------- parallax de fondo ---------- */
if (!COARSE){
  addEventListener('mousemove', e => {
    const mx = e.clientX/innerWidth - .5, my = e.clientY/innerHeight - .5, s = S[cur]; if (!s) return;
    $$('[data-par]', s).forEach(im => gsap.to(im, {x:-mx*30, y:-my*20, duration:1.2, ease:'power3.out', overwrite:'auto'}));
  });
}

/* ---------- controles ---------- */
const ctrl = $('#ctrl'); let idle;
function wake(){ ctrl.classList.remove('hide'); clearTimeout(idle); idle = setTimeout(() => ctrl.classList.add('hide'), 3000); }
addEventListener('mousemove', wake); wake();

/* ---------- carga: semáforo de partida ---------- */
setLang(LANG);
const imgs = [...new Set($$('img').map(i => i.src))];
let done = 0; const lights = $$('.lights span');
const tick = () => { done++; const k = Math.ceil(done/imgs.length*5); lights.forEach((l, j) => l.classList.toggle('on', j < k)); };
const loadAll = imgs.map(src => new Promise(r => { const im = new Image(); im.onload = im.onerror = () => { tick(); r(); }; im.src = src; }));
const h = location.hash.slice(1), startAt = h ? Math.max(0, S.findIndex(s => s.dataset.name === h)) : 0;
setHud(0);
Promise.race([Promise.all([document.fonts.ready, ...loadAll]), new Promise(r => setTimeout(r, 9000))]).then(() => {
  lights.forEach(l => l.classList.add('on'));
  setTimeout(() => $('.lights').classList.add('go'), 350);
  setTimeout(() => { $('#loader').classList.add('done'); go(startAt, false); }, 850);
  setTimeout(() => { ready = true; updNote(); }, 1900);
});
})();
