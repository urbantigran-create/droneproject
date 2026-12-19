/* Runtime fixes for the restored SKYFORGE engine. Loaded after engine.js and
   campaign.js, before the engine's window.load initialisation. */
(function () {
  'use strict';

  const originalStartScene = window.startScene;
  const originalBackToMenu = window.backToMenu;
  let requestedLesson = null;

  function editableTarget(target) {
    return !!(target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)));
  }

  // Do not let flight hotkeys steal letters while a user is typing in the menu.
  window.addEventListener('keydown', (event) => {
    if (editableTarget(event.target)) event.stopImmediatePropagation();
  }, true);

  function syncResponsiveMode() {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    const touch = coarse || (navigator.maxTouchPoints || 0) > 0;
    const narrow = window.innerWidth <= 900;
    const mobile = touch || narrow;
    isMobile = mobile;
    DEV.isMobile = mobile;
    document.body.classList.toggle('is-mobile', mobile);
    document.body.classList.toggle('is-desktop', !mobile);
    document.body.setAttribute('data-input', mobile ? 'touch' : 'desktop');
    if (mobile) {
      DEV.pixelRatio = Math.min(window.devicePixelRatio || 1, isLowEnd ? 1.25 : 1.5);
      DEV.targetFps = isLowEnd ? 45 : 55;
      if (typeof _refreshFrameInterval === 'function') _refreshFrameInterval();
    } else {
      DEV.pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      DEV.targetFps = 50;
      if (typeof _refreshFrameInterval === 'function') _refreshFrameInterval();
    }
    if (renderer && camera) {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(DEV.pixelRatio);
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
  }

  function tuneSceneView(name) {
    if (!scene || !renderer) return;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.toneMappingExposure = nightVisionOn ? 1.25 : 0.8;

    // Bright haze in the original worlds starts only a few metres from the
    // camera. Keep dark, stylised worlds intact, but give daylight scenes a
    // readable horizon instead of a nearly white screen.
    if (scene.fog && name !== 'tutorial' && (currentWeather === 'clear' || currentWeather === 'cloudy')) {
      const c = scene.fog.color;
      const luminance = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
      if (luminance > 0.45) {
        scene.fog.near = Math.max(scene.fog.near, 120);
        scene.fog.far = Math.max(scene.fog.far, 700);
        c.multiplyScalar(0.82);
        c.lerp(new THREE.Color(0x8faabd), 0.12);
      }
      scene.userData.baseFogColor = null;
    }
    if (typeof _godRayMat !== 'undefined' && _godRayMat) {
      _godRayMat.opacity = 0.035;
      _godRayMat.blending = THREE.NormalBlending;
    }
    if (cameraMode === 0 && typeof MouseOrbit !== 'undefined' && physics) {
      // Keep the horizon in view; a steep orbit fills the screen with the
      // uniformly lit ground plane and hides the sky.
      MouseOrbit.phi = Math.PI / 2.4;
      MouseOrbit.userZoom = isMobile ? 5 : 4;
      MouseOrbit.target.set(physics.pos.x, physics.pos.y + 0.5, physics.pos.z);
    }
  }

  window.startScene = function startSceneWithOptions(name, options) {
    options = options || {};
    if (name === 'tutorial' && Number.isInteger(options.lesson)) requestedLesson = options.lesson;
    originalStartScene(name);
    tuneSceneView(name);
    document.body.classList.add('flight-active', 'in-flight');
    document.body.classList.remove('menu-open');
    syncResponsiveMode();
    if (name === 'tutorial' && requestedLesson !== null) {
      currentMission = Math.max(0, Math.min(LESSONS.length - 1, requestedLesson));
      requestedLesson = null;
      missionDone = false;
      if (typeof startLesson === 'function') startLesson();
    }
    if (window.SKYFORGE_MENU) window.SKYFORGE_MENU.refresh();
  };
  window.sfStartScene = window.startScene;

  window.backToMenu = function backToMenuRestored() {
    originalBackToMenu();
    document.body.classList.remove('flight-active', 'in-flight');
    document.body.classList.add('menu-open');
    syncResponsiveMode();
    if (window.SKYFORGE_MENU) window.SKYFORGE_MENU.refresh();
  };
  window.sfBackToMenu = window.backToMenu;

  // The engine originally had two cycleCamera declarations; the later one only
  // cycled four cameras. Use the complete eight-camera controller instead.
  window.cycleCamera = function cycleAllCameras() {
    if (typeof nextCamera === 'function') nextCamera();
    else {
      cameraMode = (cameraMode + 1) % CAMERA_COUNT;
      if (typeof applyCameraMode === 'function') applyCameraMode();
    }
  };

  // Fix the original landing autopilot's undefined x/z variables.
  window.apLand = function landingAutopilot() {
    const x = parseFloat(document.getElementById('apX').value);
    const z = parseFloat(document.getElementById('apZ').value);
    if (Number.isNaN(x) || Number.isNaN(z)) {
      showToast('Введите X и Z', true);
      return;
    }
    autopilotTarget = { x, y: 0.3, z };
    autopilotLanding = true;
    autopilotMode = true;
    if (autopilotCtrl) {
      autopilotCtrl.reset();
      autopilotCtrl.holdYawTarget = physics.euler.y;
    }
    const indicator = document.getElementById('autopilotInd');
    if (indicator) {
      indicator.style.display = 'block';
      indicator.textContent = '🛬 ПОСАДКА';
    }
    showToast(`🛬 Посадка в ${x}, ${z}`);
  };

  // Respect the UAV category chosen in the menu instead of always using the
  // complete question pool.
  window.startUavQuiz = function startSelectedUavQuiz(cls) {
    currentQuizClass = cls;
    infMode = false;
    infActivePool = cls === 'all' ? UAV_ALL.slice() : (getQuestionPool(cls) || UAV_ALL).slice();
    const selector = document.getElementById('uavSelector');
    if (selector) selector.style.display = 'none';
    window.startScene('physicsQuiz');
  };

  // Fix the original failure reset's undefined global `battery` reference.
  window.failureReset = function resetFailures() {
    motorFailureIndex = -1;
    motorFailureTimer = 0;
    magFailure = false;
    baroFailure = false;
    accelFailure = false;
    gpsFailure = false;
    ['magfail', 'barofail', 'accelfail', 'gpsfail'].forEach((id) => removeWarning(id));
    const denied = document.getElementById('gpsDenied');
    if (denied) denied.style.display = 'none';
    if (physics && physics.battery) physics.battery.charge = Math.max(physics.battery.charge, 0.8);
    if (windModel) {
      windModel.enabled = false;
      windModel.base.set(0, 0, 0);
    }
    applyWeather('clear');
    updateSensorUI();
    showToast('⟲ Все системы восстановлены');
  };

  // Keep exposure consistent when leaving night vision.
  const originalNightVision = window.toggleNightVision;
  if (originalNightVision) {
    window.toggleNightVision = function tunedNightVision() {
      originalNightVision();
      if (renderer) renderer.toneMappingExposure = nightVisionOn ? 1.25 : 0.8;
    };
  }

  // Keep the model selector in sync when M is pressed during a flight.
  window.cycleDroneModel = function cycleRestoredModel() {
    const keys = Object.keys(DRONE_MODELS);
    const index = keys.indexOf(currentDroneModel);
    const next = keys[(index + 1) % keys.length];
    if (window.SKYFORGE_MENU) window.SKYFORGE_MENU.selectModel(next);
    else showToast(`🔄 ${DRONE_MODELS[next].name}`);
  };

  function tuneRenderedScene() {
    if (!scene || !renderer) return;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputEncoding = THREE.LinearEncoding;
    renderer.toneMappingExposure = nightVisionOn ? 1.25 : 0.8;
    if (typeof _godRayMat !== 'undefined' && _godRayMat) {
      _godRayMat.opacity = 0.035;
      _godRayMat.blending = THREE.NormalBlending;
    }
  }

  let resizeTimer = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(syncResponsiveMode, 80);
  });
  window.addEventListener('orientationchange', () => setTimeout(syncResponsiveMode, 150));
  window.addEventListener('load', () => {
    syncResponsiveMode();
    tuneRenderedScene();
    if (window.SKYFORGE_MENU) window.SKYFORGE_MENU.refresh();
  });

  syncResponsiveMode();
  document.body.classList.add('menu-open');
})();
