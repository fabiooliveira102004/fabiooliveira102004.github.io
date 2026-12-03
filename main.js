/* Comportamento do site: língua, scroll suave, entradas e animações ligadas ao scroll.
   Autor: Fábio Daniel Araújo Oliveira. Sem bibliotecas externas. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Língua ---------- */
  const btn = $('#lang');
  const cvLinks = [$('#cv-link'), $('#cv-link-2')];
  const textNodes = $$('[data-i18n]');
  const altNodes = $$('[data-i18n-alt]');
  const PT = new Map(textNodes.map((el) => [el, el.textContent.trim()]));
  const PT_ALT = new Map(altNodes.map((el) => [el, el.getAttribute('alt')]));

  // Parte um título em palavras para cada uma entrar por baixo de uma máscara
  function split(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  }

  function setLang(lang) {
    const en = lang === 'en';
    for (const el of textNodes) {
      const key = el.dataset.i18n;
      el.textContent = en && window.EN[key] ? window.EN[key] : PT.get(el);
      if (el.hasAttribute('data-split')) split(el);
    }
    for (const el of altNodes) {
      const key = el.dataset.i18nAlt;
      el.setAttribute('alt', en && window.EN[key] ? window.EN[key] : PT_ALT.get(el));
    }
    root.lang = en ? 'en' : 'pt';
    btn.textContent = en ? 'PT' : 'EN';
    btn.setAttribute('aria-label', en ? 'Mudar para português' : 'Change language to English');
    for (const a of cvLinks) a.href = `assets/cv/CV_FabioOliveira_${en ? 'EN' : 'PT'}.pdf`;
    try { localStorage.setItem('lang', lang); } catch (_) { /* modo privado */ }
  }

  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (_) { /* modo privado */ }
  const start = saved || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
  setLang(start);
  btn.addEventListener('click', () => setLang(root.lang === 'en' ? 'pt' : 'en'));

  /* ---------- Cortina de entrada e abertura ---------- */
  const intro = $('.intro');
  const count = $('.intro-count span');
  let opened = false;
  function open() {
    if (opened) return;
    opened = true;
    count.textContent = '100';
    intro.classList.add('done');
    setTimeout(() => document.body.classList.add('loaded'), 350);
    setTimeout(() => intro.classList.add('gone'), 1100);
  }
  if (reduce) { intro.classList.add('gone'); document.body.classList.add('loaded'); opened = true; }
  else {
    const t0 = performance.now();
    const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    let fontsOk = false;
    ready.then(() => { fontsOk = true; });
    (function tick(now) {
      if (opened) return;
      const p = Math.min(1, (now - t0) / 1100);
      const eased = 1 - Math.pow(1 - p, 3);
      count.textContent = String(Math.round(eased * 100));
      if (p >= 1 && fontsOk) open(); else requestAnimationFrame(tick);
    })(t0);
    setTimeout(open, 2500); // nunca fica preso
  }

  /* ---------- Entradas ao fazer scroll ---------- */
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-split], .reveal, .huge, .pcard-media, .pcard-text').forEach((el) => seen.observe(el));
  // Etiquetas e listas entram uma a uma
  $$('.chips, .stack-grid ul').forEach((list) => [...list.children].forEach((li, i) => li.style.setProperty('--c', i)));
  // Elementos lado a lado entram um a seguir ao outro
  $$('.principles, .stack-grid, .also, .links').forEach((group) => {
    [...group.children].forEach((c, i) => c.style.setProperty('--d', `${i * 0.08}s`));
  });

  /* ---------- Secção ativa no menu ---------- */
  const navLinks = $$('nav a');
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });

  /* ---------- Scroll suave com a roda do rato ---------- */
  const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
  let target = scrollY;
  let current = scrollY;
  let smoothing = false;
  const useSmooth = !reduce && finePointer;

  if (useSmooth) {
    root.classList.add('smooth');
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1;
      if (!smoothing) { current = scrollY; target = scrollY; }
      target = Math.max(0, Math.min(maxScroll(), target + e.deltaY * unit));
      smoothing = true;
    }, { passive: false });
  }

  // Links internos: deslizam até à secção
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 ? $(id) : null;
    if (!el) return;
    e.preventDefault();
    const y = id === '#inicio' ? 0 : el.getBoundingClientRect().top + scrollY - 70;
    if (useSmooth) { current = scrollY; target = Math.min(maxScroll(), y); smoothing = true; }
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
    if (id === '#conteudo') el.focus?.();
  }));

  /* ---------- Faixa de tecnologias ---------- */
  const track = $('.marquee-track');
  track.innerHTML += track.innerHTML; // repetida para dar a volta sem salto
  let mx = 0;

  /* ---------- Cursor ---------- */
  let cursor = null; let cx = -100; let cy = -100; let tx = -100; let ty = -100;
  if (finePointer && !reduce) {
    cursor = document.createElement('div');
    cursor.className = 'cursor';
    document.body.appendChild(cursor);
    addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; cursor.classList.add('on'); }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
    $$('a, button').forEach((el) => {
      el.addEventListener('pointerenter', () => cursor.classList.add('big'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('big'));
    });
  }

  /* ---------- Botões magnéticos ---------- */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.25;
        const y = (e.clientY - r.top - r.height / 2) * 0.35;
        b.style.transform = `translate(${x}px, ${y}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- Ciclo de animação ---------- */
  const top = $('.top');
  const bar = $('.progress span');
  const tl = $('.tl');
  const rail = $('.rail span');
  const photo = $('.hero-photo');
  const cards = $$('.pcard');
  const offLine = $('.off-line');
  let lastY = scrollY;
  let velocity = 0;

  function frame() {
    if (smoothing) {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.5) { current = target; smoothing = false; }
      window.scrollTo(0, current);
    }

    const y = scrollY;
    const dy = y - lastY;
    velocity += (dy - velocity) * 0.2;
    lastY = y;

    // Barra de cima esconde-se a descer e volta a subir
    if (Math.abs(dy) > 2) top.classList.toggle('hide', dy > 0 && y > innerHeight * 0.6);
    bar.style.transform = `scaleX(${maxScroll() > 0 ? y / maxScroll() : 0})`;

    if (!reduce) {
      // Faixa: anda sempre e acelera com a velocidade do scroll
      mx -= 0.6 + Math.min(Math.abs(velocity) * 0.25, 18);
      const half = track.scrollWidth / 2;
      if (-mx >= half) mx += half;
      track.style.transform = `translate3d(${mx}px,0,0)`;

      // Foto da abertura sobe mais devagar do que a página
      if (y < innerHeight * 1.2) photo.style.translate = `0 ${y * 0.18}px`;

      // Cartões de projeto: o de baixo encolhe quando o seguinte o tapa
      for (let i = 0; i < cards.length - 1; i++) {
        const next = cards[i + 1].getBoundingClientRect();
        const r = cards[i].getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (next.top - r.top) / r.height));
        cards[i].style.transform = `scale(${1 - p * 0.06})`;
        cards[i].style.filter = `brightness(${1 - p * 0.35})`;
      }
    }

    // Frase da F1 desliza na horizontal
    if (!reduce) {
      const o = offLine.getBoundingClientRect();
      const k = (o.top + o.height / 2 - innerHeight / 2) / innerHeight;
      offLine.style.transform = `translate3d(${k * 12}vw,0,0)`;
    }

    // Linha do percurso enche com o scroll
    const t = tl.getBoundingClientRect();
    const fill = Math.min(1, Math.max(0, (innerHeight * 0.6 - t.top) / t.height));
    rail.style.transform = `scaleY(${fill})`;

    if (cursor) {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
