// Lantern Duel — game engine.
// Pure logic, no DOM: the same file drives the browser UI and the
// headless balance simulations. You duel the Keeper of the Ninth Lantern;
// both sides spend light to play cards, and same-colour chains multiply.

const Cards =
  typeof require !== "undefined" ? require("./cards.js") : window.LanternCards;

const MAX_LIFE = 40;
const HAND_LIMIT = 7;
const OPENING_HAND = 5;
const BASE_LIGHT = 3;

function mulberry(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSide(name) {
  return {
    name,
    life: MAX_LIFE,
    shield: 0,
    light: BASE_LIGHT,
    hand: [],
    deck: [],
    discard: [],
    score: 0,
  };
}

function newGame(seed) {
  const rng = mulberry(seed == null ? (Math.random() * 1e9) | 0 : seed);
  const state = {
    rng,
    round: 1,
    turn: "player",
    over: false,
    winner: null,
    chainSuit: null,
    chainLength: 0,
    log: ["The Keeper lights the ninth lantern. Your move."],
    player: makeSide("You"),
    keeper: makeSide("Keeper"),
  };
  state.player.deck = Cards.buildDeck(rng);
  state.keeper.deck = Cards.buildDeck(rng);
  draw(state, state.player, OPENING_HAND + 1);
  draw(state, state.keeper, OPENING_HAND);
  return state;
}

function draw(state, side, count) {
  for (let i = 0; i < count; i++) {
    if (side.hand.length >= HAND_LIMIT) return;
    if (side.deck.length === 0) {
      side.deck = side.discard;
      side.discard = [];
      for (let k = side.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        const tmp = side.deck[k];
        side.deck[k] = side.deck[j];
        side.deck[j] = tmp;
      }
      if (side.deck.length === 0) return;
    }
    side.hand.push(side.deck.pop());
  }
}

// Keeper light grows from round 8 so a passive player eventually loses.
function lightFor(state, who) {
  if (who === "keeper" && state.round >= 8) {
    return BASE_LIGHT + Math.min(3, Math.floor((state.round - 6) / 2));
  }
  return BASE_LIGHT;
}

function comboMultiplier(state, card) {
  if (state.chainSuit === card.suit && state.chainLength > 0) {
    return 1 + 0.5 * state.chainLength;
  }
  return 1;
}

function dealDamage(state, target, amount, pierce) {
  let left = amount;
  if (!pierce && target.shield > 0) {
    const soaked = Math.min(target.shield, left);
    target.shield -= soaked;
    left -= soaked;
  }
  target.life -= left;
  return left;
}

function checkEnd(state) {
  if (state.keeper.life <= 0) {
    state.over = true;
    state.winner = "player";
    state.player.score += 500 + state.player.life * 10;
    state.log.push("The ninth lantern gutters out. You win.");
  } else if (state.player.life <= 0) {
    state.over = true;
    state.winner = "keeper";
    state.log.push("Your light fades. The Keeper keeps the ninth lantern.");
  }
}

// Play hand[index] for `who` ("player" | "keeper"). Returns true if legal.
function playCard(state, who, index) {
  if (state.over || state.turn !== who) return false;
  const side = state[who];
  const foe = who === "player" ? state.keeper : state.player;
  const card = side.hand[index];
  if (!card || card.cost > side.light) return false;

  side.hand.splice(index, 1);
  side.light -= card.cost;
  const mult = comboMultiplier(state, card);
  const power = Math.round(card.power * mult);
  if (state.chainSuit === card.suit) state.chainLength += 1;
  else {
    state.chainSuit = card.suit;
    state.chainLength = 1;
  }

  let note = "";
  if (card.kind === "strike") {
    const dealt = dealDamage(state, foe, power, false);
    side.score += dealt * 10;
    note = `${dealt} damage`;
  } else if (card.kind === "flare") {
    const dealt = dealDamage(state, foe, power, true);
    side.score += dealt * 10;
    note = `${dealt} damage through shield`;
  } else if (card.kind === "guard") {
    side.shield += power;
    note = `+${power} shield`;
  } else if (card.kind === "drain") {
    const dealt = dealDamage(state, foe, power, false);
    const healed = Math.min(MAX_LIFE - side.life, Math.floor(dealt / 2));
    side.life += healed;
    side.score += dealt * 10;
    note = `${dealt} damage, healed ${healed}`;
  } else if (card.kind === "mend") {
    const healed = Math.min(MAX_LIFE - side.life, power);
    side.life += healed;
    note = `healed ${healed}`;
  } else if (card.kind === "spark") {
    draw(state, side, card.power);
    side.light += 1;
    note = `drew ${card.power}, +1 light`;
  }
  side.discard.push(card);
  const combo = mult > 1 ? ` (combo x${mult.toFixed(1)})` : "";
  state.log.push(`${side.name} plays ${card.name}${combo}: ${note}.`);
  checkEnd(state);
  return true;
}

function beginTurn(state, who) {
  const side = state[who];
  side.shield = Math.floor(side.shield / 2);
  side.light = lightFor(state, who);
  state.chainSuit = null;
  state.chainLength = 0;
  draw(state, side, 2);
}

function endTurn(state) {
  if (state.over) return;
  if (state.turn === "player") {
    state.turn = "keeper";
    beginTurn(state, "keeper");
    keeperAct(state);
    if (!state.over) {
      state.round += 1;
      state.turn = "player";
      beginTurn(state, "player");
      state.log.push(`Round ${state.round}. Your move.`);
    }
  }
}

// Keeper AI: greedy one-ply scoring with a small same-colour chain bonus,
// plus a defensive tilt when its life runs low.
function keeperAct(state) {
  let guard = 0;
  while (!state.over && guard++ < 20) {
    const side = state.keeper;
    let best = -1;
    let bestValue = 0.5;
    for (let i = 0; i < side.hand.length; i++) {
      const card = side.hand[i];
      if (card.cost > side.light) continue;
      const mult = comboMultiplier(state, card);
      let value = card.power * mult - card.cost * 1.2;
      if (card.kind === "guard") value *= side.life < 18 ? 1.3 : 0.7;
      if (card.kind === "mend") value *= side.life < 22 ? 1.4 : 0.2;
      if (card.kind === "spark") value += 3;
      if (state.chainSuit === card.suit) value += 1.5;
      if (value > bestValue) {
        bestValue = value;
        best = i;
      }
    }
    if (best < 0) break;
    if (!playCard(state, "keeper", best)) break;
  }
}

// Greedy strategy used by the balance simulation (also a decent hint).
function greedyStep(state, who) {
  const side = state[who];
  const foe = who === "player" ? state.keeper : state.player;
  let best = -1;
  let bestValue = 0.5;
  for (let i = 0; i < side.hand.length; i++) {
    const card = side.hand[i];
    if (card.cost > side.light) continue;
    const mult = comboMultiplier(state, card);
    let value = card.power * mult - card.cost * 1.2;
    if (card.kind === "guard") value *= side.life < 18 ? 1.3 : 0.7;
    if (card.kind === "mend") value *= side.life < 22 ? 1.4 : 0.2;
    if (card.kind === "spark") value += 3;
    if (state.chainSuit === card.suit) value += 1.5;
    if ((card.kind === "strike" || card.kind === "flare" || card.kind === "drain") &&
        card.power * mult >= foe.life + (card.kind === "flare" ? 0 : foe.shield)) {
      value += 100;
    }
    if (value > bestValue) {
      bestValue = value;
      best = i;
    }
  }
  if (best < 0) return false;
  return playCard(state, who, best);
}

const EngineApi = {
  MAX_LIFE,
  HAND_LIMIT,
  newGame,
  playCard,
  endTurn,
  greedyStep,
  comboMultiplier,
};
if (typeof module !== "undefined" && module.exports) module.exports = EngineApi;
if (typeof window !== "undefined") window.LanternEngine = EngineApi;
