/* ═══════════════════════════════════════════════════════════════════════
   Nova GX — effects.js
   Нова передипломна практична робота

   Модулі:
    1. Preloader          — анімований стартовий екран
    2. Scroll Progress    — прогрес-бар прокрутки сторінки
    3. Video Modal        — lightbox з YouTube-відео (iframe API)
    4. Scroll Reveal      — поява елементів при прокрутці (IntersectionObserver)
    5. Stat Counters      — анімовані числа характеристик (ease-out cubic)
    6. Hero Parallax      — паралакс-ефект при русі мишки
    7. Magnetic Buttons   — кнопки "притягуються" до курсора
    8. Ripple Effect      — хвиля від кліку (Material Design стиль)
    9. Floating CTA       — плаваюча кнопка "Замовити" (з'являється при прокрутці)
   10. Toast Notifications — спливаючі pop-up повідомлення
   11. Nav Transitions    — flash-перехід між секціями
   12. Glitch Effect      — глітч-ефект на логотипі при наведенні
   13. Canvas Particles   — поле частинок у hero (WebCanvas API)
   14. Spotlight          — м'яке світлове коло, що слідує за курсором (lerp)
   15. 3D Tilt Cards      — картки переваг нахиляються в 3D при наведенні
   ═══════════════════════════════════════════════════════════════════════ */

/* ─── Мікро-утиліти ────────────────────────────────────────────────────── */
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);
const q  = sel => document.querySelector(sel);


/* ═══════════════════════════════════════════════════════════════════════
   1. PRELOADER
   Повноекранний стартовий екран з логотипом і прогрес-баром.
   Після 1.8 с зникає і додає body.is-loaded — це запускає
   CSS-reveal для hero-секції.
   ═══════════════════════════════════════════════════════════════════════ */
function initPreloader() {
  const preloader = $('preloader');
  if (!preloader) return;

  const fill = preloader.querySelector('.preloader-fill');

  // Запускаємо анімацію бару через один кадр (щоб transition спрацював)
  requestAnimationFrame(() => { fill.style.width = '100%'; });

  setTimeout(() => {
    preloader.classList.add('done');
    document.body.classList.add('is-loaded');
  }, 1800);

  // Видаляємо з DOM після зникнення (не засмічуємо дерево)
  preloader.addEventListener('transitionend', () => {
    if (preloader.classList.contains('done')) preloader.remove();
  }, { once: true });
}


/* ═══════════════════════════════════════════════════════════════════════
   2. SCROLL PROGRESS BAR
   Горизонтальна акцентна лінія 2px вгорі вікна.
   Ширина = (scrollY / maxScroll) * 100%.
   passive: true — не блокує потік відмальовування.
   ═══════════════════════════════════════════════════════════════════════ */
function initScrollProgress() {
  const bar = $('scroll-progress');
  if (!bar) return;

  window.addEventListener('scroll', () => {
    const max = document.body.scrollHeight - window.innerHeight;
    bar.style.width = `${(window.scrollY / max) * 100}%`;
  }, { passive: true });
}


/* ═══════════════════════════════════════════════════════════════════════
   3. VIDEO MODAL (YouTube Lightbox)
   Кнопка «Дивитись фільм» відкриває модальне вікно.
   YouTube-відео завантажується тільки при відкритті (src=""),
   при закритті src скидається → зупиняє відтворення і звільняє пам'ять.
   Закриття: ✕, клік на backdrop, клавіша Escape.
   Focus trap: після відкриття фокус на кнопці «закрити».
   ═══════════════════════════════════════════════════════════════════════ */
