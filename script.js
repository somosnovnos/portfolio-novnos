(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('pt-BR');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function tween(dur, step, done) {
    if (reduce || dur <= 0) {
      step(1);
      if (done) done();
      return;
    }
    let start = null;
    const frame = ts => {
      if (start === null) start = ts;
      const k = clamp((ts - start) / dur, 0, 1);
      step(ease(k));
      if (k < 1) {
        requestAnimationFrame(frame);
      } else if (done) {
        done();
      }
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Ano no rodapé ---------- */
  const ano = $('#ano');
  if (ano) ano.textContent = String(new Date().getFullYear());

  /* ---------- Motion de nós (pulsos nas curvas) ---------- */
  const motionBox = $('.hero-motion');
  if (motionBox && !reduce) {
    const wires = $$('.motion-wires .wire', motionBox);
    const pulses = $$('.motion-wires .pulse', motionBox);
    const nodes = $$('.motion-col .node', motionBox);

    if (wires.length && pulses.length) {
      const lengths = wires.map(w => w.getTotalLength());
      const start = performance.now();

      const stepMotion = now => {
        pulses.forEach((dot, i) => {
          const path = wires[i % wires.length];
          const len = lengths[i % lengths.length];
          const speed = 2600 + (i % 3) * 450;
          const phase = ((now - start + i * 320) % speed) / speed;
          const pt = path.getPointAtLength(phase * len);
          dot.setAttribute('cx', pt.x.toFixed(1));
          dot.setAttribute('cy', pt.y.toFixed(1));

          const targetNode = nodes[i % nodes.length];
          if (targetNode) {
            targetNode.classList.toggle('is-active', phase > 0.82 || phase < 0.14);
          }
        });
        requestAnimationFrame(stepMotion);
      };
      requestAnimationFrame(stepMotion);
    }
  }

  /* ---------- Menu mobile ---------- */
  const toggle = $('.menu-toggle');
  const nav = $('.nav');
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

  /* ---------- Cabeçalho e barra de progresso ---------- */
  const header = $('.header');
  const bar = $('.progress');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    if (header) header.classList.toggle('scrolled', y > 8);
    if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? clamp(y / max, 0, 1) : 0) + ')';
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------- Link ativo no menu ---------- */
  if ('IntersectionObserver' in window && nav) {
    const links = $$('a', nav);
    const spy = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        links.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + id));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    $$('#solucoes, #projetos, #como-funciona, #sobre').forEach(sec => spy.observe(sec));
  }

  /* ---------- Entrada suave dos blocos ---------- */
  $$('[data-stagger]').forEach(parent => {
    [...parent.children].forEach((child, i) => {
      child.classList.add('rv');
      child.style.setProperty('--d', (i % 4) * 75 + 'ms');
    });
  });

  const revealEls = $$('.rv');
  const markVisible = el => el.classList.add('in', 'ready');

  const revealVisible = () => {
    revealEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 1.05 && rect.bottom > -window.innerHeight * 0.15) {
        markVisible(el);
      }
    });
  };

  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          markVisible(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.02, rootMargin: '40px 0px 40px 0px' });

    revealEls.forEach(el => io.observe(el));
    revealVisible();
    window.addEventListener('scroll', revealVisible, { passive: true });
    window.setTimeout(() => revealEls.forEach(markVisible), 800);
  } else {
    revealEls.forEach(markVisible);
  }

  /* ---------- Contadores ---------- */
  const cards = $$('.pj');
  const counterEls = $$('[data-count]');

  counterEls.forEach(el => {
    if (el.dataset.count === '9') el.dataset.count = String(cards.length);
  });

  const animateCounter = el => {
    if (el.dataset.done === '1') return;
    el.dataset.done = '1';
    const to = Number(el.dataset.count) || 0;
    const suf = el.dataset.suffix || '';
    tween(1200, k => {
      el.textContent = fmt(to * k) + suf;
    });
  };

  if (!reduce && 'IntersectionObserver' in window) {
    const co = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        co.unobserve(entry.target);
        animateCounter(entry.target);
      });
    }, { threshold: 0.15 });

    counterEls.forEach(el => {
      el.textContent = '0' + (el.dataset.suffix || '');
      co.observe(el);
    });
  } else {
    counterEls.forEach(el => {
      const to = Number(el.dataset.count) || 0;
      const suf = el.dataset.suffix || '';
      el.textContent = fmt(to) + suf;
    });
  }

  /* ---------- Filtro dos projetos ---------- */
  const chipsFilter = $$('.chip');
  const filterStatus = $('#filtro-status');

  chipsFilter.forEach(chip => {
    chip.addEventListener('click', () => {
      const f = chip.dataset.f;
      chipsFilter.forEach(c => c.setAttribute('aria-pressed', String(c === chip)));

      let count = 0;
      cards.forEach(card => {
        const ok = f === 'all' || card.dataset.cat === f;
        if (ok) {
          count++;
          card.hidden = false;
          card.classList.remove('out');
          card.classList.add('in', 'ready');
        } else {
          card.classList.add('out');
          card.hidden = true;
        }
      });

      if (filterStatus) {
        filterStatus.textContent = 'Mostrando ' + count + (count === 1 ? ' projeto' : ' projetos');
      }
    });
  });

  /* ---------- Visualização ampliada (lightbox) ---------- */
  const lb = $('.lb');
  const lbImg = lb ? $('img', lb) : null;
  const lbCap = lb ? $('figcaption', lb) : null;
  const lbBtns = lb ? $$('.lb-btn', lb) : [];
  let visibleCards = [];
  let pos = 0;
  let opener = null;
  let closeTimer = null;

  function show(i) {
    if (!lbImg || !lbCap || !visibleCards.length) return;
    pos = (i + visibleCards.length) % visibleCards.length;
    const im = $('img', visibleCards[pos]);
    if (!im) return;
    lbImg.src = im.currentSrc || im.src;
    lbImg.alt = im.alt || '';
    lbCap.textContent = (im.alt || 'Projeto') + ' · ' + (pos + 1) + ' de ' + visibleCards.length;
  }

  function openLb(card, btn) {
    if (!lb || !card) return;
    window.clearTimeout(closeTimer);
    visibleCards = cards.filter(p => !p.hidden);
    opener = btn || null;
    const idx = visibleCards.indexOf(card);
    show(idx >= 0 ? idx : 0);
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
    closeTimer = window.setTimeout(() => {
      lb.hidden = true;
      lbImg.src = '';
    }, 200);
    if (opener && typeof opener.focus === 'function') opener.focus();
  }

  if (lb) {
    $$('.shot').forEach(btn => {
      btn.addEventListener('click', () => openLb(btn.closest('.pj'), btn));
    });
    $$('.js-detail').forEach(btn => {
      btn.addEventListener('click', () => openLb(btn.closest('.pj'), btn));
    });

    const closeBtn = $('.lb-close', lb);
    const prevBtn = $('.lb-prev', lb);
    const nextBtn = $('.lb-next', lb);

    if (closeBtn) closeBtn.addEventListener('click', closeLb);
    if (prevBtn) prevBtn.addEventListener('click', () => show(pos - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => show(pos + 1));

    lb.addEventListener('click', e => {
      if (e.target === lb) closeLb();
    });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (!lb.hidden) closeLb();
        else closeMenu();
        return;
      }
      if (lb.hidden) return;

      if (e.key === 'ArrowLeft') {
        show(pos - 1);
      } else if (e.key === 'ArrowRight') {
        show(pos + 1);
      } else if (e.key === 'Tab' && lbBtns.length) {
        const current = lbBtns.indexOf(document.activeElement);
        const nextIndex = current === -1
          ? 0
          : (current + (e.shiftKey ? -1 : 1) + lbBtns.length) % lbBtns.length;
        e.preventDefault();
        lbBtns[nextIndex].focus();
      }
    });
  }
})();
