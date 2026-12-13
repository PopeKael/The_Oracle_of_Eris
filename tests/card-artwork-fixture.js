(() => {
  const order = [
    { title: 'Major Arcana', cards: window.TAROT_CARDS.filter(card => card.arcana === 'Major') },
    ...[
      ['Swords / Air', 'Swords'], ['Pentacles / Earth', 'Pentacles'],
      ['Wands / Fire', 'Wands'], ['Cups / Water', 'Cups'],
    ].map(([title, suit]) => ({ title, cards: window.TAROT_CARDS.filter(card => card.suit === suit).sort((a, b) => a.number - b.number) })),
  ];
  const seen = new Set(), images = [], errors = [];
  const status = document.querySelector('#fixtureStatus'), deck = document.querySelector('#fixtureDeck');
  const allCards = order.flatMap(group => group.cards);
  if (allCards.length !== 78 || new Set(allCards.map(card => card.id)).size !== 78) errors.push('Deck data is not 78 unique cards.');
  allCards.forEach(card => {
    const src = window.ORACLE_ASSETS.cards[card.id];
    if (!src || seen.has(src)) errors.push(`Missing or duplicate asset mapping: ${card.name} (${card.id}).`);
    seen.add(src);
  });
  order.forEach(group => {
    const section = document.createElement('section'); section.className = 'fixture-group';
    const heading = document.createElement('h2'); heading.textContent = `${group.title} · ${group.cards.length}`;
    const grid = document.createElement('div'); grid.className = 'fixture-grid'; section.append(heading, grid);
    group.cards.forEach(card => {
      const figure = document.createElement('figure'); figure.className = 'fixture-card';
      const image = document.createElement('img'); image.loading = 'lazy'; image.decoding = 'async';
      image.src = `../${window.ORACLE_ASSETS.cards[card.id] || ''}`;
      image.alt = `${card.name} tarot card, upright`;
      image.dataset.cardId = card.id;
      image.addEventListener('load', updateStatus, { once: true });
      image.addEventListener('error', () => { figure.classList.add('failed'); errors.push(`Could not load ${card.id}.`); updateStatus(); }, { once: true });
      const caption = document.createElement('figcaption'); caption.textContent = `${card.name} · ${card.id}`;
      figure.append(image, caption); grid.append(figure); images.push(image);
    });
    deck.append(section);
  });
  function updateStatus() {
    const loaded = images.filter(image => image.complete && image.naturalWidth > 0).length;
    status.textContent = `${allCards.length} mapped faces · ${loaded} loaded · ${errors.length} errors`;
    status.dataset.errors = String(errors.length);
  }
  function setOrientation(reversed) {
    images.forEach(image => { image.classList.toggle('reversed', reversed); image.alt = `${window.TAROT_CARDS.find(card => card.id === image.dataset.cardId).name} tarot card, ${reversed ? 'reversed' : 'upright'}`; });
    document.querySelector('#toggleOrientation').setAttribute('aria-pressed', String(reversed));
  }
  document.querySelector('#toggleOrientation').onclick = () => setOrientation(true);
  document.querySelector('#resetOrientation').onclick = () => setOrientation(false);
  updateStatus();
})();
