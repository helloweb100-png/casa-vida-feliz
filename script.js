/* =====================================================================
   Happy Place · Puerto Vallarta — script.js
   Un solo requestAnimationFrame global; todo con respaldo (la página se
   ve completa aunque la CDN de anime.js o cualquier módulo falle).
   ===================================================================== */
(function () {
  'use strict';

  /* ---- Único lugar donde vive el número de WhatsApp (código de país + 10 dígitos) ---- */
  const WHATSAPP_NUMBER = "523221339264";
  const BASE_MSG = "Hola, vi la página de Happy Place y quiero información para hospedarme en Puerto Vallarta.";

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  const isNarrow = () => window.innerWidth < 768;
  const LERP = 0.085;

  if (!reduce) root.classList.add('pin-ok');

  function safe(name, fn) {
    try { fn(); } catch (e) { if (window.console) console.warn('[Happy Place] módulo "' + name + '" falló:', e); }
  }

  let vh = window.innerHeight, vw = window.innerWidth;
  const ticks = [];   // funciones por frame (lectura/escritura de scroll)
  const onResize = [];

  /* ================= WhatsApp ================= */
  function waLink(msg) { return 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg || BASE_MSG); }
  safe('whatsapp', () => {
    if (!WHATSAPP_NUMBER) { root.classList.add('no-wa'); return; }
    $$('[data-wa]').forEach(a => {
      a.href = waLink(a.getAttribute('data-wa'));
      a.target = '_blank';
      a.rel = 'noopener';
    });
    const bub = $('#wa-bubble');
    if (bub) {
      setTimeout(() => bub.classList.add('is-show'), 6000);
      setTimeout(() => bub.classList.remove('is-show'), 13000);
    }
  });

  /* ================= Cargador ================= */
  const loader = $('#loader');
  let loaderDone = false;
  function ready() { root.classList.add('is-ready'); heroEntrance(); }
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    if (loader) {
      loader.classList.add('is-out');
      setTimeout(() => { loader.style.display = 'none'; }, 900);
    }
    setTimeout(ready, 250);
  }
  safe('loader', () => {
    const pct = $('#loader-pct');
    const D = reduce ? 250 : 1500;
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0) / D);
      if (pct) pct.textContent = Math.round(p * 100);
      if (p < 1) requestAnimationFrame(tick); else setTimeout(finishLoader, 120);
    })(t0);
  });
  // Respaldos: aunque el cargador falle, todo se libera
  setTimeout(finishLoader, 2000);
  setTimeout(() => { if (!root.classList.contains('is-ready')) ready(); if (loader) loader.style.display = 'none'; }, 2400);

  /* ================= Hero: letras, entrada, anime.js ================= */
  function splitChars(el) {
    let idx = 0;
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'wd';
            w.setAttribute('aria-hidden', 'true');
            Array.from(tok).forEach(ch => {
              const s = document.createElement('span');
              s.className = 'ch';
              s.textContent = ch;
              s.style.setProperty('--d', (idx++ * 28) + 'ms');
              w.appendChild(s);
            });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  safe('split-h1', () => { const h = $('#hero-t'); if (h && !reduce) splitChars(h); });

  function heroEntrance() {
    safe('hero-entrance', () => {
      const ringWrap = $('#ring-wrap');
      if (window.anime && ringWrap && !reduce) {
        ringWrap.classList.add('anime-run');
        window.anime({ targets: ringWrap, scale: [0.6, 1], opacity: [0, 1], duration: 1900, easing: 'easeOutElastic(1, .72)' });
        window.anime({ targets: '.fchip', opacity: [0, 1], translateY: [24, 0], delay: window.anime.stagger(160, { start: 500 }), duration: 900, easing: 'easeOutCubic' });
        window.anime({ targets: '.seal', opacity: [0, 1], scale: [0.5, 1], delay: 900, duration: 1100, easing: 'easeOutBack' });
      }
    });
  }

  /* ================= Cabecera, menú ================= */
  const header = $('#header');
  safe('menu', () => {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    const set = open => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    burger.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); burger.focus(); } });
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) set(false); });
  });

  /* ================= Revelados con respaldo por geometría ================= */
  let pending = $$('[data-reveal]');
  function show(el) { el.classList.add('is-in'); }
  safe('reveal', () => {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
      pending.forEach(el => io.observe(el));
    }
  });
  function geoReveal() {
    if (!pending.length) return;
    const h = window.innerHeight;
    pending = pending.filter(el => {
      if (el.classList.contains('is-in')) return false;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.96 && r.bottom > 0) { show(el); return false; }
      return true;
    });
  }
  let geoQueued = false;
  function queueGeo() { if (geoQueued) return; geoQueued = true; requestAnimationFrame(() => { geoQueued = false; geoReveal(); }); }
  window.addEventListener('scroll', queueGeo, { passive: true });
  window.addEventListener('resize', queueGeo);
  window.addEventListener('load', () => { queueGeo(); setTimeout(geoReveal, 2000); });
  setTimeout(geoReveal, 2000);
  setTimeout(geoReveal, 4000);

  /* ================= Acordeón FAQ ================= */
  safe('faq', () => {
    const qs = $$('.faq-q');
    qs.forEach(q => {
      q.addEventListener('click', () => {
        const open = q.getAttribute('aria-expanded') === 'true';
        qs.forEach(o => {
          o.setAttribute('aria-expanded', 'false');
          const p = document.getElementById(o.getAttribute('aria-controls'));
          if (p) p.classList.remove('is-open');
        });
        if (!open) {
          q.setAttribute('aria-expanded', 'true');
          const p = document.getElementById(q.getAttribute('aria-controls'));
          if (p) p.classList.add('is-open');
        }
      });
    });
  });

  /* ================= Manifiesto: palabra por palabra ================= */
  const mani = { el: $('#manifiesto'), items: [], cur: 0, last: [] };
  safe('manifiesto', () => {
    const p = $('#mani-text');
    if (!p) return;
    const walk = node => {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w'; s.textContent = tok;
            mani.items.push(s); frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          if (n.classList.contains('chip')) { n.classList.add('w'); mani.items.push(n); }
          else walk(n);
        }
      });
    };
    walk(p);
    if (reduce) mani.items.forEach(i => i.style.setProperty('--lit', 1));
  });
  function tickMani() {
    if (reduce || !mani.items.length || !mani.el) return;
    const r = mani.el.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 1.5) return;
    const target = clamp((vh * 0.85 - r.top) / (vh * 0.45 + r.height));
    mani.cur = lerp(mani.cur, target, LERP);
    const n = mani.items.length;
    for (let i = 0; i < n; i++) {
      const v = clamp(mani.cur * (n + 3) - i);
      const q = Math.round(v * 100) / 100;
      if (mani.last[i] !== q) { mani.last[i] = q; mani.items[i].style.setProperty('--lit', q); }
    }
  }

  /* ================= Puerta ================= */
  const door = { el: $('#puerta'), cur: 0 };
  const doorRight = $('#door-right'), doorHint = $('#door-hint');
  const smooth = x => x * x * (3 - 2 * x);
  function pinP(el) { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - vh)); }
  function tickDoor() {
    if (reduce || !door.el) return;
    const r = door.el.getBoundingClientRect();
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    const raw = clamp(-r.top / Math.max(1, r.height - vh));
    const target = smooth(clamp((raw - 0.15) / 0.6));
    door.cur = lerp(door.cur, target, LERP);
    door.el.style.setProperty('--o', door.cur.toFixed(4));
    if (doorRight) doorRight.classList.toggle('is-on', door.cur > 0.7);
    if (doorHint) doorHint.classList.toggle('is-off', door.cur > 0.05);
  }

  /* ================= Recorrido ================= */
  const rec = { el: $('#recorrido'), cur: 0, idx: -1, path: $('#arc'), sun: $('#arc-sun'), panel: $('#rec-panel') };
  rec.slides = $$('.rslide'); rec.steps = $$('.rstep'); rec.bars = $$('.rbars b'); rec.sky = $$('.rsky i');
  function tickRec() {
    if (reduce || !rec.el) return;
    const r = rec.el.getBoundingClientRect();
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    const raw = clamp(-r.top / Math.max(1, r.height - vh));
    rec.cur = lerp(rec.cur, raw, LERP);
    const p = rec.cur;
    const idx = Math.min(3, Math.floor(raw * 4));
    if (idx !== rec.idx) {
      const prev = rec.idx;
      rec.idx = idx;
      rec.slides.forEach((s, i) => s.classList.toggle('is-open', i <= idx));
      rec.steps.forEach((s, i) => {
        s.classList.toggle('is-active', i === idx);
        s.classList.toggle('is-out', prev >= 0 && i === prev && i < idx);
      });
      if (rec.panel) { rec.panel.classList.toggle('is-moon', idx === 3); rec.panel.classList.toggle('is-dark', idx >= 3); }
    }
    rec.bars.forEach((b, i) => { b.style.transform = 'scaleX(' + clamp(p * 4 - i).toFixed(3) + ')'; });
    if (rec.sky.length === 4) {
      const x = p * 3;
      rec.sky.forEach((el, i) => { el.style.opacity = i === 0 ? clamp(1 - Math.abs(x - 0) * 1.1) + (x < 0.01 ? 0 : 0) : clamp(1 - Math.abs(x - i)).toFixed(3); });
      rec.sky[0].style.opacity = clamp(1 - x).toFixed(3);
    }
    if (rec.path && rec.sun) {
      const L = rec.path.getTotalLength();
      const pt = rec.path.getPointAtLength(L * clamp(p));
      rec.sun.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
    }
  }

  /* ================= Galería (scroll horizontal) ================= */
  const gal = { sec: $('#galeria'), track: $('#gal-track'), bar: $('#gal-bar'), cur: 0, cards: $$('.g-card'), dist: 0 };
  function sizeGallery() {
    if (!gal.sec || !gal.track || reduce) return;
    gal.track.style.transform = 'translate3d(0,0,0)';
    gal.dist = Math.max(0, gal.track.scrollWidth - window.innerWidth);
    gal.sec.style.height = (gal.dist + window.innerHeight) + 'px';
  }
  onResize.push(sizeGallery);
  window.addEventListener('load', sizeGallery);
  function tickGallery() {
    if (reduce || !gal.sec || !gal.track) return;
    const r = gal.sec.getBoundingClientRect();
    if (r.bottom < -vh * 0.2 || r.top > vh * 1.2) return;
    const raw = clamp(-r.top / Math.max(1, r.height - vh));
    gal.cur = lerp(gal.cur, raw, 0.08);
    gal.track.style.transform = 'translate3d(' + (-gal.cur * gal.dist).toFixed(1) + 'px,0,0)';
    if (gal.bar) gal.bar.style.transform = 'scaleX(' + gal.cur.toFixed(4) + ')';
    gal.cards.forEach(c => {
      const b = c.getBoundingClientRect();
      const d = clamp(((b.left + b.width / 2) - vw / 2) / vw, -1, 1);
      c.style.setProperty('--px', (d * -8).toFixed(2) + '%');
      c.style.setProperty('--sc', (1 - Math.min(Math.abs(d), 1) * 0.07).toFixed(3));
    });
  }

  /* ================= Lightbox ================= */
  safe('lightbox', () => {
    const lb = $('#lb'), img = $('#lb-img'), cap = $('#lb-cap');
    if (!lb || !gal.cards.length) return;
    let i = 0, opener = null, sx = 0;
    const items = gal.cards.map(c => ({ src: $('img', c).getAttribute('src'), alt: $('img', c).getAttribute('alt'), cap: c.getAttribute('data-cap') }));
    const render = () => { const it = items[i]; img.src = it.src; img.alt = it.alt; cap.textContent = it.cap; };
    const open = n => { i = n; opener = document.activeElement; render(); lb.hidden = false; document.body.style.overflow = 'hidden'; $('#lb-x').focus(); };
    const close = () => { lb.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
    const go = d => { i = (i + d + items.length) % items.length; render(); };
    gal.cards.forEach((c, n) => c.addEventListener('click', () => open(n)));
    $('#lb-x').addEventListener('click', close);
    $('#lb-p').addEventListener('click', () => go(-1));
    $('#lb-n').addEventListener('click', () => go(1));
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    document.addEventListener('keydown', e => {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'Tab') {
        const f = $$('button', lb); const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    lb.addEventListener('pointerdown', e => { sx = e.clientX; });
    lb.addEventListener('pointerup', e => { const dx = e.clientX - sx; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); });
  });

  /* ================= Pasos de reserva (línea que se dibuja) ================= */
  const stepsEl = $('#steps');
  const stepItems = $$('.step', stepsEl || document);
  function tickSteps() {
    if (!stepsEl) return;
    const r = stepsEl.getBoundingClientRect();
    if (r.bottom < -vh || r.top > vh * 1.5) return;
    const p = clamp((vh * 0.7 - r.top) / r.height);
    stepsEl.style.setProperty('--sl', (1 - p).toFixed(4));
    stepItems.forEach(s => { s.classList.toggle('is-lit', s.getBoundingClientRect().top < vh * 0.65); });
  }

  /* ================= Marquee ================= */
  const mq = { rows: [], vel: 0, lastY: window.scrollY || 0, skew: 0 };
  safe('marquee', () => {
    const sec = $('#marquee');
    if (!sec || reduce) return;
    sec.classList.add('mq-driven');
    $$('.mq-row', sec).forEach(row => {
      const track = $('.mq-track', row);
      mq.rows.push({ row, track, dir: Number(row.getAttribute('data-dir')) || 1, pos: 0, w: 1 });
    });
    const measure = () => mq.rows.forEach(o => { const g = $('.mq-group', o.track); o.w = g ? g.getBoundingClientRect().width : 1; });
    measure();
    onResize.push(measure);
    window.addEventListener('load', measure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  });
  function tickMarquee() {
    if (!mq.rows.length) return;
    const y = window.scrollY;
    mq.vel = lerp(mq.vel, y - mq.lastY, 0.1); mq.lastY = y;
    const sec = mq.rows[0].row.parentElement.getBoundingClientRect();
    if (sec.bottom < -50 || sec.top > vh + 50) return;
    const speed = 0.7 + Math.min(Math.abs(mq.vel) * 0.35, 14);
    mq.skew = lerp(mq.skew, clamp(mq.vel * 0.18, -8, 8), 0.12);
    mq.rows.forEach(o => {
      o.pos += speed;
      const off = ((o.pos % o.w) + o.w) % o.w;
      const x = o.dir > 0 ? -off : off - o.w;
      o.track.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0) skewX(' + mq.skew.toFixed(2) + 'deg)';
    });
  }

  /* ================= Hero: scroll + ratón ================= */
  const hero = { el: $('#inicio'), copy: $('#hero-copy'), sun: $('#sun-wrap'), scroll: $('#ring-scroll'), tilt: $('#ring-tilt'), tx: 0, ty: 0, cx: 0, cy: 0 };
  if (fine && !reduce) {
    window.addEventListener('pointermove', e => {
      hero.tx = (e.clientX / vw - 0.5) * 2;
      hero.ty = (e.clientY / vh - 0.5) * 2;
    }, { passive: true });
  }
  function tickHero() {
    if (!hero.el || reduce) return;
    const y = window.scrollY;
    if (y > vh * 1.3) return;
    if (hero.copy) {
      hero.copy.style.opacity = clamp(1 - y / (vh * 0.75)).toFixed(3);
      hero.copy.style.transform = 'translate3d(0,' + (-y * 0.12).toFixed(1) + 'px,0)';
    }
    if (hero.sun) hero.sun.style.setProperty('--hy', (y * 0.3).toFixed(1) + 'px');
    if (hero.scroll) hero.scroll.style.setProperty('--rs', (y * 0.25).toFixed(2) + 'deg');
    if (fine && hero.tilt) {
      hero.cx = lerp(hero.cx, hero.tx, 0.06); hero.cy = lerp(hero.cy, hero.ty, 0.06);
      hero.tilt.style.transform = 'rotateY(' + (hero.cx * 8).toFixed(2) + 'deg) rotateX(' + (-hero.cy * 6).toFixed(2) + 'deg)';
    }
  }

  /* ================= Tono del día, progreso, reloj ================= */
  const sections = $$('section[data-tone], footer[data-tone]');
  const labels = { dawn: 'Amanecer', day: 'Mediodía', sunset: 'Atardecer', night: 'Noche' };
  const clock = $('#clock'), clockT = $('#clock-t'), progress = $('#progress');
  let tone = 'dawn';
  function tickTone() {
    const y = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - vh);
    if (progress) progress.style.transform = 'scaleX(' + clamp(y / max).toFixed(4) + ')';
    if (header) header.classList.toggle('is-scrolled', y > 24);
    let t = tone;
    for (let i = 0; i < sections.length; i++) {
      const r = sections[i].getBoundingClientRect();
      if (r.top <= vh * 0.5 && r.bottom > vh * 0.5) { t = sections[i].getAttribute('data-tone'); break; }
    }
    if (t !== tone) {
      tone = t;
      document.body.setAttribute('data-tone', tone);
      if (clock) clock.classList.toggle('is-night', tone === 'night');
      if (clockT) clockT.textContent = labels[tone] || '';
    }
  }

  /* ================= Contacto y footer: luna y wordmark ================= */
  const conSec = $('#contacto'), moon = $('#moon'), foot = $('.foot'), footWord = $('#foot-word'), footSun = $('.foot-sun');
  function tickEnd() {
    if (conSec && moon && !reduce) {
      const r = conSec.getBoundingClientRect();
      if (r.bottom > -100 && r.top < vh) {
        const p = clamp((vh - r.top) / (r.height + vh * 0.2));
        moon.style.setProperty('--my2', (p * 38).toFixed(1) + '%');
      }
    }
    if (foot && !reduce) {
      const r = foot.getBoundingClientRect();
      if (r.top < vh * 1.2 && r.bottom > 0) {
        const p = clamp(1 - r.top / vh);
        if (footWord) footWord.style.setProperty('--fy', ((1 - p) * 60).toFixed(1) + 'px');
        if (footSun) footSun.style.setProperty('--sy', (60 - p * 60).toFixed(1) + '%');
      }
    }
  }

  /* ================= Partículas (hero: motas; contacto: estrellas) ================= */
  function makeCanvas(canvas, mode) {
    if (!canvas || reduce || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, vis = true, parts = [], sparks = [];
    const rnd = (a, b) => a + Math.random() * (b - a);
    function init() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, rect.width); h = Math.max(1, rect.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const small = isNarrow();
      if (mode === 'dust') {
        const n = small ? 26 : 55;
        parts = Array.from({ length: n }, () => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(1, 3.6), vy: rnd(0.15, 0.6), a: rnd(0.25, 0.8), ph: rnd(0, 6.28), amp: rnd(8, 26) }));
        sparks = Array.from({ length: small ? 4 : 8 }, () => ({ x: rnd(0, w), y: rnd(0, h), s: rnd(6, 12), ph: rnd(0, 6.28), sp: rnd(0.02, 0.05) }));
      } else {
        const n = small ? 60 : 130;
        parts = Array.from({ length: n }, () => ({ x: rnd(0, w), y: rnd(0, h * 0.85), r: rnd(0.4, 1.7), ph: rnd(0, 6.28), sp: rnd(0.01, 0.045), a: rnd(0.3, 1) }));
        sparks = [];
      }
    }
    init();
    onResize.push(init);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(canvas.parentElement || canvas);
    }
    let t = 0;
    ticks.push(function () {
      if (!vis) return;
      t++;
      ctx.clearRect(0, 0, w, h);
      if (mode === 'dust') {
        parts.forEach(p => {
          p.y -= p.vy;
          if (p.y < -10) { p.y = h + 10; p.x = rnd(0, w); }
          const x = p.x + Math.sin(t * 0.012 + p.ph) * p.amp;
          ctx.fillStyle = 'rgba(255,170,40,' + (p.a * 0.18).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(x, p.y, p.r * 3, 0, 6.283); ctx.fill();
          ctx.fillStyle = 'rgba(255,196,80,' + p.a.toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283); ctx.fill();
        });
        sparks.forEach(s => {
          const a = Math.max(0, Math.sin(t * s.sp + s.ph));
          if (a < 0.05) return;
          ctx.strokeStyle = 'rgba(255,184,56,' + (a * 0.9).toFixed(3) + ')'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          const z = s.s * a;
          ctx.beginPath(); ctx.moveTo(s.x - z, s.y); ctx.lineTo(s.x + z, s.y); ctx.moveTo(s.x, s.y - z); ctx.lineTo(s.x, s.y + z); ctx.stroke();
        });
      } else {
        ctx.globalCompositeOperation = 'lighter';
        parts.forEach(p => {
          const a = p.a * (0.5 + 0.5 * Math.sin(t * p.sp + p.ph));
          ctx.fillStyle = 'rgba(255,241,208,' + a.toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        });
        ctx.globalCompositeOperation = 'source-over';
      }
    });
  }
  safe('canvas-hero', () => makeCanvas($('#hero-canvas'), 'dust'));
  safe('canvas-stars', () => makeCanvas($('#stars'), 'stars'));

  /* ================= Interacciones de puntero ================= */
  safe('halo', () => {
    const halo = $('#halo');
    if (!halo || !fine || reduce) return;
    let tx = -400, ty = -400, cx = tx, cy = ty;
    window.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });
    ticks.push(() => { cx = lerp(cx, tx, 0.12); cy = lerp(cy, ty, 0.12); halo.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; });
  });
  safe('tilt', () => {
    if (!fine || reduce) return;
    $$('.tile-in').forEach(el => {
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.style.transform = 'perspective(800px) rotateX(' + ((0.5 - y) * 12).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 12).toFixed(2) + 'deg)';
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
  });
  safe('magnetic', () => {
    if (!fine || reduce) return;
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('pointermove', e => {
        const b = el.getBoundingClientRect();
        const dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2);
        el.style.translate = (dx * 0.22).toFixed(1) + 'px ' + (dy * 0.3).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  });

  /* ================= Formulario → WhatsApp ================= */
  safe('form', () => {
    const form = $('#wa-form');
    if (!form) return;
    const err = $('#f-err');
    const fmt = v => { if (!v) return ''; const p = v.split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v; };
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const nombre = form.nombre.value.trim();
      if (!nombre) { if (err) err.hidden = false; form.nombre.focus(); return; }
      if (err) err.hidden = true;
      const ll = fmt(form.llegada.value), sa = fmt(form.salida.value);
      const pers = form.personas.value || '2';
      let msg = 'Hola, soy ' + nombre + '. Quiero reservar en Happy Place';
      if (ll && sa) msg += ' del ' + ll + ' al ' + sa; else if (ll) msg += ' a partir del ' + ll; else if (sa) msg += ' hasta el ' + sa;
      msg += ' para ' + pers + (Number(pers) === 1 ? ' persona.' : ' personas.');
      const extra = form.mensaje.value.trim();
      if (extra) msg += ' ' + extra;
      window.open(waLink(msg), '_blank', 'noopener');
    });
    // Fecha mínima: hoy
    const today = new Date(); const iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    form.llegada.min = iso; form.salida.min = iso;
    form.llegada.addEventListener('change', () => { if (form.llegada.value) form.salida.min = form.llegada.value; });
  });

  /* ================= Bucle global ================= */
  function frame() {
    safe('frame', () => {
      tickTone(); tickHero(); tickMarquee(); tickMani(); tickDoor(); tickRec(); tickGallery(); tickSteps(); tickEnd();
      for (let i = 0; i < ticks.length; i++) ticks[i]();
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  let rq = false;
  window.addEventListener('resize', () => {
    vh = window.innerHeight; vw = window.innerWidth;
    if (rq) return; rq = true;
    requestAnimationFrame(() => { rq = false; onResize.forEach(f => safe('resize', f)); });
  });
  window.addEventListener('load', () => { vh = window.innerHeight; vw = window.innerWidth; sizeGallery(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizeGallery);
})();
