/* Local symbolic calculations. This module never selects or changes cards. */
(() => {
  const ordinal = Object.freeze({ id: "english-ordinal", supports: text => /^[A-Za-z\s'-]+$/.test(text) });
  const reduce = value => {
    const steps = [];
    let current = Math.abs(value);
    while (current >= 10) {
      const digits = String(current).split("").map(Number);
      const next = digits.reduce((sum, digit) => sum + digit, 0);
      steps.push({ from: current, digits, to: next });
      current = next;
    }
    return { value: current, steps };
  };
  function nameNumerology(name) {
    const original = name || "";
    if (!original.trim()) return { system: ordinal.id, original, supported: false, reason: "No name supplied." };
    if (!ordinal.supports(original)) return { system: ordinal.id, original, supported: false, reason: "English ordinal mapping supports Latin letters only." };
    const letters = [...original.toUpperCase()].filter(c => c >= "A" && c <= "Z").map(letter => ({ letter, value: letter.charCodeAt(0) - 64 }));
    const total = letters.reduce((sum, item) => sum + item.value, 0);
    const reduction = reduce(total);
    return { system: ordinal.id, original, supported: true, letters, total, reductions: reduction.steps, reduced: reduction.value, reversed: Number(String(total).split("").reverse().join("")) };
  }
  function lawOfFives(value) {
    const n = Math.abs(Math.trunc(value));
    const reduction = reduce(n);
    const attempts = [];
    attempts.push({ level: 1, method: "direct", expression: n === 5 ? `${n} = 5` : `${n} ≠ 5`, result: n === 5 ? 5 : null });
    if (attempts.at(-1).result === 5) return { value: n, reductions: reduction.steps, attempts, relationship: attempts[0], effort: 1 };
    attempts.push({ level: 2, method: "multiple", expression: n !== 0 && n % 5 === 0 ? `${n} = ${n / 5} × 5` : `${n} is not a non-zero multiple of 5`, result: n !== 0 && n % 5 === 0 ? 5 : null });
    if (attempts.at(-1).result === 5) return { value: n, reductions: reduction.steps, attempts, relationship: attempts.at(-1), effort: 2 };
    attempts.push({ level: 3, method: "digit reduction", expression: [...reduction.steps.map(s => `${s.from} → ${s.to}`), reduction.value === 5 ? `${reduction.value} = 5` : `reduces to ${reduction.value}`].join("; "), result: reduction.value === 5 ? 5 : null });
    if (attempts.at(-1).result === 5) return { value: n, reductions: reduction.steps, attempts, relationship: attempts.at(-1), effort: 3 };
    const digits = String(n).split("").map(Number), reversed = Number(digits.slice().reverse().join(""));
    const candidates = [
      { expression: `${reduction.value} − ${reduction.steps.length} = ${reduction.value - reduction.steps.length}`, result: reduction.value - reduction.steps.length, method: "reduced value minus reduction count" },
      { expression: `${reversed} − ${n} = ${reversed - n}`, result: reversed - n, method: "reversal difference" },
      { expression: `${digits.reduce((a, b) => a + b, 0)} − ${reduction.steps.length} = ${digits.reduce((a, b) => a + b, 0) - reduction.steps.length}`, result: digits.reduce((a, b) => a + b, 0) - reduction.steps.length, method: "digit sum minus reduction count" },
      { expression: `${n} mod 5 = ${n % 5}`, result: n % 5, method: "remainder" }
    ];
    const creative = candidates.find(candidate => candidate.result === 5) || candidates.slice().sort((a, b) => Math.abs(a.result - 5) - Math.abs(b.result - 5))[0];
    attempts.push({ level: 4, ...creative, result: creative.result === 5 ? 5 : null });
    if (attempts.at(-1).result === 5) return { value: n, reductions: reduction.steps, attempts, relationship: attempts.at(-1), effort: 4 };
    if (!attempts.some(a => a.result === 5)) attempts.push({ level: 5, method: "divine intervention", expression: "four bounded calculations failed; five attempts were made", result: null });
    return { value: n, reductions: reduction.steps, attempts, relationship: attempts.at(-1), effort: 5 };
  }
  const rankNumber = card => {
    if (Number.isInteger(card.number)) return card.number;
    const major = String(card.name || "").match(/^([IVXLCDM]+)\s*[·.-]?\s/);
    if (major) { const map = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }; return [...major[1]].reduce((total, c, i, a) => total + (map[c] < (map[a[i + 1]] || 0) ? -map[c] : map[c]), 0); }
    const ranks = { ace: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, page: 11, knight: 12, queen: 13, king: 14 };
    const match = String(card.name || "").match(/^(\w+)/); return ranks[(match?.[1] || "").toLowerCase()] ?? null;
  };
  function coincidences(name, cards, temporal) {
    const found = [], numbers = cards.map(rankNumber);
    if (name?.supported) for (const card of cards) { const number = rankNumber(card); if (card.arcana === "Major" && number !== null && (number === name.total || number === name.reduced)) found.push({ kind: "direct name/card", direct: true, detail: `Name total ${name.total}, reduced ${name.reduced}; ${card.name} carries Major Arcana number ${number}.` }); }
    const byRank = new Map(); cards.forEach((card, i) => { const rank = numbers[i]; if (rank !== null) byRank.set(rank, [...(byRank.get(rank) || []), card.name]); });
    for (const [rank, names] of byRank) if (names.length > 1) found.push({ kind: "repeated rank", direct: true, detail: `${names.join(" and ")} share rank ${rank}.` });
    const suits = cards.map(c => c.suit).filter(Boolean); const repeatedSuit = [...new Set(suits)].filter(s => suits.filter(x => x === s).length > 1);
    repeatedSuit.forEach(s => found.push({ kind: "repeated suit", direct: true, detail: `${s} appears ${suits.filter(x => x === s).length} times.` }));
    [5, 23].forEach(n => { const matching = cards.filter(c => rankNumber(c) === n); if (matching.length) found.push({ kind: `sacred number ${n}`, direct: true, detail: `${matching.map(c => c.name).join(", ")} has number ${n}.` }); });
    const flips = cards.filter(c => c.orientation === "reversed").length;
    if (flips === 0 || flips === cards.length) found.push({ kind: "orientation distribution", direct: true, detail: `All ${cards.length} cards are ${flips ? "reversed" : "upright"}.` });
    const intervals = temporal?.intervals || [];
    const repeatedInterval = intervals.find((value, index) => intervals.indexOf(value) !== index);
    if (repeatedInterval !== undefined) found.push({ kind: "repeated interval", direct: true, detail: "Two card-selection intervals were the same length." });
    if (intervals.some(n => n > 0 && n % 5 === 0)) found.push({ kind: "temporal five", direct: true, detail: "A card selection interval in milliseconds is a multiple of five." });
    return found;
  }
  async function deriveSeed(material) {
    const bytes = new TextEncoder().encode(JSON.stringify(material));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return new DataView(digest).getUint32(0, false) & 0x7fffffff;
  }
  async function createInfluences(input) {
    const entropy = new Uint32Array(1); crypto.getRandomValues(entropy);
    const reduced = { ...input, independentRandom: entropy[0] };
    const seed = await deriveSeed(reduced);
    const name = nameNumerology(input.name || "");
    const cards = input.cards || [];
    const symbolic = { name, lawOfFives: name.supported ? lawOfFives(name.total) : null, coincidences: coincidences(name, cards, input.temporal) };
    const options = ["measured", "wry", "mischievous", "philosophical", "tender"];
    const chosen = options[seed % options.length];
    return { seed, style: chosen, emphasis: (seed >>> 8) % 4, symbolic };
  }
  window.ChaosEngine = Object.freeze({ nameNumerology, lawOfFives, rankNumber, coincidences, deriveSeed, createInfluences });
})();
