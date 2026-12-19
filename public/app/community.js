/* SKYFORGE community: an on-site feedback board and a small visual upgrade.
   Reviews are intentionally local-first: no account or network request is needed. */
(function () {
  'use strict';

  const menu = document.getElementById('menu');
  if (!menu) return;

  const STORAGE_KEY = 'skyforge_reviews_v1';
  const MAX_REVIEWS = 100;
  const topics = {
    general: 'Общее впечатление',
    lessons: 'Обучение',
    physics: 'Физика',
    worlds: 'Локации',
    mobile: 'Телефон и управление',
    suggestion: 'Идея для SKYFORGE'
  };
  const ratingLabels = { 1: 'плохо', 2: 'так себе', 3: 'нормально', 4: 'хорошо', 5: 'отлично' };
  let reviews = loadReviews();
  let activeFilter = 'all';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function icon(name) {
    const paths = {
      message: '<path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/><path d="M8 9h8M8 13h5"/>',
      star: '<path d="m12 2.8 2.8 5.7 6.3.9-4.5 4.4 1 6.2-5.6-3-5.6 3 1-6.2L2.9 9.4l6.3-.9z"/>',
      quote: '<path d="M9 11H4a5 5 0 0 1 5-5v11H4M20 11h-5a5 5 0 0 1 5-5v11h-5"/>',
      send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>',
      shield: '<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      spark: '<path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4zM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7z"/>',
      trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>'
    };
    return `<svg class="sk-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.message}</svg>`;
  }

  function cleanReview(value) {
    if (!value || typeof value !== 'object') return null;
    const numericRating = Number(value.rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) return null;
    const rating = Math.round(numericRating);
    const text = String(value.text || '').trim().slice(0, 1000);
    if (!text) return null;
    const topic = Object.prototype.hasOwnProperty.call(topics, value.topic) ? value.topic : 'general';
    const timestamp = Number(value.createdAt);
    return {
      id: String(value.id || `${Date.now()}-${Math.random().toString(36).slice(2)}`),
      name: String(value.name || 'Анонимный пилот').trim().slice(0, 40) || 'Анонимный пилот',
      rating,
      topic,
      text,
      createdAt: Number.isFinite(timestamp) && timestamp > 0 ? timestamp : Date.now(),
      local: value.local !== false
    };
  }

  function loadReviews() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(parsed)) return [];
      return parsed.map(cleanReview).filter(Boolean).slice(0, MAX_REVIEWS);
    } catch (_) {
      return [];
    }
  }

  function persistReviews() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
      return true;
    } catch (_) {
      return false;
    }
  }

  function reviewWord(count) {
    const mod100 = count % 100;
    const mod10 = count % 10;
    if (mod100 >= 11 && mod100 <= 14) return 'отзывов';
    if (mod10 === 1) return 'отзыв';
    if (mod10 >= 2 && mod10 <= 4) return 'отзыва';
    return 'отзывов';
  }

  function formatDate(timestamp) {
    try {
      return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(timestamp));
    } catch (_) {
      return new Date(timestamp).toLocaleDateString('ru-RU');
    }
  }

  function stars(rating) {
    const value = Math.max(1, Math.min(5, Number(rating) || 1));
    return `<span class="sk-stars" aria-label="Оценка ${value} из 5"><span aria-hidden="true">${'★'.repeat(value)}${'☆'.repeat(5 - value)}</span></span>`;
  }

  function initials(name) {
    const parts = String(name || 'П').trim().split(/\s+/).filter(Boolean);
    return esc((parts[0] || 'П').charAt(0).toUpperCase() + (parts[1] ? parts[1].charAt(0).toUpperCase() : ''));
  }

  function reviewCard(review) {
    return `<article class="sk-review-card ${review.local ? 'is-local' : ''}" data-review-id="${esc(review.id)}">
      <div class="sk-review-card-top">
        <span class="sk-review-avatar" aria-hidden="true">${initials(review.name)}</span>
        <div class="sk-review-author"><strong>${esc(review.name)}</strong><span>${esc(topics[review.topic])}</span></div>
        ${stars(review.rating)}
      </div>
      <blockquote>${esc(review.text)}</blockquote>
      <div class="sk-review-card-footer"><time datetime="${esc(new Date(review.createdAt).toISOString())}">${esc(formatDate(review.createdAt))}</time>${review.local ? `<span class="sk-review-local">на этом устройстве</span><button type="button" class="sk-review-delete" data-review-delete="${esc(review.id)}" aria-label="Удалить отзыв" title="Удалить отзыв">${icon('trash')}</button>` : ''}</div>
    </article>`;
  }

  function filteredReviews() {
    if (activeFilter === 'positive') return reviews.filter((review) => review.rating >= 4);
    if (activeFilter === 'neutral') return reviews.filter((review) => review.rating === 3);
    if (activeFilter === 'negative') return reviews.filter((review) => review.rating <= 2);
    return reviews;
  }

  function renderReviews() {
    const list = document.getElementById('sk-review-list');
    const visible = filteredReviews();
    if (list) {
      list.innerHTML = visible.length ? visible.map(reviewCard).join('') : `<div class="sk-review-empty">${icon('message')}<h3>${reviews.length ? 'В этом фильтре пока пусто' : 'Здесь пока тихо'}</h3><p>${reviews.length ? 'Попробуй другой фильтр или оставь своё мнение.' : 'Стань первым пилотом, который поделится впечатлением о SKYFORGE.'}</p>${!reviews.length ? `<button type="button" class="sk-button sk-button-outline" data-review-focus>${icon('send')} Написать первый отзыв</button>` : ''}</div>`;
    }

    const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
    const count = document.getElementById('sk-review-count');
    if (count) count.textContent = String(reviews.length);
    const averageElement = document.getElementById('sk-review-average');
    if (averageElement) averageElement.textContent = reviews.length ? average.toFixed(1).replace('.', ',') : '—';
    const averageStars = document.getElementById('sk-review-average-stars');
    if (averageStars) averageStars.innerHTML = reviews.length ? stars(Math.round(average)) : '<span class="sk-stars is-empty" aria-label="Пока нет оценок">☆☆☆☆☆</span>';
    const navCount = document.getElementById('sk-review-nav-count');
    if (navCount) navCount.textContent = String(reviews.length);
    const countLabel = document.getElementById('sk-review-count-label');
    if (countLabel) countLabel.textContent = reviewWord(reviews.length);
    const filterLabel = document.getElementById('sk-review-filter-label');
    if (filterLabel) filterLabel.textContent = `Показано ${visible.length} из ${reviews.length}`;

    const homeQuote = document.getElementById('sk-home-review-quote');
    if (homeQuote) {
      homeQuote.textContent = reviews.length ? `«${reviews[0].text}»` : 'Твой опыт поможет сделать SKYFORGE ещё лучше.';
    }
    const homeMeta = document.getElementById('sk-home-review-meta');
    if (homeMeta) homeMeta.textContent = reviews.length ? `${reviews.length} ${reviewWord(reviews.length)} · средняя оценка ${average.toFixed(1).replace('.', ',')}` : 'Стань первым, кто оставит мнение';
  }

  function updateRatingInput() {
    const form = document.getElementById('sk-review-form');
    if (!form) return;
    const selected = Number((form.querySelector('input[name="sk-review-rating"]:checked') || {}).value) || 5;
    form.querySelectorAll('.sk-rating-option').forEach((label) => {
      label.classList.toggle('is-active', Number(label.querySelector('input').value) <= selected);
    });
    const output = document.getElementById('sk-review-rating-label');
    if (output) output.textContent = `${selected} · ${ratingLabels[selected]}`;
  }

  function showFormError(message) {
    const error = document.getElementById('sk-review-error');
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
  }

  function notify(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
    const status = document.getElementById('sk-review-status');
    if (status) {
      status.textContent = message;
      status.hidden = false;
      window.clearTimeout(notify.timer);
      notify.timer = window.setTimeout(() => { status.hidden = true; }, 4500);
    }
  }

  function focusReviewForm() {
    const form = document.getElementById('sk-review-form');
    if (!form) return;
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const name = document.getElementById('sk-review-name');
    if (name) window.setTimeout(() => name.focus({ preventScroll: true }), 250);
  }

  function installCommunityPage() {
    if (document.getElementById('sk-reviews-page')) return;

    const nav = document.getElementById('sk-nav');
    if (nav) nav.insertAdjacentHTML('beforeend', `<button class="sk-nav-link" data-page="reviews">Отзывы <span id="sk-review-nav-count">${reviews.length}</span></button>`);

    const heroActions = document.querySelector('[data-page-panel="home"] .sk-hero-actions');
    if (heroActions) heroActions.insertAdjacentHTML('beforeend', `<button class="sk-button sk-button-outline sk-hero-review" data-page="reviews">${icon('message')} Оставить отзыв</button>`);

    const homeSection = document.querySelector('[data-page-panel="home"] .sk-home-section');
    if (homeSection) homeSection.insertAdjacentHTML('afterend', `<section class="sk-community-teaser" aria-label="Отзывы пилотов">
      <div class="sk-community-teaser-copy"><span class="sk-kicker">${icon('spark')} COMMUNITY · ГОЛОС ПИЛОТОВ</span><h2>Твой полёт — часть истории</h2><p id="sk-home-review-quote">Твой опыт поможет сделать SKYFORGE ещё лучше.</p><span class="sk-community-teaser-meta" id="sk-home-review-meta">Стань первым, кто оставит мнение</span></div>
      <button class="sk-button sk-button-primary" data-page="reviews">${icon('message')} Обсудить с пилотами ${icon('arrow')}</button>
    </section>`);

    const main = document.querySelector('#menu .sk-main');
    if (main) main.insertAdjacentHTML('beforeend', `<section class="sk-page sk-reviews-page" data-page-panel="reviews" id="sk-reviews-page" hidden>
      <div class="sk-page-heading sk-reviews-heading"><div><span class="sk-kicker">COMMUNITY · ГОЛОС ПИЛОТОВ</span><h1>Небо начинается<br>с твоего мнения.</h1><p>Расскажи, что понравилось, что мешает и какую функцию хочешь увидеть следующей. Каждое мнение приближает следующий полёт.</p></div><button type="button" class="sk-button sk-button-primary" data-review-focus>${icon('send')} Написать отзыв</button></div>
      <div class="sk-community-hero"><div class="sk-community-hero-copy"><span class="sk-kicker">${icon('quote')} ЛИЧНЫЙ ОПЫТ ВАЖНЕЕ ЦИФР</span><h2>Создаём школу,<br>которой хочется летать.</h2><p>Отзывы и предложения остаются на этом устройстве — без регистрации и лишних шагов.</p></div><div class="sk-review-score"><strong id="sk-review-average">—</strong><span>средняя оценка</span><div id="sk-review-average-stars"></div><small><b id="sk-review-count">0</b> <span id="sk-review-count-label">отзывов</span></small></div></div>
      <div class="sk-reviews-layout">
        <form class="sk-review-form" id="sk-review-form" novalidate>
          <div class="sk-form-heading"><span class="sk-kicker">${icon('message')} ТВОЙ ОТЗЫВ</span><h2>Расскажи о полёте</h2><p>Честное мнение важнее идеальной формулировки.</p></div>
          <div class="sk-form-grid"><label>Как тебя представить? <span>необязательно</span><input id="sk-review-name" name="name" type="text" maxlength="40" autocomplete="nickname" placeholder="Например, Алексей"></label><label>Тема<select id="sk-review-topic" name="topic">${Object.entries(topics).map(([value, label]) => `<option value="${value}">${esc(label)}</option>`).join('')}</select></label></div>
          <fieldset class="sk-rating-field"><legend>Твоя оценка</legend><div class="sk-rating-options">${[1, 2, 3, 4, 5].map((value) => `<label class="sk-rating-option"><input type="radio" name="sk-review-rating" value="${value}" ${value === 5 ? 'checked' : ''}><span aria-hidden="true">★</span><small>${value}</small></label>`).join('')}</div><output id="sk-review-rating-label" for="sk-review-rating">5 · отлично</output></fieldset>
          <label class="sk-review-message-label">Твоё мнение<textarea id="sk-review-text" name="text" rows="5" minlength="10" maxlength="1000" required placeholder="Что понравилось в симуляторе? Что можно улучшить?"></textarea><span class="sk-review-character-count"><b id="sk-review-chars">0</b> / 1000</span></label>
          <div class="sk-form-note">${icon('shield')} Отзыв сохранится локально в этом браузере. Личные данные не отправляются на сервер.</div>
          <div class="sk-form-error" id="sk-review-error" role="alert" hidden></div>
          <div class="sk-review-status" id="sk-review-status" role="status" hidden></div>
          <button class="sk-button sk-button-primary sk-review-submit" type="submit">${icon('send')} Отправить отзыв</button>
        </form>
        <aside class="sk-review-side"><div class="sk-review-guide"><span class="sk-kicker">${icon('spark')} КАК ЭТО РАБОТАЕТ</span><h3>Один отзыв —<br>один шаг вперёд</h3><ol><li><b>01</b><span>Оцени свой опыт</span></li><li><b>02</b><span>Поделись деталями</span></li><li><b>03</b><span>Появись в ленте</span></li></ol></div><div class="sk-review-privacy">${icon('shield')}<div><strong>Твой опыт остаётся с тобой</strong><p>Это локальная доска отзывов: она работает даже без интернета и не требует аккаунта.</p></div></div></aside>
      </div>
      <div class="sk-section-heading sk-reviews-list-heading"><div><span class="sk-kicker">ЛЕНТА ПИЛОТОВ</span><h2>Что говорят другие</h2></div><div class="sk-review-list-tools"><span id="sk-review-filter-label">Показано 0 из 0</span><div class="sk-filter-group" aria-label="Фильтр отзывов"><button type="button" class="is-active" data-review-filter="all">Все</button><button type="button" data-review-filter="positive">Положительные</button><button type="button" data-review-filter="neutral">Нейтральные</button><button type="button" data-review-filter="negative">С негативом</button></div></div></div>
      <div class="sk-review-list" id="sk-review-list" aria-live="polite"></div>
    </section>`);

    const footer = document.querySelector('#menu .sk-footer > div');
    if (footer && !footer.querySelector('[data-page="reviews"]')) footer.insertAdjacentHTML('afterbegin', '<button type="button" data-page="reviews">Отзывы</button>');
    updateRatingInput();
    renderReviews();
  }

  menu.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form || form.id !== 'sk-review-form') return;
    event.preventDefault();
    const name = document.getElementById('sk-review-name').value.trim() || 'Анонимный пилот';
    const text = document.getElementById('sk-review-text').value.trim();
    const topic = document.getElementById('sk-review-topic').value;
    const selected = form.querySelector('input[name="sk-review-rating"]:checked');
    const rating = selected ? Number(selected.value) : 5;
    if (text.length < 10) {
      showFormError('Напиши хотя бы 10 символов — так мнение будет полезнее.');
      document.getElementById('sk-review-text').focus();
      return;
    }
    if (text.length > 1000) {
      showFormError('Мнение не должно превышать 1000 символов.');
      return;
    }
    showFormError('');
    const review = cleanReview({ id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, name, text, topic, rating, createdAt: Date.now(), local: true });
    reviews.unshift(review);
    reviews = reviews.slice(0, MAX_REVIEWS);
    const saved = persistReviews();
    activeFilter = 'all';
    menu.querySelectorAll('[data-review-filter]').forEach((button) => button.classList.toggle('is-active', button.dataset.reviewFilter === 'all'));
    form.reset();
    updateRatingInput();
    const characters = document.getElementById('sk-review-chars');
    if (characters) characters.textContent = '0';
    renderReviews();
    notify(saved ? '✓ Отзыв сохранён и добавлен в ленту' : '✓ Отзыв добавлен, но браузер не разрешил сохранение');
  });

  menu.addEventListener('input', (event) => {
    if (event.target.id === 'sk-review-text') {
      const characters = document.getElementById('sk-review-chars');
      if (characters) characters.textContent = String(event.target.value.length);
      showFormError('');
    }
    if (event.target.name === 'sk-review-rating') updateRatingInput();
  });

  menu.addEventListener('change', (event) => {
    if (event.target.name === 'sk-review-rating') updateRatingInput();
  });

  menu.addEventListener('click', (event) => {
    const focus = event.target.closest('[data-review-focus]');
    if (focus) { event.preventDefault(); focusReviewForm(); return; }
    const filter = event.target.closest('[data-review-filter]');
    if (filter) {
      activeFilter = filter.dataset.reviewFilter;
      menu.querySelectorAll('[data-review-filter]').forEach((button) => button.classList.toggle('is-active', button === filter));
      renderReviews();
      return;
    }
    const remove = event.target.closest('[data-review-delete]');
    if (remove) {
      const id = remove.dataset.reviewDelete;
      if (!window.confirm('Удалить этот отзыв с этого устройства?')) return;
      reviews = reviews.filter((review) => review.id !== id);
      persistReviews();
      renderReviews();
      notify('Отзыв удалён');
    }
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    reviews = loadReviews();
    renderReviews();
  });

  installCommunityPage();
  window.SKYFORGE_COMMUNITY = { refresh: renderReviews, storageKey: STORAGE_KEY };
})();
