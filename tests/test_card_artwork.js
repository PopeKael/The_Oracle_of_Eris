const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'cards.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(root, 'asset-manifest.js'), 'utf8'), context);
const cards = JSON.parse(JSON.stringify(context.window.TAROT_CARDS));
const assets = JSON.parse(JSON.stringify(context.window.ORACLE_ASSETS));
const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const faceHelpers = app.match(/function cardSource\(card\)[^\n]*\nfunction cardFaceMarkup\(card, reversed = false\)[^\n]*/)?.[0];
assert.ok(faceHelpers, 'card artwork helpers should be available for deterministic rendering checks');
const faceContext = { window: { ORACLE_ASSETS: assets }, ORACLE_ASSETS: assets, escapeHtml: value => String(value).replace(/[&<>\"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&#39;' }[c])) };
vm.createContext(faceContext);
vm.runInContext(faceHelpers, faceContext);

function jpegDimensions(bytes) {
  assert.equal(bytes[0], 0xff); assert.equal(bytes[1], 0xd8);
  for (let i = 2; i < bytes.length - 9;) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const marker = bytes[i + 1], length = bytes.readUInt16BE(i + 2);
    if ([192,193,194,195,198,199,201,202,203,205,206,207].includes(marker)) return [bytes.readUInt16BE(i + 7), bytes.readUInt16BE(i + 5)];
    i += 2 + length;
  }
  throw new Error('JPEG frame dimensions not found');
}

test('all 78 existing card records have one unique finished JPEG mapping', () => {
  assert.equal(cards.length, 78);
  assert.equal(new Set(cards.map(card => card.id)).size, 78);
  assert.deepEqual(Object.keys(assets.cards).sort(), cards.map(card => card.id).sort());
  const paths = cards.map(card => assets.cards[card.id]);
  assert.ok(paths.every(Boolean));
  assert.equal(new Set(paths).size, 78);
  for (const card of cards) {
    const src = assets.cards[card.id];
    const bytes = fs.readFileSync(path.join(root, src));
    assert.deepEqual(jpegDimensions(bytes), [1080, 1920], card.id);
    if (card.arcana === 'Major') assert.match(src, /^assets\/cards\/major-arcana\/\d{2}-.+\.jpg$/);
    else {
      assert.equal(src, `assets/cards/minor-arcana/${card.suit.toLowerCase()}/${path.basename(src)}`);
      const expected = card.rank === 'Five' ? `Five-of-${card.suit}.jpg` : `${String(card.number).padStart(2, '0')}-${card.rank}-of-${card.suit}.jpg`;
      assert.equal(path.basename(src), expected, card.id);
    }
  }
});

test('suit membership and Ace-through-King order match the original deck records', () => {
  for (const suit of ['Swords', 'Pentacles', 'Wands', 'Cups']) {
    const suited = cards.filter(card => card.suit === suit);
    assert.equal(suited.length, 14, suit);
    assert.deepEqual(suited.map(card => card.number), Array.from({ length: 14 }, (_, i) => i + 1));
    assert.ok(suited.every(card => assets.cards[card.id].includes(`/minor-arcana/${suit.toLowerCase()}/`)));
  }
  assert.equal(cards.filter(card => card.arcana === 'Major').length, 22);
});

test('every card renders from its mapped JPEG in upright and reversed orientation', () => {
  for (const card of cards) {
    const upright = faceContext.cardFaceMarkup(card, false);
    const reversed = faceContext.cardFaceMarkup(card, true);
    const src = assets.cards[card.id];
    assert.match(upright, new RegExp(`class=\"card-front\" src=\"${src}\"`), card.id);
    assert.match(reversed, new RegExp(`class=\"card-front reversed\" src=\"${src}\"`), card.id);
    assert.match(reversed, /reversed orientation/);
  }
});

test('whole-face reversed orientation and accessible draw orientation remain wired', () => {
  assert.match(css, /\.card-front\.reversed\s*\{\s*transform:\s*rotate\(180deg\)/);
  assert.match(css, /\.card-viewer>img\.rotated\s*\{\s*transform:\s*rotate\(180deg\)/);
  assert.match(app, /orientation: c\.flip \? 'reversed' : 'upright'/);
  assert.match(app, /function cardFaceMarkup\(card, reversed = false\)/);
  assert.doesNotMatch(app, /fallbackMarkup|placeholder-glyph/);
});

test('gallery uses five complete ordered groups, lazy images and a non-reading viewer', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const groups = [
    ['galleryMajor', cards.filter(card => card.arcana === 'Major'), 22],
    ...['Swords', 'Pentacles', 'Wands', 'Cups'].map(suit => [`gallery${suit}`, cards.filter(card => card.suit === suit).sort((a, b) => a.number - b.number), 14]),
  ];
  for (const [id, group, count] of groups) {
    assert.equal(group.length, count, id);
    assert.match(html, new RegExp(`id="${id}"`));
    if (id !== 'galleryMajor') assert.deepEqual(group.map(card => card.number), Array.from({ length: 14 }, (_, i) => i + 1));
  }
  assert.match(html, /Swords \/ Air/); assert.match(html, /Pentacles \/ Earth/);
  assert.match(html, /Wands \/ Fire/); assert.match(html, /Cups \/ Water/);
  assert.match(app, /loading="lazy" decoding="async"/);
  assert.match(app, /button\.onclick = \(\) => setViewer\(src, card\.name\)/);
  assert.match(app, /image\.classList\.toggle\('rotated', rotated\)/);
  assert.match(app, /\$\('#cardViewer'\)\.addEventListener\('click'/);
  assert.match(app, /\$\('#galleryToggle'\)\.onclick = \(\) => \{[^\n]*buildGallery\(\)/);
});
