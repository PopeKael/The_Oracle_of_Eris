const $ = s => document.querySelector(s), welcome = $('#welcome'), reading = $('#reading'), deck = $('#deck'), spread = $('#spread'), action = $('#action');
const ORACLE_ASSETS = window.ORACLE_ASSETS || { back: 'assets/cards/card-back.png', cards: {} };
const labels = ['PAST', 'PRESENT', 'FUTURE'], settingsKey = 'eris-settings', defaults = { mode: 'offline', endpoint: '', model: '', temperature: .8, maxTokens: 480 };
let phase = 'welcome', pool = [], picked = [], revealed = 0, context = {}, conversation = [], clock = {}, influences = null, lastProvider = 'Offline', lastMeta = '', originalUserMessage = '';
let config = { ...defaults };
try { const saved = JSON.parse(localStorage.getItem(settingsKey) || '{}'); config = { ...defaults, ...saved }; if ('apiKey' in saved) { delete config.apiKey; delete saved.apiKey; localStorage.setItem(settingsKey, JSON.stringify(saved)); } } catch { localStorage.removeItem(settingsKey); }
let externalConfigured = false, ariadneIntegrated = false, managedModels = [], managedCatalogueAvailable = false, managedSelectedModel = '', groqVerification = 'untested', interpreterActivity = '', hasActualInterpreter = false, lastManagedDiagnostic = '', lastManagedState = '', lastManagedModelStatus = null;
function unbiasedIndex(n) { const max = Math.floor(0x100000000 / n) * n, buf = new Uint32Array(1); do { crypto.getRandomValues(buf); } while (buf[0] >= max); return buf[0] % n; }
function shuffle(a) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = unbiasedIndex(i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function escapeHtml(text) { return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function stage(title, copy, phaseName) { $('#stageTitle').textContent = title; $('#stageCopy').textContent = copy; $('#phase').textContent = phaseName; }
function renderReadingContext() {
  const nameRow = $('#readingNameRow'), questionRow = $('#readingQuestionRow');
  nameRow.classList.toggle('hidden', !context.name); $('#readingName').textContent = context.name;
  questionRow.classList.toggle('hidden', !context.question); $('#readingQuestion').textContent = context.question;
  $('#readingContext').classList.toggle('hidden', !context.name && !context.question);
}
function interpreterSelection() {
  if (config.mode === 'ariadne') {
    const modelId = managedSelectedModel || config.model;
    const model = managedModels.find(item => item.id === modelId);
    if (!ariadneIntegrated) return { provider: 'Ariadne Local', model: modelId || 'Managed mode requires Workshop', evidence: 'Unavailable · open through Ariadne Workshop', state: 'unavailable' };
    if (!managedCatalogueAvailable) return { provider: 'Ariadne Local', model: modelId || 'Model catalogue unavailable', evidence: 'Unavailable · catalogue not verified', state: 'unavailable' };
    if (!model) return { provider: 'Ariadne Local', model: modelId || 'No compatible model selected', evidence: 'Unavailable · no installed chat model selected', state: 'unavailable' };
    const contextTokens = Number(model.resident_context_tokens);
    const contextLabel = model.resident && contextTokens > 0 ? ` · ${(contextTokens / 1024).toLocaleString()}K context` : '';
    return { provider: 'Ariadne Local', model: model.label || model.id, evidence: model.resident ? `Selected · Installed · Resident${contextLabel}` : 'Selected · Installed · Unloaded', state: model.resident ? 'resident' : 'installed' };
  }
  if (config.mode === 'external') {
    const evidence = !externalConfigured ? 'Unavailable · no Groq key configured' : groqVerification === 'verified' ? 'Configured · model verified by explicit test' : groqVerification === 'failed' ? 'Unavailable · last explicit test failed' : groqVerification === 'testing' ? 'Checking · explicit model test in progress' : 'Configured · connection not tested';
    return { provider: 'Groq Cloud', model: 'GPT-OSS 120B', evidence, state: !externalConfigured || groqVerification === 'failed' ? 'unavailable' : groqVerification === 'verified' ? 'ready' : groqVerification === 'testing' ? 'working' : 'configured' };
  }
  if (config.mode === 'local') {
    return { provider: 'Local AI', model: config.model || 'Model not specified', evidence: config.endpoint ? 'Selected · endpoint configured · not tested' : 'Unavailable · endpoint not configured', state: config.endpoint ? 'configured' : 'unavailable' };
  }
  return { provider: 'Offline', model: 'Built-in interpretation', evidence: 'Built-in · ready', state: 'ready' };
}
function updateInterpreterStatus() {
  const selected = interpreterSelection(), panel = $('#interpreterStatus');
  $('#interpreterTitle').textContent = selected.provider;
  $('#interpreterModel').textContent = selected.model;
  $('#interpreterEvidence').textContent = selected.evidence;
  $('#interpreterActual').textContent = interpreterActivity || (hasActualInterpreter ? `Actual interpreter · ${lastProvider}` : 'Actual interpreter · awaiting first reading');
  const state = interpreterActivity ? 'working' : (hasActualInterpreter && /offline fallback|unavailable/i.test(lastProvider) ? 'fallback' : selected.state);
  panel.dataset.state = state;
  panel.setAttribute('aria-label', `Selected ${selected.provider}, ${selected.model}. ${selected.evidence}. ${$('#interpreterActual').textContent}. Open interpreter settings.`);
}
function setInterpreterActivity(activity) { interpreterActivity = activity; updateInterpreterStatus(); }
function begin() { window.OracleSoundtrack?.setReadingDuck(false); context = { name: $('#name').value.trim(), question: $('#question').value.trim() }; renderReadingContext(); conversation = []; originalUserMessage = ''; influences = null; picked = []; revealed = 0; hasActualInterpreter = false; lastProvider = 'Offline'; lastMeta = ''; interpreterActivity = ''; updateInterpreterStatus(); clock = { startedAt: new Date().toISOString(), startedMono: performance.now(), selectionAt: [], selectionMono: [], revealAt: [], revealMono: [] }; welcome.classList.add('hidden'); reading.classList.remove('hidden'); phase = 'shuffle'; action.textContent = 'Shuffle the deck ✦'; stage('A little shuffle, then.', 'The cards know nothing of your question. That is between you and the pattern.', 'THE DECK IS WAITING'); }
function shuffleDeck() { clock.shuffledAt = new Date().toISOString(); clock.shuffledMono = performance.now(); phase = 'cut'; deck.animate([{ transform: 'rotate(0) translateY(0)' }, { transform: 'rotate(-12deg) translate(-90px,-8px)' }, { transform: 'rotate(8deg) translate(65px,4px)' }, { transform: 'rotate(0) translateY(0)' }], { duration: 1200, easing: 'ease-in-out' }); action.disabled = true; setTimeout(() => { action.disabled = false; action.textContent = 'Cut the deck'; stage('There. Much better.', 'A shuffle is just the universe admitting it could use a nudge. Cut where you please.', 'THE CARDS ARE SHUFFLED'); }, 1200); }
function cardBackMarkup() { return `<img class="back-image" src="${ORACLE_ASSETS.back}" alt="" loading="lazy" decoding="async">`; }
function fallbackMarkup(card, rotated = false) { return `<div class="placeholder-face${rotated ? ' rotated' : ''}"><span class="placeholder-frame" aria-hidden="true"></span><span class="placeholder-name">${escapeHtml(card.name)}</span><span class="placeholder-glyph" aria-hidden="true">${escapeHtml(card.glyph || '✳')}</span><span class="placeholder-caption">${escapeHtml(card.arcana === 'Major' ? `ARCANUM ${String(card.number).padStart(2, '0')}` : `${card.rank} · ${card.suit}`)}</span></div>`; }
function setViewer(src, title, reversed = false) { const image = $('#viewerImage'), placeholder = $('#viewerPlaceholder'); $('#viewerTitle').textContent = title; image.src = src; image.alt = `${title}${reversed ? ', reversed orientation' : ''}`; image.classList.toggle('rotated', reversed); image.dataset.rotation = reversed ? '180' : '0'; image.classList.remove('hidden'); placeholder.classList.add('hidden'); placeholder.classList.remove('rotated'); $('#cardViewer').showModal(); }
function showCard(card) { const src = ORACLE_ASSETS.cards[card.id]; if (src) { setViewer(src, card.name, card.flip); return; } const image = $('#viewerImage'), placeholder = $('#viewerPlaceholder'); $('#viewerTitle').textContent = card.name; image.classList.add('hidden'); placeholder.innerHTML = fallbackMarkup(card); placeholder.classList.toggle('rotated', card.flip); placeholder.dataset.rotation = card.flip ? '180' : '0'; placeholder.setAttribute('aria-label', `${card.name}${card.flip ? ', reversed' : ', upright'}`); placeholder.classList.remove('hidden'); $('#cardViewer').showModal(); }
function renderSelected() { spread.querySelectorAll('.position').forEach(el => el.remove()); picked.forEach((c, i) => { const slot = document.createElement('div'); slot.className = `position position-${i}`; slot.innerHTML = `<div class="card" data-index="${i}">${cardBackMarkup()}</div><div class="slot-label">${labels[i]}</div>`; spread.append(slot); }); }
function cutDeck() {
  if (!Array.isArray(window.TAROT_CARDS) || window.TAROT_CARDS.length !== 78) throw new Error('The 78-card deck data did not load. Check that cards.js is beside index.html.');
  clock.cutAt = new Date().toISOString(); clock.cutMono = performance.now();
  // A cryptographic Fisher–Yates draw; the Chaos Engine never participates in selection.
  const compactSpread = window.matchMedia('(max-width: 900px)').matches;
  pool = shuffle(window.TAROT_CARDS).slice(0, 12).map(c => ({ ...c, flip: unbiasedIndex(2) === 1 })); deck.classList.add('hidden'); phase = 'choose'; picked = []; spread.classList.add('selecting'); spread.style.setProperty('--choice-columns', compactSpread ? '4' : '6'); spread.style.setProperty('--choice-rows', compactSpread ? '3' : '2'); $('.table').classList.add('selecting'); spread.innerHTML = '';
  for (let n = 0; n < 12; n++) { const el = document.createElement('div'); el.className = 'card choice'; el.style.setProperty('--choice-tilt', `${(n % 5 - 2) * 2}deg`); el.innerHTML = cardBackMarkup(); el.title = 'Choose this card'; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', `Choose card ${n + 1} of 12`); el.onclick = () => choose(n, el); el.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(n, el); } }; $('#spread').append(el); }
  $('#action').classList.add('hidden'); stage('Choose three. Trust your hand.', 'One for what has been, one for what is, and one for what may yet unfold.', 'YOUR HAND ON THE DECK');
}
function choose(n, el) { if (phase !== 'choose' || picked.length >= 3) return; clock.selectionAt.push(new Date().toISOString()); clock.selectionMono.push(performance.now()); picked.push(pool[n]); el.classList.add('selected-choice'); el.tabIndex = -1; el.setAttribute('aria-hidden', 'true'); el.removeAttribute('role'); if (picked.length < 3) { $('#stageCopy').textContent = `${picked.length} of 3 chosen. Choose ${3 - picked.length} more.`; return; } phase = 'reveal'; spread.classList.remove('selecting'); $('.table').classList.remove('selecting'); spread.querySelectorAll('.choice').forEach(choice => choice.remove()); renderSelected(); action.classList.add('hidden'); stage('The pattern takes its shape.', 'Turn each card when you are ready. No hurry; time is mostly a rumour.', 'THREE CARDS · PAST / PRESENT / FUTURE'); [...spread.querySelectorAll('.position .card')].forEach((slot, i) => { slot.classList.add('dealt'); slot.style.cursor = 'pointer'; slot.setAttribute('role', 'button'); slot.tabIndex = 0; slot.setAttribute('aria-label', `Reveal the ${labels[i].toLowerCase()} card`); slot.onclick = () => reveal(slot, i); slot.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); reveal(slot, i); } }; }); }
function reveal(card, i) { if (card.classList.contains('revealed')) { showCard(picked[i], card); return; } clock.revealAt.push(new Date().toISOString()); clock.revealMono.push(performance.now()); const drawn = picked[i], src = ORACLE_ASSETS.cards[drawn.id]; card.classList.add('revealed'); card.tabIndex = 0; card.setAttribute('role', 'button'); card.setAttribute('aria-label', `${labels[i]}: ${drawn.name}, ${drawn.flip ? 'reversed' : 'upright'}. Open larger artwork.`); card.innerHTML = src ? `<img class="card-front${drawn.flip ? ' reversed' : ''}" src="${src}" alt="${escapeHtml(drawn.name)}${drawn.flip ? ', reversed' : ''}" decoding="async">` : fallbackMarkup(drawn, drawn.flip); const image = card.querySelector('.card-front'); if (image) image.onerror = () => { card.innerHTML = fallbackMarkup(drawn, drawn.flip); }; card.onclick = () => showCard(drawn, card); card.onkeydown = event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); showCard(drawn, card); } }; revealed++; if (revealed === 3) finishReading(); }
function cardPayload() { return picked.map((c, i) => ({ position: labels[i], name: c.name, orientation: c.flip ? 'reversed' : 'upright', keywords: c.keywords, meaning: c.flip ? c.reversed : c.meaning, arcana: c.arcana, suit: c.suit || '', number: c.number ?? null })); }
function elapsedIntervals(values) { return values.slice(1).map((n, i) => Math.max(0, Math.round(n - values[i]))); }
async function makeInfluences() {
  const selectElapsed = elapsedIntervals(clock.selectionMono), revealElapsed = elapsedIntervals(clock.revealMono);
  const temporal = { intervals: selectElapsed, revealIntervals: revealElapsed, shuffleToCutMs: Math.max(0, Math.round(clock.cutMono - clock.shuffledMono)), cardOrder: picked.map(c => c.id) };
  influences = await ChaosEngine.createInfluences({ name: context.name, cards: cardPayload(), temporal, seedMaterial: [clock.startedAt, clock.shuffledAt, clock.cutAt, clock.selectionAt, clock.revealAt, selectElapsed, revealElapsed, temporal.shuffleToCutMs] });
  clock = {}; // Raw wall-clock and monotonic timing is discarded after derivation.
}
function initialPrompt() { return `Original visitor name: ${context.name || 'anonymous'}\nOriginal question: ${context.question || 'general reading'}\nCards drawn locally (immutable): ${JSON.stringify(cardPayload())}\nDerived symbolic influences (arithmetic already performed by the application): ${JSON.stringify(influences)}\nThe timing values themselves are private and are not supplied.`; }
function addConversation(role, content) { conversation.push({ role, content: String(content).slice(-5000) }); if (conversation.length > 10) conversation = conversation.slice(-10); }
function offlineCard(card, pos, seedOffset) { const text = card.flip ? card.reversed : `${card.meaning} ${card.keywords.split(';')[0]} asks to be met with curiosity rather than certainty.`; const openers = [`For the ${pos.toLowerCase()}, ${card.name}${card.flip ? ' reversed' : ''} brings ${card.keywords.split(';')[0]} into view.`, `${card.name}${card.flip ? ' reversed' : ''} sits in the ${pos.toLowerCase()} place, where ${card.keywords.split(';')[0]} leaves its calling card.`, `In the ${pos.toLowerCase()}, ${card.name}${card.flip ? ' reversed' : ''} suggests a thread of ${card.keywords.split(';')[0]}.`]; return `${openers[(influences.seed + seedOffset) % openers.length]} ${text}`; }
function buildOffline(follow = '') { if (conversation.some(m => m.role === 'assistant')) { const focus = picked[(influences.seed + conversation.length) % picked.length]; const concern = follow || conversation.at(-1)?.content || 'that'; return `<p>${influences.style === 'tender' ? 'Let us handle this gently. ' : ''}About “${escapeHtml(concern)}”: I would look again at ${escapeHtml(focus.name)} in the ${escapeHtml(labels[picked.indexOf(focus)].toLowerCase())} place. Its thread of ${escapeHtml(focus.keywords.split(';')[0])} may be useful here, though it does not settle the matter for you.</p><p>My earlier reading still stands as one way to see the pattern; your new context may change which part deserves attention.</p>`; } const lines = picked.map((card, i) => `<p><b>${labels[i]} · ${escapeHtml(card.name)}${card.flip ? ' (reversed)' : ''}.</b> ${escapeHtml(offlineCard(card, labels[i], i))}</p>`).join(''); const question = follow || context.question; const style = influences?.style === 'tender' ? 'I will be gentle with this one: ' : influences?.style === 'philosophical' ? 'The useful question may be what this pattern lets you notice: ' : ''; return `${lines}<h3>The pattern between them</h3><p>${style}${question ? `You asked, “${escapeHtml(question)}.” ` : ''}${context.name ? `Then, ${escapeHtml(context.name)}, ` : 'Now, '}the story seems to move from ${escapeHtml(picked[0].keywords.split(';')[0])} through ${escapeHtml(picked[1].keywords.split(';')[0])} toward ${escapeHtml(picked[2].keywords.split(';')[0])}. That is a direction to consider, not a verdict from the heavens. The cards are excellent at making us look; they are rather less qualified to make decisions for us.</p><p class="hint">Offline reading · a prompt for reflection, never a fixed prediction.</p>`; }
function renderAnswer(answer, label, meta = '') { window.OracleSoundtrack?.setReadingDuck(true); const box = $('#readingText'); box.innerHTML = `<p class="eyebrow">ERIS CONSIDERS THE PATTERN · ${escapeHtml(label)}</p>${answer.split(/\n\n+/).map(p => `<p>${escapeHtml(p).replaceAll('\n', '<br>')}</p>`).join('')}${meta ? `<p class="hint">${escapeHtml(meta)}</p>` : ''}`; }
function renderOffline(answer, label = 'OFFLINE', meta = '') { window.OracleSoundtrack?.setReadingDuck(true); $('#readingText').innerHTML = `<p class="eyebrow">ERIS CONSIDERS THE PATTERN · ${escapeHtml(label)}</p>${answer}${meta ? `<p class="hint">${escapeHtml(meta)}</p>` : ''}`; }
function updateProvider(label, meta = '') { lastProvider = label; lastMeta = meta; hasActualInterpreter = true; interpreterActivity = ''; updateInterpreterStatus(); }
function behindVeil() { const d = influences?.symbolic?.name, f = influences?.symbolic?.lawOfFives; const rows = [];
  if (d?.supported) rows.push(`<p><b>Name calculation:</b> ${escapeHtml(d.original)} · ${d.letters.map(x => `${x.letter}=${x.value}`).join(' + ')} = ${d.total}; ${d.reductions.map(x => `${x.from}→${x.to}`).join('; ') || 'no reduction'} (${d.reductions.length} reductions); reduced ${d.reduced}; reversed ${d.reversed}.</p>`);
  else rows.push(`<p><b>Name calculation:</b> ${escapeHtml(d?.reason || 'No name supplied; anonymous reading.')}</p>`);
  if (f) rows.push(`<p><b>Law of Fives:</b> ${f.attempts.map(a => `L${a.level}: ${a.expression}`).join(' · ')}. Result: ${escapeHtml(f.relationship.expression)} (${f.relationship.method}); effort ${f.effort}/5 attempts.</p>`);
  const coincidences = influences.symbolic.coincidences; rows.push(`<p><b>Detected coincidences:</b> ${coincidences.length ? coincidences.map(c => `${escapeHtml(c.detail)}${c.direct ? ' Direct.' : ' Constructed.'}`).join(' ') : 'None detected.'}</p>`);
  rows.push(`<p><b>Selected narrative influences:</b> ${escapeHtml(influences.style)} tone; emphasis ${influences.emphasis + 1}/4; seed ${influences.seed}.</p><p><b>Actual interpreter:</b> ${escapeHtml(lastProvider)}${lastMeta ? ` · ${escapeHtml(lastMeta)}` : ''}.</p>`);
  if (lastManagedState) rows.push(`<p><b>Managed model status:</b> ${escapeHtml(lastManagedState)}.</p>`);
  if (lastManagedModelStatus) rows.push(`<p><b>Model when admission failed:</b> ${lastManagedModelStatus.installed ? 'installed' : 'not confirmed installed'} · ${lastManagedModelStatus.resident ? `resident${lastManagedModelStatus.resident_context_tokens ? ` at ${Number(lastManagedModelStatus.resident_context_tokens).toLocaleString()} tokens` : ''}` : 'not resident'} · not admitted.</p>`);
  if (lastManagedDiagnostic) rows.push(`<p><b>Ariadne Host diagnostic:</b> <code>${escapeHtml(lastManagedDiagnostic)}</code></p>`);
  const node = $('#veilDetails'); node.innerHTML = rows.join('');
}
function requestPayload() { return { mode: config.mode, name: context.name, question: context.question, cards: cardPayload(), influences, history: [{ role: 'user', content: originalUserMessage }, ...conversation.slice(-9)] }; }
function usageLabel(usage) { if (!usage) return ''; const total = usage.total_tokens, input = usage.prompt_tokens ?? usage.input_tokens, output = usage.completion_tokens ?? usage.output_tokens; const parts = []; if (total != null) parts.push(`${total} tokens`); else { if (input != null) parts.push(`${input} in`); if (output != null) parts.push(`${output} out`); } return parts.length ? `Usage: ${parts.join(' · ')}` : ''; }
async function prompts() { const names = ['eris-identity.md', 'eris-personality.md', 'eris-interpretation.md', 'eris-conversation.md', 'eris-examples.md']; return (await Promise.all(names.map(async name => { const r = await fetch(`prompts/${name}`); if (!r.ok) throw new Error(`Could not load ${name}.`); return r.text(); }))).join('\n\n'); }
let activeManagedRequest = null;
async function managedInterpret() {
  const requestId = crypto.randomUUID(), controller = new AbortController(); activeManagedRequest = { requestId, controller };
  $('#cancelManaged').classList.remove('hidden');
  try {
    const response = await fetch(oracleAriadneApi('api/oracle/read'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...requestPayload(), model: $('#managedModel').value, request_id: requestId }), signal: controller.signal });
    const data = await response.json(); if (!response.ok) { const error = new Error(data.error || `Ariadne returned HTTP ${response.status}.`); error.managedState = data.state || ''; error.diagnostic = data.diagnostic || ''; error.modelStatus = data.model_status || null; throw error; }
    const usage = data.usage ? `Usage: ${data.usage.prompt_eval_count || 0} in · ${data.usage.eval_count || 0} out` : '';
    const meta = `Generation: ${(data.duration_ms / 1000).toFixed(1)} sec${usage ? ` · ${usage}` : ''}${data.complete ? '' : ` · INCOMPLETE: ${data.completion_detail || 'The model stopped before completion.'}`}`;
    return { answer: data.answer, label: `${data.provider} · ${data.model}`, meta };
  } finally { if (activeManagedRequest?.requestId === requestId) activeManagedRequest = null; $('#cancelManaged').classList.add('hidden'); }
}
async function cancelManagedReading() {
  const active = activeManagedRequest; if (!active) return; $('#cancelManaged').disabled = true; $('#cancelManaged').textContent = 'Cancelling…';
  try { await fetch(oracleAriadneApi('api/oracle/cancel'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ request_id: active.requestId }) }); }
  catch { /* Closing the request below still stops the browser wait; Ariadne's server timeout is the final bound. */ }
  finally { active.controller.abort(); $('#cancelManaged').disabled = false; $('#cancelManaged').textContent = 'Cancel local reading'; }
}
async function localInterpret() { if (!config.endpoint) throw new Error('Local AI has no endpoint configured. Add a local chat-completions URL in Settings.'); const msgs = [{ role: 'system', content: await prompts() }, { role: 'user', content: originalUserMessage }, ...conversation.slice(-9)]; const body = { model: config.model || undefined, temperature: Number(config.temperature), max_tokens: Number(config.maxTokens), seed: influences.seed, messages: msgs }; let response = await fetch(config.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); if (response.status === 400) { body.seed = undefined; response = await fetch(config.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } if (!response.ok) throw new Error(`Local AI endpoint returned HTTP ${response.status}.`); const data = await response.json(), answer = data.choices?.[0]?.message?.content; if (!answer) throw new Error('Local AI returned an empty response.'); return { answer, label: `Local AI · ${config.model || 'configured model'}` }; }
async function interpret() {
  const started = performance.now();
  lastManagedDiagnostic = ''; lastManagedState = ''; lastManagedModelStatus = null;
  if (config.mode === 'offline') { const answer = buildOffline(); renderOffline(answer); updateProvider('Offline'); addConversation('assistant', answer.replace(/<[^>]+>/g, ' ')); behindVeil(); return; }
  setInterpreterActivity(config.mode === 'ariadne' ? 'Loading or generating · Ariadne request in progress' : 'Generating · request in progress');
  try {
    let result;
    if (config.mode === 'local') result = await localInterpret();
    else if (config.mode === 'ariadne') result = await managedInterpret();
    else if (config.mode === 'external') { if (!externalConfigured) throw new Error('Groq is not configured on this computer. Select Offline or configure your own key in the README instructions.'); const response = await fetch(`${oracleApiBase()}/api/interpret`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(requestPayload()) }); const data = await response.json(); if (!response.ok) throw new Error(data.error || `The Oracle server returned HTTP ${response.status}.`); const duration = data.duration_ms ?? Math.round(performance.now() - started), usage = usageLabel(data.usage); result = { answer: data.answer, label: `${data.provider} · ${data.model}`, meta: `Generation: ${(duration / 1000).toFixed(1)} sec${usage ? ` · ${usage}` : ''}` }; }
    else throw new Error('Unknown AI mode selected.');
    renderAnswer(result.answer, result.label, result.meta || ''); updateProvider(result.label, result.meta || ''); addConversation('assistant', result.answer); behindVeil();
  } catch (error) { if (config.mode === 'ariadne' && error?.name === 'AbortError') { renderOffline('<p>The local reading was cancelled. Your three cards remain unchanged; the Oracle made no interpretation.</p>', 'CANCELLED'); updateProvider('Cancelled by reader'); behindVeil(); return; } const reason = error instanceof Error ? error.message : 'Unexpected connection error.'; const managed = config.mode === 'ariadne'; lastManagedDiagnostic = managed && error instanceof Error ? error.diagnostic || '' : ''; lastManagedState = managed ? (error.managedState || 'unavailable') : ''; lastManagedModelStatus = managed && error instanceof Error ? error.modelStatus || null : null; const answer = buildOffline(); const label = `${config.mode === 'external' ? 'Groq' : managed ? 'Ariadne-managed local AI' : 'Local AI'} unavailable · Offline fallback`; const meta = managed ? reason : `The requested AI could not complete the reading. Reason: ${reason}`; renderOffline(answer, label, meta); updateProvider('Offline fallback', reason); addConversation('assistant', answer.replace(/<[^>]+>/g, ' ')); behindVeil(); }
}
async function finishReading() { phase = 'done'; $('#reset').classList.remove('hidden'); $('#readingText').classList.remove('hidden'); $('#followup').classList.remove('hidden'); $('#behindVeil').classList.remove('hidden'); $('#readingText').innerHTML = '<p class="eyebrow">ERIS CONSIDERS THE PATTERN</p><h3>Let us see what trouble the truth is making.</h3><p class="hint">A moment, while the Oracle considers the cards…</p>'; await makeInfluences(); originalUserMessage = initialPrompt(); await interpret(); }
function ask() { const q = $('#followQuestion').value.trim(); if (!q || phase !== 'done') return; addConversation('user', q); $('#followQuestion').value = ''; $('#readingText').innerHTML = '<p class="hint">Eris leans toward the candlelight…</p>'; interpret(); }
function modeLabel(mode = config.mode) { return mode === 'external' ? 'Groq · openai/gpt-oss-120b' : mode === 'local' ? `Local AI · ${config.model || 'model not set'}` : mode === 'ariadne' ? `Ariadne-managed local AI · ${$('#managedModel').value || 'choose a model'}` : 'Offline · built-in interpretation'; }
function modeChanged() { const mode = $('#mode').value; $('#externalNotice').classList.toggle('hidden', mode !== 'external'); $('#localFields').classList.toggle('hidden', mode !== 'local'); $('#managedFields').classList.toggle('hidden', mode !== 'ariadne'); $('#externalUnavailable').classList.toggle('hidden', mode !== 'external' || externalConfigured); $('#activeMode').textContent = modeLabel(mode); }
function oracleApiBase() { return '.'; }
function oracleAriadneApi(path) { return new URL(`../../${path}`, location.href).pathname; }
async function loadManagedModels() { const status = $('#managedModelStatus'); try {
  const response = await fetch(oracleAriadneApi('api/oracle/models'), { cache: 'no-store' }), data = await response.json();
  if (!response.ok || data.ok !== true || !Array.isArray(data.models)) throw new Error(data.detail || 'Ariadne model catalogue unavailable.');
  managedCatalogueAvailable = true; managedModels = data.models; const select = $('#managedModel');
  select.replaceChildren(...managedModels.map(item => { const option = document.createElement('option'); option.value = item.id; option.textContent = `${item.label}${item.resident ? ' · RESIDENT' : ''}`; return option; }));
  const preferred = config.model && managedModels.some(item => item.id === config.model) ? config.model : data.preferred_model;
  if (preferred && managedModels.some(item => item.id === preferred)) select.value = preferred;
  managedSelectedModel = select.value;
  updateManagedModelStatus();
  if (!managedModels.length) { $('#mode option[value="ariadne"]').disabled = true; status.textContent = 'Ariadne reported no installed compatible chat models. No model will be downloaded.'; if (config.mode === 'ariadne') config.mode = 'offline'; }
  updateInterpreterStatus();
} catch (error) { managedCatalogueAvailable = false; $('#managedModel').replaceChildren(); $('#mode option[value="ariadne"]').disabled = true; status.textContent = error.message || 'Ariadne model catalogue unavailable.'; if (config.mode === 'ariadne') config.mode = 'offline'; updateInterpreterStatus(); } }
function updateManagedModelStatus() { const selected = managedModels.find(item => item.id === $('#managedModel').value); const status = $('#managedModelStatus');
  status.textContent = selected?.resident ? (selected.resident_context_tokens ? `Resident at ${Number(selected.resident_context_tokens).toLocaleString()} tokens. Ariadne still verifies full-GPU residency, resources and an inference lease for every reading.` : 'Resident model detected; its context is unavailable. Ariadne must still verify its profile and an inference lease for every reading.') : 'Installed models are not preloaded by Oracle. Ariadne admits only a verified compatible profile; no automatic calibration, model download or transition is requested.';
  updateInterpreterStatus();
}
async function refreshStatus() { try {
  ariadneIntegrated = new URLSearchParams(location.search).get('ariadne') === '1'; const option = $('#mode option[value="ariadne"]'); option.hidden = !ariadneIntegrated; option.disabled = !ariadneIntegrated;
  $('#mode option[value="local"]').disabled = ariadneIntegrated;
  if (ariadneIntegrated) { await loadManagedModels(); if (config.mode === 'local') config.mode = 'offline'; } else if (config.mode === 'ariadne') config.mode = 'offline';
  const response = await fetch(`${oracleApiBase()}/api/status`, { cache: 'no-store' }); if (!response.ok) throw new Error(); const status = await response.json();
  externalConfigured = !!status.external_configured; $('#connectionStatus').textContent = externalConfigured ? 'Groq configured · connection not yet tested' : 'Groq not configured · external inference disabled';
  $('#mode option[value="external"]').disabled = !externalConfigured; $('#testGroq').disabled = !externalConfigured; $('#externalUnavailable').classList.toggle('hidden', externalConfigured);
  if (!externalConfigured && config.mode === 'external') config.mode = 'offline'; modeChanged(); updateInterpreterStatus();
} catch { $('#connectionStatus').textContent = 'Project server status unavailable'; $('#mode option[value="external"]').disabled = true; $('#testGroq').disabled = true; if (config.mode === 'external' || config.mode === 'ariadne') config.mode = 'offline'; modeChanged(); updateInterpreterStatus(); } }
async function testGroq() { const status = $('#connectionStatus'); groqVerification = 'testing'; status.textContent = 'Checking Groq key and model access… This does not generate a reading.'; updateInterpreterStatus(); $('#testGroq').disabled = true; try { const response = await fetch(`${oracleApiBase()}/api/groq/test`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), data = await response.json(); if (!response.ok) throw new Error(data.error || `Test failed (HTTP ${response.status}).`); if (!data.model_available) throw new Error(`Groq accepted the key, but ${data.model} is not available to this project.`); groqVerification = 'verified'; status.textContent = `Groq key accepted · ${data.model} available · ${(data.duration_ms / 1000).toFixed(1)} sec · no completion generated`; } catch (error) { groqVerification = 'failed'; status.textContent = `Groq connection failed: ${error.message || 'Unexpected error.'}`; } finally { $('#testGroq').disabled = !externalConfigured; updateInterpreterStatus(); } }
function buildGallery() { const grid = $('#galleryGrid'); if (grid.childElementCount) return; window.TAROT_CARDS.filter(card => card.arcana === 'Major').forEach(card => { const src = ORACLE_ASSETS.cards[card.id]; const button = document.createElement('button'); button.type = 'button'; button.className = 'gallery-card'; button.setAttribute('aria-label', `Enlarge ${card.name}`); button.innerHTML = src ? `<img src="${src}" alt="${escapeHtml(card.name)} tarot card" loading="lazy" decoding="async"><span>${escapeHtml(card.name)}</span>` : `${fallbackMarkup(card)}<span>${escapeHtml(card.name)}</span>`; const image = button.querySelector('img'); if (image) image.onerror = () => { image.replaceWith(Object.assign(document.createElement('div'), { className: 'gallery-fallback', innerHTML: fallbackMarkup(card) })); }; button.onclick = () => src ? setViewer(src, card.name) : showCard(card, button); grid.append(button); }); }
$('#galleryToggle').onclick = () => { const gallery = $('#deckGallery'); if (!gallery.classList.contains('hidden')) return; buildGallery(); welcome.classList.add('hidden'); reading.classList.add('hidden'); gallery.classList.remove('hidden'); $('#galleryBack').focus(); };
$('#galleryBack').onclick = () => { $('#deckGallery').classList.add('hidden'); if (phase === 'welcome') welcome.classList.remove('hidden'); else reading.classList.remove('hidden'); $('#galleryToggle').focus(); };
$('#viewerClose').onclick = () => $('#cardViewer').close();
$('#viewerRotate').onclick = () => { const image = $('#viewerImage'), placeholder = $('#viewerPlaceholder'); const target = image.classList.contains('hidden') ? placeholder : image; const rotated = target.dataset.rotation !== '180'; target.dataset.rotation = rotated ? '180' : '0'; target.classList.toggle('rotated', rotated); if (target === image) image.alt = `${$('#viewerTitle').textContent}${rotated ? ', rotated 180 degrees' : ''}`; else placeholder.setAttribute('aria-label', `${$('#viewerTitle').textContent}${rotated ? ', rotated 180 degrees' : ''}`); };
$('#cardViewer').addEventListener('click', event => { if (event.target === $('#cardViewer')) $('#cardViewer').close(); });
action.onclick = () => { if (phase === 'shuffle') shuffleDeck(); else if (phase === 'cut') { try { cutDeck(); } catch (error) { console.error('Could not lay out the selection cards.', error); action.disabled = false; action.textContent = 'Try the cut again'; stage('The cut could not be completed.', error.message || 'Refresh the chamber and try again.', 'A SMALL INTERRUPTION'); } } };
$('#cancelManaged').onclick = cancelManagedReading; $('#begin').onclick = begin; $('#reset').onclick = () => location.reload(); $('#ask').onclick = ask; $('#followQuestion').addEventListener('keydown', e => { if (e.key === 'Enter') ask(); });
$('#managedModel').addEventListener('change', updateManagedModelStatus);
const returnWorkshop = $('#returnWorkshop'), exitOracle = $('#exitOracle');
function confirmLeaveOracle() { return (phase !== 'welcome' || activeManagedRequest) ? window.confirm('Leaving now will discard this in-progress reading from the page. Continue?') : true; }
returnWorkshop.onclick = async event => { if (!confirmLeaveOracle()) { event.preventDefault(); return; } window.OracleSoundtrack?.stop(); if (activeManagedRequest) { event.preventDefault(); await cancelManagedReading(); location.assign(returnWorkshop.href); } };
exitOracle.onclick = async () => {
  if (!confirmLeaveOracle()) return;
  if (!ariadneIntegrated) { window.alert('Ariadne lifecycle controls are available only when opened from Workshop.'); return; }
  window.OracleSoundtrack?.stop();
  exitOracle.disabled = true; exitOracle.textContent = 'STOPPING…';
  try {
    const response = await fetch(oracleAriadneApi('api/oracle/stop'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const result = await response.json();
    if (!response.ok || !result.ok) window.alert(result.message || 'Ariadne could not stop this Oracle instance. It may be running independently.');
    location.assign(returnWorkshop.href);
  } catch (error) {
    window.alert(`Ariadne could not confirm shutdown: ${error.message || 'connection failed'}. Returning to Workshop; the Oracle may still be running.`);
    location.assign(returnWorkshop.href);
  }
};
function exposeAriadneNavigation() {
  ariadneIntegrated = new URLSearchParams(location.search).get('ariadne') === '1';
  returnWorkshop.classList.toggle('hidden', !ariadneIntegrated);
  exitOracle.classList.toggle('hidden', !ariadneIntegrated);
}
function openSettings() { $('#mode').value = config.mode; $('#endpoint').value = config.endpoint; $('#model').value = config.model; $('#managedModel').value = managedModels.some(item => item.id === config.model) ? config.model : managedSelectedModel; $('#temperature').value = config.temperature; $('#maxTokens').value = config.maxTokens; modeChanged(); $('#settings').showModal(); }
$('#settingsBtn').onclick = openSettings; $('#interpreterStatus').onclick = openSettings; $('#settings').addEventListener('close', updateInterpreterStatus);
$('#mode').onchange = modeChanged; $('#managedModel').onchange = () => { updateManagedModelStatus(); $('#activeMode').textContent = modeLabel(); }; $('#testGroq').onclick = testGroq; $('#settings form').onsubmit = () => { config = { mode: $('#mode').value, endpoint: $('#endpoint').value.trim(), model: $('#mode').value === 'ariadne' ? $('#managedModel').value : $('#model').value.trim(), temperature: $('#temperature').value, maxTokens: $('#maxTokens').value }; if (config.mode === 'ariadne') managedSelectedModel = config.model; if (config.mode === 'external' && !externalConfigured) config.mode = 'offline'; localStorage.setItem(settingsKey, JSON.stringify(config)); $('#activeMode').textContent = modeLabel(); updateInterpreterStatus(); };
exposeAriadneNavigation(); updateInterpreterStatus(); refreshStatus();
