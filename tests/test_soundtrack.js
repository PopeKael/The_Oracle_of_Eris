const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'soundtrack.js'), 'utf8');

class FakeElement {
  constructor() { this.listeners = {}; this.attributes = {}; this.value = ''; this.textContent = ''; this.paused = false; this.classes = new Set(); this.children = []; }
  addEventListener(type, handler) { (this.listeners[type] ||= []).push(handler); }
  setAttribute(name, value) { this.attributes[name] = value; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  dispatch(type, event = {}) { for (const handler of [...(this.listeners[type] || [])]) handler({ type, target: this, key: '', ...event }); }
  contains(target) { return target === this || this.children.includes(target); }
  get classList() {
    return {
      add: name => this.classes.add(name),
      remove: name => this.classes.delete(name),
      contains: name => this.classes.has(name),
      toggle: (name, force) => {
        const on = force === undefined ? !this.classes.has(name) : Boolean(force);
        if (on) this.classes.add(name); else this.classes.delete(name);
        return on;
      },
    };
  }
}

function harness({ storage = new Map(), blockedPlays = 0 } = {}) {
  const elements = new Map();
  const documentListeners = new Map(), windowListeners = new Map(), frames = new Map();
  let frameId = 0, now = 0;
  const document = {
    baseURI: 'https://ariadne.example.org/workspaces/oracle-of-eris/',
    querySelector(selector) { if (!elements.has(selector)) elements.set(selector, new FakeElement()); return elements.get(selector); },
    addEventListener(type, handler) { (documentListeners.get(type) || documentListeners.set(type, new Set()).get(type)).add(handler); },
    removeEventListener(type, handler) { documentListeners.get(type)?.delete(handler); },
    dispatch(type, event = {}) { for (const handler of [...(documentListeners.get(type) || [])]) handler({ type, target: null, key: '', ...event }); },
  };
  elements.set('#audioControls', new FakeElement());
  elements.get('#audioControls').classList.add('hidden');
  class FakeAudio {
    constructor(src) { this.src = src; this.loop = false; this.preload = ''; this.volume = 1; this.paused = true; this.currentTime = 0; this.playCalls = 0; this.pauseCalls = 0; FakeAudio.last = this; }
    play() { this.playCalls++; if (blockedPlays > 0) { blockedPlays--; const error = new Error('gesture required'); error.name = 'NotAllowedError'; return Promise.reject(error); } this.paused = false; return Promise.resolve(); }
    pause() { this.pauseCalls++; this.paused = true; }
  }
  const localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
  const window = { addEventListener(type, handler) { (windowListeners.get(type) || windowListeners.set(type, new Set()).get(type)).add(handler); } };
  const context = {
    Audio: FakeAudio, URL, document, localStorage, window, performance: { now: () => now },
    requestAnimationFrame(callback) { const id = ++frameId; frames.set(id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
  };
  vm.runInNewContext(source, context);
  async function settle() { await new Promise(resolve => setImmediate(resolve)); }
  function flushFades() {
    let guard = 0;
    while (frames.size && guard++ < 20) {
      now += 500;
      const pending = [...frames.values()]; frames.clear();
      pending.forEach(callback => callback(now));
    }
    assert.ok(guard < 20, 'fade animation should finish');
  }
  return { document, elements, window, windowListeners, storage, music: context.window.OracleSoundtrack, audio: FakeAudio.last, settle, flushFades };
}

test('starts one looping MP3 instance on entry and ignores repeated activation events', async () => {
  const app = harness(); await app.settle();
  const audio = [...app.elements.values()];
  assert.equal(app.audio.src, 'https://ariadne.example.org/workspaces/oracle-of-eris/assets/audio/behind-the-veil.mp3');
  assert.equal(app.audio.loop, true);
  assert.equal(app.audio.playCalls, 1);
  assert.equal(app.elements.get('#musicVolume').value, '30');
  assert.equal(app.elements.get('#musicPercent').textContent, '30%');
  assert.deepEqual({ ...app.music.getPlaybackState() }, { paused: false, currentTime: 0, loop: true, volume: 0 });
  app.document.dispatch('pointerdown'); app.document.dispatch('keydown'); await app.settle();
  assert.equal(app.audio.playCalls, 1);
  app.flushFades();
  assert.equal(app.audio.volume, 0.09);
  assert.ok(audio.length > 0);
});

test('waits for a permitted interaction when page-entry autoplay is blocked', async () => {
  const app = harness({ blockedPlays: 1 }); await app.settle();
  assert.equal(app.audio.playCalls, 1);
  assert.equal(app.audio.paused, true);
  app.document.dispatch('pointerdown'); await app.settle(); app.flushFades();
  assert.equal(app.audio.playCalls, 2);
  assert.equal(app.audio.paused, false);
  assert.equal(app.audio.volume, 0.09);
});

test('migrates saved linear volume once and preserves its actual gain', async () => {
  const storage = new Map([['eris-audio-preferences', JSON.stringify({ volume: 0.35, muted: false })]]);
  const first = harness({ storage }); await first.settle(); first.flushFades();
  const migrated = JSON.parse(storage.get('eris-audio-preferences'));
  assert.ok(Math.abs(first.music.getPreferences().volume - Math.sqrt(0.35)) < 1e-12);
  assert.equal(migrated.volumeCurveVersion, 2);
  assert.ok(Math.abs(first.audio.volume - 0.35) < 1e-12);
  assert.equal(first.elements.get('#musicVolume').value, '59');

  const second = harness({ storage }); await second.settle(); second.flushFades();
  assert.equal(second.music.getPreferences().volume, migrated.volume);
  assert.equal(second.elements.get('#musicVolume').value, '59');
  assert.ok(Math.abs(second.audio.volume - 0.35) < 1e-12);
});

test('ducks and restores volume smoothly around completed readings', async () => {
  const app = harness(); await app.settle(); app.flushFades();
  app.music.setReadingDuck(true); app.flushFades();
  assert.equal(app.audio.volume, 0.09 * 0.72);
  app.music.setReadingDuck(false); app.flushFades();
  assert.equal(app.audio.volume, 0.09);
});

test('stores slider and mute preferences across page sessions and stops on exit', async () => {
  const first = harness(); await first.settle(); first.flushFades();
  const slider = first.elements.get('#musicVolume'), mute = first.elements.get('#musicMute');
  const toggle = first.elements.get('#audioToggle'), popover = first.elements.get('#audioControls');
  toggle.dispatch('click');
  assert.equal(popover.classList.contains('hidden'), false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  slider.value = '64'; slider.dispatch('input'); first.flushFades();
  assert.equal(first.elements.get('#musicPercent').textContent, '64%');
  assert.ok(Math.abs(first.audio.volume - 0.64 ** 2) < 1e-12);
  mute.dispatch('click'); first.flushFades();
  const saved = JSON.parse(first.storage.get('eris-audio-preferences'));
  assert.equal(saved.volume, 0.64); assert.equal(saved.muted, true);
  assert.equal(saved.volumeCurveVersion, 2);
  const second = harness({ storage: first.storage }); await second.settle(); second.flushFades();
  assert.equal(second.elements.get('#musicVolume').value, '64');
  assert.equal(second.elements.get('#musicPercent').textContent, '64%');
  assert.equal(second.elements.get('#musicMute').textContent, 'Unmute');
  const secondToggle = second.elements.get('#audioToggle'), secondPopover = second.elements.get('#audioControls');
  secondToggle.dispatch('click');
  assert.equal(secondPopover.classList.contains('hidden'), false);
  assert.equal(secondToggle.getAttribute('aria-expanded'), 'true');
  secondToggle.dispatch('click');
  assert.equal(secondPopover.classList.contains('hidden'), true);
  assert.equal(secondToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(second.audio.volume, 0);
  for (const handler of second.windowListeners.get('pagehide') || []) handler();
  assert.equal(second.audio.paused, true);
  assert.equal(second.audio.currentTime, 0);
});
