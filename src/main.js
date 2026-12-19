import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles.css';
import { FlightScene } from './scene.js';

const iconPaths = {
  drone: '<path d="M8 8h8M8 16h8M8 8v8M16 8v8"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/><rect x="9" y="9" width="6" height="6" rx="2"/>',
  gauge: '<path d="M4 15a8 8 0 1 1 16 0"/><path d="m12 13 4-4"/><path d="M5 19h14"/><path d="M12 5v2M5.6 8.6l1.4 1.4M18.4 8.6 17 10"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
  atom: '<circle cx="12" cy="12" r="1.5"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(45 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.5" transform="rotate(-45 12 12)"/>',
  chart: '<path d="M4 19V5M4 19h16"/><path d="m7 15 4-4 3 2 5-6"/><path d="M16 7h3v3"/>',
  play: '<path d="m9 6 9 6-9 6z"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowUpRight: '<path d="M7 17 17 7M7 7h10v10"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>',
  wind: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h6a2.5 2.5 0 1 1-2.5 2.5"/>',
  camera: '<path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  rotate: '<path d="M20 7v5h-5"/><path d="M19 12a7 7 0 1 1-2-5"/>',
  maximize: '<path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  resume: '<path d="m8 5 11 7-11 7z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  shield: '<path d="M12 3 4 6v5c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
  sparkles: '<path d="m12 3 1.4 4.6L18 9l-4.6 1.4L12 15l-1.4-4.6L6 9l4.6-1.4zM19 15l.7 2.3L22 18l-2.3.7L19 21l-.7-2.3L16 18l2.3-.7zM5 3l.7 2.3L8 6l-2.3.7L5 9l-.7-2.3L2 6l2.3-.7z"/>',
  mouse: '<rect x="7" y="2" width="10" height="20" rx="5"/><path d="M12 6v4M7 11h10"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  battery: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M7 10v4M11 10v4"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  zap: '<path d="m13 2-9 12h7l-1 8 9-12h-7z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  keyboard: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M7 16h10"/>',
};

