/* Comportamento do site: língua, cor de cada secção, linha do tempo, fluxograma de trabalho
   e animações ligadas ao scroll. O scroll é sempre o do browser, sem ser alterado. Autor: Fábio Daniel Araújo Oliveira. Sem bibliotecas externas. */
(function () {
  const root = document.documentElement;
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 1001px)');
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Língua ---------- */
  const btn = $('#lang');
  const cvLinks = $$('[data-cv]');
  const textNodes = $$('[data-i18n]');
  const altNodes = $$('[data-i18n-alt]');
  const PT = new Map(textNodes.map((el) => [el, el.textContent.trim()]));
  const PT_ALT = new Map(altNodes.map((el) => [el, el.getAttribute('alt')]));
  const ariaNodes = $$('[data-i18n-aria]');
  const PT_ARIA = new Map(ariaNodes.map((el) => [el, el.getAttribute('aria-label')]));
  let onLang = () => {}; // o contacto usa isto para refazer o assunto do email
  let lang = 'pt';

  // Parte um título em palavras para cada uma entrar por baixo de uma máscara
  function split(el) {
    const words = el.textContent.trim().split(/[ \t\r\n]+/);
    el.setAttribute('aria-label', words.join(' '));
    el.innerHTML = words.map((w, i) => `<span class="w" aria-hidden="true"><span style="--i:${i}">${w}</span></span>`).join(' ');
  }

  function setLang(next) {
    lang = next;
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
    for (const el of ariaNodes) el.setAttribute('aria-label', en && window.EN[el.dataset.i18nAria] ? window.EN[el.dataset.i18nAria] : PT_ARIA.get(el));
    root.lang = en ? 'en' : 'pt';
    btn.textContent = en ? 'PT' : 'EN';
    btn.setAttribute('aria-label', en ? 'PT, mudar para português' : 'EN, change language to English');
    for (const a of cvLinks) a.href = `assets/cv/CV_FabioOliveira_${en ? 'EN' : 'PT'}.pdf`;
    try { localStorage.setItem('lang', lang); } catch (_) { /* modo privado */ }
    onLang();
    requestAnimationFrame(moveInd);
  }

  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (_) { /* modo privado */ }
  setLang(saved || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en'));
  btn.addEventListener('click', () => setLang(lang === 'en' ? 'pt' : 'en'));

  /* ---------- Letras do nome, cada uma reage ao rato ---------- */
  $$('.letters').forEach((el) => {
    el.innerHTML = [...el.textContent].map((c) => `<span class="ch">${c}</span>`).join('');
  });

  /* ---------- Entrada: o nome sobe e a foto abre, sem ecrã de carregamento ---------- */
  const enter = () => requestAnimationFrame(() => body.classList.add('loaded'));
  requestAnimationFrame(() => body.classList.add('photo-in'));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(enter); else enter();
  setTimeout(enter, 900);

  /* ---------- Cor de fundo muda com a secção ---------- */
  const themed = $$('[data-theme]');
  body.dataset.theme = themed[0].dataset.theme;
  // Vídeos dos projetos: carregam e tocam só quando aparecem; com movimento reduzido fica a capa
  const clips = $$('video.clip');
  if (!reduce && clips.length) {
    const clipSpy = new IntersectionObserver((entries) => entries.forEach((e) => {
      const v = e.target;
      if (e.isIntersecting) { v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.35 });
    clips.forEach((v) => clipSpy.observe(v));
  }

  /* ---------- Contacto: email com o assunto já escrito e copiar o endereço ---------- */
  const mailBox = $('[data-mail]');
  if (mailBox) {
    const go = $('[data-mail-go]', mailBox);
    const to = $('.mail-to', mailBox).textContent.trim();
    const copy = $('[data-copy]', mailBox);
    const mailHref = () => {
      const subject = $('input:checked + span', mailBox).textContent.trim();
      const body = lang === 'en' ? 'Hi Fábio,\n\n' : 'Olá Fábio,\n\n';
      go.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    };
    $$('input', mailBox).forEach((r) => r.addEventListener('change', mailHref));
    if (navigator.clipboard) {
      copy.hidden = false;
      const label = $('span', copy);
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(copy.dataset.copy); } catch (_) { return; }
        copy.classList.add('ok');
        label.textContent = lang === 'en' ? window.EN['ct.copied'] : 'Copiado';
        clearTimeout(copy.t);
        copy.t = setTimeout(() => { copy.classList.remove('ok'); label.textContent = lang === 'en' ? window.EN['ct.copy'] : 'Copiar'; }, 1800);
      });
    }
    onLang = mailHref;
    onLang();
  }

  const themeSpy = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) body.dataset.theme = e.target.dataset.theme;
  }, { rootMargin: '-50% 0px -50% 0px' });
  themed.forEach((s) => themeSpy.observe(s));

  /* ---------- Entradas ao fazer scroll ---------- */
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-split], .reveal, .huge, .pcard-media, .pcard-text').forEach((el) => seen.observe(el));
  $$('.principles, .also, .links').forEach((group) => {
    [...group.children].forEach((c, i) => c.style.setProperty('--d', `${i * 0.08}s`));
  });

  /* ---------- Secção ativa no menu: um fundo desliza para o separador certo ---------- */
  const navLinks = $$('nav a');
  const ind = $('.nav-ind');
  function moveInd() {
    const on = $('nav a.on');
    if (!on) { ind.style.opacity = '0'; return; }
    ind.style.opacity = '1';
    ind.style.width = `${on.offsetWidth}px`;
    ind.style.transform = `translateX(${on.offsetLeft}px)`;
  }
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
      else if ($(`nav a.on[href="#${e.target.id}"]`)) $(`nav a.on[href="#${e.target.id}"]`).classList.remove('on');
    }
    moveInd();
  }, { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });
  addEventListener('resize', moveInd);

  /* ---------- Ligações internas: descem até à secção, a contar com a ilha de cima ---------- */
  const maxScroll = () => root.scrollHeight - innerHeight;
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 ? $(id) : null;
    if (!el) return;
    e.preventDefault();
    const y = id === '#inicio' ? 0 : el.getBoundingClientRect().top + scrollY - 90;
    window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  }));

  /* ---------- Percurso: a linha do tempo enche à medida que se desce ---------- */
  const htrack = $('.htrack');
  const steps = $$('.step', htrack);

  /* ---------- Faixa de tecnologias ---------- */
  const track = $('.marquee-track');
  track.innerHTML += track.innerHTML;
  let mx = 0;

  /* ---------- Foto que inclina, rotas que seguem o rato e botões magnéticos ---------- */
  const tilt = $('.tilt'); const net = $('.net-lines');
  if (finePointer && !reduce) {
    addEventListener('pointermove', (e) => {
      if (scrollY > innerHeight) return;
      const nx = e.clientX / innerWidth - 0.5; const ny = e.clientY / innerHeight - 0.5;
      net.style.transform = `translate(${nx * -30}px, ${ny * -20}px)`;
      tilt.style.transform = `rotateY(${nx * 14}deg) rotateX(${ny * -10}deg)`;
    }, { passive: true });
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- Ciclo de animação ---------- */
  const bar = $('.progress span');
  const photo = $('.hero-photo');
  const wideHero = matchMedia('(min-width: 1001px)'); // no telemóvel a foto fica por cima do texto e não pode descer
  wideHero.addEventListener('change', () => { photo.style.translate = ''; });
  const cards = $$('.pcard');
  let lastY = scrollY; let velocity = 0;

  function frame(t) {
    const y = scrollY; const dy = y - lastY;
    velocity += (dy - velocity) * 0.2; lastY = y;
    bar.style.transform = `scaleX(${maxScroll() > 0 ? y / maxScroll() : 0})`;

    // Linha do tempo: fica azul até um pouco abaixo do meio do ecrã e marca as etapas por onde já passou
    const tr = htrack.getBoundingClientRect();
    const head = innerHeight * 0.55;
    htrack.style.setProperty('--fill', `${Math.max(0, Math.min(tr.height, head - tr.top))}px`);
    steps.forEach((st) => st.classList.toggle('passed', st.getBoundingClientRect().top + 40 < head));

    if (!reduce) {
      mx -= 0.6 + Math.min(Math.abs(velocity) * 0.25, 18);
      const half = track.scrollWidth / 2;
      if (-mx >= half) mx += half;
      track.style.transform = `translate3d(${mx}px,0,0)`;

      if (wideHero.matches && y < innerHeight * 1.2) photo.style.translate = `0 ${y * 0.18}px`;

      for (let i = 0; i < cards.length - 1; i++) {
        const next = cards[i + 1].getBoundingClientRect();
        const r = cards[i].getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (next.top - r.top) / r.height));
        cards[i].style.transform = `scale(${1 - p * 0.06})`;
        cards[i].style.filter = `brightness(${1 - p * 0.35})`;
      }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
