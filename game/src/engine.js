import { buildDeck } from './cards.js';

// Pure duel engine: no DOM here, so the rules can be unit-tested in Node.
export function newDuel(rng = Math.random) {
  const make = () => ({ life: 30, shield: 0, deck: buildDeck(rng), hand: [] });
  const state = {
    you: make(), opp: make(), round: 1, energy: 3, score: 0,
    lastSuit: null, combo: 0, bestCombo: 0, over: null, log: [],
  };
  draw(state, 'you', 5);
  draw(state, 'opp', 5);
  log(state, 'The lanterns are lit. Your move, Bearer.');
  return state;
}

export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 5);
}

export function draw(state, who, count) {
  const side = state[who];
  for (let i = 0; i < count; i += 1) {
    if (side.deck.length === 0) side.deck = buildDeck(Math.random);
    if (side.hand.length < 7) side.hand.push(side.deck.pop());
  }
}

function damage(state, target, amount) {
  const side = state[target];
  const blocked = Math.min(side.shield, amount);
  side.shield -= blocked;
  side.life = Math.max(0, side.life - (amount - blocked));
  return amount - blocked;
}

// Play hand[index] for `who`. Returns {ok, events} — never throws on bad input.
export function playCard(state, who, index) {
  if (state.over) return { ok: false, reason: 'duel over' };
  const me = state[who];
  const foe = who === 'you' ? 'opp' : 'you';
  const card = me.hand[index];
  if (!card) return { ok: false, reason: 'no such card' };
  if (who === 'you' && card.cost > state.energy) return { ok: false, reason: 'not enough light' };

  me.hand.splice(index, 1);
  if (who === 'you') state.energy -= card.cost;

  const chained = state.lastSuit === card.suit;
  state.combo = chained ? state.combo + 1 : 0;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  const bonus = chained && (card.kind === 'strike' || card.kind === 'surge') ? 2 : 0;
  state.lastSuit = card.suit;

  const name = who === 'you' ? 'You play' : 'Keeper plays';
  if (card.kind === 'strike' || card.kind === 'surge') {
    const dealt = damage(state, foe, card.power + bonus);
    log(state, `${name} ${card.name} — ${dealt} damage${bonus ? ' (combo +2!)' : ''}.`);
    if (who === 'you') state.score += dealt * 10 + (bonus ? 25 * state.combo : 0);
    if (card.kind === 'surge') draw(state, who, 1);
  } else if (card.kind === 'guard') {
    me.shield += card.power;
    log(state, `${name} ${card.name} — shield rises to ${me.shield}.`);
    if (who === 'you') state.score += 15;
  } else if (card.kind === 'mend') {
    me.life = Math.min(30, me.life + card.power);
    log(state, `${name} ${card.name} — life restored to ${me.life}.`);
    if (who === 'you') state.score += 15;
  }

  if (state.opp.life <= 0) state.over = 'win';
  if (state.you.life <= 0) state.over = 'loss';
  if (state.over === 'win') state.score += 300 + state.you.life * 10;
  return { ok: true, card, bonus };
}

// Simple but purposeful Keeper AI: finish if possible, heal when hurt,
// shield when the player is chaining, otherwise play its strongest affordable card.
export function keeperTurn(state, rng = Math.random) {
  const played = [];
  // The Keeper's lanterns burn brighter as the duel drags on: from round 6 it
  // spends 4 light a turn, so stalling behind shields stops being safe.
  let light = state.round >= 6 ? 4 : 3;
  for (let guard = 0; guard < 6 && !state.over; guard += 1) {
    const hand = state.opp.hand;
    const affordable = hand.map((c, i) => [c, i]).filter(([c]) => c.cost <= light);
    if (!affordable.length) break;
    let pick = null;
    const lethal = affordable.find(([c]) => (c.kind === 'strike' || c.kind === 'surge')
      && c.power >= state.you.life + state.you.shield);
    const heal = affordable.find(([c]) => c.kind === 'mend');
    const ward = affordable.find(([c]) => c.kind === 'guard');
    if (lethal) pick = lethal;
    else if (state.opp.life <= 12 && heal) pick = heal;
    else if (state.combo >= 1 && ward && rng() < 0.7) pick = ward;
    else pick = affordable.sort((a, b) => b[0].power - a[0].power)[0];
    light -= pick[0].cost;
    const result = playCard(state, 'opp', pick[1]);
    if (result.ok) played.push(result.card);
    else break;
  }
  return played;
}

export function endPlayerTurn(state, rng = Math.random) {
  if (state.over) return [];
  const played = keeperTurn(state, rng);
  if (!state.over) {
    state.round += 1;
    state.energy = 3;
    state.you.shield = Math.floor(state.you.shield / 2);
    state.opp.shield = Math.floor(state.opp.shield / 2);
    draw(state, 'you', 2);
    draw(state, 'opp', 2);
    log(state, `Round ${state.round} — light refills, shields fade by half.`);
  }
  return played;
}
