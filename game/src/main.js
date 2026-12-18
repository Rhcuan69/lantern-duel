import { SUITS } from './cards.js';
import { newDuel, playCard, endPlayerTurn } from './engine.js';

const $ = (id) => document.getElementById(id);
const shot = new URLSearchParams(location.search).get('shot');
let state = newDuel(seeded(20261218));
let soundOn = true;
let audio = null;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.05) {
  if (!soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(); osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration only */ }
}

function show(id) {
  for (const s of ['title-screen', 'table-screen', 'end-screen']) {
    $(s).classList.toggle('hidden', s !== id);
  }
}

function cardEl(card, index) {
  const btn = document.createElement('button');
  const chained = state.lastSuit === card.suit && (card.kind === 'strike' || card.kind === 'surge');
  btn.className = `card ${card.suit}${chained ? ' combo' : ''}`;
  btn.disabled = card.cost > state.energy || Boolean(state.over);
  btn.setAttribute('aria-label', `${card.name}, cost ${card.cost}, ${card.text}`);
  btn.innerHTML = `<span class="cost" title="Light cost">${card.cost}</span>
    <span class="suit">${SUITS[card.suit].label} · ${index + 1}</span>
    <span class="glyph">${SUITS[card.suit].glyph}</span>
    <h3>${card.name}</h3><p>${card.text}${chained ? ' Combo ready: +2 damage.' : ''}</p>
    <span class="power">${card.kind === 'guard' ? `🛡 ${card.power} shield`
      : card.kind === 'mend' ? `✚ ${card.power} life` : `⚔ ${card.power}${chained ? '+2' : ''} damage`}</span>`;
  btn.addEventListener('click', () => play(index));
  return btn;
}

function render(playedCard = null) {
  $('round').textContent = state.round;
  $('score').textContent = state.score;
  $('opp-life').textContent = state.opp.life;
  $('you-life').textContent = state.you.life;
  $('opp-shield').textContent = state.opp.shield;
  $('you-shield').textContent = state.you.shield;
  $('opp-deck').textContent = state.opp.deck.length;
  $('you-deck').textContent = state.you.deck.length;
  $('energy').textContent = state.energy;
  $('energy-pips').textContent = '●'.repeat(state.energy) + '○'.repeat(3 - state.energy);
  $('opp-life-fill').style.width = `${(state.opp.life / 30) * 100}%`;
  $('you-life-fill').style.width = `${(state.you.life / 30) * 100}%`;
  $('turn-banner').textContent = state.over ? 'The duel is decided'
    : state.energy > 0 ? 'Your turn — spend your light' : 'No light left — end your turn';

  const oppHand = $('opp-hand');
  oppHand.innerHTML = '';
  for (let i = 0; i < state.opp.hand.length; i += 1) {
    const back = document.createElement('div');
    back.className = 'card-back'; back.textContent = '✦';
    oppHand.appendChild(back);
  }
  const hand = $('your-hand');
  hand.innerHTML = '';
  state.you.hand.forEach((card, i) => hand.appendChild(cardEl(card, i)));

  $('log').innerHTML = state.log.map((line) => `<div>${line}</div>`).join('');
  if (playedCard) {
    $('played-zone').innerHTML = `<div class="played-mini ${playedCard.suit}">
      <b>${playedCard.power}</b><span>${SUITS[playedCard.suit].glyph}</span>
      <small>${SUITS[playedCard.suit].label}</small></div>
      <span class="arena-hint">${playedCard.name} — ${playedCard.text}</span>`;
  }
  $('end-turn').disabled = Boolean(state.over);
  if (state.over) setTimeout(showEnd, shot ? 0 : 900);
}

function play(index) {
  const result = playCard(state, 'you', index);
  if (!result.ok) { tone(140, 0.1, 'square', 0.03); return; }
  tone(result.bonus ? 880 : 520, 0.14, 'triangle');
  if (result.bonus) setTimeout(() => tone(1174, 0.16, 'triangle'), 90);
  render(result.card);
}

function endTurn() {
  if (state.over) return;
  $('turn-banner').textContent = 'The Keeper answers…';
  const played = endPlayerTurn(state);
  tone(330, 0.16, 'sawtooth', 0.03);
  document.querySelector('.player').classList.add('shake');
  setTimeout(() => document.querySelector('.player').classList.remove('shake'), 450);
  render(played[played.length - 1] || null);
}

function showEnd() {
  const win = state.over === 'win';
  $('end-eyebrow').textContent = win ? 'THE NINTH LANTERN BOWS TO YOU' : 'THE LANTERNS GO DARK';
  $('end-title').textContent = win ? 'Victory!' : 'Defeat';
  $('end-text').textContent = win
    ? `You outshone the Keeper with ${state.you.life} life to spare. The harbour lights are yours tonight.`
    : 'The Keeper keeps the ninth lantern — this time. Shuffle up and challenge the dark again.';
  $('end-score').textContent = state.score;
  $('end-rounds').textContent = state.round;
  $('end-best').textContent = state.bestCombo;
  show('end-screen');
  tone(win ? 784 : 196, 0.35, 'triangle', 0.06);
}

function start() {
  state = newDuel();
  $('played-zone').innerHTML = '<span class="arena-hint">Play a card — matching the last suit adds +2 combo damage</span>';
  show('table-screen');
  render();
  tone(659, 0.15, 'triangle');
}

$('start-btn').addEventListener('click', start);
$('again-btn').addEventListener('click', start);
$('end-turn').addEventListener('click', endTurn);
$('sound-btn').addEventListener('click', () => {
  soundOn = !soundOn;
  $('sound-btn').textContent = soundOn ? '♪ On' : '♪ Off';
});
document.addEventListener('keydown', (event) => {
  if (event.key >= '1' && event.key <= '7') play(Number(event.key) - 1);
  else if (event.key === 'Enter' && !$('table-screen').classList.contains('hidden')) endTurn();
  else if (event.key.toLowerCase() === 'r') start();
});

// Screenshot states: real renders of this same code, seeded for a lively table.
if (shot === 'play') {
  state.you.life = 24; state.opp.life = 19; state.you.shield = 6; state.opp.shield = 4;
  state.round = 4; state.score = 460; state.energy = 2; state.lastSuit = state.you.hand[0].suit;
  state.log = ['You play a combo — the lanterns flare +2!', 'Keeper raises a shield of 4.',
    'Round 4 — light refills, shields fade by half.'];
  show('table-screen'); render(state.you.hand[0]);
} else if (shot === 'win' || shot === 'loss') {
  state.over = shot; state.score = shot === 'win' ? 1240 : 380;
  state.round = 7; state.bestCombo = 3; state.you.life = shot === 'win' ? 14 : 0;
  showEnd();
} else {
  show('title-screen');
}
