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
  let onLang = () => {}; // o contacto usa isto para refazer a hora e o assunto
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
    for (const el of ariaNodes) el.setAttribute('aria-label', en && window.EN[el.dataset.i18nAria] ? window.EN[el.dataset.i18nAria] : PT_ARIA.get(el));
    root.lang = en ? 'en' : 'pt';
    btn.textContent = en ? 'PT' : 'EN';
    btn.setAttribute('aria-label', en ? 'Mudar para português' : 'Change language to English');
    for (const a of cvLinks) a.href = `assets/cv/CV_FabioOliveira_${en ? 'EN' : 'PT'}.pdf`;
    try { localStorage.setItem('lang', lang); } catch (_) { /* modo privado */ }
    redrawFlow();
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

  /* ---------- Contacto: email com o assunto já escrito, copiar o endereço e a hora em Portugal ---------- */
  const mailBox = $('[data-mail]');
  if (mailBox) {
    const go = $('[data-mail-go]', mailBox);
    const to = $('.mail-to', mailBox).textContent.trim();
    const copy = $('[data-copy]', mailBox);
    const clock = $('[data-clock]');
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
    const tick = () => {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
      if (lang === 'en') { const h = +p.hour % 12 || 12; clock.textContent = `${h}:${p.minute} ${+p.hour < 12 ? 'am' : 'pm'} in Portugal`; }
      else clock.textContent = `${p.hour}h${p.minute} em Portugal`;
      clock.hidden = false;
    };
    tick(); setInterval(tick, 20000);
    onLang = () => { mailHref(); tick(); };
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
  $$('[data-split], .reveal, .huge, .pcard-media, .pcard-text, .flow').forEach((el) => seen.observe(el));
  $$('.principles, .also, .links, .flow-nodes').forEach((group) => {
    [...group.children].forEach((c, i) => c.style.setProperty('--d', `${i * (group.matches('.flow-nodes') ? 0.06 : 0.08)}s`));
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
      el.style.setProperty('--d', `${0.5 + i * 0.12}s`);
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
  const cards = $$('.pcard');
  let lastY = scrollY; let velocity = 0;

  function frame(t) {
    tickFlow(t);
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

      if (y < innerHeight * 1.2) photo.style.translate = `0 ${y * 0.18}px`;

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
