(() => {
  if (window.OracleSoundtrack) return;

  const preferenceKey = 'eris-audio-preferences';
  const volumeCurveVersion = 2;
  const music = new Audio(new URL('assets/audio/behind-the-veil.mp3', document.baseURI).href);
  const toggle = document.querySelector('#audioToggle');
  const popover = document.querySelector('#audioControls');
  const slider = document.querySelector('#musicVolume');
  const percent = document.querySelector('#musicPercent');
  const muteButton = document.querySelector('#musicMute');
  const waves = document.querySelector('#audioWaves');
  const slash = document.querySelector('#audioSlash');
  const activationEvents = ['pointerdown', 'keydown', 'touchend', 'click'];
  let preferences = { volume: 0.3, muted: false };
  let migrateSavedVolume = false;
  let readingDuck = false, startPromise = null, fadeFrame = 0, playbackGeneration = 0;

  try {
    const saved = JSON.parse(localStorage.getItem(preferenceKey) || '{}');
    if (typeof saved.volume === 'number' && Number.isFinite(saved.volume)) {
      const savedVolume = Math.max(0, Math.min(1, saved.volume));
      if (saved.volumeCurveVersion === volumeCurveVersion) preferences.volume = savedVolume;
      else {
        preferences.volume = Math.sqrt(savedVolume);
        migrateSavedVolume = true;
      }
    }
    if (typeof saved.muted === 'boolean') preferences.muted = saved.muted;
  } catch { /* Audio remains usable when browser storage is unavailable. */ }

  music.loop = true;
  music.preload = 'auto';
  music.volume = 0;

  function savePreferences() {
    try { localStorage.setItem(preferenceKey, JSON.stringify({ ...preferences, volumeCurveVersion })); } catch { /* Playback controls still work without storage. */ }
  }
  function targetVolume() {
    const audioGain = Math.pow(preferences.volume, 2);
    return preferences.muted ? 0 : audioGain * (readingDuck ? 0.72 : 1);
  }
  function cancelFade() { if (fadeFrame) cancelAnimationFrame(fadeFrame); fadeFrame = 0; }
  function fadeTo(target, duration = 350) {
    cancelFade();
    target = Math.max(0, Math.min(1, target));
    if (music.paused || duration <= 0) { music.volume = target; return; }
    const from = music.volume, started = performance.now();
    const step = now => {
      const progress = Math.min(1, (now - started) / duration), eased = progress * progress * (3 - 2 * progress);
      music.volume = from + (target - from) * eased;
      if (progress < 1) fadeFrame = requestAnimationFrame(step); else fadeFrame = 0;
    };
    fadeFrame = requestAnimationFrame(step);
  }
  function updateControls() {
    const value = Math.round(preferences.volume * 100), silent = preferences.muted || value === 0;
    slider.value = String(value); percent.value = `${value}%`; percent.textContent = `${value}%`;
    muteButton.textContent = preferences.muted ? 'Unmute' : 'Mute';
    muteButton.setAttribute('aria-pressed', String(preferences.muted));
    waves.classList.toggle('hidden', silent); slash.classList.toggle('hidden', !silent);
    toggle.setAttribute('aria-label', `${popover.classList.contains('hidden') ? 'Open' : 'Close'} soundtrack controls${silent ? ', muted' : ''}`);
  }
  function removeActivationListeners() { activationEvents.forEach(type => document.removeEventListener(type, onFirstInteraction, true)); }
  function onFirstInteraction() { void start(); }
  async function start() {
    if (!music.paused) return true;
    if (startPromise) return startPromise;
    const generation = playbackGeneration;
    // Start muted so autoplay-capable browsers can begin without an audible jump.
    music.volume = 0;
    startPromise = (async () => {
      try {
        await music.play();
        if (generation !== playbackGeneration) { music.pause(); return false; }
        removeActivationListeners();
        music.volume = 0;
        fadeTo(targetVolume(), 2600);
        return true;
      } catch { return false; }
      finally { startPromise = null; }
    })();
    return startPromise;
  }
  function stop() {
    playbackGeneration++;
    removeActivationListeners();
    cancelFade();
    music.pause();
    try { music.currentTime = 0; } catch { /* Metadata may not have loaded yet. */ }
    music.volume = 0;
    startPromise = null;
  }
  function setReadingDuck(enabled) { readingDuck = Boolean(enabled); fadeTo(targetVolume(), 1500); }

  if (migrateSavedVolume) savePreferences();

  toggle.addEventListener('click', () => {
    const open = popover.classList.contains('hidden');
    popover.classList.toggle('hidden', !open);
    toggle.setAttribute('aria-expanded', String(open));
    updateControls();
  });
  slider.addEventListener('input', () => {
    const value = Number(slider.value);
    preferences.volume = Math.max(0, Math.min(1, Number.isFinite(value) ? value / 100 : 0.35));
    savePreferences(); updateControls(); fadeTo(targetVolume(), 250);
  });
  muteButton.addEventListener('click', () => {
    preferences.muted = !preferences.muted;
    savePreferences(); updateControls(); fadeTo(targetVolume(), 400);
  });
  document.addEventListener('pointerdown', event => {
    if (!popover.classList.contains('hidden') && !popover.contains(event.target) && !toggle.contains(event.target)) {
      popover.classList.add('hidden'); toggle.setAttribute('aria-expanded', 'false'); updateControls();
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !popover.classList.contains('hidden')) {
      popover.classList.add('hidden'); toggle.setAttribute('aria-expanded', 'false'); updateControls();
    }
  });
  activationEvents.forEach(type => document.addEventListener(type, onFirstInteraction, true));
  window.addEventListener('pagehide', stop, { once: true });

  window.OracleSoundtrack = {
    start, stop, setReadingDuck,
    getPreferences: () => ({ ...preferences }),
    getPlaybackState: () => ({ paused: music.paused, currentTime: music.currentTime, loop: music.loop, volume: music.volume }),
  };
  updateControls();
  void start();
})();
