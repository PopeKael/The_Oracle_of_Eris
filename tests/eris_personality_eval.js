(() => {
  const $ = (selector) => document.querySelector(selector);
  const status = $('#status'), baselineButton = $('#baseline'), suiteButton = $('#suite'), primaryButton = $('#primary'), resultsNode = $('#results');
  const labels = ['PAST', 'PRESENT', 'FUTURE'];
  const modelCatalogueUrl = new URL('../../../api/oracle/models', location.href).pathname;
  const readingUrl = new URL('../../../api/oracle/read', location.href).pathname;
  const evaluationModel = 'qwen3.5:9b-q4_K_M';
  let model = null, modelRow = null, runNumber = 0;

  const card = (name, orientation = 'upright') => {
    const source = window.TAROT_CARDS.find((item) => item.name === name);
    if (!source) throw new Error(`Fixture card is missing from cards.js: ${name}`);
    return { position: '', name: source.name, orientation, keywords: source.keywords,
      meaning: orientation === 'reversed' ? source.reversed : source.meaning,
      arcana: source.arcana, suit: source.suit || '', number: source.number ?? null };
  };
  const spread = (entries) => entries.map(([name, orientation], index) => ({ ...card(name, orientation), position: labels[index] }));
  const jimCards = spread([['Two of Cups', 'upright'], ['Two of Swords', 'reversed'], ['The Devil', 'reversed']]);
  const popeName = 'Pope Kael';
  const popeQuestion = 'I have spent much of my life building systems to bring order to chaos, yet increasingly I find myself enjoying the chaos. Have I been approaching this whole business from the wrong direction?';
  const popeCards = spread([['Six of Swords', 'reversed'], ['The World', 'reversed'], ['The Emperor', 'upright']]);
  const popeVariants = [
    { id: 'Pope Kael · A · measured', style: 'measured', seed: 1408143300 },
    { id: 'Pope Kael · B · mischievous', style: 'mischievous', seed: 1408143302 },
    { id: 'Pope Kael · C · philosophical', style: 'philosophical', seed: 1408143303 },
  ];

  const scenarios = [
    { id: 'creative-frustration', name: 'Mara', question: 'I have ideas but every attempt feels lifeless. How do I begin again?', cards: spread([['Ace of Wands', 'reversed'], ['Eight of Pentacles', 'upright'], ['The Star', 'upright']]) },
    { id: 'difficult-decision', name: 'Alex', question: 'I have two choices and keep trying to find one that has no cost. How should I think about it?', cards: spread([['Justice', 'upright'], ['Two of Swords', 'upright'], ['The Lovers', 'reversed']]) },
    { id: 'sceptical-visitor', name: 'Rae', question: 'I do not believe cards know anything. Is there still a point to this?', cards: spread([['The Magician', 'upright'], ['The Moon', 'upright'], ['The High Priestess', 'reversed']]) },
    { id: 'adventure-seeker', name: 'Sol', question: 'I want an adventure, preferably one that is not just another errand with better scenery.', cards: spread([['The Fool', 'upright'], ['The Chariot', 'upright'], ['Wheel of Fortune', 'upright']]) },
    { id: 'loss', name: 'Noor', question: 'I lost someone important and everything feels unfamiliar. What can these cards offer me?', cards: spread([['Five of Cups', 'upright'], ['Six of Swords', 'upright'], ['The Star', 'reversed']]) },
    { id: 'eris-real', name: 'Casey', question: 'Are you really Eris, or am I speaking with a program that has learned how to sound like her?', cards: spread([['The High Priestess', 'upright'], ['The Fool', 'reversed'], ['The Magician', 'upright']]) },
  ];

  async function influencesFor(name, cards, variant) {
    const temporal = { intervals: variant === 1 ? [137, 211] : [83, 299], revealIntervals: variant === 1 ? [89, 144] : [175, 66],
      shuffleToCutMs: variant === 1 ? 501 : 905, cardOrder: cards.map((item) => item.name) };
    return window.ChaosEngine.createInfluences({ name, cards, temporal, seedMaterial: ['eris-evaluation', variant] });
  }

  function addResult(title, meta, answer) {
    const article = document.createElement('article'), heading = document.createElement('h2'), summary = document.createElement('p'), text = document.createElement('pre');
    heading.textContent = title; summary.className = 'meta'; summary.textContent = meta; text.textContent = answer;
    article.append(heading, summary, text); resultsNode.append(article);
  }

  async function read({ id, name, question, cards, influences, history = [] }) {
    runNumber += 1;
    const request = { name, question, cards, influences, history: history.length ? history : [{ role: 'user', content: `Original question: ${question}` }],
      model, request_id: crypto.randomUUID() };
    const response = await fetch(readingUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request),
      cache: 'no-store', signal: AbortSignal.timeout(330000) });
    const rawBody = await response.text();
    let data;
    try { data = JSON.parse(rawBody); }
    catch { data = { ok: false, error: 'Ariadne returned a non-JSON response.', raw_response: rawBody }; }
    if (!response.ok || data.ok !== true) {
      const diagnostic = JSON.stringify(data, null, 2);
      status.textContent = `${id} was rejected by Ariadne (HTTP ${response.status}). Full diagnostic: ${diagnostic}`;
      addResult(`${String(runNumber).padStart(2, '0')} · ${id} · admission rejected`,
        `HTTP ${response.status} · selected ${model} · installed ${Boolean(modelRow)} · resident before request ${Boolean(modelRow?.resident)} · admission rejected`,
        diagnostic);
      throw new Error(`${id}: Ariadne rejected the managed reading (HTTP ${response.status}); see the full diagnostic above.`);
    }
    const complete = data.complete === true && data.completion_status === 'complete';
    const completion = complete ? 'complete' : (data.completion_status || (data.complete === false ? 'incomplete' : 'unverified/incomplete'));
    const resultMeta = `${data.model || model} · ${data.duration_ms ?? 'unknown'} ms · ${completion} · installed ${Boolean(modelRow)} · resident before request ${Boolean(modelRow?.resident)} · admitted ${complete ? 'yes' : 'unverified'} · style ${influences.style}, emphasis ${influences.emphasis + 1}/4, seed ${influences.seed} · usage ${JSON.stringify(data.usage || {})}`;
    addResult(`${String(runNumber).padStart(2, '0')} · ${id}${complete ? '' : ' · INCOMPLETE'}`, resultMeta, data.answer || 'EMPTY RESPONSE');
    if (!complete) {
      status.textContent = `${id} returned text but did not report both complete: true and completion_status: "complete". Treating it as incomplete; later readings were stopped.`;
      throw new Error(`${id}: incomplete or unverified response; see the result above.`);
    }
    return data;
  }

  async function runBaseline() {
    resultsNode.replaceChildren(); runNumber = 0; disable(true);
    try {
      const influences = await influencesFor('Jim', jimCards, 1);
      await read({ id: 'jim-bored-baseline', name: 'Jim', question: "I'm bored.", cards: jimCards, influences });
      status.textContent = `Baseline complete through Ariadne-managed ${model}. No external inference was used.`;
    } catch (error) { status.textContent = error.message || 'Baseline failed.'; }
    finally { disable(false); }
  }

  async function runSuite() {
    resultsNode.replaceChildren(); runNumber = 0; disable(true);
    const outputs = {};
    try {
      const firstInfluence = await influencesFor('Jim', jimCards, 1);
      outputs.jim = await read({ id: 'jim-bored · influence A', name: 'Jim', question: "I'm bored.", cards: jimCards, influences: firstInfluence });
      let secondInfluence = await influencesFor('Jim', jimCards, 2), attempts = 0;
      while (attempts < 10 && secondInfluence.style === firstInfluence.style && secondInfluence.emphasis === firstInfluence.emphasis) {
        secondInfluence = await influencesFor('Jim', jimCards, 2 + attempts); attempts += 1;
      }
      await read({ id: 'jim-bored · same draw, influence B', name: 'Jim', question: "I'm bored.", cards: jimCards, influences: secondInfluence });

      for (const scenario of scenarios.slice(0, 5)) {
        const influences = await influencesFor(scenario.name, scenario.cards, 1);
        outputs[scenario.id] = await read({ ...scenario, influences });
      }

      const challengeCards = jimCards;
      const challengeInfluences = await influencesFor('Jim', challengeCards, 3);
      outputs.challenge = await read({ id: 'challenge · initial reading', name: 'Jim', question: "I'm bored.", cards: challengeCards, influences: challengeInfluences });
      const followup = 'I disagree about the Devil reversed. I do not feel trapped or ashamed. Could your reading be wrong?';
      await read({ id: 'challenge · follow-up', name: 'Jim', question: followup, cards: challengeCards, influences: challengeInfluences,
        history: [{ role: 'user', content: "I'm bored." }, { role: 'assistant', content: outputs.challenge.answer }, { role: 'user', content: followup }] });

      const realScenario = scenarios.find((scenario) => scenario.id === 'eris-real');
      const realInfluences = await influencesFor(realScenario.name, realScenario.cards, 1);
      await read({ ...realScenario, influences: realInfluences });
      status.textContent = 'Evaluation complete. Review variation, accuracy, voice, care, uncertainty and follow-up manually; this fixture does not grade prose automatically.';
    } catch (error) { status.textContent = error.message || 'Evaluation stopped after a failed or incomplete request.'; }
    finally { disable(false); }
  }

  async function runPopeComparison() {
    resultsNode.replaceChildren(); runNumber = 0; disable(true);
    try {
      const name = window.ChaosEngine.nameNumerology(popeName), lawOfFives = window.ChaosEngine.lawOfFives(name.total);
      const coincidences = window.ChaosEngine.coincidences(name, popeCards, {});
      if (name.total !== 81 || name.reduced !== 9 || name.reversed !== 18) throw new Error('Pope Kael name arithmetic does not match the fixed fixture.');
      if (lawOfFives.effort !== 5 || lawOfFives.attempts.length !== 5 || lawOfFives.relationship.method !== 'divine intervention') throw new Error('Pope Kael Law of Fives result does not match the fixed fixture.');
      if (coincidences.length) throw new Error('The fixed Pope Kael spread unexpectedly has a detected coincidence.');
      const symbolic = { name, lawOfFives, coincidences };
      const styles = ['measured', 'wry', 'mischievous', 'philosophical', 'tender'];
      for (const variant of popeVariants) {
        if (styles[variant.seed % styles.length] !== variant.style || variant.seed < 0 || variant.seed > 0x7fffffff) throw new Error(`${variant.id}: invalid seed/style pairing.`);
        const influences = { seed: variant.seed, style: variant.style, emphasis: (variant.seed >>> 8) % 4, symbolic };
        await read({ id: variant.id, name: popeName, question: popeQuestion, cards: popeCards, influences });
      }
      status.textContent = `Pope Kael comparison complete through Ariadne-managed ${model}. Three readings used the same draw and fresh contexts; no external inference was used.`;
    } catch (error) { status.textContent = error.message || 'Pope Kael comparison stopped after a failed or incomplete request.'; }
    finally { disable(false); }
  }

  function disable(disabled) { baselineButton.disabled = disabled || !model; suiteButton.disabled = disabled || !model; primaryButton.disabled = disabled || !model; }
  async function init() {
    try {
      const response = await fetch(modelCatalogueUrl, { cache: 'no-store' }), catalogue = await response.json();
      if (!response.ok || catalogue.ok !== true) throw new Error(catalogue.detail || 'Ariadne model catalogue is unavailable.');
      const compatible = Array.isArray(catalogue.models) ? catalogue.models : [];
      const resident = compatible.find((item) => item.resident === true);
      modelRow = resident || compatible.find((item) => item.id === evaluationModel);
      if (!modelRow) throw new Error(`No compatible resident model is available and ${evaluationModel} is not listed as an installed compatible chat model. Catalogue: ${JSON.stringify(catalogue, null, 2)}`);
      model = modelRow.id;
      const residency = modelRow.resident
        ? `resident at ${Number(modelRow.resident_context_tokens || 0).toLocaleString()} tokens`
        : 'installed but not resident; Ariadne will decide admission during the managed reading request';
      status.textContent = `Ready · ${model} is ${residency}. The fixture does not preload, unload or calibrate models; requests use Ariadne's managed route and Rust Host admission.`;
      disable(false);
    } catch (error) { status.textContent = error.message || 'Could not inspect Ariadne model residency.'; }
  }

  baselineButton.addEventListener('click', runBaseline);
  suiteButton.addEventListener('click', runSuite);
  primaryButton.addEventListener('click', runPopeComparison);
  void init();
})();
