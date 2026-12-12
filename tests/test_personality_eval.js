const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const source = fs.readFileSync(path.join(__dirname, 'eris_personality_eval.js'), 'utf8');
const cardSource = fs.readFileSync(path.join(__dirname, '..', 'cards.js'), 'utf8');
const chaosSource = fs.readFileSync(path.join(__dirname, '..', 'chaos-engine.js'), 'utf8');

function fixture({ models, readResponse = () => ({ ok: true, answer: 'MOCK_OUTPUT', complete: true, completion_status: 'complete', model: 'qwen3.5:9b-q4_K_M', duration_ms: 7, usage: { eval_count: 9 } }) }) {
  const elements = new Map();
  const makeElement = (selector) => ({
    selector, disabled: true, textContent: '', children: [], handlers: {},
    addEventListener(event, handler) { this.handlers[event] = handler; },
    replaceChildren(...children) { this.children = children; },
    append(...children) { this.children.push(...children); },
  });
  const document = {
    querySelector(selector) {
      if (!elements.has(selector)) elements.set(selector, makeElement(selector));
      return elements.get(selector);
    },
    createElement(tag) { return { tag, children: [], append(...children) { this.children.push(...children); } }; },
  };
  const calls = [];
  const fetch = async (url, options = {}) => {
    if (!options.method) return { ok: true, status: 200, json: async () => ({ ok: true, models }) };
    const request = JSON.parse(options.body);
    calls.push({ url, request });
    const response = readResponse(request, calls.length);
    const status = response.httpStatus || 200;
    const { httpStatus, ...body } = response;
    return { ok: status >= 200 && status < 300, status, text: async () => JSON.stringify(body) };
  };
  const context = {
    AbortSignal, URL, location: { href: 'https://ariadne.example.org/workspaces/oracle-of-eris/tests/eris_personality_eval.html?ariadne=1' },
    crypto: { randomUUID: () => webcrypto.randomUUID() }, fetch, document, window: {},
  };
  vm.runInNewContext(cardSource, context);
  vm.runInNewContext(chaosSource, context);
  vm.runInNewContext(source, context);
  return { elements, calls };
}

test('cold evaluation selects installed Qwen and sends three fresh managed reads', async () => {
  const { elements, calls } = fixture({ models: [{ id: 'qwen3.5:9b-q4_K_M', resident: false }] });
  await new Promise((resolve) => setImmediate(resolve));
  const status = elements.get('#status');
  assert.match(status.textContent, /installed but not resident/);
  assert.equal(elements.get('#primary').disabled, false);
  await elements.get('#primary').handlers.click();
  assert.equal(calls.length, 3);
  assert.ok(calls.every((call) => call.url === '/api/oracle/read'));
  assert.ok(calls.every((call) => call.request.model === 'qwen3.5:9b-q4_K_M'));
  assert.deepEqual(calls.map((call) => call.request.influences.seed), [1408143300, 1408143302, 1408143303]);
  assert.deepEqual(calls.map((call) => call.request.influences.style), ['measured', 'mischievous', 'philosophical']);
  assert.ok(calls.every((call) => call.request.history.length === 1 && call.request.history[0].content.startsWith('Original question:')));
});

test('compatible resident model is preferred when available', async () => {
  const { elements, calls } = fixture({ models: [
    { id: 'qwen3.5:9b-q4_K_M', resident: false },
    { id: 'resident-chat', resident: true, resident_context_tokens: 8192 },
  ] });
  await new Promise((resolve) => setImmediate(resolve));
  await elements.get('#primary').handlers.click();
  assert.equal(calls.length, 3);
  assert.ok(calls.every((call) => call.request.model === 'resident-chat'));
});

test('incomplete output is displayed as incomplete and stops later variants', async () => {
  const { elements, calls } = fixture({
    models: [{ id: 'qwen3.5:9b-q4_K_M', resident: false }],
    readResponse: () => ({ ok: true, answer: 'MOCK_OUTPUT', complete: false, completion_status: 'incomplete', model: 'qwen3.5:9b-q4_K_M', duration_ms: 7, usage: {} }),
  });
  await new Promise((resolve) => setImmediate(resolve));
  await elements.get('#primary').handlers.click();
  assert.equal(calls.length, 1);
  assert.match(elements.get('#status').textContent, /incomplete/);
  const text = elements.get('#results').children[0].children[2].textContent;
  assert.equal(text, 'MOCK_OUTPUT');
});

test('managed admission rejection preserves the complete Ariadne diagnostic', async () => {
  const diagnostic = { ok: false, state: 'insufficient_resources', error: 'Ariadne does not currently have enough GPU capacity.', diagnostic: 'Rust Host measured 4600 MiB free; 5120 MiB required.' };
  const { elements, calls } = fixture({
    models: [{ id: 'qwen3.5:9b-q4_K_M', resident: false }],
    readResponse: () => ({ ...diagnostic, httpStatus: 409 }),
  });
  await new Promise((resolve) => setImmediate(resolve));
  await elements.get('#primary').handlers.click();
  assert.equal(calls.length, 1);
  const displayed = elements.get('#results').children[0].children[2].textContent;
  assert.equal(displayed, JSON.stringify(diagnostic, null, 2));
  assert.match(elements.get('#status').textContent, /see the full diagnostic above/);
  assert.match(elements.get('#results').children[0].children[0].textContent, /admission rejected/);
});
