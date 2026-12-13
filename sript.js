(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function tween(dur, step, done) {
    if (reduce || dur <= 0) { step(1); done && done(); return; }
    let start = null;
    const frame = ts => {
      start = start ?? ts;
      const k = clamp((ts - start) / dur, 0, 1);
      step(ease(k));
      k < 1 ? requestAnimationFrame(frame) : done && done();
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Ano no rodapé ---------- */
  const ano = $('#ano');
  if (ano) ano.textContent = String(new Date().getFullYear());

  /* ---------- Menu mobile ---------- */
  const toggle = $('.menu-toggle'), nav = $('.nav');
  const closeMenu = () => {
    if (!nav || !toggle) return;
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Abrir menu');
  };
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    });
    $$('a', nav).forEach(a => a.addEventListener('click', closeMenu));
  }

  /* ---------- Cabeçalho, barra de progresso e linha do "Como funciona" ---------- */
  const header = $('.header'), bar = $('.progress'), steps = $('.steps');
  const stepItems = $$('li', steps || document);
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    if (header) header.classList.toggle('scrolled', y > 8);
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    if (steps && stepItems.length) {
      const r = steps.getBoundingClientRect();
      const p = clamp((innerHeight * .88 - r.top) / (r.height + innerHeight * .15), 0, 1);
      steps.style.setProperty('--p', p.toFixed(3));
      stepItems.forEach((li, i) => {
        const threshold = i / Math.max(1, stepItems.length - 1);
        li.classList.toggle('on', p >= threshold * .85);
      });
    }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Link ativo no menu ---------- */
  if ('IntersectionObserver' in window && nav) {
    const links = $$('a', nav);
    const spy = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-45% 0px -50% 0px' });
    $$('#solucoes,#projetos,#como-funciona,#sobre').forEach(s => spy.observe(s));
  }

  /* ---------- Entrada suave dos blocos (sem deixar nada invisível) ---------- */
  $$('[data-stagger]').forEach(p => [...p.children].forEach((c, i) => {
    c.classList.add('rv');
    c.style.setProperty('--d', (i % 4) * 75 + 'ms');
  }));
  const rv = $$('.rv');
  const revealVisible = () => {
    rv.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < innerHeight * 1.05 && rect.bottom > -innerHeight * .15) {
        el.classList.add('in', 'ready');
      }
    });
  };
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in', 'ready'); io.unobserve(e.target); }
    }), { threshold: .02, rootMargin: '40px 0px 40px 0px' });
    rv.forEach(el => io.observe(el));
    revealVisible();
    addEventListener('scroll', revealVisible, { passive: true });
    setTimeout(() => rv.forEach(el => el.classList.add('in', 'ready')), 800);
  } else {
    rv.forEach(el => el.classList.add('in', 'ready'));
  }

  /* ---------- Contadores ---------- */
  const projCount = $$('.pj').length;
  $$('[data-count]').forEach(el => {
    if (el.dataset.count === '9') el.dataset.count = String(projCount);
  });
  const counters = $$('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    const co = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      co.unobserve(e.target);
      const to = +e.target.dataset.count, suf = e.target.dataset.suffix || '';
      tween(1200, k => { e.target.textContent = fmt(to * k) + suf; });
    }), { threshold: .15 });
    counters.forEach(el => { el.textContent = '0' + (el.dataset.suffix || ''); co.observe(el); });
  }

  /* ---------- Painel interativo do hero ---------- */
  const dash = $('#dash');
  if (dash) {console.log('DASH OK');
    const MES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const BASE = [42, 38, 46, 51, 49, 58, 62, 60, 68, 72, 80, 94];
    const REG = {
      all: { k: 1,   tk: 580, d: '+12%', cat: [48, 34, 18] },
      ne:  { k: .38, tk: 520, d: '+9%',  cat: [41, 37, 22] },
      se:  { k: .62, tk: 620, d: '+14%', cat: [52, 32, 16] }
    };
    const W = 400, H = 170, TOP = 16, BOT = 150, MAX = 100;
    const X = i => i * W / 11, Y = v => BOT - (v / MAX) * (BOT - TOP);

    const line = $('.l-line', dash), area = $('.l-area', dash);
    const kpis = $$('[data-kpi]', dash), bars = $$('.track i', dash), pcts = $$('.cbar b', dash);
    const delta = $('[data-delta]', dash), chart = $('.chart', dash), dot = $('.hdot', dash), tip = $('.tip', dash);
    const chips = $$('.dchip', dash);

    const smooth = s => {
      let d = 'M' + X(0) + ',' + Y(s[0]);
      for (let i = 1; i < 12; i++) {
        const m = (X(i - 1) + X(i)) / 2;
        d += 'C' + m + ',' + Y(s[i - 1]) + ' ' + m + ',' + Y(s[i]) + ' ' + X(i) + ',' + Y(s[i]);
      }
      return d;
    };
    const target = key => {
      const r = REG[key], s = BASE.map(v => v * r.k), fat = s.reduce((a, b) => a + b, 0);
      return { s, cat: r.cat.slice(), fat, ped: fat * 1000 / r.tk, tk: r.tk };
    };
    const draw = st => {
      if (line) line.setAttribute('d', smooth(st.s));
      if (area) area.setAttribute('d', smooth(st.s) + 'L' + W + ',' + BOT + 'L0,' + BOT + 'Z');
      if (kpis[0]) kpis[0].textContent = 'R$ ' + fmt(st.fat) + ' mil';
      if (kpis[1]) kpis[1].textContent = fmt(st.ped);
      if (kpis[2]) kpis[2].textContent = 'R$ ' + fmt(st.tk);
      bars.forEach((b, i) => { b.style.width = st.cat[i] + '%'; });
      pcts.forEach((p, i) => { p.textContent = Math.round(st.cat[i]) + '%'; });
    };

    let cur = { s: Array(12).fill(0), cat: [0, 0, 0], fat: 0, ped: 0, tk: 0 };
    let run = 0;
    draw(cur);

    function go(k, dur = 900) { console.log('dashboard:', k);
      const from = { ...cur, s: cur.s.slice(), cat: cur.cat.slice() }, to = target(k), id = ++run;
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.r === k)));
      if (delta) delta.textContent = REG[k].d + ' vs. ano anterior';
      tween(dur, t => {
        if (id !== run) return;
        const mix = (a, b) => a + (b - a) * t;
        cur = {
          s: from.s.map((v, i) => mix(v, to.s[i])),
          cat: from.cat.map((v, i) => mix(v, to.cat[i])),
          fat: mix(from.fat, to.fat),
          ped: mix(from.ped, to.ped),
          tk: mix(from.tk, to.tk)
        };
        draw(cur);
      });
    }

    const order = ['all', 'ne', 'se'];
    let idx = 0, timer = null, touched = false, visible = false;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => {
      if (reduce || touched || timer || !visible) return;
      timer = setInterval(() => { idx = (idx + 1) % order.length; go(order[idx]); }, 5200);
    };
    chips.forEach(c => c.addEventListener('click', () => {
      touched = true; stop(); idx = order.indexOf(c.dataset.r); go(c.dataset.r);
    }));
    dash.addEventListener('mouseenter', stop);
    dash.addEventListener('mouseleave', start);

    if (chart && dot && tip) {
      const move = e => {
        const r = chart.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
        const i = clamp(Math.round((p.clientX - r.left) / r.width * 11), 0, 11);
        const x = X(i) / W * 100, y = Y(cur.s[i]) / H * 100;
        dot.style.left = x + '%'; dot.style.top = y + '%';
        tip.style.left = x + '%'; tip.style.top = y + '%';
        tip.textContent = MES[i] + ' · R$ ' + fmt(cur.s[i]) + ' mil';
        chart.classList.add('hover');
      };
      chart.addEventListener('mousemove', move);
      chart.addEventListener('touchmove', move, { passive: true });
      chart.addEventListener('touchstart', move, { passive: true });
      ['mouseleave', 'touchend'].forEach(ev => chart.addEventListener(ev, () => chart.classList.remove('hover')));
      chart.style.pointerEvents = 'auto';
      chart.removeAttribute('aria-hidden');
    }

    let first = true;
    const triggerDash = () => {
      if (first) { first = false; go('all', 1200); }
      start();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => {
        visible = e.isIntersecting;
        if (visible) triggerDash(); else stop();
      }), { threshold: .15 }).observe(dash);
    } else { triggerDash(); }
    requestAnimationFrame(() => { if (first) { visible = true; triggerDash(); } });
  }

  /* ---------- Filtro dos projetos ---------- */
  const cards = $$('.pj'), chipsF = $$('.chip'), status = $('#filtro-status');
  chipsF.forEach(chip => chip.addEventListener('click', () => {
    const f = chip.dataset.f;
    chipsF.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));
    let n = 0;
    cards.forEach(p => {
      const ok = f === 'all' || p.dataset.cat === f;
      if (ok) {
        n++;
        p.hidden = false;
        p.classList.remove('out');
        p.classList.add('in', 'ready');
      } else {
        p.classList.add('out');
        p.hidden = true;
      }
    });
    if (status) status.textContent = 'Mostrando ' + n + (n === 1 ? ' projeto' : ' projetos');
  }));

  /* ---------- Visualização ampliada (imagem inteira, sem cortes) ---------- */
  const lb = $('.lb'), lbImg = lb ? $('img', lb) : null, lbCap = lb ? $('figcaption', lb) : null;
  const lbBtns = lb ? $$('.lb-btn', lb) : [];
  let list = [], pos = 0, opener = null;

  function show(i) {
    if (!lbImg || !lbCap || !list.length) return;
    pos = (i + list.length) % list.length;
    const im = $('img', list[pos]);
    lbImg.src = im.currentSrc || im.src;
    lbImg.alt = im.alt;
    lbCap.textContent = im.alt + ' · ' + (pos + 1) + ' de ' + list.length;
  }
  function openLb(card, btn) {
    if (!lb) return;
    list = cards.filter(p => !p.hidden);
    opener = btn;
    show(list.indexOf(card));
    lb.hidden = false;
    document.body.classList.add('noscroll');
    requestAnimationFrame(() => lb.classList.add('open'));
    const closeBtn = $('.lb-close', lb);
    if (closeBtn) closeBtn.focus();
  }
  function closeLb() {
    if (!lb || !lbImg) return;
    lb.classList.remove('open');
    document.body.classList.remove('noscroll');
    setTimeout(() => { lb.hidden = true; lbImg.src = ''; }, 200);
    opener && opener.focus();
  }
  if (lb) {
    $$('.shot').forEach(b => b.addEventListener('click', () => openLb(b.closest('.pj'), b)));
    const closeBtn = $('.lb-close', lb);
    const prevBtn = $('.lb-prev', lb);
    const nextBtn = $('.lb-next', lb);
    if (closeBtn) closeBtn.addEventListener('click', closeLb);
    if (prevBtn) prevBtn.addEventListener('click', () => show(pos - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(pos + 1));
    lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
    addEventListener('keydown', e => {
      if (e.key === 'Escape') { if (!lb.hidden) closeLb(); else closeMenu(); return; }
      if (lb.hidden) return;
      if (e.key === 'ArrowLeft') show(pos - 1);
      else if (e.key === 'ArrowRight') show(pos + 1);
      else if (e.key === 'Tab') {
        const i = lbBtns.indexOf(document.activeElement);
        e.preventDefault();
        lbBtns[(i + (e.shiftKey ? -1 : 1) + lbBtns.length) % lbBtns.length].focus();
      }
    });
  }
})();
