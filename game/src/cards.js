// Lantern Duel — card catalogue.
// Four lantern colours; chaining cards of the same colour in one turn
// builds a combo that multiplies every effect after the first.

const SUITS = [
  { id: "ember", name: "Ember", glyph: "◆", hue: "#ff9a3c" },
  { id: "tide", name: "Tide", glyph: "●", hue: "#4cc3ff" },
  { id: "moss", name: "Moss", glyph: "▲", hue: "#7ee08a" },
  { id: "star", name: "Star", glyph: "★", hue: "#c792ff" },
];

// kind: strike (damage), guard (shield), drain (damage + heal half),
//       mend (heal), spark (draw + light), flare (damage through shield)
const TEMPLATES = [
  { name: "Kindled Jab", kind: "strike", cost: 1, power: 4, text: "Deal 4 damage." },
  { name: "Lantern Swing", kind: "strike", cost: 2, power: 7, text: "Deal 7 damage." },
  { name: "Ninth Flame", kind: "strike", cost: 3, power: 11, text: "Deal 11 damage." },
  { name: "Paper Screen", kind: "guard", cost: 1, power: 5, text: "Gain 5 shield." },
  { name: "Iron Shutter", kind: "guard", cost: 2, power: 9, text: "Gain 9 shield." },
  { name: "Wick Leech", kind: "drain", cost: 2, power: 6, text: "Deal 6, heal half." },
  { name: "Warm Oil", kind: "mend", cost: 1, power: 5, text: "Restore 5 life." },
  { name: "Second Wick", kind: "spark", cost: 0, power: 1, text: "Draw 1, gain 1 light." },
  { name: "Oil Reserve", kind: "spark", cost: 1, power: 2, text: "Draw 2, gain 1 light." },
  { name: "Glass Shard", kind: "flare", kindNote: "pierce", cost: 2, power: 5, text: "Deal 5 through shield." },
];

function buildDeck(rng) {
  const deck = [];
  let serial = 0;
  for (const suit of SUITS) {
    for (const tpl of TEMPLATES) {
      deck.push({ uid: serial++, suit: suit.id, ...tpl });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

const CardsApi = { SUITS, TEMPLATES, buildDeck };
if (typeof module !== "undefined" && module.exports) module.exports = CardsApi;
if (typeof window !== "undefined") window.LanternCards = CardsApi;
