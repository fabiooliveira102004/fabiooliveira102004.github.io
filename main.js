/* Comportamento do site: língua, cor de cada secção, scroll suave, percurso horizontal,
   fluxograma de trabalho, teste de reação e animações ligadas ao scroll. Autor: Fábio Daniel Araújo Oliveira. Sem bibliotecas externas. */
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
  let redrawFlow = () => {}; // definida mais abaixo, quando o fluxograma existe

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
    redrawFlow();
    requestAnimationFrame(moveInd);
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
  $$('[data-split], .reveal, .huge, .pcard-media, .pcard-text, .flow').forEach((el) => seen.observe(el));
  $$('.principles, .also, .links, .flow-nodes').forEach((group) => {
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
    const y = id === '#inicio' ? 0 : el.getBoundingClientRect().top + scrollY - (id === '#percurso' ? 0 : 90);
    if (useSmooth) { current = scrollY; target = Math.min(maxScroll(), y); smoothing = true; }
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
  }));

  /* ---------- Percurso horizontal: a altura da secção dá o caminho a percorrer ---------- */
  const path = $('#percurso');
  const htrack = $('.htrack');
  const steps = $$('.step', htrack);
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

  /* ---------- Como trabalho: as setas do fluxograma ligam as etapas e um ponto percorre o ciclo ---------- */
  const flow = $('#flow');
  const wires = $('.wires', flow);
  const packet = $('.packet', flow);
  const HEAD = 44; // altura, a partir do topo do cartão, onde entram e saem as setas laterais
  function box(k) {
    const el = k === 'e' ? $('.diamond', flow) : $(`[data-node="${k}"]`, flow);
    const r = el.getBoundingClientRect(); const f = flow.getBoundingClientRect();
    return { l: r.left - f.left, t: r.top - f.top, r: r.right - f.left, b: r.bottom - f.top, w: r.width, h: r.height };
  }
  function pt(k, side, at) {
    const r = box(k);
    if (side === 'left' || side === 'right') {
      const y = k === 'e' ? r.t + r.h / 2 : r.t + (at ?? HEAD);
      return [side === 'left' ? r.l : r.r, y];
    }
    const x = r.l + r.w * (at ?? 0.5);
    return [x, side === 'top' ? r.t : r.b];
  }
  function route([x1, y1], [x2, y2], mode) {
    if (mode === 'h') { const xm = (x1 + x2) / 2; return { d: `M${x1} ${y1} H${xm} V${y2} H${x2}`, lab: [xm, (y1 + y2) / 2] }; }
    if (mode === 'v') { const ym = (y1 + y2) / 2; return { d: `M${x1} ${y1} V${ym} H${x2} V${y2}`, lab: [(x1 + x2) / 2, ym] }; }
    const xo = mode === 'loopL' ? Math.min(x1, x2) - 18 : Math.max(x1, x2) + 18;
    return { d: `M${x1} ${y1} H${xo} V${y2} H${x2}`, lab: [xo, (y1 + y2) / 2], vert: true };
  }
  // PC: duas filas em "U" (1 2 3 / 5 ◇ 4). Telemóvel: uma coluna com os retornos pelos lados.
  const WIDE = [
    { id: 1, from: ['a', 'right'], to: ['b', 'left'], mode: 'h' },
    { id: 2, from: ['b', 'right'], to: ['c', 'left'], mode: 'h' },
    { id: 3, from: ['c', 'bottom', 0.75], to: ['d', 'top', 0.75], mode: 'v' },
    { id: 4, from: ['d', 'left'], to: ['e', 'right'], mode: 'h' },
    { id: 5, from: ['e', 'left'], to: ['f', 'right'], mode: 'h', label: 'yes' },
    { id: 6, from: ['e', 'top'], to: ['c', 'bottom', 0.25], mode: 'v', label: 'no', acc: true },
    { id: 7, from: ['f', 'top'], to: ['a', 'bottom'], mode: 'v', label: 'loop', acc: true },
  ];
  const NARROW = [
    { id: 1, from: ['a', 'bottom'], to: ['b', 'top'], mode: 'v' },
    { id: 2, from: ['b', 'bottom'], to: ['c', 'top'], mode: 'v' },
    { id: 3, from: ['c', 'bottom'], to: ['d', 'top'], mode: 'v' },
    { id: 4, from: ['d', 'bottom'], to: ['e', 'top'], mode: 'v' },
    { id: 5, from: ['e', 'bottom'], to: ['f', 'top'], mode: 'v', label: 'yes' },
    { id: 6, from: ['e', 'right'], to: ['c', 'right'], mode: 'loopR', label: 'no', acc: true },
    { id: 7, from: ['f', 'left'], to: ['a', 'left'], mode: 'loopL', label: 'loop', acc: true },
  ];
  let paths = {};
  function drawFlow() {
    wires.innerHTML = ''; paths = {};
    (wide.matches ? WIDE : NARROW).forEach((c, i) => {
      const r = route(pt(...c.from), pt(...c.to), c.mode);
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      el.setAttribute('d', r.d);
      if (c.acc) el.classList.add('acc');
      wires.appendChild(el);
      el.style.setProperty('--len', `${Math.ceil(el.getTotalLength()) + 1}`);
      el.style.setProperty('--d', `${0.3 + i * 0.14}s`);
      paths[c.id] = el;
      if (c.label) {
        const lab = $(`.flow-label[data-for="${c.label}"]`, flow);
        lab.style.left = `${r.lab[0]}px`; lab.style.top = `${r.lab[1]}px`;
        lab.classList.toggle('vert', !!r.vert);
      }
    });
  }
  let flowQueued = false;
  redrawFlow = () => { if (flowQueued) return; flowQueued = true; requestAnimationFrame(() => { flowQueued = false; drawFlow(); }); };
  const ro = new ResizeObserver(redrawFlow);
  ro.observe(flow); $$('.node', flow).forEach((n) => ro.observe(n));
  drawFlow();

  // O ponto azul faz o caminho: desenha, constrói, testa, falha uma vez, corrige e entrega
  const SEQ = [1, 2, 3, 4, 6, 3, 4, 5, 7];
  const END = { 1: 'b', 2: 'c', 3: 'd', 4: 'e', 5: 'f', 6: 'c', 7: 'a' };
  const flowItems = $$('[data-node]', flow);
  let seqI = 0; let along = 0; let pauseUntil = 0; let lastT = 0; let flowVisible = false; let flowReadyAt = Infinity;
  new IntersectionObserver(([e]) => {
    flowVisible = e.isIntersecting;
    if (flowVisible && flowReadyAt === Infinity) {
      flowReadyAt = performance.now() + 2200;
      setTimeout(() => flow.classList.add('drawn'), 2600);
    }
  }, { threshold: 0.2 }).observe(flow);
  const setActive = (k) => flowItems.forEach((n) => n.classList.toggle('active', n.dataset.node === k));
  function tickFlow(t) {
    const dt = Math.min(50, t - (lastT || t)); lastT = t;
    if (reduce || !flowVisible || t < flowReadyAt) return;
    if (t < pauseUntil) { flow.classList.remove('run'); return; }
    const p = paths[SEQ[seqI]]; if (!p) return;
    if (along === 0) setActive(null);
    flow.classList.add('run');
    along += dt * 0.3;
    const len = p.getTotalLength();
    if (along >= len) {
      setActive(END[SEQ[seqI]]);
      seqI = (seqI + 1) % SEQ.length; along = 0; pauseUntil = t + 750;
      return;
    }
    const q = p.getPointAtLength(along);
    packet.setAttribute('cx', q.x.toFixed(1)); packet.setAttribute('cy', q.y.toFixed(1));
  }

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
  const bar = $('.progress span');
  const photo = $('.hero-photo');
  const cards = $$('.pcard');
  let lastY = scrollY; let velocity = 0;

  function frame(t) {
    tickFlow(t);
    if (smoothing) {
      current += (target - current) * 0.1;
      if (Math.abs(target - current) < 0.5) { current = target; smoothing = false; }
      window.scrollTo(0, current);
    }
    const y = scrollY; const dy = y - lastY;
    velocity += (dy - velocity) * 0.2; lastY = y;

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

      // Percurso: a linha anda para a esquerda e fica azul até um ponto fixo do ecrã
      if (travel > 0) {
        const pr = path.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, -pr.top / travel));
        const head = innerWidth * 0.42;
        htrack.style.transform = `translate3d(${-p * travel}px,0,0)`;
        htrack.style.setProperty('--fill', `${head + p * travel}px`);
        steps.forEach((s) => s.classList.toggle('passed', s.getBoundingClientRect().left + 28 < head));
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
