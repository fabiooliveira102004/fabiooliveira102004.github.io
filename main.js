/* Comportamento do site: língua, cor de cada secção, scroll suave, percurso horizontal,
   teste de reação e animações ligadas ao scroll. Autor: Fábio Daniel Araújo Oliveira. Sem bibliotecas externas. */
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
  const cvLinks = [$('#cv-link'), $('#cv-link-2')];
  const textNodes = $$('[data-i18n]');
  const altNodes = $$('[data-i18n-alt]');
  const PT = new Map(textNodes.map((el) => [el, el.textContent.trim()]));
  const PT_ALT = new Map(altNodes.map((el) => [el, el.getAttribute('alt')]));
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
    root.lang = en ? 'en' : 'pt';
    btn.textContent = en ? 'PT' : 'EN';
    btn.setAttribute('aria-label', en ? 'Mudar para português' : 'Change language to English');
    for (const a of cvLinks) a.href = `assets/cv/CV_FabioOliveira_${en ? 'EN' : 'PT'}.pdf`;
    try { localStorage.setItem('lang', lang); } catch (_) { /* modo privado */ }
    game.reset();
  }

  /* ---------- Teste de reação com as luzes da F1 ---------- */
  const game = (function () {
    const box = $('#game');
    const lights = $('.lights', box);
    const msg = $('#game-msg');
    const go = $('#game-btn');
    const bestEl = $('#best');
    const T = {
      pt: { start: 'Começar', wait: 'Espera…', now: 'Agora!', again: 'Outra vez', idle: 'Carrega quando as luzes se apagarem.', early: 'Partida falsa. Carregaste antes de as luzes se apagarem.', result: (ms) => `<b>${ms} ms</b>${ms < 250 ? ' Isso é tempo de piloto.' : ms < 350 ? ' Nada mal.' : ' Dá para melhorar.'}` },
      en: { start: 'Start', wait: 'Wait…', now: 'Now!', again: 'Again', idle: 'Click when the lights go out.', early: 'Jump start. You clicked before the lights went out.', result: (ms) => `<b>${ms} ms</b>${ms < 250 ? ' That is driver pace.' : ms < 350 ? ' Not bad.' : ' Room to improve.'}` },
    };
    let state = 'idle'; let timers = []; let outAt = 0; let best = null;
    try { best = Number(localStorage.getItem('best')) || null; } catch (_) { /* sem armazenamento */ }
    const t = () => T[lang] || T.pt;
    const clear = () => { timers.forEach(clearTimeout); timers = []; };
    const showBest = () => { bestEl.textContent = best ? `${best} ms` : '—'; };

    function reset() {
      clear(); state = 'idle';
      lights.dataset.on = '0'; lights.classList.remove('go');
      msg.textContent = t().idle; go.textContent = t().start; showBest();
    }
    function start() {
      clear(); state = 'lights';
      lights.classList.remove('go'); lights.dataset.on = '0';
      msg.textContent = t().wait; go.textContent = t().now;
      for (let i = 1; i <= 5; i++) timers.push(setTimeout(() => { lights.dataset.on = String(i); }, i * 900));
      const delay = 4500 + 200 + Math.random() * 2600;
      timers.push(setTimeout(() => { lights.dataset.on = '0'; outAt = performance.now(); state = 'out'; }, delay));
    }
    function press() {
      if (state === 'idle' || state === 'done') return start();
      if (state === 'lights') { clear(); state = 'done'; lights.dataset.on = '0'; msg.textContent = t().early; go.textContent = t().again; return; }
      if (state === 'out') {
        const ms = Math.round(performance.now() - outAt);
        state = 'done'; lights.classList.add('go');
        if (!best || ms < best) { best = ms; try { localStorage.setItem('best', String(ms)); } catch (_) { /* sem armazenamento */ } }
        msg.innerHTML = t().result(ms); go.textContent = t().again; showBest();
      }
    }
    go.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
    go.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); press(); } });
    return { reset };
  })();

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
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(enter); else enter();
  setTimeout(enter, 900);

  /* ---------- Cor de fundo muda com a secção ---------- */
  const themed = $$('[data-theme]');
  body.dataset.theme = themed[0].dataset.theme;
  const themeSpy = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) body.dataset.theme = e.target.dataset.theme;
  }, { rootMargin: '-50% 0px -50% 0px' });
  themed.forEach((s) => themeSpy.observe(s));

  /* ---------- Entradas ao fazer scroll ---------- */
  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  $$('[data-split], .reveal, .huge, .pcard-media, .pcard-text').forEach((el) => seen.observe(el));
  $$('.principles, .also, .links, .stack-rows, .skills-grid').forEach((group) => {
    [...group.children].forEach((c, i) => c.style.setProperty('--d', `${i * 0.07}s`));
  });
  $$('.pills, .chips').forEach((list) => [...list.children].forEach((li, i) => {
    li.style.setProperty('--c', i);
    li.style.setProperty('--r', `${(Math.random() * 8 - 4).toFixed(1)}deg`);
  }));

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
  const maxScroll = () => root.scrollHeight - innerHeight;
  let target = scrollY; let current = scrollY; let smoothing = false;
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
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const el = id.length > 1 ? $(id) : null;
    if (!el) return;
    e.preventDefault();
    const y = id === '#inicio' ? 0 : el.getBoundingClientRect().top + scrollY - (id === '#percurso' ? 0 : 70);
    if (useSmooth) { current = scrollY; target = Math.min(maxScroll(), y); smoothing = true; }
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  }));

  /* ---------- Percurso horizontal: a altura da secção dá o caminho a percorrer ---------- */
  const path = $('#percurso');
  const htrack = $('.htrack');
  const steps = $$('.step', htrack);
  const car = $('.car');
  const lapN = $('.lap-n');
  let travel = 0;
  function sizePath() {
    if (wide.matches && !reduce) {
      travel = Math.max(0, htrack.scrollWidth - innerWidth);
      path.style.height = `${travel + innerHeight}px`;
    } else { travel = 0; path.style.height = ''; htrack.style.transform = ''; }
  }
  addEventListener('resize', sizePath);
  addEventListener('load', sizePath);
  sizePath();

  /* ---------- Faixa de tecnologias ---------- */
  const track = $('.marquee-track');
  track.innerHTML += track.innerHTML;
  let mx = 0;

  /* ---------- Cursor, foto que inclina e rotas que seguem o rato ---------- */
  let cursor = null; let cx = -100; let cy = -100; let tx = -100; let ty = -100;
  const tilt = $('.tilt'); const net = $('.net-lines');
  if (finePointer && !reduce) {
    cursor = document.createElement('div');
    cursor.className = 'cursor';
    body.appendChild(cursor);
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY; cursor.classList.add('on');
      if (scrollY < innerHeight) {
        const nx = e.clientX / innerWidth - 0.5; const ny = e.clientY / innerHeight - 0.5;
        net.style.transform = `translate(${nx * -30}px, ${ny * -20}px)`;
        tilt.style.transform = `rotateY(${nx * 14}deg) rotateX(${ny * -10}deg)`;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => cursor.classList.remove('on'));
    $$('a, button').forEach((el) => {
      el.addEventListener('pointerenter', () => cursor.classList.add('big'));
      el.addEventListener('pointerleave', () => cursor.classList.remove('big'));
    });
    $$('.magnetic').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  }

  /* ---------- Ciclo de animação ---------- */
  const top = $('.top');
  const bar = $('.progress span');
  const photo = $('.hero-photo');
  const cards = $$('.pcard');
  let lastY = scrollY; let velocity = 0;

  function frame() {
    if (smoothing) {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.5) { current = target; smoothing = false; }
      window.scrollTo(0, current);
    }
    const y = scrollY; const dy = y - lastY;
    velocity += (dy - velocity) * 0.2; lastY = y;

    if (Math.abs(dy) > 2) top.classList.toggle('hide', dy > 0 && y > innerHeight * 0.6);
    bar.style.transform = `scaleX(${maxScroll() > 0 ? y / maxScroll() : 0})`;

    if (!reduce) {
      mx -= 0.6 + Math.min(Math.abs(velocity) * 0.25, 18);
      const half = track.scrollWidth / 2;
      if (-mx >= half) mx += half;
      track.style.transform = `translate3d(${mx}px,0,0)`;

      if (y < innerHeight * 1.2) photo.style.translate = `0 ${y * 0.18}px`;

      for (let i = 0; i < cards.length - 1; i++) {
        const next = cards[i + 1].getBoundingClientRect();
        const r = cards[i].getBoundingClientRect();
        const p = Math.min(1, Math.max(0, 1 - (next.top - r.top) / r.height));
        cards[i].style.transform = `scale(${1 - p * 0.06})`;
        cards[i].style.filter = `brightness(${1 - p * 0.35})`;
      }

      // Percurso: a pista anda para a esquerda e o carro vai passando por cada etapa
      if (travel > 0) {
        const pr = path.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -pr.top / travel));
        htrack.style.transform = `translate3d(${-p * travel}px,0,0)`;
        const carX = car.getBoundingClientRect().right;
        let passed = 0;
        steps.forEach((s) => { const on = s.getBoundingClientRect().left < carX; s.classList.toggle('passed', on); if (on) passed++; });
        lapN.textContent = String(Math.max(1, passed));
        car.style.setProperty('--speed', Math.min(1, Math.abs(velocity) / 12).toFixed(2));
      }
    }

    if (cursor) {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
