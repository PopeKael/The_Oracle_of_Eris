const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const selectionSource = app.match(/function interpreterSelection\(\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(selectionSource, 'interpreterSelection must remain available for status regression checks');

function selectInterpreter(overrides = {}) {
  const env = {
    config: { mode: 'offline', endpoint: '', model: '' },
    managedSelectedModel: '', managedModels: [], managedCatalogueAvailable: false,
    ariadneIntegrated: false, externalConfigured: false, groqVerification: 'untested',
    ...overrides,
  };
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(${selectionSource})`, env)()));
}

test('interpreter status distinguishes built-in Offline from an untested external provider', () => {
  assert.deepEqual(selectInterpreter(), { provider: 'Offline', model: 'Built-in interpretation', evidence: 'Built-in · ready', state: 'ready' });
  assert.deepEqual(selectInterpreter({ config: { mode: 'external' }, externalConfigured: true }), {
    provider: 'Groq Cloud', model: 'GPT-OSS 120B', evidence: 'Configured · connection not tested', state: 'configured',
  });
});

test('local endpoint is only reported configured when an endpoint exists', () => {
  assert.equal(selectInterpreter({ config: { mode: 'local' } }).state, 'unavailable');
  assert.equal(selectInterpreter({ config: { mode: 'local', endpoint: 'http://127.0.0.1:1234/v1/chat/completions', model: 'Local Qwen' } }).evidence, 'Selected · endpoint configured · not tested');
});

test('Ariadne status distinguishes missing catalogue, installed-unloaded and resident models', () => {
  const base = { config: { mode: 'ariadne', model: 'qwen' }, ariadneIntegrated: true };
  assert.equal(selectInterpreter(base).state, 'unavailable');
  const catalogue = { ...base, managedCatalogueAvailable: true, managedModels: [{ id: 'qwen', label: 'Qwen 3.5 9B · Q4_K_M', resident: false }] };
  assert.deepEqual(selectInterpreter(catalogue), {
    provider: 'Ariadne Local', model: 'Qwen 3.5 9B · Q4_K_M', evidence: 'Selected · Installed · Unloaded', state: 'installed',
  });
  assert.match(selectInterpreter({ ...catalogue, managedModels: [{ id: 'qwen', label: 'Qwen 3.5 9B · Q4_K_M', resident: true, resident_context_tokens: 32768 }] }).evidence, /Resident · 32K context/);
});

test('chamber markup and styles retain the interpreter controls, reading context and portrait cards', () => {
  for (const id of ['interpreterStatus', 'interpreterTitle', 'interpreterModel', 'interpreterEvidence', 'interpreterActual', 'readingContext', 'readingName', 'readingQuestion']) {
    assert.match(html, new RegExp(`id="${id}"`));
  }
  assert.match(css, /aspect-ratio:9\/16/);
  assert.match(css, /@media\(max-width:900px\)/);
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(app, /nameRow\.classList\.toggle\('hidden', !context\.name\)/);
  assert.match(app, /questionRow\.classList\.toggle\('hidden', !context\.question\)/);
});

test('choice cards have independent hit areas until all three are chosen', () => {
  assert.match(app, /spread\.classList\.add\('selecting'\)/);
  assert.match(css, /\.spread\.selecting\s*\{[^}]*display:\s*grid/s);
  assert.match(css, /\.spread\.selecting \.choice\s*\{[^}]*position:\s*relative/s);
  assert.match(css, /\.choice\.selected-choice\s*\{[^}]*visibility:\s*hidden/s);
  assert.match(app, /picked\.length < 3/);
  const revealStage = app.indexOf("spread.classList.remove('selecting')");
  assert.ok(revealStage >= 0 && app.indexOf('renderSelected();', revealStage) > revealStage, 'position cards should be added after selection ends');
});