function initVideoModal() {
  const modal    = $('video-modal');
  const iframe   = $('modal-iframe');
  const closeBtn = $('modal-close-btn');
  const watchBtn = $('watch-btn');
  if (!modal || !iframe || !watchBtn) return;

  // GeForce RTX 4090 — Official Trailer (NVIDIA, вересень 2022)
  // Підтверджений ID: https://www.youtube.com/watch?v=J5q3AlBfg2w
  const VIDEO_ID  = 'J5q3AlBfg2w';
  const VIDEO_SRC = `https://www.youtube.com/embed/${VIDEO_ID}?autoplay=1&rel=0&modestbranding=1&color=white`;

  function openModal() {
    modal.hidden = false;
    iframe.src   = VIDEO_SRC;
    document.body.style.overflow = 'hidden'; // забороняємо прокрутку фону
    requestAnimationFrame(() => closeBtn.focus());
  }

  function closeModal() {
    modal.hidden = true;
    iframe.src   = '';                       // зупиняємо відео
    document.body.style.overflow = '';
    watchBtn.focus();                        // повертаємо фокус
  }

  watchBtn.addEventListener('click', openModal);
  closeBtn.addEventListener('click', closeModal);
  modal.querySelector('.modal-backdrop').addEventListener('click', closeModal);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !modal.hidden) closeModal();
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   4. SCROLL REVEAL (IntersectionObserver API)
   Відстежує елементи з атрибутом [data-reveal].
   Коли елемент входить у viewport → додаємо .is-revealed.
   CSS анімує opacity і transform.
   data-delay (секунди) — затримка перед появою (для stagger-ефекту).
   ═══════════════════════════════════════════════════════════════════════ */
function initScrollReveal() {
  const items = $$('[data-reveal]');
  if (!items.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;

      const delayMs = parseFloat(entry.target.dataset.delay || 0) * 1000;
      setTimeout(() => entry.target.classList.add('is-revealed'), delayMs);

      observer.unobserve(entry.target); // спрацьовує один раз
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

  items.forEach(el => observer.observe(el));
}


/* ═══════════════════════════════════════════════════════════════════════
   5. STAT COUNTERS (requestAnimationFrame + ease-out cubic)
   Коли секція .stats входить у viewport, числа "рахуються" від 0.
   Ease-out cubic: прискорення на початку і плавне уповільнення.
   data-count — цільове число; data-suffix — суфікс після числа.
   ═══════════════════════════════════════════════════════════════════════ */
function initStatCounters() {
  const counters = $$('[data-count]');
  const section  = q('.stats');
  if (!counters.length || !section) return;

  // Анімує один лічильник
  function countUp(el, target, duration = 1600) {
    const t0 = performance.now();
    (function tick(now) {
      const p = Math.min((now - t0) / duration, 1);
      const v = Math.round((1 - Math.pow(1 - p, 3)) * target); // ease-out cubic
      el.textContent = v.toLocaleString('uk-UA');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }

  let fired = false;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !fired) {
      fired = true;
      counters.forEach(el => countUp(el, parseInt(el.dataset.count, 10)));
    }
  }, { threshold: 0.4 }).observe(section);
}


/* ═══════════════════════════════════════════════════════════════════════
   6. HERO PARALLAX
   При русі миші над hero-секцією зображення зміщується
   в протилежному напрямку — створює ефект глибини.
   Нормалізована позиція [-0.5, +0.5] → translate ±18px / ±10px.
   ═══════════════════════════════════════════════════════════════════════ */
