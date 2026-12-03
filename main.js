/* Comportamento do site: língua, barra de cima, secção ativa e entrada suave.
   Autor: Fábio Daniel Araújo Oliveira. */
(function () {
  const root = document.documentElement;
  const btn = document.getElementById('lang');
  const cvLinks = [document.getElementById('cv-link'), document.getElementById('cv-link-2')];
  const textNodes = [...document.querySelectorAll('[data-i18n]')];
  const altNodes = [...document.querySelectorAll('[data-i18n-alt]')];
  const PT = new Map(textNodes.map((el) => [el, el.textContent]));
  const PT_ALT = new Map(altNodes.map((el) => [el, el.getAttribute('alt')]));

  function setLang(lang) {
    const en = lang === 'en';
    for (const el of textNodes) {
      const key = el.dataset.i18n;
      el.textContent = en && window.EN[key] ? window.EN[key] : PT.get(el);
    }
    for (const el of altNodes) {
      const key = el.dataset.i18nAlt;
      el.setAttribute('alt', en && window.EN[key] ? window.EN[key] : PT_ALT.get(el));
    }
    root.lang = en ? 'en' : 'pt';
    document.title = en ? 'Fábio Oliveira, Software Engineer' : 'Fábio Oliveira, Software Engineer';
    btn.textContent = en ? 'PT' : 'EN';
    btn.setAttribute('aria-label', en ? 'Mudar para português' : 'Change language to English');
    for (const a of cvLinks) a.href = `assets/cv/CV_FabioOliveira_${en ? 'EN' : 'PT'}.pdf`;
    try { localStorage.setItem('lang', lang); } catch (_) { /* modo privado */ }
  }

  let saved = null;
  try { saved = localStorage.getItem('lang'); } catch (_) { /* modo privado */ }
  const start = saved || ((navigator.language || 'pt').toLowerCase().startsWith('pt') ? 'pt' : 'en');
  if (start === 'en') setLang('en');
  btn.addEventListener('click', () => setLang(root.lang === 'en' ? 'pt' : 'en'));

  // Barra de cima com linha depois de começar a descer
  const top = document.querySelector('.top');
  const onScroll = () => top.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Secção ativa no menu
  const navLinks = [...document.querySelectorAll('nav a')];
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href')));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      navLinks.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === `#${e.target.id}`));
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => s && spy.observe(s));

  // As rotas só se desenham quando aparecem no ecrã
  const routes = document.querySelector('.routes');
  new IntersectionObserver((entries, obs) => {
    if (entries.some((e) => e.isIntersecting)) { routes.classList.add('go'); obs.disconnect(); }
  }, { threshold: 0.35 }).observe(routes);

  // Entrada suave dos blocos
  const blocks = document.querySelectorAll('.principles article, .timeline li, .case, .project, .also article, .links li');
  const show = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('in'); show.unobserve(e.target); }
    }
  }, { threshold: 0.12 });
  blocks.forEach((b) => { b.classList.add('reveal'); show.observe(b); });
})();
