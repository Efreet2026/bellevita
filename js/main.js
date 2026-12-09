/* BelleVita — интерактив и анимации */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];

  /* ---------- Запуск сценария первого экрана, когда шрифты готовы ---------- */
  const start = () => requestAnimationFrame(() => document.body.classList.add('is-ready'));
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise(r => setTimeout(r, 1500))]).then(start);

  /* ---------- Шапка ---------- */
  const hdr = $('.hdr');
  const onScrollHeader = () => hdr.classList.toggle('is-scrolled', window.scrollY > 40);
  onScrollHeader();

  /* ---------- Мобильное меню ---------- */
  const burger = $('.hdr__burger');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  $$('#nav a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); }
  });

  /* ---------- Золото ловит свет курсора, эмблема поворачивается ---------- */
  const hero = $('.hero');
  const goldWords = $$('.hero__word');
  const emblem = $('.hero__emblem');
  if (finePointer && !reduceMotion) {
    let frame = 0;
    hero.addEventListener('pointermove', e => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        goldWords.forEach(w => {
          const r = w.getBoundingClientRect();
          w.style.setProperty('--mx', `${e.clientX - r.left}px`);
          w.style.setProperty('--my', `${e.clientY - r.top}px`);
        });
        const r = emblem.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        emblem.style.setProperty('--ry', `${(dx * 16).toFixed(2)}deg`);
        emblem.style.setProperty('--rx', `${(-dy * 12).toFixed(2)}deg`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      goldWords.forEach(w => { w.style.removeProperty('--mx'); w.style.removeProperty('--my'); });
      emblem.style.setProperty('--rx', '0deg');
      emblem.style.setProperty('--ry', '0deg');
    });
  }

  /* ---------- Бесконечные ленты: дублируем содержимое ---------- */
  $$('.sash__track').forEach(track => {
    const group = $('.sash__group', track);
    track.appendChild(group.cloneNode(true));
  });

  /* ---------- Листья в первом экране: лёгкий параллакс ---------- */
  const leaves = $$('.hero__leaf');

  /* ---------- Манифест: слова загораются по мере прокрутки ---------- */
  const manifestText = $('.manifest__text');
  const words = [];
  $$('[data-split]', manifestText).forEach(part => {
    const tokens = part.textContent.trim().split(/\s+/);
    part.textContent = '';
    tokens.forEach((t, i) => {
      const w = document.createElement('span');
      w.className = 'w';
      w.textContent = t;
      part.appendChild(w);
      if (i < tokens.length - 1) part.appendChild(document.createTextNode(' '));
      words.push(w);
    });
  });
  const lightWords = () => {
    if (reduceMotion) { words.forEach(w => w.classList.add('on')); return; }
    const r = manifestText.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = (vh * 0.82 - r.top) / (r.height + vh * 0.2);
    const count = Math.round(Math.min(Math.max(progress, 0), 1) * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < count));
  };

  /* ---------- Единый обработчик прокрутки ---------- */
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      onScrollHeader();
      lightWords();
      if (!reduceMotion) {
        const y = window.scrollY;
        if (y < window.innerHeight * 1.2) {
          leaves.forEach((leaf, i) => { leaf.style.transform = `translate3d(0, ${y * (i ? -0.12 : 0.22)}px, 0)`; });
        }
      }
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  lightWords();

  /* ---------- Услуги: раскрывающийся прайс ---------- */
  $$('.svc').forEach(item => {
    const btn = $('.svc__head', item);
    const body = $('.svc__body', item);
    const set = open => {
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      body.inert = !open;
    };
    set(item.classList.contains('is-open'));
    btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  });

  /* ---------- Кнопки «Записаться на …» подставляют услугу в форму ---------- */
  const form = $('#form');
  const nameInput = $('#f-name');
  const phoneInput = $('#f-phone');
  const serviceSelect = $('#f-service');
  const agree = $('#f-agree');
  $$('[data-book]').forEach(b => b.addEventListener('click', () => {
    serviceSelect.value = b.dataset.book;
    $('#booking').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => nameInput.focus({ preventScroll: true }), reduceMotion ? 0 : 800);
  }));

  /* ---------- Маска телефона: +7 (XXX) XXX-XX-XX ---------- */
  const phoneDigits = v => {
    let d = v.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') d = '7' + d;
    return d.slice(0, 11);
  };
  const formatPhone = d => {
    if (!d) return '';
    let out = '+7';
    if (d.length > 1) out += ' (' + d.slice(1, 4);
    if (d.length >= 4) out += ')';
    if (d.length > 4) out += ' ' + d.slice(4, 7);
    if (d.length > 7) out += '-' + d.slice(7, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out;
  };
  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatPhone(phoneDigits(phoneInput.value));
  });

  /* ---------- Проверка и отправка формы ---------- */
  const setError = (input, msg) => {
    const field = input.closest('.field');
    field.classList.toggle('is-invalid', Boolean(msg));
    $('.field__err', field).textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  [nameInput, phoneInput].forEach(i => i.addEventListener('input', () => setError(i, '')));
  agree.addEventListener('change', () => setError(agree, ''));

  const done = $('.form-done');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const errors = [];
    if (!nameInput.value.trim()) errors.push([nameInput, 'Впиши имя — так мы поймём, к кому обращаться.']);
    if (phoneDigits(phoneInput.value).length !== 11) errors.push([phoneInput, 'Нужно 10 цифр после +7 — иначе не дозвонимся.']);
    if (!agree.checked) errors.push([agree, 'Отметь согласие — без него мы не можем принять заявку.']);
    [nameInput, phoneInput, agree].forEach(i => setError(i, ''));
    if (errors.length) {
      errors.forEach(([i, m]) => setError(i, m));
      errors[0][0].focus();
      return;
    }

    /* Здесь заявка уходит администратору.
       Сейчас сайт работает без сервера: данные никуда не отправляются.
       Подключить можно Telegram-бота, почту или CRM — например, через fetch('/api/booking', …). */
    const payload = {
      name: nameInput.value.trim(),
      phone: phoneInput.value,
      service: serviceSelect.options[serviceSelect.selectedIndex].text,
    };
    console.info('Заявка BelleVita:', payload);

    $('.form-done__phone', done).textContent = payload.phone;
    form.hidden = true;
    done.hidden = false;
    done.setAttribute('tabindex', '-1');
    done.focus({ preventScroll: true });
  });

  $('.form-done__again').addEventListener('click', () => {
    form.reset();
    done.hidden = true;
    form.hidden = false;
    nameInput.focus();
  });
})();
