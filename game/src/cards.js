// Card pool for Lantern Duel. Every name and effect is original to this game.
export const SUITS = {
  ember: { glyph: '♨', label: 'EMBER' },
  tide: { glyph: '≋', label: 'TIDE' },
  thorn: { glyph: '♣', label: 'THORN' },
  star: { glyph: '✦', label: 'STAR' },
};

// kind: strike = damage, guard = shield, surge = damage + draw, mend = heal
export const CARD_POOL = [
  { name: 'Ember Spark', suit: 'ember', cost: 1, power: 4, kind: 'strike', text: 'Deal 4 damage.' },
  { name: 'Cinder Fan', suit: 'ember', cost: 2, power: 7, kind: 'strike', text: 'Deal 7 damage.' },
  { name: 'Ninth Flame', suit: 'ember', cost: 3, power: 11, kind: 'strike', text: 'Deal 11 damage. The last lantern burns brightest.' },
  { name: 'Ashen Veil', suit: 'ember', cost: 1, power: 6, kind: 'guard', text: 'Gain 6 shield.' },
  { name: 'Tide Lash', suit: 'tide', cost: 1, power: 3, kind: 'surge', text: 'Deal 3 damage and draw a card.' },
  { name: 'Moonpull', suit: 'tide', cost: 2, power: 6, kind: 'surge', text: 'Deal 6 damage and draw a card.' },
  { name: 'Deep Lantern', suit: 'tide', cost: 2, power: 5, kind: 'mend', text: 'Restore 5 life.' },
  { name: 'Salt Ward', suit: 'tide', cost: 1, power: 7, kind: 'guard', text: 'Gain 7 shield.' },
  { name: 'Thorn Dart', suit: 'thorn', cost: 0, power: 2, kind: 'strike', text: 'Deal 2 damage. Costs no light.' },
  { name: 'Briar Snare', suit: 'thorn', cost: 2, power: 8, kind: 'strike', text: 'Deal 8 damage.' },
  { name: 'Root Shelter', suit: 'thorn', cost: 2, power: 10, kind: 'guard', text: 'Gain 10 shield.' },
  { name: 'Grove Breath', suit: 'thorn', cost: 1, power: 4, kind: 'mend', text: 'Restore 4 life.' },
  { name: 'Star Needle', suit: 'star', cost: 1, power: 5, kind: 'strike', text: 'Deal 5 damage.' },
  { name: 'Comet Ledger', suit: 'star', cost: 3, power: 9, kind: 'surge', text: 'Deal 9 damage and draw a card.' },
  { name: 'Astral Aegis', suit: 'star', cost: 2, power: 9, kind: 'guard', text: 'Gain 9 shield.' },
  { name: 'Wishkeeper', suit: 'star', cost: 2, power: 6, kind: 'mend', text: 'Restore 6 life.' },
];

export function buildDeck(rng) {
  const deck = [];
  for (let copy = 0; copy < 2; copy += 1) {
    for (const card of CARD_POOL) deck.push({ ...card });
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
