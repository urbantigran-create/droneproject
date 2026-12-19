/* SKYFORGE 2.0 — restored application shell.
   The flight engine remains in engine.js; this file restores the missing menu,
   campaign browser and connections between the menu and the original engine. */
(function () {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const campaignScript = document.currentScript || Array.from(document.scripts).find((script) => script.src.includes('/campaign.js'));
  const isLocalDesktop = campaignScript && campaignScript.src && campaignScript.src.startsWith('file:');
  const downloadBaseUrl = isLocalDesktop
    ? 'https://urbantigran-create.github.io/droneproject/public/downloads/'
    : campaignScript && campaignScript.src
      ? new URL('../downloads/', campaignScript.src).href
      : './downloads/';
  const apkDownloadUrl = `${downloadBaseUrl}SKYFORGE-1.0.apk`;
  const windowsDownloadUrl = 'https://github.com/urbantigran-create/droneproject/releases/download/SKYFORGE-1.0-win/SKYFORGE-1.0-win.exe';

  const paths = {
    logo: '<path d="M8 8h8M8 16h8M8 8v8M16 8v8"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><rect x="9" y="9" width="6" height="6" rx="2"/>',
    play: '<path d="m9 6 9 6-9 6z"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    chevron: '<path d="m9 18 6-6-6-6"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
    atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-45 12 12)"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v5M8 21h8M9 18h6"/>',
    shield: '<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5-5L12 3.6 9.6 6 7.3 3.7a4 4 0 0 0 5 5L4 17a2.1 2.1 0 0 0 3 3l7.7-7.7a4 4 0 0 0 5-5L17.4 9.6 15 7.2l2.3-2.3"/>',
    camera: '<path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 10 3v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
    battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M11 10v4"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
    accessibility: '<circle cx="12" cy="4" r="2"/><path d="M5 8h14M12 8v5M12 13l-4 8M12 13l4 8"/>',
    reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M7 16h10"/>',
    mountain: '<path d="m3 20 6-12 4 7 3-5 5 10zM7 11l2 2 2-2"/>',
    city: '<path d="M3 21V8h6v13M9 21V3h7v18M16 21V11h5v10M6 12h1M12 7h2M12 11h2M12 15h2"/>',
    flame: '<path d="M12 22c4 0 7-3 7-7 0-5-4-7-5-12-3 3-3 6-2 8-2-1-3-3-3-5-3 3-4 6-4 9 0 4 3 7 7 7z"/><path d="M9 18c0-2 2-3 3-5 1 2 3 3 3 5a3 3 0 0 1-6 0z"/>',
    snow: '<path d="M12 2v20M4 7l16 10M4 17 20 7M9 4l3 3 3-3M9 20l3-3 3 3M4 11l4 1-1-4M20 13l-4-1 1 4M4 13l4-1-1 4M20 11l-4 1 1-4"/>',
    ruins: '<path d="M3 21h18M5 21V8h4v13M11 21V4h4v17M17 21V10h3v11M3 8l4-4 4 4M10 4l3-2 3 2"/>',
    factory: '<path d="M3 21V10l6 3V9l6 4V5h4v16zM7 17h2M13 17h2M18 8h2"/>',
    tree: '<path d="M12 22v-6M8 22h8M12 2 6 10h3l-4 6h14l-4-6h3z"/>',
    planet: '<circle cx="12" cy="12" r="5"/><path d="M3 16c-2-2 1-5 5-7s9-3 11-1 0 6-4 8-9 2-11 0z"/>',
    track: '<path d="M6 3h12l3 18H3zM12 4v3M12 11v3M12 18v3"/>',
    wave: '<path d="M2 15c3-4 5 4 8 0s5 4 8 0 4 0 4 0M2 9c3-4 5 4 8 0s5 4 8 0 4 0 4 0"/>',
    arena: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    coast: '<path d="M3 18c4-3 7 3 11 0s5 0 7 0M3 13c4-3 7 3 11 0s5 0 7 0M12 3v7M8 7l4-4 4 4"/>',
    lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/><circle cx="11" cy="18" r="1"/>',
    ghost: '<path d="M5 21V10a7 7 0 0 1 14 0v11l-3-2-2 2-2-2-2 2-2-2zM9 10h.01M15 10h.01"/>',
    package: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
    rescue: '<path d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11zM12 8v6M9 11h6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    sliders: '<path d="M4 6h16M4 12h16M4 18h16M8 4v4M16 10v4M10 16v4"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    download: '<path d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14"/>',
    windows: '<path d="M3 5.5 10.5 4v7H3zM11.5 3.8 21 2.5v8.5h-9.5zM3 12.5h7.5v7L3 18.5zM11.5 12.5H21v8.5l-9.5-1.3z"/>'
  };

  function icon(name, className = '') {
    return `<svg class="sk-icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.info}</svg>`;
  }

  const worlds = [
    { scene: 'islands', title: 'Парящие острова', category: 'nature', icon: 'mountain', accent: '#9ed8b2', tag: 'ПРИРОДА', level: 'Средний', text: 'Плавные скалы, открытые дистанции и мягкие термические потоки.' },
    { scene: 'neon', title: 'Неон-сити', category: 'urban', icon: 'city', accent: '#72d9ff', tag: 'ГОРОД', level: 'Сложный', text: 'Ночная навигация между зданиями и источниками помех.' },
    { scene: 'canyon', title: 'Каньоны', category: 'nature', icon: 'mountain', accent: '#e6b77e', tag: 'ПРИРОДА', level: 'Сложный', text: 'Узкие коридоры, отражения и требовательная ориентация.' },
    { scene: 'volcano', title: 'Вулкан', category: 'nature', icon: 'flame', accent: '#ff9b72', tag: 'ЭКСТРИМ', level: 'Эксперт', text: 'Термики, лава и резкие изменения тяги моторов.' },
    { scene: 'arctic', title: 'Арктика', category: 'nature', icon: 'snow', accent: '#b9e7ff', tag: 'ХОЛОД', level: 'Средний', text: 'Снег, низкая температура батареи и белая видимость.' },
    { scene: 'ruins', title: 'Руины', category: 'missions', icon: 'ruins', accent: '#d6c49c', tag: 'ПОСАДКА', level: 'Средний', text: 'Точная посадка среди разрушенных архитектурных форм.' },
    { scene: 'industrial', title: 'Индустриал', category: 'missions', icon: 'factory', accent: '#e5b66f', tag: 'ДОСТАВКА', level: 'Сложный', text: 'Доставь груз между промышленными площадками без лишних движений.' },
    { scene: 'bamboo', title: 'Бамбуковый лес', category: 'nature', icon: 'tree', accent: '#a9d58d', tag: 'ПРЕПЯТСТВИЯ', level: 'Средний', text: 'Тесный слалом между деревьями и естественными барьерами.' },
    { scene: 'orbit', title: 'Орбита', category: 'space', icon: 'planet', accent: '#b7a5ff', tag: 'КОСМОС', level: 'Эксперт', text: 'Беспрепятственный полёт в космическом пейзаже.' },
    { scene: 'track', title: 'Скоростная трасса', category: 'missions', icon: 'track', accent: '#ff8f8f', tag: 'ГОНКА', level: 'Сложный', text: 'Кольца, повороты и высокая скорость на замкнутом маршруте.' },
    { scene: 'ocean', title: 'Океан', category: 'nature', icon: 'wave', accent: '#6cc9e8', tag: 'ВОДА', level: 'Средний', text: 'Корабли, маяк и отражающаяся водная поверхность.' },
    { scene: 'arena', title: 'Неон-арена', category: 'space', icon: 'arena', accent: '#e58cff', tag: 'ПОЛИГОН', level: 'Сложный', text: 'Световые порталы и геометрия для отработки фигур.' },
    { scene: 'coast', title: 'Побережье', category: 'nature', icon: 'coast', accent: '#8ed6c5', tag: 'ВЕТЕР', level: 'Средний', text: 'Морской бриз, маяки и полёт вдоль линии берега.' },
    { scene: 'physicsLab', title: 'Физическая лаборатория', category: 'lab', icon: 'lab', accent: '#8fdcff', tag: 'ЛАБОРАТОРИЯ', level: 'Обучение', text: 'Измеряй силы, плотность воздуха и работу каждого мотора.' },
    { scene: 'ghost', title: 'Призрачный полёт', category: 'missions', icon: 'ghost', accent: '#c4b5fd', tag: 'GHOST', level: 'Сложный', text: 'Записывай маршрут и сравнивай его с собственным полётом.' },
    { scene: 'rings', title: 'Гонка через кольца', category: 'missions', icon: 'target', accent: '#5fe3a1', tag: 'МИССИЯ', level: 'Средний', text: 'Проходи светящиеся кольца и держи стабильную траекторию.' },
    { scene: 'delivery', title: 'Грузовая миссия', category: 'missions', icon: 'package', accent: '#f0c77e', tag: 'ДОСТАВКА', level: 'Сложный', text: 'Забери груз и довези его до отмеченных точек.' },
    { scene: 'rescue', title: 'Поиск и спасение', category: 'missions', icon: 'rescue', accent: '#ff9d9d', tag: 'СПАСЕНИЕ', level: 'Эксперт', text: 'Найди цель в арктической местности и вернись к базе.' },
    { scene: 'follow', title: 'Follow me', category: 'missions', icon: 'eye', accent: '#8fdcff', tag: 'КАМЕРА', level: 'Средний', text: 'Сопровождай цель и сохраняй дистанцию с помощью камеры.' }
  ];

  const tools = [
    { action: 'open-anatomy', icon: 'wrench', title: 'Анатомия дрона', text: 'Интерактивная схема рамы, моторов, батареи и электроники.', tag: 'УСТРОЙСТВО' },
    { action: 'open-pid', icon: 'sliders', title: 'ПИД-тюнер', text: 'Настрой пропорциональный, интегральный и дифференциальный контуры.', tag: 'НАСТРОЙКА' },
    { action: 'open-calc', icon: 'battery', title: 'Калькулятор полёта', text: 'Оценка времени, радиуса и расхода с учётом груза и резерва.', tag: 'РАСЧЁТ' },
    { action: 'open-failure', icon: 'flame', title: 'Симулятор отказов', text: 'Моторы, GPS, компас, барометр, ветер, туман и гроза.', tag: 'ОТКАЗЫ' },
    { action: 'open-recorder', icon: 'camera', title: 'Рекордер полёта', text: 'Запись WebM с выбором частоты кадров и качества.', tag: 'ВИДЕО' },
    { action: 'open-replay', icon: 'play', title: 'Реплей', text: 'Воспроизведение записанного маршрута в разных камерах.', tag: 'АНАЛИЗ' },
    { action: 'open-photo', icon: 'camera', title: 'Фото-режим', text: 'Свободная камера, фильтры и сохранение кадра в PNG.', tag: 'ФОТО' },
    { action: 'open-hud', icon: 'settings', title: 'Настройки HUD', text: 'Панели, прозрачность, перетаскивание и профиль пилота.', tag: 'ИНТЕРФЕЙС' },
    { action: 'open-mixer', icon: 'volume', title: 'Звук и голос', text: 'Микшер моторов, ветра и музыки, синтез голоса и язык.', tag: 'ЗВУК' },
    { action: 'open-shortcuts', icon: 'keyboard', title: 'Управление', text: 'Клавиатура, геймпад, жесты и горячие клавиши панелей.', tag: 'УПРАВЛЕНИЕ' }
  ];

  let lessonPage = 0;
  let lessonQuery = '';
  let lessonLevelFilter = 'all';
  let worldFilter = 'all';
  const lessonPageSize = 12;

  function savedMission() {
    try {
      const data = JSON.parse(localStorage.getItem('aether_save_v23') || '{}');
      return Math.max(0, Math.min(199, Number(data.mission) || 0));
    } catch (_) { return 0; }
  }

  function completedCount() {
    return Math.min(200, savedMission());
  }

  function quizStats() {
    try {
      const data = JSON.parse(localStorage.getItem('aether_quiz_v23') || '{}');
      return { correct: Number(data.allCorrect) || 0, total: Number(data.allTotal) || 0, streak: Number(data.bestStreak) || 0 };
    } catch (_) { return { correct: 0, total: 0, streak: 0 }; }
  }

  function brand() {
    return `<span class="sk-brand-mark">${icon('logo')}</span><span class="sk-brand-copy"><strong>SKYFORGE</strong><small>FLIGHT ACADEMY</small></span>`;
  }

  function pageHeader(kicker, title, text, extra = '') {
    return `<div class="sk-page-heading"><div><span class="sk-kicker">${esc(kicker)}</span><h1>${esc(title)}</h1><p>${esc(text)}</p></div>${extra}</div>`;
  }

  function renderMenu() {
    const menu = document.getElementById('menu');
    if (!menu) return;
    menu.classList.add('sk-menu');
    menu.innerHTML = `
      <div class="sk-menu-noise" aria-hidden="true"></div>
      <header class="sk-header">
        <button class="sk-brand" data-page="home" aria-label="SKYFORGE — главная">${brand()}</button>
        <nav class="sk-nav" id="sk-nav" aria-label="Основные разделы">
          <button class="sk-nav-link is-active" data-page="home">Главная</button>
          <button class="sk-nav-link" data-page="lessons">Обучение <span>200</span></button>
          <button class="sk-nav-link" data-page="worlds">Полёты</button>
          <button class="sk-nav-link" data-page="education">Физика</button>
          <button class="sk-nav-link" data-page="lab">Лаборатория</button>
        </nav>
        <div class="sk-header-actions">
          <button class="sk-progress-pill" data-page="lessons" title="Открыть прогресс"><span class="sk-progress-ring" id="sk-header-ring"><b id="sk-header-progress">0%</b></span><span>Прогресс</span></button>
          <button class="sk-icon-button sk-header-tool" data-action="open-hud" aria-label="Настройки интерфейса" title="Настройки HUD">${icon('settings')}</button>
          <button class="sk-icon-button sk-header-tool" data-action="open-a11y" aria-label="Настройки доступности" title="Доступность">${icon('accessibility')}</button>
          <button class="sk-icon-button sk-nav-toggle" data-action="nav-toggle" aria-label="Открыть меню" aria-expanded="false" aria-controls="sk-nav">${icon('menu')}</button>
        </div>
      </header>

      <main class="sk-main">
        <section class="sk-page is-active" data-page-panel="home">
          <div class="sk-hero">
            <div class="sk-hero-image" aria-hidden="true"></div>
            <div class="sk-hero-overlay" aria-hidden="true"></div>
            <div class="sk-hero-content">
              <div class="sk-eyebrow"><span></span> 3D ЛЁТНАЯ ШКОЛА · ВЕРСИЯ 2.0</div>
              <h1>Кузница<br><em>неба.</em></h1>
              <p>Освой управление БПЛА, разберись в физике полёта<br class="sk-desktop-break"> и почувствуй каждое движение дрона.</p>
              <div class="sk-hero-actions">
                <button class="sk-button sk-button-primary" data-action="start-course">${icon('play')} Начать обучение</button>
                <button class="sk-button sk-button-ghost" data-page="worlds">Выбрать полёт ${icon('arrow')}</button>
                <a class="sk-button sk-button-ghost sk-platform-download sk-windows-download" href="${windowsDownloadUrl}" download="SKYFORGE-1.0-win.exe" target="_blank" rel="noopener">${icon('windows')}<span class="sk-download-label"><b>Windows</b><small>EXE · компьютер</small></span></a>
                <a class="sk-button sk-button-ghost sk-platform-download sk-apk-download" href="${apkDownloadUrl}" download="SKYFORGE-1.0.apk" target="_blank" rel="noopener">${icon('download')}<span class="sk-download-label"><b>Android</b><small>APK · телефон</small></span></a>
              </div>
              <div class="sk-download-note">${icon('check')} Windows: portable EXE для Windows 10/11 · Android: установочный APK</div>
              <div class="sk-hero-meta"><span>${icon('check')} Без установки</span><span>${icon('check')} Прогресс на устройстве</span></div>
            </div>
            <div class="sk-hero-telemetry" aria-hidden="true"><span class="sk-live-dot"></span><div><small>СИМУЛЯЦИЯ</small><strong>3D ENGINE · ONLINE</strong></div><i>60 FPS</i></div>
          </div>

          <div class="sk-stats" aria-label="Возможности симулятора">
            <div><strong>200</strong><span>уроков</span></div><i></i><div><strong>19</strong><span>режимов полёта</span></div><i></i><div><strong>10</strong><span>моделей дронов</span></div><i></i><div><strong>30</strong><span>разделов теории</span></div>
          </div>

          <div class="sk-section sk-home-section">
            <div class="sk-section-heading"><div><span class="sk-kicker">ТВОЙ МАРШРУТ</span><h2>Начни с первого полёта</h2></div><button class="sk-text-button" data-page="lessons">Все уроки ${icon('arrow')}</button></div>
            <div class="sk-home-grid">
              <button class="sk-continue-card" data-action="start-course">
                <span class="sk-continue-icon">${icon('target')}</span>
                <span class="sk-continue-copy"><small id="sk-continue-label">УРОК 01 · НАЧАЛО</small><strong id="sk-continue-title">Взлёт и зависание</strong><span id="sk-continue-task">Поднимись на 3 метра и стабилизируй дрон</span></span>
                <span class="sk-round-arrow">${icon('arrow')}</span>
              </button>
              <button class="sk-feature-card sk-feature-teal" data-page="education"><span class="sk-feature-icon">${icon('atom')}</span><small>ФИЗИКА В ПОЛЁТЕ</small><strong>Пойми, почему<br>дрон летит</strong><span>Теория, quiz и живые измерители ${icon('arrow')}</span></button>
              <button class="sk-feature-card sk-feature-gold" data-page="worlds"><span class="sk-feature-icon">${icon('globe')}</span><small>СВОБОДА ПОЛЁТА</small><strong>Выбери свой<br>небосвод</strong><span>19 локаций и специальные миссии ${icon('arrow')}</span></button>
            </div>
          </div>
        </section>

        <section class="sk-page" data-page-panel="lessons" hidden>
          ${pageHeader('ОБУЧЕНИЕ · 200 ЭТАПОВ', 'От первого взлёта до мастера пилота', 'Короткие задания, понятные подсказки и постепенное усложнение.', `<div class="sk-heading-progress"><strong id="sk-course-progress">0 / 200</strong><span>уроков пройдено</span><div><i id="sk-course-bar"></i></div></div>`)}
          <div class="sk-toolbar">
            <label class="sk-search">${icon('search')}<input id="sk-lesson-search" type="search" placeholder="Найти урок или тему" aria-label="Поиск урока"></label>
            <div class="sk-filter-group" aria-label="Уровень урока">
              <button class="is-active" data-lesson-level="all">Все</button><button data-lesson-level="beginner">Базовые</button><button data-lesson-level="intermediate">Средние</button><button data-lesson-level="advanced">Продвинутые</button>
            </div>
          </div>
          <div class="sk-lesson-grid" id="sk-lesson-grid"></div>
          <div class="sk-pagination" id="sk-lesson-pagination"></div>
        </section>

        <section class="sk-page" data-page-panel="worlds" hidden>
          ${pageHeader('СВОБОДНЫЙ ПОЛЁТ', 'Твой следующий горизонт', 'Выбирай местность, миссию или лабораторию. Все режимы работают прямо в браузере.', `<button class="sk-button sk-button-outline" data-action="start-lab">${icon('lab')} Открыть лабораторию</button>`)}
          <div class="sk-filter-group sk-world-filters" aria-label="Категория полёта">
            <button class="is-active" data-world-filter="all">Все режимы</button><button data-world-filter="nature">Природа</button><button data-world-filter="urban">Город</button><button data-world-filter="missions">Миссии</button><button data-world-filter="space">Космос</button><button data-world-filter="lab">Лаборатория</button>
          </div>
          <div class="sk-world-grid" id="sk-world-grid"></div>
        </section>

        <section class="sk-page" data-page-panel="education" hidden>
          ${pageHeader('ФИЗИКА И ТЕОРИЯ', 'Знания, которые видны в полёте', 'Читай краткие материалы, проверяй себя и сразу применяй результат на тренажёре.')}
          <div class="sk-education-grid">
            <button class="sk-education-card sk-education-wide" data-action="open-theory"><span class="sk-education-number">01</span><span class="sk-education-icon">${icon('book')}</span><small>БИБЛИОТЕКА</small><h2>30 разделов теории</h2><p>Кинематика, динамика, аэродинамика, электричество и навигация.</p><span class="sk-card-link">Открыть библиотеку ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-class"><span class="sk-education-number">02</span><span class="sk-education-icon">${icon('atom')}</span><small>ШКОЛЬНАЯ ФИЗИКА</small><h2>Quiz по классам</h2><p>7–9, 10–11 класс и университетский уровень.</p><span class="sk-card-link">Выбрать уровень ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-uav"><span class="sk-education-number">03</span><span class="sk-education-icon">${icon('globe')}</span><small>БПЛА</small><h2>Теория и эксплуатация</h2><p>Конструкция, динамика, навигация, батареи и регламенты.</p><span class="sk-card-link">Начать quiz ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-level"><span class="sk-education-number">04</span><span class="sk-education-icon">${icon('track')}</span><small>БЕСКОНЕЧНАЯ ТРАССА</small><h2>Лети. Отвечай. Повторяй.</h2><p>Проходи кольца и получай вопрос по физике или БПЛА.</p><span class="sk-card-link">Выбрать сложность ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-achievements"><span class="sk-education-number">05</span><span class="sk-education-icon">${icon('trophy')}</span><small>ПРОГРЕСС</small><h2>Достижения пилота</h2><p>33 значка за уроки, полёты, точность и рекордные показатели.</p><span class="sk-card-link">Открыть достижения ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-regulations"><span class="sk-education-number">06</span><span class="sk-education-icon">${icon('shield')}</span><small>БЕЗОПАСНОСТЬ</small><h2>Регламенты по странам</h2><p>Высота, регистрация, ночные полёты и возврат домой.</p><span class="sk-card-link">Смотреть правила ${icon('arrow')}</span></button>
            <button class="sk-education-card" data-action="open-crash"><span class="sk-education-number">07</span><span class="sk-education-icon">${icon('info')}</span><small>РАЗБОР АВАРИЙ</small><h2>Учитесь на чужих ошибках</h2><p>Восемь историй о помехах, VRS, разряде и потере GPS.</p><span class="sk-card-link">Открыть разбор ${icon('arrow')}</span></button>
          </div>
          <div class="sk-quiz-summary" id="sk-quiz-summary"></div>
        </section>

        <section class="sk-page" data-page-panel="lab" hidden>
          ${pageHeader('ЛАБОРАТОРИЯ', 'Настрой свой дрон', 'Выбирай конфигурацию и исследуй каждый узел — от рамы до полётного контроллера.')}
          <div class="sk-section-heading"><div><span class="sk-kicker">ВОЗДУШНЫЙ ФЛОТ</span><h2>10 конфигураций</h2></div><span class="sk-muted" id="sk-selected-model-label"></span></div>
          <div class="sk-model-grid" id="sk-model-grid"></div>
          <div class="sk-section-heading sk-tools-heading"><div><span class="sk-kicker">ИНСТРУМЕНТЫ</span><h2>Всё для полёта</h2></div></div>
          <div class="sk-tool-grid">${tools.map((tool) => `<button class="sk-tool-card" data-action="${tool.action}"><span class="sk-tool-icon">${icon(tool.icon)}</span><span><small>${esc(tool.tag)}</small><strong>${esc(tool.title)}</strong><p>${esc(tool.text)}</p></span>${icon('chevron', 'sk-tool-arrow')}</button>`).join('')}</div>
        </section>
      </main>

      <footer class="sk-footer"><button class="sk-brand sk-footer-brand" data-page="home">${brand()}</button><p>Учись летать. Пойми физику.</p><div><button data-action="open-shortcuts">Управление</button><button data-action="open-a11y">Доступность</button><button data-action="reset-progress">Сброс прогресса</button></div><small>SKYFORGE 2.0 · РАБОТАЕТ ОФЛАЙН</small></footer>
    `;

    const grid = $('#sk-world-grid');
    if (grid) grid.innerHTML = '';
    renderWorlds();
    renderLessons();
    renderModels();
    refreshMenu();
  }

  function showPage(name) {
    const valid = ['home', 'lessons', 'worlds', 'education', 'lab', 'reviews'];
    if (!valid.includes(name)) name = 'home';
    $$('.sk-page').forEach((page) => {
      const active = page.dataset.pagePanel === name;
      page.classList.toggle('is-active', active);
      page.hidden = !active;
    });
    $$('.sk-nav-link').forEach((button) => button.classList.toggle('is-active', button.dataset.page === name));
    const nav = $('#sk-nav');
    if (nav) nav.classList.remove('is-open');
    const toggle = $('.sk-nav-toggle');
    if (toggle) toggle.setAttribute('aria-expanded', 'false');
    const menu = $('#menu');
    if (menu) menu.scrollTo({ top: 0, behavior: 'smooth' });
    refreshMenu();
  }

  function refreshMenu() {
    const completed = completedCount();
    const percent = Math.round((completed / 200) * 100);
    const progress = $('#sk-header-progress');
    if (progress) progress.textContent = `${percent}%`;
    const ring = $('#sk-header-ring');
    if (ring) ring.style.setProperty('--sk-progress', `${percent * 3.6}deg`);
    const courseProgress = $('#sk-course-progress');
    if (courseProgress) courseProgress.textContent = `${completed} / 200`;
    const courseBar = $('#sk-course-bar');
    if (courseBar) courseBar.style.width = `${percent}%`;
    const index = Math.min(savedMission(), LESSONS.length - 1);
    const lesson = LESSONS[index];
    if (lesson) {
      const label = $('#sk-continue-label');
      const title = $('#sk-continue-title');
      const task = $('#sk-continue-task');
      if (label) label.textContent = `УРОК ${String(index + 1).padStart(2, '0')} · ${completed ? 'ПРОДОЛЖИТЬ' : 'НАЧАЛО'}`;
      if (title) title.textContent = lesson.title.replace(/^\d+\.\s*/, '');
      if (task) task.textContent = lesson.task;
    }
    const modelLabel = $('#sk-selected-model-label');
    if (modelLabel && DRONE_MODELS[currentDroneModel]) modelLabel.textContent = DRONE_MODELS[currentDroneModel].name;
    const quiz = quizStats();
    const summary = $('#sk-quiz-summary');
    if (summary) {
      const accuracy = quiz.total ? Math.round((quiz.correct / quiz.total) * 100) : 0;
      summary.innerHTML = `<div><small>ПРАВИЛЬНЫХ ОТВЕТОВ</small><strong>${quiz.correct}</strong></div><div><small>ВСЕГО ОТВЕТОВ</small><strong>${quiz.total}</strong></div><div><small>ТОЧНОСТЬ</small><strong>${accuracy}%</strong></div><div><small>ЛУЧШАЯ СЕРИЯ</small><strong>${quiz.streak}</strong></div>`;
    }
    renderModels();
  }

  function lessonLevel(index) {
    if (index < 50) return 'beginner';
    if (index < 140) return 'intermediate';
    return 'advanced';
  }

  function filteredLessons() {
    const query = lessonQuery.trim().toLocaleLowerCase('ru');
    return LESSONS.map((lesson, index) => ({ lesson, index })).filter(({ lesson, index }) => {
      const matchesQuery = !query || `${lesson.title} ${lesson.task}`.toLocaleLowerCase('ru').includes(query);
      const matchesLevel = lessonLevelFilter === 'all' || lessonLevel(index) === lessonLevelFilter;
      return matchesQuery && matchesLevel;
    });
  }

  function renderLessons() {
    const grid = $('#sk-lesson-grid');
    if (!grid) return;
    const items = filteredLessons();
    const pages = Math.max(1, Math.ceil(items.length / lessonPageSize));
    lessonPage = Math.min(lessonPage, pages - 1);
    const visible = items.slice(lessonPage * lessonPageSize, (lessonPage + 1) * lessonPageSize);
    grid.innerHTML = visible.length ? visible.map(({ lesson, index }) => {
      const done = index < completedCount();
      const current = index === savedMission();
      return `<button class="sk-lesson-card ${done ? 'is-done' : ''} ${current ? 'is-current' : ''}" data-lesson="${index}">
        <span class="sk-lesson-number">${done ? icon('check') : String(index + 1).padStart(2, '0')}</span>
        <span class="sk-lesson-copy"><small>${esc(lessonLevel(index).toUpperCase())} · ${lesson.duration ? `${lesson.duration} С` : 'ЗАДАНИЕ'}</small><strong>${esc(lesson.title.replace(/^\d+\.\s*/, ''))}</strong><span>${esc(lesson.task)}</span></span>
        <span class="sk-lesson-state">${done ? 'Пройден' : current ? 'Продолжить' : icon('play')}</span>
      </button>`;
    }).join('') : `<div class="sk-empty">${icon('search')}<h3>Ничего не найдено</h3><p>Попробуй другой запрос или уровень.</p></div>`;
    const pagination = $('#sk-lesson-pagination');
    if (pagination) {
      pagination.innerHTML = `<button data-lesson-page="prev" ${lessonPage === 0 ? 'disabled' : ''}>${icon('chevron')} Назад</button><span>Страница ${lessonPage + 1} из ${pages} · найдено ${items.length}</span><button data-lesson-page="next" ${lessonPage >= pages - 1 ? 'disabled' : ''}>Далее ${icon('chevron')}</button>`;
    }
  }

  function renderWorlds() {
    const grid = $('#sk-world-grid');
    if (!grid) return;
    const visible = worlds.filter((world) => worldFilter === 'all' || world.category === worldFilter);
    grid.innerHTML = visible.map((world) => `<article class="sk-world-card" style="--world-accent:${world.accent}">
      <div class="sk-world-visual"><span class="sk-world-gridlines"></span>${icon(world.icon)}<small>${esc(world.tag)}</small><i>${esc(world.level)}</i></div>
      <div class="sk-world-copy"><h3>${esc(world.title)}</h3><p>${esc(world.text)}</p><button data-scene="${world.scene}">${world.scene === 'physicsLab' ? 'Открыть лабораторию' : 'Лететь'} ${icon('arrow')}</button></div>
    </article>`).join('');
  }

  function renderModels() {
    const grid = $('#sk-model-grid');
    if (!grid || typeof DRONE_MODELS === 'undefined') return;
    grid.innerHTML = Object.keys(DRONE_MODELS).map((key) => {
      const model = DRONE_MODELS[key];
      const selected = key === currentDroneModel;
      const info = MODEL_ICONS[key] || { icon: '🛸', short: model.name };
      return `<button class="sk-model-card ${selected ? 'is-selected' : ''}" data-model="${key}" aria-pressed="${selected}" aria-label="${esc(model.name)} — ${esc(model.desc)}">
        <span class="sk-model-icon">${esc(info.icon)}</span><span class="sk-model-copy"><small>${esc(info.short)}</small><strong>${esc(model.name.replace(/^[^\s]+\s/, ''))}</strong><span>${esc(model.desc)} · ${model.propDiameter}″ винты</span><span>${model.mass.toFixed(2)} кг · ${model.kv} KV · ${model.batteryCells}S · ${model.batteryCapacity} мА·ч</span></span><span class="sk-model-check">${selected ? icon('check') : icon('chevron')}</span>
      </button>`;
    }).join('');
  }

  // Kept as a safe global because the original engine calls this function when
  // cycling models with the M key. The visible selector is rendered separately.
  window.buildModelSelector = function buildModelSelector() { /* restored selector lives in #sk-model-grid */ };

  function selectModel(key) {
    if (!DRONE_MODELS[key]) return;
    currentDroneModel = key;
    usedModels[key] = true;
    if (gameRunning && physics && scene) {
      const oldPos = physics.pos.clone();
      const oldVel = physics.vel.clone();
      const oldQuat = physics.quat.clone();
      params = new DroneParams(key);
      physics = new DronePhysics(params);
      physics.pos.copy(oldPos);
      physics.vel.copy(oldVel);
      physics.quat.copy(oldQuat);
      controller = new CascadeController(params);
      autopilotCtrl = new AutopilotController(params);
      if (droneGroup) {
        disposeObject3D(droneGroup);
        scene.remove(droneGroup);
        droneGroup = createDrone(false);
      }
      loadCustomPid();
      applyPidToController();
    }
    saveAllProgress();
    checkAchievements();
    renderModels();
    showToast(`🛸 ${DRONE_MODELS[key].name} · выбран`);
  }

  function launchScene(name, options = {}) {
    if (typeof window.sfStartScene === 'function') window.sfStartScene(name, options);
    else if (typeof window.startScene === 'function') window.startScene(name, options);
  }

  function startLessonAt(index) {
    if (index < 0 || index >= LESSONS.length) return;
    launchScene('tutorial', { lesson: index });
  }

  function ensureFlight(callback, scene = 'physicsLab') {
    if (gameRunning && physics) {
      callback();
      return;
    }
    launchScene(scene);
    window.setTimeout(callback, 450);
  }

  let dialogReturnFocus = null;
  function openDialog(title, html) {
    let dialog = $('#sk-dialog');
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = 'sk-dialog';
      dialog.className = 'sk-dialog';
      dialog.innerHTML = `<div class="sk-dialog-backdrop" data-action="close-dialog"></div><section class="sk-dialog-card" role="dialog" aria-modal="true"><button class="sk-dialog-close" data-action="close-dialog" aria-label="Закрыть">${icon('close')}</button><div class="sk-dialog-content"></div></section>`;
      document.body.appendChild(dialog);
    }
    dialogReturnFocus = document.activeElement;
    $('.sk-dialog-content', dialog).innerHTML = `<span class="sk-kicker">SKYFORGE</span><h2>${esc(title)}</h2>${html}`;
    dialog.hidden = false;
    requestAnimationFrame(() => dialog.classList.add('is-open'));
    const close = $('.sk-dialog-close', dialog);
    if (close) close.focus();
  }

  function closeDialog() {
    const dialog = $('#sk-dialog');
    if (!dialog || dialog.hidden) return;
    dialog.classList.remove('is-open');
    dialog.hidden = true;
    if (dialogReturnFocus && dialogReturnFocus.focus) dialogReturnFocus.focus();
  }

  function showShortcuts() {
    openDialog('Управление и горячие клавиши', `
      <div class="sk-shortcut-columns"><div><h3>Компьютер</h3><dl class="sk-shortcut-list">
        <div><dt><kbd>W</kbd><kbd>S</kbd> / стрелки</dt><dd>Тангаж</dd></div><div><dt><kbd>A</kbd><kbd>D</kbd></dt><dd>Поворот</dd></div><div><dt><kbd>Q</kbd><kbd>E</kbd></dt><dd>Крен</dd></div><div><dt><kbd>Space</kbd> / <kbd>Shift</kbd></dt><dd>Вверх / вниз</dd></div><div><dt><kbd>H</kbd></dt><dd>Удержание высоты</dd></div><div><dt><kbd>P</kbd> / <kbd>0</kbd></dt><dd>Автопилот / RTH</dd></div><div><dt><kbd>V</kbd></dt><dd>Следующая камера</dd></div><div><dt><kbd>F1</kbd>–<kbd>F12</kbd></dt><dd>Панели приборов</dd></div><div><dt><kbd>R</kbd></dt><dd>Сброс полёта</dd></div><div><dt><kbd>&#96;</kbd></dt><dd>Настройки HUD</dd></div>
      </dl></div><div><h3>Телефон и геймпад</h3><div class="sk-touch-guide"><span class="sk-touch-joystick">↔</span><p><b>Левый джойстик</b><br>Тангаж и поворот</p><span class="sk-touch-joystick">↕</span><p><b>Правый джойстик</b><br>Газ и крен</p></div><p class="sk-dialog-note">Кнопки H, ▲, ▼, камера, режим и сброс находятся справа. На геймпаде используй стики, A — hover, B — камера, Y — RTH, Start — меню панелей.</p></div></div>
      <button class="sk-button sk-button-primary" data-action="close-dialog">Понятно</button>`);
  }

  function handleAction(action) {
    switch (action) {
      case 'start-course': startLessonAt(savedMission()); break;
      case 'start-lab': launchScene('physicsLab'); break;
      case 'nav-toggle': {
        const nav = $('#sk-nav');
        const toggle = $('.sk-nav-toggle');
        const open = nav && !nav.classList.contains('is-open');
        if (nav) nav.classList.toggle('is-open', open);
        if (toggle) toggle.setAttribute('aria-expanded', String(open));
        break;
      }
      case 'open-theory': openTheoryBrowser(); break;
      case 'open-class': openClassSelector(); break;
      case 'open-uav': openUavSelector(); break;
      case 'open-level': openLevelSelector(); break;
      case 'open-achievements': openAchievements(); break;
      case 'open-regulations': openRegulations(); break;
      case 'open-crash': openCrashCase(); break;
      case 'open-anatomy': openAnatomy(); break;
      case 'open-pid': ensureFlight(() => openPidTuner()); break;
      case 'open-calc': openFlightCalc(); break;
      case 'open-failure': ensureFlight(() => openFailureSim()); break;
      case 'open-recorder': ensureFlight(() => toggleRecPanel(), currentScene || 'islands'); break;
      case 'open-replay': ensureFlight(() => toggleReplayMode(), currentScene || 'islands'); break;
      case 'open-photo': ensureFlight(() => togglePhotoMode(), currentScene || 'islands'); break;
      case 'open-hud': toggleHudSettings(); break;
      case 'open-mixer': toggleMixerPanel(); break;
      case 'open-a11y': toggleA11yPanel(); break;
      case 'open-shortcuts': showShortcuts(); break;
      case 'close-dialog': closeDialog(); break;
      case 'reset-progress':
        openDialog('Сбросить прогресс?', '<p class="sk-dialog-note">Будут удалены пройденные уроки, статистика quiz, достижения и использованные модели. Настройки интерфейса останутся.</p><div class="sk-dialog-actions"><button class="sk-button sk-button-ghost" data-action="close-dialog">Отмена</button><button class="sk-button sk-button-danger" data-action="confirm-reset">Да, сбросить</button></div>');
        break;
      case 'confirm-reset':
        ['aether_save_v23', 'aether_quiz_v23', 'aether_ach_v23', 'aether_models_v23', 'aether_extra_v23'].forEach((key) => localStorage.removeItem(key));
        location.reload();
        break;
    }
  }

  const menu = document.getElementById('menu');
  if (menu) {
    renderMenu();
    menu.addEventListener('click', (event) => {
      const page = event.target.closest('[data-page]');
      if (page) { showPage(page.dataset.page); return; }
      const action = event.target.closest('[data-action]');
      if (action) { handleAction(action.dataset.action); return; }
      const scene = event.target.closest('[data-scene]');
      if (scene) { launchScene(scene.dataset.scene); return; }
      const lesson = event.target.closest('[data-lesson]');
      if (lesson) { startLessonAt(Number(lesson.dataset.lesson)); return; }
      const model = event.target.closest('[data-model]');
      if (model) { selectModel(model.dataset.model); return; }
      const level = event.target.closest('[data-lesson-level]');
      if (level) {
        lessonLevelFilter = level.dataset.lessonLevel;
        lessonPage = 0;
        $$('[data-lesson-level]').forEach((button) => button.classList.toggle('is-active', button === level));
        renderLessons();
        return;
      }
      const world = event.target.closest('[data-world-filter]');
      if (world) {
        worldFilter = world.dataset.worldFilter;
        $$('[data-world-filter]').forEach((button) => button.classList.toggle('is-active', button === world));
        renderWorlds();
        return;
      }
      const pageButton = event.target.closest('[data-lesson-page]');
      if (pageButton) {
        lessonPage += pageButton.dataset.lessonPage === 'next' ? 1 : -1;
        renderLessons();
      }
    });
    menu.addEventListener('input', (event) => {
      if (event.target.id === 'sk-lesson-search') {
        lessonQuery = event.target.value;
        lessonPage = 0;
        renderLessons();
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeDialog();
  });

  window.SKYFORGE_MENU = {
    refresh: refreshMenu,
    showPage,
    startScene: launchScene,
    startLessonAt,
    selectModel,
    worlds
  };
})();