function initHeroParallax() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const hero = q('.hero');
  const img  = q('.hero-img');
  if (!hero || !img) return;

  img.style.transition = 'transform .9s cubic-bezier(.25,.46,.45,.94)';

  hero.addEventListener('mousemove', e => {
    const { left, top, width, height } = hero.getBoundingClientRect();
    const x = (e.clientX - left) / width  - 0.5;
    const y = (e.clientY - top)  / height - 0.5;
    img.style.transform = `translate(${x * -18}px, ${y * -10}px) scale(1.05)`;
  });

  hero.addEventListener('mouseleave', () => {
    img.style.transform = 'translate(0,0) scale(1)';
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   7. MAGNETIC BUTTONS
   Кнопки CTA "притягуються" до курсора коли він поруч.
   Відхилення = (позиція відносно центру кнопки) × коефіцієнт.
   mouseleave — плавний повернення через CSS transition.
   ═══════════════════════════════════════════════════════════════════════ */
function initMagneticButtons() {
  $$('.btn-s, .nav-order').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      const x = (e.clientX - r.left - r.width  / 2) * 0.22;
      const y = (e.clientY - r.top  - r.height / 2) * 0.30;
      btn.style.transform = `translate(${x}px, ${y}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   8. RIPPLE EFFECT
   При кліку на кнопку в точці контакту з'являється коло,
   яке розширюється і зникає (схожий до Material Design).
   Елемент <span class="ripple"> додається динамічно і видаляється
   після завершення CSS-анімації.
   ═══════════════════════════════════════════════════════════════════════ */
function initRipple() {
  $$('.btn-s, .btn-g, .slider-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      const r      = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.left = `${e.clientX - r.left}px`;
      ripple.style.top  = `${e.clientY - r.top}px`;
      btn.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
    });
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   9. FLOATING CTA
   Кнопка "Замовити зараз →" фіксована внизу праворуч.
   Стає видимою коли hero-секція виходить з viewport.
   Клік → smooth-scroll до #cta + toast-повідомлення.
   ═══════════════════════════════════════════════════════════════════════ */
function initFloatingCTA() {
  const btn     = $('floating-cta');
  const hero    = q('.hero');
  const ctaSect = $('cta');
  if (!btn || !hero) return;

  let heroGone  = false;
  let nearEnd   = false;   // true коли #cta або footer у viewport

  function refresh() {
    const show = heroGone && !nearEnd;
    btn.classList.toggle('is-visible', show);
    btn.setAttribute('aria-hidden', String(!show));
  }

  // Показуємо коли hero зникає з viewport
  new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; refresh(); },
    { threshold: 0.05 }).observe(hero);

  // Ховаємо коли видима секція CTA або footer (кнопка вже непотрібна)
  const endEls = [ctaSect, q('footer')].filter(Boolean);
  const endObs = new IntersectionObserver(entries => {
    nearEnd = entries.some(e => e.isIntersecting);
    refresh();
  }, { threshold: 0.05 });
  endEls.forEach(el => endObs.observe(el));

  btn.querySelector('button').addEventListener('click', () => {
    $('cta')?.scrollIntoView({ behavior: 'smooth' });
    showToast('Прокручуємо до форми замовлення…', 'info');
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   10. TOAST NOTIFICATIONS
   Система легких pop-up повідомлень.
   Типи: 'success' (✓ акцент), 'info' (ⓘ синій), 'warn' (! помаранч).
   Анімація: slide-up + fade-in → через 3.5 с зникає.
   ═══════════════════════════════════════════════════════════════════════ */
function showToast(text, type = 'success') {
  const container = $('toast-container');
  if (!container) return;

  const ICONS = { success: '✓', info: 'ⓘ', warn: '⚠' };

  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.innerHTML = `<span class="toast-icon">${ICONS[type] ?? '·'}</span><span>${text}</span>`;
  container.appendChild(el);

  // Два RAF щоб transition на opacity спрацював після вставки в DOM
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('toast--in')));

  setTimeout(() => {
    el.classList.remove('toast--in');
    el.addEventListener('transitionend', () => el.remove(), { once: true });
  }, 3500);
}


/* ═══════════════════════════════════════════════════════════════════════
   11. NAV TRANSITIONS
   При кліку на будь-яке посилання вигляду href="#..." —
   короткий акцентний flash-ефект (opacity .04), потім scroll.
   Кнопки "Замовити" (крім #explore-btn) → toast-підтвердження.
   ═══════════════════════════════════════════════════════════════════════ */
function initNavTransitions() {
  // Створюємо overlay для flash-ефекту
  const flash = document.createElement('div');
  flash.className = 'nav-flash';
  flash.setAttribute('aria-hidden', 'true');
  document.body.appendChild(flash);

  // Перехоплюємо якірні посилання
  $$('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id     = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target || !id) return;

      e.preventDefault();
      flash.classList.add('nav-flash--active');
      setTimeout(() => flash.classList.remove('nav-flash--active'), 220);
      setTimeout(() => target.scrollIntoView({ behavior: 'smooth' }), 80);
    });
  });

  // Toast при кліку на кнопки замовлення
  $$('.btn-s').forEach(btn => {
    if (btn.id === 'explore-btn') return; // кнопка "Дослідити" — не замовлення
    btn.addEventListener('click', () => {
      showToast('Дякуємо! Менеджер зв\'яжеться з вами найближчим часом.', 'success');
    });
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   12. GLITCH EFFECT
   При наведенні на логотип NOVA виникає RGB-глітч.
   CSS ::before і ::after читають data-text атрибут і
   анімуються зі зміщенням у різні боки.
   ═══════════════════════════════════════════════════════════════════════ */
function initGlitchEffect() {
  const logo = q('.nav-logo');
  if (!logo) return;

  let timer;
  logo.addEventListener('mouseenter', () => {
    logo.classList.add('glitch');
    clearTimeout(timer);
    timer = setTimeout(() => logo.classList.remove('glitch'), 420);
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   13. CANVAS PARTICLES (WebCanvas API)
   Генерує поле плаваючих частинок у hero-секції.
   Частинки, що зближуються на MAX_DIST px — з'єднуються лінією.
   Адаптується при зміні розміру вікна (ResizeObserver).
   Вимкнено при prefers-reduced-motion: reduce.
   ═══════════════════════════════════════════════════════════════════════ */
function initParticles() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const hero = q('.hero');
  if (!hero) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'hero-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  hero.appendChild(canvas);

  const ctx          = canvas.getContext('2d');
  const COUNT        = 60;   // кількість частинок
  const MAX_DIST     = 120;  // відстань для з'єднання лінією (px)
  const SPEED        = 0.3;  // швидкість руху

  // Колір акценту з CSS-змінної (автоматично адаптується до теми)
  const accentColor = () =>
    getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();

  /* Клас однієї частинки */
  class Particle {
    constructor() { this.init(); }

    init() {
      this.x  = Math.random() * canvas.width;
      this.y  = Math.random() * canvas.height;
      this.vx = (Math.random() - 0.5) * SPEED;
      this.vy = (Math.random() - 0.5) * SPEED;
      this.r  = Math.random() * 1.4 + 0.4;
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      // Відбиття від меж canvas
      if (this.x < 0 || this.x > canvas.width)  this.vx *= -1;
      if (this.y < 0 || this.y > canvas.height)  this.vy *= -1;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle   = accentColor();
      ctx.globalAlpha = 0.55;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  let particles = [];

  /* З'єднання близьких частинок лінією */
  function drawConnections() {
    const color = accentColor();
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dist = Math.hypot(
          particles[i].x - particles[j].x,
          particles[i].y - particles[j].y
        );
        if (dist < MAX_DIST) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle  = color;
          ctx.globalAlpha  = (1 - dist / MAX_DIST) * 0.15;
          ctx.lineWidth    = 0.6;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
  }

  /* Головний цикл анімації */
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => { p.update(); p.draw(); });
    drawConnections();
    requestAnimationFrame(animate);
  }

  /* Переіціалізація при зміні розміру */
  function resize() {
    canvas.width  = hero.offsetWidth;
    canvas.height = hero.offsetHeight;
    particles = Array.from({ length: COUNT }, () => new Particle());
  }

  resize();
  animate();

  new ResizeObserver(resize).observe(hero);
}


/* ═══════════════════════════════════════════════════════════════════════
   14. NOTIFICATION BAR COUNTDOWN — таймер зворотного відліку
   Відраховує 72 години від першого відвідування (зберігається в
   localStorage). Коли закінчується — приховує панель автоматично.
   Кнопка ✕ закриває і зберігає стан.
   ═══════════════════════════════════════════════════════════════════════ */
function initCountdown() {
  const bar      = $('notif-bar');
  const display  = $('notif-timer');
  const closeBtn = $('notif-close');
  if (!bar || !display) return;

  // Якщо користувач вже закрив — не показуємо
  if (localStorage.getItem('notif-closed')) { bar.hidden = true; return; }

  // Встановлюємо або зчитуємо дедлайн (72 год від першого відвідування)
  const DURATION = 72 * 60 * 60 * 1000;
  let deadline = parseInt(localStorage.getItem('notif-deadline') || '0', 10);
  if (!deadline) {
    deadline = Date.now() + DURATION;
    localStorage.setItem('notif-deadline', deadline);
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function tick() {
    const left = deadline - Date.now();
    if (left <= 0) { bar.hidden = true; return; }

    const h = Math.floor(left / 3600000);
    const m = Math.floor((left % 3600000) / 60000);
    const s = Math.floor((left % 60000) / 1000);
    display.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  tick();
  setInterval(tick, 1000);

  closeBtn.addEventListener('click', () => {
    bar.hidden = true;
    localStorage.setItem('notif-closed', '1');
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   15. PERFORMANCE BARS — анімовані горизонтальні барчики
   Порівнює Nova GX з конкурентами.
   Коли секція .perf входить у viewport, барчики анімуються
   від 0% до значення data-perf через CSS transition.
   ═══════════════════════════════════════════════════════════════════════ */
function initPerfBars() {
  const section = q('.perf');
  const fills   = $$('.perf-fill');
  if (!section || !fills.length) return;

  let fired = false;

  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !fired) {
      fired = true;
      fills.forEach((fill, i) => {
        // Невелика стагер-затримка між барчиками
        setTimeout(() => {
          fill.style.width = `${fill.dataset.perf}%`;
        }, i * 120);
      });
    }
  }, { threshold: 0.3 }).observe(section);
}


/* ═══════════════════════════════════════════════════════════════════════
   16. SPOTLIGHT — м'яке світлове коло за курсором
   Замість кастомного курсора — ненав'язливе акцентне світло,
   що повільно слідує за мишею (lerp, коефіцієнт 0.07).
   Ефект використовують Vercel, Linear, Raycast та інші топ-сайти.
   На тач-пристроях не запускається.
   ═══════════════════════════════════════════════════════════════════════ */
function initSpotlight() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  const el = $('spotlight');
  if (!el) return;

  let sx = window.innerWidth  / 2;
  let sy = window.innerHeight / 2;
  let tx = sx, ty = sy;

  document.addEventListener('mousemove', e => { tx = e.clientX; ty = e.clientY; }, { passive: true });

  function lerp(a, b, t) { return a + (b - a) * t; }

  (function animate() {
    sx = lerp(sx, tx, 0.07);
    sy = lerp(sy, ty, 0.07);
    el.style.transform = `translate(calc(${sx}px - 50%), calc(${sy}px - 50%))`;
    requestAnimationFrame(animate);
  })();
}


/* ═══════════════════════════════════════════════════════════════════════
   18. 3D TILT CARDS — нахил карток у 3D при наведенні
   Кожна .feature-card реагує на позицію курсора і нахиляється
   у відповідний бік (CSS perspective + rotateX/Y).
   Відхилення нормалізоване від −0.5 до +0.5 відносно центру картки.
   Використовується на сайтах Stripe, GitHub Next, Apple.
   ═══════════════════════════════════════════════════════════════════════ */
function init3DTilt() {
  if (window.matchMedia('(pointer: coarse)').matches) return;

  $$('.feature-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width  - 0.5; // [-0.5 … +0.5]
      const y = (e.clientY - r.top)  / r.height - 0.5;
      card.style.transform = `
        perspective(700px)
        rotateY(${x * 10}deg)
        rotateX(${-y * 6}deg)
        scale3d(1.025, 1.025, 1.025)
      `;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   17. ACTIVE NAV — підсвічує поточну сторінку в меню
   Читає filename з location.pathname і ставить aria-current="page"
   на відповідне посилання (і в desktop, і в mobile menu).
   ═══════════════════════════════════════════════════════════════════════ */
function initActiveNav() {
  const page = location.pathname.split('/').pop() || 'index.html';
  $$('.nav-links a, #mobile-menu a').forEach(link => {
    const href = link.getAttribute('href').split('#')[0]; // ігноруємо якорі
    if (href === page || (page === '' && href === 'index.html')) {
      link.setAttribute('aria-current', 'page');
    }
  });
}


/* ═══════════════════════════════════════════════════════════════════════
   ЗАПУСК УСІХ МОДУЛІВ
   ═══════════════════════════════════════════════════════════════════════ */
(function boot() {
  initActiveNav();    // активне посилання в nav
  initPreloader();
  initScrollProgress();
  initCountdown();    // notification bar з таймером 72 год
  initVideoModal();   // lightbox з реальним GPU-відео
  initScrollReveal();
  initStatCounters();
  initHeroParallax();
  initMagneticButtons();
  initRipple();
  initFloatingCTA();
  initNavTransitions();
  initGlitchEffect();
  initParticles();
  initPerfBars();     // анімовані барчики продуктивності
  initSpotlight();    // м'яке світло за курсором
  init3DTilt();       // 3D-нахил feature-карток
})();
