/* Final interaction polish for SKYFORGE 2.0. */
(function () {
  'use strict';

  const icon = (paths) => `<svg class="sk-hud-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const flightIcons = {
    camPanelBtn: '<path d="M4 7h3l1.5-2h7L17 7h3v12H4z"/><circle cx="12" cy="13" r="3"/>',
    soundBtn: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6M19 6c3 3 3 9 0 12"/>',
    soundBtnOff: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="m17 9 5 6m0-6-5 6"/>',
    voiceBtn: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>',
    voiceBtnOff: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8M4 4l16 16"/>',
    musicBtn: '<path d="M9 18V5l10-2v13M9 8l10-2"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
    musicBtnOff: '<path d="M9 18V5l10-2v13M9 8l10-2"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/><path d="m3 3 18 18"/>',
    mixerBtn: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="2" fill="currentColor" stroke="none"/><circle cx="7" cy="18" r="2" fill="currentColor" stroke="none"/>',
    perfBtn: '<path d="M4 17a8 8 0 1 1 16 0M12 17l4-5"/><path d="M5 21h14"/>',
    recPanelBtn: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/>',
    replayPanelBtn: '<path d="M4 10a8 8 0 1 1 2 7M4 4v6h6"/><path d="m10 9 5 3-5 3z"/>',
    photoPanelBtn: '<path d="M4 7h3l1.5-2h7L17 7h3v12H4z"/><circle cx="12" cy="13" r="3"/><path d="M17 4h3v3"/>',
    hudSettingsBtn: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    mbCam: '<path d="M4 7h3l1.5-2h7L17 7h3v12H4z"/><circle cx="12" cy="13" r="3"/>',
    mbMode: '<path d="m3 12 18-8-7 18-3-7zM11 15l10-11"/>',
    mbReset: '<path d="M4 10a8 8 0 1 1 2 7M4 4v6h6"/>'
  };

  function installInterfaceIcons() {
    Object.entries(flightIcons).forEach(([id, paths]) => {
      const button = document.getElementById(id);
      if (!button || button.dataset.skIcon) return;
      button.innerHTML = icon(paths);
      button.dataset.skIcon = 'true';
      button.setAttribute('aria-label', button.title || id);
    });
    const hudIcon = (selector, paths) => {
      const element = document.querySelector(selector);
      if (!element || element.querySelector('.sk-hud-icon')) return;
      [...element.childNodes].forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) node.remove();
      });
      element.insertAdjacentHTML('afterbegin', icon(paths));
    };
    hudIcon('#miniHud > .m-item:first-child', '<path d="M4 12h16M7 12l-3-5M17 12l3-5M8 9h8v6H8z"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/>');
    hudIcon('#miniHud > .m-item:nth-of-type(3)', '<path d="M12 19V5M6 11l6-6 6 6"/>');
    hudIcon('#miniHud > .m-item:nth-of-type(5)', '<path d="M4 12h16M14 6l6 6-6 6"/>');
    hudIcon('#mh-bat-wrap', '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21 10v4M6 10v4M10 10v4"/>');
  }

  installInterfaceIcons();

  // Keep SVG icons when the original engine updates a button's text or state.
  window.sfSetFlightIcon = (id, on) => {
    const button = document.getElementById(id);
    const paths = on ? flightIcons[id] : (flightIcons[id + 'Off'] || flightIcons[id]);
    if (!button || !paths) return;
    button.innerHTML = icon(paths);
    button.dataset.skIcon = 'true';
  };

  const mobileLabels = {
    mbHover: 'Hover · удержание высоты',
    mbThrUp: 'Газ вверх · удерживай для набора высоты',
    mbThrDn: 'Газ вниз · удерживай для снижения',
    mbCam: 'Следующая камера',
    mbMode: 'Сменить режим полёта',
    mbReset: 'Сбросить дрон'
  };
  Object.entries(mobileLabels).forEach(([id, label]) => {
    const button = document.getElementById(id);
    if (!button) return;
    button.type = 'button';
    button.setAttribute('aria-label', label);
    if (!button.title) button.title = label;
  });
  document.querySelectorAll('button').forEach((button) => {
    // Preserve real form submit buttons; flight and menu buttons stay inert.
    if (button.type !== 'submit') button.type = 'button';
    if (!button.getAttribute('aria-label')) {
      const label = button.title || button.textContent.trim();
      if (label) button.setAttribute('aria-label', label);
    }
  });
  ['soundBtn', 'voiceBtn', 'musicBtn', 'perfBtn', 'mbHover'].forEach((id) => {
    const button = document.getElementById(id);
    if (button && !button.hasAttribute('aria-pressed')) {
      button.setAttribute('aria-pressed', String(button.classList.contains('active')));
    }
  });

  function markReady() {
    document.body.classList.add('skyforge-ready');
    window.SKYFORGE_READY = true;
    if (window.SKYFORGE_MENU) window.SKYFORGE_MENU.refresh();
  }

  if (document.readyState === 'complete') markReady();
  else window.addEventListener('load', markReady, { once: true });

  // A hidden tab or lost focus must not leave a flight control pressed.
  function clearTouchState() {
    if (typeof Input !== 'undefined' && Input.keys) Input.keys = {};
    if (typeof mobileThrottleHold !== 'undefined') {
      mobileThrottleHold = 0;
      mobileThrottleImpulse = 0;
      mobileThrottleImpulseTime = 0;
    }
    if (typeof joyLeft !== 'undefined') {
      Object.assign(joyLeft, { x: 0, y: 0, active: false, id: null });
      Object.assign(joyRight, { x: 0, y: 0, active: false, id: null });
      document.querySelectorAll('.joystick .knob').forEach((knob) => {
        knob.style.transform = 'translate(-50%,-50%)';
      });
    }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearTouchState();
  });
  window.addEventListener('blur', clearTouchState);

  // Keep dialogs keyboard-accessible even when the original flight hotkeys are
  // active. Escape closes the most recently opened custom dialog.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const dialog = document.getElementById('sk-dialog');
    if (dialog && !dialog.hidden) {
      event.preventDefault();
      dialog.hidden = true;
      dialog.classList.remove('is-open');
    }
  });
})();
