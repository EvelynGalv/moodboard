(() => {
const $ = (s, r=document) => r.querySelector(s), $$ = (s, r=document) => [...r.querySelectorAll(s)];
const deck = $('#deck'), app = $('#app');
const S = $$('section.slide', deck), N = S.length;
const COARSE = matchMedia('(pointer:coarse)').matches;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
let cur = -1, busy = false, SCALE = 1, DW = 1920, DH = 1080, ROT = false, PH = false, forceRot = false, ready = false;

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
  DH = r < 16/9 ? Math.min(Math.round(1920/r), 1500) : 1080;
  deck.style.width = DW+'px'; deck.style.height = DH+'px'; deck.style.setProperty('--dh', DH+'px');
  SCALE = Math.min(W/DW, H/DH);
  deck.style.transform = `translate(${(W-DW*SCALE)/2}px,${(H-DH*SCALE)/2}px) scale(${SCALE})`;
}
const note = $('#rotnote');
function updNote(){ (ready && PH && !forceRot) ? note.classList.remove('hidden') : note.classList.add('hidden'); }
const STANDALONE = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
function scrollMode(){ document.documentElement.classList.toggle('scrollhide', IOS && !STANDALONE && !ROT); }
function refit(){ fit(); scrollMode(); updNote(); }
addEventListener('resize', refit); addEventListener('orientationchange', () => setTimeout(refit, 250));
if (window.visualViewport) visualViewport.addEventListener('resize', refit);
fit(); setTimeout(() => { scrollMode(); }, 0);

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
const fmt = (el, v) => Math.round(v).toLocaleString('es-CL');
$$('[data-type]').forEach(el => el.dataset.txt = el.textContent);

/* ---------- lienzos: polvo dorado, red de datos, aroma ---------- */
function sprite(r, rgb){
  const c = document.createElement('canvas'); c.width = c.height = r*2; const g = c.getContext('2d');
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.35, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, r*2, r*2); return c;
}
const SP_GOLD = sprite(24, '255,214,140'), SP_SOFT = sprite(60, '255,240,215');
function sizeCanvas(cv){ const w = cv.offsetWidth, h = cv.offsetHeight; cv.width = w; cv.height = h; return [w, h]; }
function dust(cv){
  // lienzo a media resolución y 30 cuadros por segundo: el polvo es suave, no necesita más
  const w = Math.round(cv.offsetWidth/2), h = Math.round(cv.offsetHeight/2); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  const P = Array.from({length: COARSE ? 30 : 70}, () => ({x: Math.random()*w, y: Math.random()*h, r: .6 + Math.random()*2.4, v: .08 + Math.random()*.3, d: Math.random()*6.28, s: .5 + Math.random()*1.5}));
  let id, t = 0, last = 0;
  const f = (now) => { id = requestAnimationFrame(f); if (now - last < 32) return; last = now; t += .032; g.clearRect(0, 0, w, h);
    for (const p of P){ p.y -= p.v; p.x += Math.sin(t*p.s + p.d)*.25; if (p.y < -20){ p.y = h + 20; p.x = Math.random()*w; }
      const a = .25 + .55*(.5 + .5*Math.sin(t*2*p.s + p.d)); g.globalAlpha = a; const z = p.r*3.2; g.drawImage(SP_GOLD, p.x - z/2, p.y - z/2, z, z); }
    g.globalAlpha = 1; };
  id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
}
function mesh(cv){
  const [w, h] = sizeCanvas(cv), g = cv.getContext('2d');
  const dark = cv.closest('.ink') !== null, col = dark ? '229,197,114' : '138,100,20';
  const P = Array.from({length: Math.round(w*h/26000)}, () => ({x: Math.random()*w, y: Math.random()*h, vx: (Math.random()-.5)*.25, vy: (Math.random()-.5)*.25}));
  const R = 170, sig = []; let id, last = 0;
  const f = (now) => { g.clearRect(0, 0, w, h);
    for (const p of P){ p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1; }
    const edges = [];
    for (let i = 0; i < P.length; i++) for (let j = i+1; j < P.length; j++){
      const dx = P[i].x - P[j].x, dy = P[i].y - P[j].y, d = dx*dx + dy*dy;
      if (d < R*R){ const a = (1 - Math.sqrt(d)/R)*(dark ? .2 : .16); g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = 1; g.beginPath(); g.moveTo(P[i].x, P[i].y); g.lineTo(P[j].x, P[j].y); g.stroke(); edges.push([i, j]); }
    }
    g.fillStyle = `rgba(${col},${dark ? .45 : .35})`;
    for (const p of P){ g.beginPath(); g.arc(p.x, p.y, 1.6, 0, 6.28); g.fill(); }
    if (now - last > 380 && edges.length){ last = now; const e = edges[Math.floor(Math.random()*edges.length)]; sig.push({e, t: 0}); }
    g.globalCompositeOperation = 'lighter';
    for (let k = sig.length - 1; k >= 0; k--){ const s = sig[k]; s.t += .02; if (s.t >= 1){ sig.splice(k, 1); continue; }
      const a = P[s.e[0]], b = P[s.e[1]], x = a.x + (b.x - a.x)*s.t, y = a.y + (b.y - a.y)*s.t; g.globalAlpha = Math.sin(s.t*3.14); g.drawImage(SP_GOLD, x - 14, y - 14, 28, 28); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    id = requestAnimationFrame(f); };
  id = requestAnimationFrame(f); return () => cancelAnimationFrame(id);
}
function aroma(cv){
  const [w, h] = sizeCanvas(cv), g = cv.getContext('2d');
  const P = Array.from({length: 22}, () => ({x: w*(.3 + Math.random()*.4), y: h*(.4 + Math.random()*.6), r: 40 + Math.random()*90, v: .25 + Math.random()*.45, a: Math.random(), d: Math.random()*6}));
  let id, t = 0;
  const f = () => { t += .01; g.clearRect(0, 0, w, h);
    for (const p of P){ p.y -= p.v; p.x += Math.sin(t*2 + p.d)*.5; p.a += .004; if (p.y < -p.r){ p.y = h + p.r; p.a = 0; }
      g.globalAlpha = Math.min(.22, p.a)*(p.y/h); g.drawImage(SP_SOFT, p.x - p.r, p.y - p.r, p.r*2, p.r*2); }
    g.globalAlpha = 1; id = requestAnimationFrame(f); };
  f(); return () => cancelAnimationFrame(id);
}

/* ---------- efectos por lámina ---------- */
const kids = (el, sel) => $$(sel, el);
const drawPaths = (tl, ps, t, d=1.2, st=.12) => { if (ps.length) tl.fromTo(ps, {strokeDashoffset:1}, {strokeDashoffset:0, duration:d, stagger:st, ease:'power2.inOut'}, t); };
const FX = {
  cover(sec, tl, L){ const gl = $('.glow', sec); if (gl) L.push(gsap.to(gl, {opacity:.55, scale:1.15, duration:2.6, ease:'sine.inOut', repeat:-1, yoyo:true})); },
  propuesta(sec, tl, L){ const sp = $('.spin', sec); L.push(gsap.to(sp, {rotate:360, duration:6, ease:'none', repeat:-1})); },
  diag(sec, tl, L){
    tl.from($$('.rule', sec), {scaleX:0, duration:1.2, stagger:.12, ease:'expo.inOut'}, .5);
    const sc = $$('.scan', sec);
    const l = gsap.timeline({repeat:-1, delay:1.8});
    sc.forEach((s, i) => l.fromTo(s, {top:-70, opacity:1}, {top:250, duration:1.3, ease:'power1.inOut'}, i*.9).set(s, {opacity:0}));
    L.push(l);
  },
  ba(sec, tl, L){
    const c = $('.chaos', sec), nw = $('.bw-new', sec);
    if (c) L.push(gsap.timeline({repeat:-1, delay:1.6}).to(c, {boxShadow:'inset 0 0 0 3px rgba(214,67,52,.75)', duration:.18, repeat:3, yoyo:true}).to(c, {duration:2.2}));
    if (nw){ let g = $('.gl', nw); if (!g){ g = document.createElement('i'); g.className = 'gl'; nw.appendChild(g); } L.push(gsap.to(g, {opacity:1, duration:1.8, ease:'sine.inOut', repeat:-1, yoyo:true, delay:1.2})); }
  },
  ficha(sec, tl, L){
    FX.ba(sec, tl, L);
    // el aviso de Apple Pay se muestra mientras la grabación está quieta arriba
    const ap = $('.apay', sec), tp = $('.apay .tap', sec), v = $('.pdpn video', sec);
    let shown = false;
    const tick = () => { const on = v && v.currentTime > .25 && v.currentTime < 2.3; if (on !== shown){ shown = on; gsap.to(ap, {opacity:on ? 1 : 0, duration:.35}); if (on) gsap.fromTo(tp, {scale:.4, opacity:1}, {scale:2.4, opacity:0, duration:1.1, ease:'power2.out', delay:.3}); } };
    gsap.ticker.add(tick); L.push(() => { gsap.ticker.remove(tick); gsap.set(ap, {opacity:0}); });
  },
  celular(sec, tl, L){ tl.from($$('.bar s', sec), {scaleX:0, duration:2, stagger:.3, ease:'power3.out'}, 1); },
  notes(sec, tl, L){ tl.from($$('.pyr i', sec), {scaleX:0, duration:1.6, stagger:.25, ease:'power3.out'}, 1.1); const a = $('canvas.aroma', sec); if (a) L.push(aroma(a)); },
  brain(sec, tl, L){
    const sp = $$('.spoke', sec); sp.forEach(s => s.setAttribute('pathLength', 1));
    const nodes = $$('.node', sec), chips = $$('.chip', sec), pk = $$('.pkd', sec), core = $('.core', sec), out = $('.out', sec);
    tl.from(core, {scale:.4, opacity:0, duration:1.4, ease:'elastic.out(1,.6)'}, .3);
    drawPaths(tl, $$('.core .sym path', sec), .7, 1.3, .2); tl.from($('.core .sym circle', sec), {scale:0, transformOrigin:'center', duration:.6, ease:'back.out(3)'}, 1.6);
    tl.from([...$$('.ring,.ring3', sec), $('.dring', sec)], {opacity:0, duration:1.4, stagger:.12}, .4);
    tl.from(nodes, {scale:0, opacity:0, duration:.8, stagger:.09, ease:'back.out(2)'}, .9);
    tl.fromTo(sp, {strokeDashoffset:1}, {strokeDashoffset:0, duration:.8, stagger:.08, ease:'power2.inOut'}, 1.2);
    L.push(gsap.to($('.iring', sec), {rotate:360, duration:7, ease:'none', repeat:-1}));
    tl.from($('.iring', sec), {scale:.5, opacity:0, duration:1.6}, .5);
    L.push(gsap.to($('.dring', sec), {rotate:-360, duration:40, ease:'none', repeat:-1}));
    L.push(gsap.to($('.cglow', sec), {opacity:1, duration:1.6, ease:'sine.inOut', repeat:-1, yoyo:true}));
    const m = gsap.timeline({repeat:-1, delay:2.4});
    nodes.forEach((n, k) => {
      const t = k*.6, p = pk[k];
      m.add(() => n.classList.add('on'), t).add(() => n.classList.remove('on'), t + 1.1);
      m.fromTo(chips[k], {opacity:0, y:8}, {opacity:1, y:0, duration:.4, ease:'power2.out'}, t);
      m.fromTo(p, {x:+p.dataset.x1, y:+p.dataset.y1, opacity:0}, {x:+p.dataset.x2, y:+p.dataset.y2, opacity:1, duration:.9, ease:'power1.in'}, t + .1).to(p, {opacity:0, duration:.15}, t + 1);
    });
    const tp = nodes.length*.6 + .6;
    m.fromTo($$('.pls', sec), {scale:1, opacity:.9}, {scale:3.2, opacity:0, duration:1.8, stagger:.35, ease:'power2.out'}, tp);
    m.fromTo($('.halo2', sec), {opacity:0}, {opacity:1, duration:.5, yoyo:true, repeat:1}, tp);
    m.fromTo(out, {opacity:0, y:-20}, {opacity:1, y:0, duration:.8, ease:'power3.out'}, tp + .3);
    m.to(chips, {opacity:0, duration:.5}, tp + 2.6).to(out, {opacity:0, duration:.5}, tp + 3.4).to({}, {duration:.6});
    L.push(m);
  },
  test(sec, tl, L){
    const cards = $$('.tcard', sec), dots = $$('.rail b', sec), fill = $('.fillr', sec), W = [0, 572, 1144];
    const b0 = $('.tcard[data-i="0"] .bub', sec), b0t = b0.childNodes[0].textContent, ch = $$('.chips3 span', sec), b2 = $('.tcard[data-i="2"] .bub', sec);
    const m = gsap.timeline({repeat:-1, delay:1.8});
    const on = i => () => { cards.forEach((c, k) => c.classList.toggle('on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k <= i)); };
    m.add(on(0), 0).to(fill, {width:W[0], duration:.3}, 0)
     .set(b0.childNodes[0], {textContent:''}, 0).to(b0, {opacity:1, duration:.3}, .1)
     .to({n:0}, {n:b0t.length, duration:1.1, ease:'none', onUpdate(){ b0.childNodes[0].textContent = b0t.slice(0, Math.round(this.targets()[0].n)); }}, .3)
     .add(on(1), 2.4).to(fill, {width:W[1], duration:.9, ease:'power2.inOut'}, 1.6)
     .fromTo(ch, {opacity:0, y:12, scale:.9}, {opacity:1, y:0, scale:1, duration:.5, stagger:.25, ease:'back.out(2)'}, 2.5)
     .add(on(2), 4.8).to(fill, {width:W[2], duration:.9, ease:'power2.inOut'}, 4)
     .fromTo(b2, {opacity:0, y:14}, {opacity:1, y:0, duration:.6, ease:'back.out(1.6)'}, 4.9)
     .to([b0, b2, ...ch], {opacity:0, duration:.5}, 7.6).add(() => { cards.forEach(c => c.classList.remove('on')); dots.forEach(d => d.classList.remove('on')); }, 7.9).to(fill, {width:0, duration:.5}, 7.8).to({}, {duration:.4});
    L.push(m);
  },
  memory(sec, tl, L){
    const fs = $$('[data-type]', sec), sl = $('.scanl', sec), ms = $('.match s', sec);
    fs.forEach(f => f.textContent = '');
    const m = gsap.timeline({delay:1.2});
    fs.forEach((f, k) => {
      const txt = f.dataset.txt, o = {n:0};
      m.add(() => { f.innerHTML = '<span></span><i class="caret"></i>'; }, k*1.0);
      m.to(o, {n:txt.length, duration:.75, ease:'none', onUpdate(){ f.firstChild.textContent = txt.slice(0, Math.round(o.n)); }, onComplete(){ f.textContent = txt; }}, k*1.0 + .05);
    });
    m.fromTo(ms, {scaleX:0}, {scaleX:1, duration:1.4, ease:'power3.out'}, fs.length + .1)
     .fromTo($('.btl', sec), {scale:.6, opacity:0}, {scale:1, opacity:1, duration:.9, ease:'back.out(2)'}, fs.length - .2);
    L.push(m);
    L.push(gsap.timeline({repeat:-1, delay:1}).fromTo(sl, {top:-120, opacity:1}, {top:760, duration:2.6, ease:'power1.inOut'}).set(sl, {opacity:0}).to({}, {duration:1.6}));
    const items = $$('.nums>div', sec);
    const c = gsap.timeline({repeat:-1, delay:2});
    items.forEach((it, i) => c.add(() => items.forEach((x, k) => x.classList.toggle('on', k === i)), i*1.8));
    c.to({}, {duration:1.8}); L.push(c);
    L.push(() => fs.forEach(f => f.textContent = f.dataset.txt));
  },
  pipe(sec, tl, L){ L.push(gsap.delayedCall(1.9, () => FX.pipeGo(sec, L))); },
  pipeGo(sec, L){
    const svg = $('svg.wires', sec), inner = $('.inner', sec), ns = 'http://www.w3.org/2000/svg';
    svg.innerHTML = '<defs><linearGradient id="wg" x1="0" x2="1"><stop offset="0" stop-color="#8A6414"/><stop offset="1" stop-color="#E5C572"/></linearGradient></defs>';
    const ir = inner.getBoundingClientRect();
    const pos = (el, side) => { const r = el.getBoundingClientRect(); return [((side ? r.right : r.left) - ir.left)/SCALE + (side ? 26 : -26), (r.top + r.height/2 - ir.top)/SCALE]; };
    const A = $$('[data-a]', sec), B = $$('[data-b]', sec), C = $$('[data-c]', sec);
    // flechas fijas entre columnas
    const cols = $$('.pc', sec).map(c => c.getBoundingClientRect());
    for (let k = 0; k < 2; k++){ const x1 = (cols[k].right - ir.left)/SCALE + 30, x2 = (cols[k+1].left - ir.left)/SCALE - 30, y = (cols[k].top + cols[k].height/2 - ir.top)/SCALE;
      const p = document.createElementNS(ns, 'path'); p.setAttribute('class', 'arr'); p.setAttribute('d', `M${x1},${y} H${x2} M${x2-10},${y-7} L${x2},${y} L${x2-10},${y+7}`); p.style.stroke = 'rgba(229,197,114,.35)'; svg.appendChild(p); }
    const FL = [[[0, 4], 0, 0], [[1], 1, 1], [[2, 3], 2, 2], [[1, 2], 3, 3]];
    const m = gsap.timeline({repeat:-1, delay:2});
    FL.forEach(([as, b, c], k) => {
      const t = k*3.1, segs = [];
      as.forEach(a => segs.push([pos(A[a], 1), pos(B[b], 0)]));
      segs.push([pos(B[b], 1), pos(C[c], 0)]);
      const els = segs.map(([p, q], j) => {
        const mx = (p[0] + q[0])/2, path = document.createElementNS(ns, 'path');
        path.setAttribute('d', `M${p[0]},${p[1]} C${mx},${p[1]} ${mx},${q[1]} ${q[0]},${q[1]}`); path.setAttribute('pathLength', 1);
        path.style.strokeDasharray = 1; path.style.strokeDashoffset = 1; path.style.opacity = 0; svg.appendChild(path);
        const dot = document.createElementNS(ns, 'circle'); dot.setAttribute('r', 6); dot.style.opacity = 0; svg.appendChild(dot);
        return {path, dot, last: j === segs.length - 1};
      });
      const lit = [...as.map(a => A[a]), B[b], C[c]];
      m.add(() => as.forEach(a => A[a].classList.add('on')), t);
      els.forEach(({path, dot, last}) => {
        const st = t + (last ? 1.1 : .2), L2 = path.getTotalLength(), o = {p:0};
        m.to(path, {opacity:1, duration:.01}, st).to(path, {strokeDashoffset:0, duration:.8, ease:'power2.inOut'}, st)
         .to(o, {p:1, duration:.8, ease:'power2.inOut', onStart(){ dot.style.opacity = 1; }, onUpdate(){ const pt = path.getPointAtLength(o.p*L2); dot.setAttribute('cx', pt.x); dot.setAttribute('cy', pt.y); }, onComplete(){ dot.style.opacity = 0; }}, st);
        m.to(path, {opacity:0, duration:.5}, t + 2.7);
        m.set(path, {strokeDashoffset:1}, t + 3.05);
      });
      m.add(() => B[b].classList.add('on'), t + .95).add(() => C[c].classList.add('on'), t + 1.9);
      m.add(() => lit.forEach(e => e.classList.remove('on')), t + 2.8);
    });
    L.push(m);
  },
  clima(sec, tl, L){
    const wx = $$('.wx', sec), st = $$('.steps>div', sec);
    const c = gsap.timeline({repeat:-1, delay:1.6});
    wx.forEach((w, i) => c.add(() => wx.forEach((x, k) => x.classList.toggle('on', k === i)), i*2.2));
    st.forEach((s, i) => c.add(() => st.forEach((x, k) => x.classList.toggle('on', k === i)), i*2.2));
    c.to({}, {duration:2.2}); L.push(c);
    tl.from($('.sun', sec), {scale:0, rotate:-90, duration:1.4, ease:'back.out(1.8)'}, 1.2);
    tl.from($('.hero img', sec), {x:60, opacity:0, duration:1.4}, 1);
  },
  tiers(sec, tl, L){ tl.from($('.lvl i', sec), {scaleX:0, duration:2.2, ease:'power3.inOut'}, 1.8); drawPaths(tl, $$('.tis .ico path', sec), 1, 1.2, .06); },
  wallet(sec, tl, L){
    const sh = $('.sheen', sec), q = $('.qscan', sec), card = $('.mcard', sec);
    tl.from(card, {rotateY:-35, rotateX:10, y:40, opacity:0, transformPerspective:900, duration:1.6, ease:'expo.out'}, .5);
    tl.from($$('.mv .row', sec), {x:40, opacity:0, duration:.8, stagger:.2}, 1.6);
    L.push(gsap.timeline({repeat:-1, delay:1.4}).fromTo(sh, {left:'-60%'}, {left:'160%', duration:1.4, ease:'power2.inOut'}).to({}, {duration:2.2}));
    L.push(gsap.timeline({repeat:-1, delay:2}).fromTo(q, {top:0, opacity:1}, {top:167, duration:1.2, ease:'sine.inOut', yoyo:true, repeat:1}).set(q, {opacity:0}).to({}, {duration:1.5}));
    L.push(gsap.to(card, {y:-8, duration:2.4, ease:'sine.inOut', repeat:-1, yoyo:true, delay:2}));
    L.push(gsap.to($('.cj', sec), {scale:1.03, duration:1, repeat:-1, yoyo:true, delay:2.5, ease:'sine.inOut'}));
  },
  notify(sec, tl, L){
    const ns = $$('.nt', sec); gsap.set(ns, {opacity:0});
    const m = gsap.timeline({repeat:-1, delay:1.2});
    m.fromTo(ns, {opacity:0, y:-70, scale:.94}, {opacity:1, y:0, scale:1, duration:.8, stagger:1.1, ease:'back.out(1.4)'})
     .to(ns, {duration:3}).to(ns, {opacity:0, y:-20, duration:.6, stagger:.08}).to({}, {duration:.6});
    L.push(m); L.push(() => gsap.set(ns, {clearProps:'all'}));
  },
  casa(sec, tl, L){ FX.ba(sec, tl, L); const e = $('.empty', sec); tl.from(e, {scale:.8, opacity:0, duration:.8, ease:'back.out(2)'}, 1.4); L.push(gsap.to(e, {opacity:.35, duration:.7, repeat:-1, yoyo:true, delay:2.4, ease:'sine.inOut'})); },
  summary(sec, tl, L){
    drawPaths(tl, $$('.ico path', sec), 1, 1.2, .05);
    const cs = $$('.sc', sec), c = gsap.timeline({repeat:-1, delay:2.2});
    cs.forEach((s, i) => c.add(() => cs.forEach((x, k) => x.classList.toggle('on', k === i)), i*1.3));
    c.to({}, {duration:1.3}); L.push(c); L.push(() => cs.forEach(x => x.classList.remove('on')));
  },
  geo(sec, tl, L){
    $$('.chat', sec).forEach((ch, k) => {
      const q = $('.q', ch), d = $('.dots', ch), a = $('.a', ch);
      q.textContent = q.dataset.q; a.innerHTML = a.dataset.a;
      const wrap = n => [...n.childNodes].forEach(c => { if (c.nodeType === 3){ const f = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(p => { if (!p) return; const s = document.createElement('span'); s.className = 'tk'; s.textContent = p; f.appendChild(s); }); c.replaceWith(f); } else wrap(c); });
      wrap(a);
      const t = 1.2 + k*1.4, tk = $$('.tk', a), mk = $('mark', a);
      gsap.set(tk, {opacity:0});
      tl.fromTo(q, {opacity:0, y:14}, {opacity:1, y:0, duration:.6, ease:'back.out(1.6)'}, t)
        .to(d, {opacity:1, duration:.3}, t + .6).to(d, {opacity:0, duration:.2}, t + 1.7)
        .to(tk, {opacity:1, duration:.08, stagger:.045, ease:'none'}, t + 1.8)
        .fromTo(mk, {'--m':'0%'}, {'--m':'100%', duration:.7, ease:'power2.out'}, t + 1.8 + tk.length*.045);
    });
  },
  chap1(sec, tl, L){ L.push(gsap.to($('.phone', sec), {y:-14, duration:2.6, ease:'sine.inOut', repeat:-1, yoyo:true, delay:1.5})); },
  chap2(sec, tl, L){
    const b = $('.bigsym', sec);
    drawPaths(tl, $$('.sym path', b), .5, 1.8, .3);
    tl.from($('.sym circle', b), {scale:0, transformOrigin:'center', duration:.8, ease:'back.out(3)'}, 2);
    tl.from($$('i', b), {scale:.6, opacity:0, duration:1.6, stagger:.15}, .3);
    L.push(gsap.to($('.r2', b), {rotate:360, duration:30, ease:'none', repeat:-1}));
    L.push(gsap.to($('.bglow', b), {opacity:1, scale:1.15, duration:2.2, ease:'sine.inOut', yoyo:true, repeat:-1, delay:2}));
    L.push(gsap.timeline({repeat:-1, delay:2}).fromTo($('.r1', b), {scale:1, opacity:.9}, {scale:1.25, opacity:0, duration:2.2, ease:'power2.out'}));
  },
  chap3(sec, tl, L){
    const cs = $$('.fcard', sec);
    tl.from(cs, {y:200, opacity:0, rotate:0, duration:1.4, stagger:.15, ease:'expo.out'}, .4);
    tl.fromTo(cs, {rotate:0, x:0}, {rotate:i => [-14, 0, 14][i], x:i => [-150, 0, 150][i], y:i => [40, 0, 40][i], duration:1.4, stagger:.08, ease:'expo.inOut'}, 1.3);
    cs.forEach((c, i) => L.push(gsap.timeline({repeat:-1, delay:2.8 + i*.5}).fromTo($('.sheen', c), {left:'-60%'}, {left:'160%', duration:1.3, ease:'power2.inOut'}).to({}, {duration:2.4})));
    L.push(gsap.to($('.fan', sec), {y:-10, duration:2.8, ease:'sine.inOut', repeat:-1, yoyo:true, delay:3}));
  },
  result(sec, tl, L){
    tl.from($$('.rr', sec), {opacity:0, x:-30, duration:.9, stagger:.18}, .9);
    tl.to($$('.rr>i', sec), {scaleX:1, duration:1.2, stagger:.18, ease:'power3.out'}, 1);
    drawPaths(tl, $$('.rr .ico path', sec), 1.1, 1, .05);
    L.push(() => gsap.set($$('.rr>i', sec), {scaleX:0}));
  },
};

/* ---------- entrada de cada lámina ---------- */
const TL = new Array(N).fill(null), LOOPS = new Array(N).fill(null);
function enter(sec, i){
  const tl = gsap.timeline({defaults:{ease:'expo.out'}});
  const bgi = $$('.bg .bgi', sec);
  if (bgi.length) tl.fromTo(bgi, {scale:1.12}, {scale:1, duration:2.6}, 0);
  let t = .2;
  // texto manuscrito: se escribe trazo a trazo
  $$('svg[data-hand]', sec).forEach(svg => {
    const ps = $$('path', svg), st = .085;
    tl.fromTo(ps, {strokeDashoffset:1, fillOpacity:0}, {strokeDashoffset:0, duration:.5, stagger:st, ease:'power1.inOut'}, t + .3);
    tl.to(ps, {fillOpacity:1, duration:.45, stagger:st, ease:'power1.out'}, t + .65);
    t += ps.length*st + .5;
  });
  $$('[data-split],[data-up],[data-pop],[data-wipe],[data-stag],[data-rise]', sec).forEach(el => {
    if (el.matches('[data-split]')){
      const ws = $$('.wi', el);
      tl.from(ws, {yPercent:110, duration:1.1, stagger:.05}, t); t += .2 + ws.length*.035;
    } else if (el.matches('[data-wipe]')){
      tl.fromTo(el, {clipPath:'inset(100% 0% 0% 0%)'}, {clipPath:'inset(0% 0% 0% 0%)', duration:1.4, ease:'expo.inOut'}, Math.max(.05, t-.4));
      const im = $('img', el); if (im) tl.from(im, {scale:1.2, duration:2}, Math.max(.05, t-.4)); t += .12;
    } else if (el.matches('[data-rise]')){
      tl.from(el, {opacity:0, y:70, duration:1.3}, Math.max(.1, t-.3)); t += .12;
    } else if (el.matches('[data-stag]')){
      const ks = [...el.children];
      tl.from(ks, {opacity:0, y:40, duration:1, stagger:.09}, t); t += .15 + ks.length*.05;
    } else {
      tl.from(el, {opacity:0, y:22, duration:1}, t); t += .08;
    }
  });
  // marca Estela: el símbolo se dibuja
  $$('[data-estela]', sec).forEach(e => {
    drawPaths(tl, $$('.sym path', e), .3, 1.2, .2);
    tl.from($('.sym circle', e), {scale:0, transformOrigin:'center', duration:.6, ease:'back.out(3)'}, 1.1);
    tl.from($('.ew', e), {opacity:0, x:-16, duration:1}, .6);
  });
  const anns = $$('[data-pen]', sec);
  if (anns.length) tl.fromTo(anns, {strokeDashoffset:100}, {strokeDashoffset:0, duration:1.6, stagger:.12, ease:'power2.inOut'}, t + .2);
  $$('[data-count]', sec).forEach(el => {
    const v = parseFloat(el.dataset.count), o = {v:0};
    tl.to(o, {v, duration:2, ease:'power3.out', onUpdate:() => el.textContent = fmt(el, o.v), onComplete:() => el.textContent = fmt(el, v)}, Math.min(t, 1.2));
    el.textContent = fmt(el, 0);
  });
  return tl;
}
function startLoops(sec, i, tl){
  const L = [];
  $$('[data-scroll]', sec).forEach(img => {
    const go = () => {
      const box = img.parentElement, dist = img.offsetHeight - box.offsetHeight;
      if (dist <= 10) return;
      const d = dist / +img.dataset.scroll / 4;
      const l = gsap.timeline({repeat:-1, delay:1.8});
      l.to(img, {y:-dist, duration:d, ease:'sine.inOut'}).to(img, {y:-dist, duration:1.4}).to(img, {y:0, duration:Math.min(2.4, d/3), ease:'power3.inOut'}).to(img, {y:0, duration:1});
      L.push(l);
    };
    img.complete ? go() : img.addEventListener('load', go, {once:true});
  });
  if (!REDUCED){
    if (!COARSE) $$('canvas.dust', sec).forEach(c => L.push(dust(c)));
    $$('canvas.mesh', sec).forEach(c => L.push(mesh(c)));
  }
  const runner = $('.runner', sec);
  if (runner) L.push(gsap.timeline({repeat:-1, delay:2.2}).fromTo(runner, {attr:{cx:264}}, {attr:{cx:1416}, duration:3.2, ease:'power1.inOut'}).to(runner, {opacity:0, duration:.3}).set(runner, {attr:{cx:264}, opacity:1}));
  $$('video.rv', sec).forEach(v => { try { v.currentTime = 0; } catch(e){} v.play().catch(() => {}); });
  const fx = sec.dataset.fx; if (fx && FX[fx]) FX[fx](sec, tl, L);
  LOOPS[i] = L;
}
function stopLoops(sec, i){
  (LOOPS[i]||[]).forEach(l => typeof l === 'function' ? l() : l.kill()); LOOPS[i] = null;
  $$('[data-scroll]', sec).forEach(img => gsap.set(img, {y:0}));
  $$('video.rv', sec).forEach(v => v.pause());
  $$('.on', sec).forEach(e => e.classList.remove('on'));
}

/* ---------- carga por cercanía: solo las láminas vecinas tienen imágenes y videos en memoria ---------- */
function warm(i){
  S.forEach((s, k) => {
    const d = Math.abs(k - i);
    $$('img[data-src]', s).forEach(im => {
      if (d <= 1){ if (!im.getAttribute('src')) im.src = im.dataset.src; }
      else if (d >= 3 && im.getAttribute('src')) im.removeAttribute('src');
    });
    $$('video.rv', s).forEach(v => {
      if (d <= 1){ if (!v.getAttribute('src')){ v.poster = v.dataset.poster; v.src = v.dataset.src; } }
      else if (d > 2 && v.getAttribute('src')){ v.pause(); v.removeAttribute('src'); try { v.load(); } catch(e){} }
    });
  });
}
const loaded = im => im.complete && im.naturalWidth ? Promise.resolve() : new Promise(r => { im.addEventListener('load', r, {once:true}); im.addEventListener('error', r, {once:true}); });

/* ---------- navegación: barrido de luz dorada ---------- */
const curtain = $('#curtain'), pane = $('#curtain .pane'), crest = $('#curtain .cr'), hud = $('#hud'), bd = $('#bd');
function setHud(i){
  hud.classList.toggle('off', i === 0 || i === N-1);
  hud.classList.toggle('dark', S[i].classList.contains('ink'));
  $('#hudN').textContent = String(i+1).padStart(2,'0') + ' / ' + String(N).padStart(2,'0');
}
let pending = null;
function release(){ busy = false; if (pending !== null){ const p = pending; pending = null; go(p); } }
function go(i, back){
  i = Math.max(0, Math.min(N-1, i));
  if (busy){ if (i !== cur && pending === null) pending = i; return; }
  if (i === cur) return;
  if (back === undefined) back = i < cur;
  busy = true;
  const prev = S[cur], s = S[i], pIdx = cur; cur = i;
  warm(i);
  const show = () => {
    if (prev){ prev.classList.remove('active'); stopLoops(prev, pIdx); if (TL[pIdx]){ TL[pIdx].revert(); TL[pIdx] = null; } }
    s.classList.add('active');
    if (TL[i]){ TL[i].revert(); TL[i] = null; }
    TL[i] = enter(s, i); startLoops(s, i, TL[i]); setHud(i);
    const im = $('.bg .bgi', s); bd.style.backgroundImage = (im && !COARSE) ? `url("${im.dataset.src || im.src}")` : 'none';
  };
  if (!prev){ show(); gsap.fromTo(s, {opacity:0}, {opacity:1, duration:.9}); busy = false; }
  else {
    const X = DW*1.35, a = back ? -X : X;
    const tl = gsap.timeline({onComplete:() => { gsap.set(curtain, {visibility:'hidden'}); }});
    tl.set(curtain, {visibility:'visible'}).set(pane, {x:a}).set(crest, {opacity:0, scale:.8})
      .to(pane, {x:0, duration:.6, ease:'power3.inOut'}, 0)
      .to(crest, {opacity:1, scale:1, duration:.35, ease:'power2.out'}, .42)
      .add(show, .66)
      .to(crest, {opacity:0, scale:1.08, duration:.3}, .8)
      .to(pane, {x:-a, duration:.65, ease:'power3.inOut'}, .86)
      .add(release, 1.05);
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
document.addEventListener('click', e => {
  const a = e.target.closest('a.browser,a.phone,a.shot');
  if (a && COARSE && !e.target.closest('.go')) e.preventDefault();
}, true);
$('#stage').addEventListener('click', e => {
  if (e.target.closest('button,.go')) return;
  if (!COARSE && e.target.closest('a')) return;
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
  if (Math.abs(dd) > 2) gsap.to(S[cur], {x:0, duration:.4, ease:'power3.out'});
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
  $$('.brain', s).forEach(b => gsap.to(b, {x:mx*14, y:my*10, duration:1.2, ease:'power3.out', overwrite:'auto'}));
});
const ctrl = $('#ctrl'); let idle;
function wake(){ ctrl.classList.remove('hide'); clearTimeout(idle); idle = setTimeout(() => ctrl.classList.add('hide'), 3000); }
addEventListener('mousemove', wake); wake();

/* ---------- carga: solo lo de la primera lámina ---------- */
const fill = $('#loader .fill');
const h = location.hash.slice(1), startAt = h ? Math.max(0, S.findIndex(s => s.dataset.name === h)) : 0;
warm(startAt);
const first = $$('img[src]', S[startAt]);
let done = 0;
const firstLoads = first.map(im => loaded(im).then(() => { done++; fill.style.width = Math.round(done/Math.max(1, first.length)*100)+'%'; }));
Promise.race([Promise.all([document.fonts.ready, ...firstLoads]), new Promise(r => setTimeout(r, 5000))]).then(() => {
  $('#loader').classList.add('done');
  setTimeout(() => go(startAt, false), 300);
  setTimeout(() => { ready = true; updNote();
    const hn = $('#hint');
    if (COARSE && hn){
      hn.textContent = 'Desliza para avanzar'; hn.classList.remove('off');
      setTimeout(() => {
        if (IOS && !STANDALONE && !ROT && innerHeight < screen.width*.9){ hn.textContent = 'Desliza hacia arriba para pantalla completa'; setTimeout(() => hn.classList.add('off'), 4000); }
        else hn.classList.add('off');
      }, 3200);
    }
  }, 1400);
});
})();