function icon(name, className = '') {
  return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.info}</svg>`;
}

const lessons = [
  { title: 'Взлёт и зависание', short: 'Первый контакт с небом', duration: 5, tag: 'Тяга и вес', altitude: 2, wind: { x: 0.12, z: -0.06 }, task: 'Зависни 3 секунды', hint: 'Зависни на высоте 2 м и удерживай положение 3 секунды' },
  { title: 'Управление в пространстве', short: 'Научись двигаться уверенно', duration: 7, tag: 'Инерция', altitude: 0, wind: { x: 0.25, z: 0 }, task: 'Пролететь 10 метров', hint: 'Используй W A S D, чтобы пролететь 10 метров' },
  { title: 'Ветер и траектория', short: 'Поймай воздух', duration: 6, tag: 'Сопротивление', altitude: 2, wind: { x: 2.4, z: -0.8 }, task: 'Пролететь 15 м в ветре', hint: 'Ветер толкает дрон. Компенсируй его движением' },
  { title: 'Высота и энергия', short: 'Почему взлететь труднее', duration: 8, tag: 'Работа и энергия', altitude: 0, wind: { x: 0.4, z: 0.2 }, task: 'Набрать высоту 5 м', hint: 'Добавь тягу клавишей R и набери 5 метров' },
  { title: 'Мягкая посадка', short: 'Заверши полёт правильно', duration: 5, tag: 'Торможение', altitude: 4, wind: { x: 0.3, z: 0 }, task: 'Посади дрон на площадку', hint: 'Плавно нажимай F, чтобы мягко опуститься' },
  { title: 'Твой первый маршрут', short: 'Соедини всё вместе', duration: 10, tag: 'Весь полёт', altitude: 2, wind: { x: 1.2, z: -0.5 }, task: '25 м полёта и высота 5 м', hint: 'Соедини навыки: пролететь 25 м и набрать 5 м' },
];

const STORAGE_KEY = 'aerolab-progress-v1';
const defaultProgress = { completed: [], totalFlightTime: 0, bestAltitude: 0, mass: 1.2 };
let progress = { ...defaultProgress };
try {
  const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
  if (stored && typeof stored === 'object') progress = { ...defaultProgress, ...stored, completed: Array.isArray(stored.completed) ? stored.completed : [] };
} catch { /* Local storage can be unavailable in private contexts. */ }

let currentLesson = 0;
let missionJustCompleted = false;
let modalType = null;
let scene;
let toastTimer;
let lastFlightTime = 0;
let lastSavedAt = 0;
const altitudeHistory = Array(24).fill(2);
const pressedKeys = new Set();
const touchInput = { forward: 0, side: 0, vertical: 0 };

const app = document.querySelector('#app');
const modalRoot = document.querySelector('#modal-root');
const toast = document.querySelector('#toast');

function brandMark() {
  return `<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="9" cy="9" r="5" stroke="currentColor" stroke-width="2"/><circle cx="31" cy="9" r="5" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="31" r="5" stroke="currentColor" stroke-width="2"/><circle cx="31" cy="31" r="5" stroke="currentColor" stroke-width="2"/><path d="M13 13l7 7M27 13l-7 7M13 27l7-7M27 27l-7-7" stroke="currentColor" stroke-width="2"/><rect x="15" y="15" width="10" height="10" rx="3" fill="currentColor"/></svg>`;
}

function lessonListTemplate() {
  return lessons.map((lesson, index) => {
    const completed = progress.completed.includes(index);
    const active = index === currentLesson;
    return `<button class="lesson-item ${active ? 'is-active' : ''} ${completed ? 'is-complete' : ''}" data-lesson="${index}" aria-label="Урок ${index + 1}: ${lesson.title}">
      <span class="lesson-number">${completed ? icon('check') : String(index + 1).padStart(2, '0')}</span>
      <span class="lesson-copy"><strong>${lesson.title}</strong><small>${lesson.duration} мин <i>·</i> ${lesson.tag}</small></span>
      <span class="lesson-state">${completed ? icon('check') : active ? icon('play') : icon('chevronRight')}</span>
    </button>`;
  }).join('');
}

app.innerHTML = `
  <div class="app-shell">
    <header class="topbar">
      <button class="brand" data-open="simulator" aria-label="Аэролаб — на главную">
        <span class="brand-symbol">${brandMark()}</span>
        <span class="brand-word">аэро<span>лаб</span></span>
        <span class="brand-caption">ЛЁТНАЯ ШКОЛА</span>
      </button>
      <nav class="main-nav" aria-label="Основная навигация">
        <button class="nav-link is-active" data-open="simulator">${icon('gauge')}<span>Тренажёр</span></button>
        <button class="nav-link" data-open="lessons">${icon('book')}<span>Уроки</span><span class="nav-count">6</span></button>
        <button class="nav-link" data-open="physics">${icon('atom')}<span>Физика</span></button>
      </nav>
      <div class="topbar-right">
        <span class="free-pill">${icon('sparkles')} Бесплатно <span>навсегда</span></span>
        <button class="progress-link" data-open="progress">
          <span class="progress-ring" id="header-progress-ring"><span id="header-progress">0%</span></span>
          <span class="progress-link-copy">Мой прогресс</span>
          ${icon('chevronRight')}
        </button>
      </div>
    </header>

    <main class="workspace">
      <aside class="panel course-panel">
        <div class="panel-kicker"><span></span> ТВОЙ КУРС</div>
        <div class="course-title-row">
          <h1>От нуля<br>до первого полёта</h1>
          <span class="course-count"><b id="course-current-number">01</b><small>/ 06</small></span>
        </div>
        <p class="course-description">Короткие уроки. Живой симулятор.<br>Ничего не нужно устанавливать.</p>
        <div class="course-progress-meta"><span>Пройдено</span><strong id="course-progress-label">0 из 6</strong></div>
        <div class="progress-track"><span id="course-progress-bar"></span></div>
        <div class="lesson-list" id="lesson-list">${lessonListTemplate()}</div>
        <div class="side-physics-card">
          <div class="side-card-icon">${icon('atom')}</div>
          <span class="mini-label">ФИЗИКА РЯДОМ</span>
          <h3>Почему дрон<br>не падает?</h3>
          <p>Разберём тягу и силу тяжести прямо во время полёта.</p>
          <button data-open="physics">Открыть урок ${icon('arrowUpRight')}</button>
        </div>
        <div class="privacy-note">${icon('shield')}<span>Без регистрации.<br>Прогресс сохраняется на устройстве.</span></div>
      </aside>

      <section class="simulator-panel" id="simulator-panel" aria-label="3D-тренажёр">
        <div class="scene-container" id="scene-container"></div>
        <div class="scene-shade"></div>
        <div class="scene-loading" id="scene-loading"><span class="loader"></span> Собираем аэродром</div>
        <div class="sim-topline">
          <div class="mission-chip"><span class="mission-pulse"></span><div><span>СЕЙЧАС</span><strong id="mission-title">01 · Взлёт и зависание</strong></div></div>
          <div class="scene-tools">
            <button class="scene-tool" id="camera-button" title="Сменить камеру" aria-label="Сменить камеру">${icon('camera')}<span>3D</span></button>
            <button class="scene-tool" id="reset-button" title="Начать урок заново" aria-label="Начать урок заново">${icon('rotate')}</button>
            <button class="scene-tool" id="fullscreen-button" title="Во весь экран" aria-label="Во весь экран">${icon('maximize')}</button>
          </div>
        </div>
        <div class="weather-chip">${icon('wind')}<span>Ветер</span><strong id="wind-value">0,1 м/с</strong><span class="weather-direction">↗</span></div>
        <div class="scene-center-label"><span class="live-dot"></span> LIVE SIMULATION <span>/</span> STABILISATION</div>
        <div class="scene-reticle" aria-hidden="true"><i></i><i></i><i></i><i></i><span></span></div>
        <div class="scene-coordinate" id="coordinates">X 0,0 &nbsp; Z 0,0</div>
        <div class="mobile-telemetry"><div><span>Высота</span><strong id="mobile-altitude">2,0 м</strong></div><div><span>Скорость</span><strong id="mobile-speed">0,0 м/с</strong></div><div><span>Батарея</span><strong id="mobile-battery">100%</strong></div></div>
        <div class="flight-hint" id="flight-hint">${icon('mouse')}<span>Зависни на высоте 2 м и удерживай положение 3 секунды</span></div>
        <div class="control-dock">
          <div class="key-guide" aria-label="Клавиши WASD">
            <div class="key-row"><span></span><kbd data-key="W">W</kbd><span></span></div>
            <div class="key-row"><kbd data-key="A">A</kbd><kbd data-key="S">S</kbd><kbd data-key="D">D</kbd></div>
          </div>
          <div class="control-divider"></div>
          <div class="control-text"><strong>Управляй полётом</strong><span>WASD — движение <i>·</i> R / F — высота</span></div>
          <div class="control-divider"></div>
          <div class="yaw-guide"><div><kbd>Q</kbd><kbd>E</kbd></div><span>поворот</span></div>
          <button class="pause-button" id="pause-button">${icon('pause')}<span>Пауза</span></button>
        </div>
        <div class="mobile-controls" id="mobile-controls">
          <div class="joystick" id="joystick" aria-label="Джойстик движения"><div class="joystick-cross"></div><span class="joystick-knob" id="joystick-knob"></span><small>ДВИЖЕНИЕ</small></div>
          <div class="mobile-vertical"><button data-touch="up" aria-label="Взлететь">R<span>↑</span></button><button data-touch="down" aria-label="Снизиться">F<span>↓</span></button></div>
        </div>
        <div class="pause-overlay" id="pause-overlay" hidden><span class="pause-overlay-icon">${icon('pause')}</span><h3>Полёт на паузе</h3><p>Физика тоже ждёт. Возвращайся когда будешь готов.</p><button id="resume-button">${icon('resume')} Продолжить</button></div>
      </section>

      <aside class="panel telemetry-panel">
        <div class="telemetry-heading"><div><div class="panel-kicker">ЛИВЫЕ ДАННЫЕ</div><h2>Телеметрия</h2></div><span class="online-badge"><i></i> ONLINE</span></div>
        <div class="hero-metrics">
          <div class="hero-metric"><div class="metric-label">Высота <span>ALT</span></div><div class="metric-value"><strong id="altitude-value">2,0</strong><span>м</span></div><svg class="sparkline" viewBox="0 0 120 32" preserveAspectRatio="none" aria-hidden="true"><path id="altitude-sparkline" d="M0 24 L120 24" /></svg></div>
          <div class="hero-metric"><div class="metric-label">Скорость <span>SPD</span></div><div class="metric-value"><strong id="speed-value">0,0</strong><span>м/с</span></div><div class="metric-foot">горизонтальная</div></div>
        </div>
        <div class="mini-metrics">
          <div class="mini-metric battery-metric"><div><span>Батарея</span><strong id="battery-value">100%</strong></div><div class="battery-track"><span id="battery-bar"></span></div></div>
          <div class="mini-metric"><span>Курс</span><strong id="heading-value">000°</strong></div>
          <div class="mini-metric"><span>В полёте</span><strong id="time-value">00:00</strong></div>
        </div>
        <div class="physics-section">
          <div class="section-heading"><span>${icon('atom')} Физика прямо сейчас</span><button data-open="physics">Подробнее ${icon('arrowUpRight')}</button></div>
          <div class="force-list">
            <div class="force-item"><span class="force-symbol lift-symbol">↑</span><div><strong>Тяга</strong><small>F = m · a</small></div><b id="thrust-value">11,8 Н</b></div>
            <div class="force-item"><span class="force-symbol weight-symbol">↓</span><div><strong>Сила тяжести</strong><small>F = m · g</small></div><b id="weight-value">11,8 Н</b></div>
            <div class="force-item"><span class="force-symbol drag-symbol">≈</span><div><strong>Сопротивление</strong><small>F = ½ρC<sub>d</sub>Av²</small></div><b id="drag-value">0,0 Н</b></div>
          </div>
          <div class="equation-box"><div class="equation-top"><span>СЕЙЧАС</span><span class="equation-status" id="equation-status">РАВНОВЕСИЕ</span></div><div class="equation" id="equation">F<sub>тяги</sub> ≈ m · g</div><p id="physics-explanation">Тяга уравновешивает силу тяжести — дрон завис.</p></div>
        </div>
        <div class="instructor-tip"><div class="tip-top"><span class="tip-icon">${icon('info')}</span><span>СОВЕТ ИНСТРУКТОРА</span></div><p id="instructor-tip-text">Начни с зависания: малые движения дают дрону время на стабилизацию.</p><div class="tip-formula">F<sub>веса</sub> = m · 9,81 <span>м/с²</span></div></div>
        <div class="mission-card" id="mission-card">
          <div class="mission-card-top"><span class="mission-target">${icon('target')}</span><div><span>ЗАДАЧА УРОКА</span><strong id="mission-task">Зависни 3 секунды</strong></div><span class="mission-progress" id="mission-progress">0/3</span></div>
          <div class="mission-track"><span id="mission-bar"></span></div>
          <button class="next-lesson-button" id="next-lesson-button" hidden>Следующий урок ${icon('arrowRight')}</button>
        </div>
        <div class="telemetry-footer"><span class="status-dot"></span> Учебная модель <span>·</span> стабилизация</div>
      </aside>
    </main>

    <footer class="statusbar"><div><span class="status-dot"></span> Все системы готовы</div><button data-open="shortcuts">${icon('keyboard')} Горячие клавиши <span>?</span></button><div>Аэролаб <span>·</span> учиться — бесплатно</div></footer>
  </div>`;

function formatNumber(value, digits = 1) {
  return Number(value || 0).toFixed(digits).replace('.', ',');
}

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function saveProgress() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); } catch { /* Keep the simulator usable without storage. */ }
}

function updateProgressUI() {
  const completedCount = progress.completed.length;
  const percent = Math.round((completedCount / lessons.length) * 100);
  document.querySelector('#header-progress').textContent = `${percent}%`;
  document.querySelector('#header-progress-ring').style.setProperty('--progress', `${percent * 3.6}deg`);
  document.querySelector('#course-progress-label').textContent = `${completedCount} из 6`;
  document.querySelector('#course-progress-bar').style.width = `${percent}%`;
  document.querySelector('#course-current-number').textContent = String(currentLesson + 1).padStart(2, '0');
  document.querySelector('#lesson-list').innerHTML = lessonListTemplate();
}

function showToast(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('is-visible');
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

function missionProgress(telemetry) {
  const lesson = lessons[currentLesson];
  let value = 0;
  let label = '0 / 1';
  let complete = false;
  if (currentLesson === 0) {
    value = Math.min(1, telemetry.hoverTime / 3);
    label = `${Math.min(3, telemetry.hoverTime).toFixed(1).replace('.', ',')} / 3 с`;
    complete = telemetry.hoverTime >= 3;
  } else if (currentLesson === 1) {
    value = Math.min(1, telemetry.distance / 10);
    label = `${Math.floor(telemetry.distance)} / 10 м`;
    complete = telemetry.distance >= 10;
  } else if (currentLesson === 2) {
    value = Math.min(1, telemetry.distance / 15);
    label = `${Math.floor(telemetry.distance)} / 15 м`;
    complete = telemetry.distance >= 15;
  } else if (currentLesson === 3) {
    value = Math.min(1, telemetry.maxAltitude / 5);
    label = `${formatNumber(telemetry.maxAltitude)} / 5 м`;
    complete = telemetry.maxAltitude >= 5;
  } else if (currentLesson === 4) {
    value = telemetry.landingDetected ? 1 : 0;
    label = telemetry.landingDetected ? 'Готово' : 'В воздухе';
    complete = telemetry.landingDetected;
  } else {
    const distancePart = Math.min(1, telemetry.distance / 25);
    const altitudePart = Math.min(1, telemetry.maxAltitude / 5);
    value = Math.min(distancePart, altitudePart);
    label = `${Math.floor(telemetry.distance)} / 25 м · ${formatNumber(telemetry.maxAltitude)} / 5 м`;
    complete = telemetry.distance >= 25 && telemetry.maxAltitude >= 5;
  }
  return { value, label, complete, task: lesson.task };
}

function updateMission(telemetry) {
  const mission = missionProgress(telemetry);
  document.querySelector('#mission-task').textContent = mission.task;
  document.querySelector('#mission-progress').textContent = mission.label;
  document.querySelector('#mission-bar').style.width = `${mission.value * 100}%`;
  const card = document.querySelector('#mission-card');
  card.classList.toggle('is-complete', mission.complete);
  document.querySelector('#next-lesson-button').hidden = !mission.complete;
  if (mission.complete && !missionJustCompleted) {
    missionJustCompleted = true;
    if (!progress.completed.includes(currentLesson)) progress.completed.push(currentLesson);
    progress.completed.sort((a, b) => a - b);
    saveProgress();
    updateProgressUI();
    showToast(currentLesson === lessons.length - 1 ? 'Маршрут пройден. Ты готов к свободному полёту!' : 'Урок пройден. Отличная работа!');
  }
  if (!mission.complete) missionJustCompleted = false;
}

function updateEquation(telemetry) {
  const status = document.querySelector('#equation-status');
  const equation = document.querySelector('#equation');
  const explanation = document.querySelector('#physics-explanation');
  const windSpeed = Math.hypot(telemetry.wind.x, telemetry.wind.z);
  if (telemetry.onGround && telemetry.velocity.y <= 0) {
    status.textContent = 'НА ОПОРЕ';
    equation.innerHTML = 'F<sub>тяги</sub> &lt; m · g';
    explanation.textContent = 'На земле дрон удерживается опорами. Добавь тягу клавишей R.';
  } else if (telemetry.acceleration.y > 0.18) {
    status.textContent = 'УСКОРЕНИЕ ВВЕРХ';
    equation.innerHTML = 'F<sub>тяги</sub> > m · g';
    explanation.textContent = 'Тяга больше веса. Разность сил создаёт ускорение вверх.';
  } else if (telemetry.speed > 0.45 || windSpeed > 1) {
    status.textContent = windSpeed > 1 ? 'ВЕТЕР И ДВИЖЕНИЕ' : 'ДВИЖЕНИЕ';
    equation.innerHTML = 'F = m · a';
    explanation.textContent = 'Тяга преодолевает сопротивление и меняет движение дрона.';
  } else {
    status.textContent = 'РАВНОВЕСИЕ';
    equation.innerHTML = 'F<sub>тяги</sub> ≈ m · g';
    explanation.textContent = 'Тяга уравновешивает силу тяжести — дрон завис.';
  }
}

function updateTelemetry(telemetry) {
  document.querySelector('#altitude-value').textContent = formatNumber(telemetry.altitude);
  document.querySelector('#speed-value').textContent = formatNumber(telemetry.speed);
  document.querySelector('#mobile-altitude').textContent = `${formatNumber(telemetry.altitude)} м`;
  document.querySelector('#mobile-speed').textContent = `${formatNumber(telemetry.speed)} м/с`;
  document.querySelector('#mobile-battery').textContent = `${Math.round(telemetry.battery)}%`;
  document.querySelector('#battery-value').textContent = `${Math.round(telemetry.battery)}%`;
  document.querySelector('#battery-bar').style.width = `${telemetry.battery}%`;
  document.querySelector('#battery-bar').classList.toggle('is-low', telemetry.battery < 20);
  document.querySelector('#heading-value').textContent = `${String(Math.round(telemetry.heading) % 360).padStart(3, '0')}°`;
  document.querySelector('#time-value').textContent = formatTime(telemetry.flightTime);
  document.querySelector('#thrust-value').textContent = `${formatNumber(telemetry.thrust)} Н`;
  document.querySelector('#weight-value').textContent = `${formatNumber(telemetry.weight)} Н`;
  document.querySelector('#drag-value').textContent = `${formatNumber(telemetry.drag)} Н`;
  document.querySelector('#wind-value').textContent = `${formatNumber(Math.hypot(telemetry.wind.x, telemetry.wind.z))} м/с`;
  document.querySelector('#coordinates').innerHTML = `X ${formatNumber(telemetry.position.x)} &nbsp; Z ${formatNumber(telemetry.position.z)}`;
  altitudeHistory.push(telemetry.altitude);
  altitudeHistory.shift();
  const min = Math.min(...altitudeHistory);
  const max = Math.max(...altitudeHistory);
  const range = Math.max(1, max - min);
  const points = altitudeHistory.map((value, index) => `${(index / (altitudeHistory.length - 1)) * 120},${28 - ((value - min) / range) * 23}`).join(' ');
  document.querySelector('#altitude-sparkline').setAttribute('points', points);
  document.querySelector('#altitude-sparkline').setAttribute('d', `M ${points.replaceAll(' ', ' L ')}`);
  updateEquation(telemetry);
  updateMission(telemetry);

  if (telemetry.flightTime >= lastFlightTime) {
    progress.totalFlightTime += telemetry.flightTime - lastFlightTime;
    lastFlightTime = telemetry.flightTime;
  }
  progress.bestAltitude = Math.max(progress.bestAltitude || 0, telemetry.altitude);
  if (performance.now() - lastSavedAt > 5000) {
    lastSavedAt = performance.now();
    saveProgress();
  }

  if (modalType === 'physics') {
    const modalLift = document.querySelector('#modal-lift');
    if (modalLift) modalLift.textContent = `${formatNumber(telemetry.lift)} Н`;
    const modalDrag = document.querySelector('#modal-drag');
    if (modalDrag) modalDrag.textContent = `${formatNumber(telemetry.drag)} Н`;
  }

  const hint = document.querySelector('#flight-hint span');
  if (hint && !scene?.paused) {
    if (telemetry.onGround && telemetry.altitude === 0) hint.textContent = 'Нажми R или Space, чтобы взлететь';
    else if (currentLesson === 0 && telemetry.hoverTime < 3) hint.textContent = lessons[0].hint;
    else if (telemetry.speed > 1) hint.textContent = 'Хорошо! Мягко корректируй курс и высоту';
    else hint.textContent = 'WASD — движение · R/F — высота · Q/E — поворот';
  }
}

function startLesson(index, { notify = true } = {}) {
  currentLesson = Math.max(0, Math.min(lessons.length - 1, Number(index) || 0));
  const lesson = lessons[currentLesson];
  missionJustCompleted = progress.completed.includes(currentLesson);
  lastFlightTime = 0;
  scene?.reset({ altitude: lesson.altitude, wind: lesson.wind });
  scene?.setMass(progress.mass || 1.2);
  scene?.setPaused(false);
  scene?.model.startTracking();
  document.querySelector('#pause-overlay').hidden = true;
  document.querySelector('#pause-button').innerHTML = `${icon('pause')}<span>Пауза</span>`;
  document.querySelector('#mission-title').textContent = `${String(currentLesson + 1).padStart(2, '0')} · ${lesson.title}`;
  document.querySelector('#flight-hint span').textContent = lesson.hint;
  const tips = [
    'Начни с зависания: малые движения дают дрону время на стабилизацию.',
    'Инерция никуда не денется. Начни манёвр заранее и отпусти стик плавно.',
    'Смотри не только на дрон, но и на траекторию относительно земли.',
    'Для набора высоты нужна тяга больше веса. Не дергай газ резко.',
    'Снижайся плавно: мягкая посадка безопаснее резкого торможения.',
    'Соедини все навыки: высота, курс, дистанция и спокойный контроль.',
  ];
  document.querySelector('#instructor-tip-text').textContent = tips[currentLesson];
  updateProgressUI();
  closeModal();
  if (notify) showToast(`Урок ${String(currentLesson + 1).padStart(2, '0')} открыт. Удачного полёта!`);
}

function setActiveNav(type = 'simulator') {
  document.querySelectorAll('.nav-link').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.open === type);
  });
}

function openModal(type) {
  if (!type) return;
  if (type === 'simulator') { closeModal(); return; }
  modalType = type;
  setActiveNav(type === 'lessons' || type === 'physics' ? type : 'simulator');
  pressedKeys.clear();
  syncInput();
  let content = '';
  if (type === 'lessons') {
    content = `<div class="modal-kicker">УЧЕБНЫЙ КУРС <span>6 УРОКОВ · 0 ₽</span></div><h2>Шесть шагов<br>до уверенного полёта</h2><p class="modal-lead">Каждый урок — это короткая практика в симуляторе и одна идея физики. Можно проходить в любом порядке.</p><div class="lesson-modal-grid">${lessons.map((lesson, index) => `<button class="lesson-modal-card ${progress.completed.includes(index) ? 'is-complete' : ''}" data-lesson="${index}"><span class="lesson-modal-number">${progress.completed.includes(index) ? icon('check') : String(index + 1).padStart(2, '0')}</span><span class="lesson-modal-tag">${lesson.tag}</span><h3>${lesson.title}</h3><p>${lesson.short}</p><span class="lesson-modal-meta">${icon('clock')} ${lesson.duration} мин <span>Начать ${icon('arrowRight')}</span></span></button>`).join('')}</div>`;
  } else if (type === 'physics') {
    content = `<div class="modal-kicker">ФИЗИКА В ПОЛЁТЕ <span>ИНТЕРАКТИВНЫЙ РАЗБОР</span></div><h2>Небо подчиняется<br>очень простым законам</h2><p class="modal-lead">Не нужно зубрить формулы. Подглядывай за ними в телеметрии и пробуй менять условия.</p><div class="physics-modal-grid"><article class="physics-concept"><span class="concept-number">01</span><div class="concept-icon">${icon('zap')}</div><h3>Тяга против веса</h3><p>Четыре винта создают тягу. Когда она равна весу дрона, он зависает. Больше тяги — дрон ускоряется вверх.</p><div class="concept-formula">F<sub>тяги</sub> = m · (g + a)</div><div class="concept-live">Сейчас: <strong id="modal-lift">11,8 Н</strong></div></article><article class="physics-concept"><span class="concept-number">02</span><div class="concept-icon">${icon('wind')}</div><h3>Воздух оказывает сопротивление</h3><p>Чем быстрее дрон движется относительно воздуха, тем сильнее поток воздуха толкает его назад.</p><div class="concept-formula">F<sub>d</sub> = ½ρC<sub>d</sub>Av²</div><div class="concept-live">Сейчас: <strong id="modal-drag">0,0 Н</strong></div></article><article class="physics-concept"><span class="concept-number">03</span><div class="concept-icon">${icon('compass')}</div><h3>Инерция не исчезает</h3><p>Дрон не останавливается мгновенно. Чтобы повернуть, нужно изменить направление силы тяги.</p><div class="concept-formula">a = F / m</div><div class="concept-live">Масса в модели: <strong>${formatNumber(progress.mass)} кг</strong></div></article></div><div class="mass-lab"><div><span class="mini-label">Мини-лаборатория</span><h3>Сколько тяги нужно дрону?</h3><p>Измени массу и посмотри, как меняется сила, необходимая для зависания.</p></div><div class="mass-control"><div><label for="mass-slider">Масса дрона</label><output id="mass-output">${formatNumber(progress.mass)} кг</output></div><input id="mass-slider" type="range" min="0.4" max="4" step="0.1" value="${progress.mass}" /><div class="mass-formula">Для зависания: <strong id="mass-formula-value">${formatNumber((progress.mass || 1.2) * 9.81)} Н</strong></div><button class="primary-button" id="apply-mass">Применить к дрону ${icon('arrowRight')}</button></div></div>`;
  } else if (type === 'progress') {
    const completedCount = progress.completed.length;
    const percent = Math.round((completedCount / lessons.length) * 100);
    content = `<div class="modal-kicker">ТВОЙ ПРОГРЕСС <span>СОХРАНЕН НА ЭТОМ УСТРОЙСТВЕ</span></div><h2>Каждый полёт<br>что-то меняет</h2><p class="modal-lead">Не спеши. Лётное мастерство складывается из маленьких, спокойных полётов.</p><div class="progress-modal-top"><div class="big-progress-ring" style="--progress:${percent * 3.6}deg"><div><strong>${percent}%</strong><span>курса пройдено</span></div></div><div class="progress-stats"><div><span>Уроки</span><strong>${completedCount} / 6</strong></div><div><span>Время в симуляторе</span><strong>${formatTime(progress.totalFlightTime)}</strong></div><div><span>Рекорд высоты</span><strong>${formatNumber(progress.bestAltitude)} м</strong></div></div></div><div class="achievements"><h3>Достижения</h3><div class="achievement-grid"><div class="achievement ${completedCount >= 1 ? 'is-earned' : ''}">${icon('drone')}<span>Первый контакт<small>Пройди первый урок</small></span></div><div class="achievement ${progress.bestAltitude >= 5 ? 'is-earned' : ''}">${icon('arrowUpRight')}<span>Выше облаков<small>Набери 5 метров</small></span></div><div class="achievement ${completedCount >= 6 ? 'is-earned' : ''}">${icon('sparkles')}<span>Уверенный пилот<small>Пройди весь курс</small></span></div></div></div><button class="text-button danger-button" id="reset-progress">Сбросить прогресс</button>`;
  } else if (type === 'shortcuts') {
    content = `<div class="modal-kicker">УПРАВЛЕНИЕ <span>КЛАВИАТУРА И ТЕЛЕФОН</span></div><h2>Всё под контролем</h2><p class="modal-lead">На компьютере используй клавиши. На телефоне — джойстик и кнопки высоты.</p><div class="shortcut-grid"><div><span>Движение вперёд / назад</span><span><kbd>W</kbd><kbd>S</kbd></span></div><div><span>Движение влево / вправо</span><span><kbd>A</kbd><kbd>D</kbd></span></div><div><span>Набор / снижение высоты</span><span><kbd>R</kbd><kbd>F</kbd></span></div><div><span>Поворот дрона</span><span><kbd>Q</kbd><kbd>E</kbd></span></div><div><span>Пауза</span><span><kbd>Esc</kbd></span></div><div><span>Взлёт также можно</span><span><kbd>Space</kbd></span></div></div><div class="shortcut-tip">${icon('mouse')}<p>Перетаскивай сцену мышью, чтобы осмотреть аэродром, и используй колесо для приближения.</p></div>`;
  }
  modalRoot.innerHTML = `<div class="modal-backdrop" data-close><section class="modal modal-${type}" role="dialog" aria-modal="true" aria-label="${type}"><button class="modal-close" data-close aria-label="Закрыть">${icon('close')}</button>${content}</section></div>`;
  modalRoot.classList.add('is-open');
  document.body.classList.add('modal-open');
  setTimeout(() => modalRoot.querySelector('.modal-close')?.focus(), 0);
}

function closeModal() {
  modalType = null;
  setActiveNav('simulator');
  modalRoot.classList.remove('is-open');
  modalRoot.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function syncInput() {
  if (!scene) return;
  const has = (...codes) => codes.some((code) => pressedKeys.has(code));
  scene.setInput({
    forward: (has('KeyW', 'ArrowUp') ? 1 : 0) - (has('KeyS', 'ArrowDown') ? 1 : 0) + touchInput.forward,
    side: (has('KeyD', 'ArrowRight') ? 1 : 0) - (has('KeyA', 'ArrowLeft') ? 1 : 0) + touchInput.side,
    vertical: (has('KeyR', 'Space') ? 1 : 0) - (has('KeyF', 'ControlLeft') ? 1 : 0) + touchInput.vertical,
    yaw: (has('KeyE') ? 1 : 0) - (has('KeyQ') ? 1 : 0),
  });
}

function togglePause(force) {
  if (!scene) return;
  const paused = typeof force === 'boolean' ? force : !scene.paused;
  scene.setPaused(paused);
  document.querySelector('#pause-overlay').hidden = !paused;
  document.querySelector('#pause-button').innerHTML = paused ? `${icon('resume')}<span>Продолжить</span>` : `${icon('pause')}<span>Пауза</span>`;
  pressedKeys.clear();
  touchInput.forward = touchInput.side = touchInput.vertical = 0;
  syncInput();
}

document.addEventListener('click', (event) => {
  const open = event.target.closest('[data-open]');
  if (open) { openModal(open.dataset.open); return; }
  const lesson = event.target.closest('[data-lesson]');
  if (lesson) { startLesson(Number(lesson.dataset.lesson)); return; }
  if (event.target.closest('[data-close]') && (event.target.closest('.modal-close') || event.target.classList.contains('modal-backdrop'))) { closeModal(); return; }
  if (event.target.closest('#pause-button')) { togglePause(); return; }
  if (event.target.closest('#resume-button')) { togglePause(false); return; }
  if (event.target.closest('#reset-button')) { startLesson(currentLesson, { notify: false }); showToast('Урок начат заново'); return; }
  if (event.target.closest('#camera-button')) {
    const mode = scene?.cycleCamera();
    const names = { chase: 'Вид откуда сзади', side: 'Вид сбоку', top: 'Вид сверху' };
    showToast(names[mode] || 'Камера изменена');
    return;
  }
  if (event.target.closest('#fullscreen-button')) {
    const panel = document.querySelector('#simulator-panel');
    if (document.fullscreenElement) document.exitFullscreen?.();
    else panel.requestFullscreen?.().catch(() => showToast('Полноэкранный режим не поддерживается'));
    return;
  }
  if (event.target.closest('#next-lesson-button')) {
    if (currentLesson < lessons.length - 1) startLesson(currentLesson + 1);
    else openModal('lessons');
    return;
  }
  if (event.target.closest('#apply-mass')) {
    const slider = document.querySelector('#mass-slider');
    progress.mass = Number(slider.value);
    scene?.setMass(progress.mass);
    saveProgress();
    showToast(`Масса дрона: ${formatNumber(progress.mass)} кг. Тяга для зависания: ${formatNumber(progress.mass * 9.81)} Н`);
    return;
  }
  if (event.target.closest('#reset-progress')) {
    if (window.confirm('Сбросить весь прогресс и статистику полётов?')) {
      progress = { ...defaultProgress, completed: [] };
      saveProgress();
      startLesson(currentLesson, { notify: false });
      showToast('Прогресс сброшен. Можно начинать заново');
    }
  }
});

document.addEventListener('input', (event) => {
  if (event.target.id === 'mass-slider') {
    const mass = Number(event.target.value);
    document.querySelector('#mass-output').textContent = `${formatNumber(mass)} кг`;
    document.querySelector('#mass-formula-value').textContent = `${formatNumber(mass * 9.81)} Н`;
  }
});

const controlledKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ControlLeft']);
window.addEventListener('keydown', (event) => {
  if (event.code === 'Escape') {
    if (modalType) closeModal();
    else if (scene?.paused) togglePause(false);
    else togglePause(true);
    return;
  }
  if (modalType || event.target.matches('input, textarea, select')) return;
  if (controlledKeys.has(event.code)) {
    event.preventDefault();
    pressedKeys.add(event.code);
    document.querySelector(`[data-key="${event.code.replace('Key', '')}"]`)?.classList.add('is-pressed');
    syncInput();
  }
});
window.addEventListener('keyup', (event) => {
  pressedKeys.delete(event.code);
  document.querySelector(`[data-key="${event.code.replace('Key', '')}"]`)?.classList.remove('is-pressed');
  syncInput();
});
window.addEventListener('blur', () => { pressedKeys.clear(); touchInput.forward = touchInput.side = touchInput.vertical = 0; syncInput(); });
window.addEventListener('beforeunload', saveProgress);

function bindJoystick() {
  const joystick = document.querySelector('#joystick');
  const knob = document.querySelector('#joystick-knob');
  let pointerId = null;
  const move = (event) => {
    const rect = joystick.getBoundingClientRect();
    const radius = rect.width * 0.29;
    let dx = event.clientX - (rect.left + rect.width / 2);
    let dy = event.clientY - (rect.top + rect.height / 2);
    const distance = Math.hypot(dx, dy);
    if (distance > radius) { dx = (dx / distance) * radius; dy = (dy / distance) * radius; }
    touchInput.side = dx / radius;
    touchInput.forward = -dy / radius;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    syncInput();
  };
  joystick.addEventListener('pointerdown', (event) => {
    pointerId = event.pointerId;
    joystick.setPointerCapture(pointerId);
    move(event);
  });
  joystick.addEventListener('pointermove', (event) => { if (event.pointerId === pointerId) move(event); });
  const end = (event) => {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    touchInput.forward = 0;
    touchInput.side = 0;
    knob.style.transform = 'translate(0, 0)';
    syncInput();
  };
  joystick.addEventListener('pointerup', end);
  joystick.addEventListener('pointercancel', end);
  document.querySelectorAll('[data-touch]').forEach((button) => {
    const direction = button.dataset.touch === 'up' ? 1 : -1;
    const start = (event) => { event.preventDefault(); touchInput.vertical = direction; button.classList.add('is-pressed'); syncInput(); };
    const endTouch = () => { touchInput.vertical = 0; button.classList.remove('is-pressed'); syncInput(); };
    button.addEventListener('pointerdown', start);
    button.addEventListener('pointerup', endTouch);
    button.addEventListener('pointercancel', endTouch);
    button.addEventListener('pointerleave', endTouch);
  });
}
bindJoystick();

try {
  scene = new FlightScene(document.querySelector('#scene-container'), {
    onTelemetry: updateTelemetry,
    onReady: () => document.querySelector('#scene-loading')?.classList.add('is-hidden'),
  });
  scene.setMass(progress.mass || 1.2);
  updateProgressUI();
  updateTelemetry(scene.model.getTelemetry());
} catch (error) {
  console.error(error);
  document.querySelector('#scene-loading').innerHTML = 'Не удалось запустить 3D-сцену. Попробуй обновить страницу.';
  document.querySelector('#scene-loading').classList.add('is-error');
}
