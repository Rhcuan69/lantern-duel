// Lantern Duel — browser UI. Renders engine state, forwards clicks.
// Screenshot hooks: ?shot=play | ?shot=win | ?shot=loss stage a fixed
// position so the entry screenshots are deterministic.

(function () {
  const Cards = window.LanternCards;
  const Engine = window.LanternEngine;
  const app = document.getElementById("app");
  const suitById = {};
  for (const s of Cards.SUITS) suitById[s.id] = s;

  let screen = "title"; // title | play | end
  let state = null;

  function esc(text) {
    return String(text).replace(/[&<>"]/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;",
    }[c]));
  }

  function startGame(seed) {
    state = Engine.newGame(seed);
    screen = "play";
    render();
  }

  function sidePanel(side, isKeeper) {
    const pct = Math.max(0, Math.min(100, (side.life / Engine.MAX_LIFE) * 100));
    return `<section class="side">
      <div class="who">${isKeeper ? "🕯 Keeper of the Ninth Lantern" : "🏮 You"}</div>
      <div class="stat">Life <b>${Math.max(0, side.life)}</b></div>
      <div class="life-bar"><div class="life-fill ${isKeeper ? "keeper" : ""}" style="width:${pct}%"></div></div>
      <div class="stat">Shield <b>${side.shield}</b></div>
      <div class="stat">Light <b>${side.light}</b></div>
      <div class="stat">Score <b>${side.score}</b></div>
    </section>`;
  }

  function cardHtml(card, index) {
    const suit = suitById[card.suit];
    const affordable = card.cost <= state.player.light && !state.over;
    const chained = state.chainSuit === card.suit && state.chainLength > 0;
    const mult = Engine.comboMultiplier(state, card);
    const shownPower = Math.round(card.power * mult);
    const classes = ["card", affordable ? "playable" : "unaffordable", chained ? "chain" : ""].join(" ");
    return `<div class="${classes}" data-index="${index}" style="--hue:${suit.hue}"
      title="${esc(card.text)}">
      <div class="top"><span class="glyph">${suit.glyph}</span><span class="cost">${card.cost}</span></div>
      <div class="name">${esc(card.name)}</div>
      <div class="kind">${suit.name} · ${card.kind}</div>
      <div class="text">${esc(card.text)}</div>
      <div class="power">${shownPower}${mult > 1 ? ` <small>x${mult.toFixed(1)}</small>` : ""}</div>
    </div>`;
  }

  function renderTitle() {
    app.innerHTML = `<div class="screen">
      <div class="lanterns">🏮🕯🏮</div>
      <h1>Lantern Duel</h1>
      <p>Every night the Keeper of the Ninth Lantern challenges one traveller
      to a duel of cards and light. Spend light to strike, shield and mend —
      and chain cards of the same lantern colour in a single turn to build a
      combo that multiplies every blow. Outlast the Keeper before its light
      grows too strong to answer.</p>
      <p class="rules">Life 40 each · 3 light a turn · same-colour chains
      multiply effects by +50% per link · the Keeper gains light from round 8.</p>
      <button id="start">Light your lantern</button>
    </div>`;
    document.getElementById("start").addEventListener("click", () => startGame());
  }

  function renderEnd() {
    const won = state.winner === "player";
    app.innerHTML = `<div class="screen">
      <div class="lanterns">${won ? "🏮✨🏮" : "🌑🕯🌑"}</div>
      <h1>${won ? "The Ninth Lantern Is Yours" : "Your Light Fades"}</h1>
      <p>${won
        ? "The Keeper bows and hands over the ninth lantern. The night market will talk about this duel for a season."
        : "The Keeper trims the ninth wick and waits for the next traveller. Your lantern can be relit."}</p>
      <p class="rules">Rounds played: ${state.round} · Your score: ${state.player.score} ·
      Keeper score: ${state.keeper.score} · Life left: ${Math.max(0, state.player.life)}</p>
      <button id="again">Duel again</button>
    </div>`;
    document.getElementById("again").addEventListener("click", () => startGame());
  }

  function renderPlay() {
    const keeperBacks = state.keeper.hand
      .map(() => `<div class="card-back">🕯</div>`)
      .join("");
    const comboNote = state.chainLength > 0
      ? `<span class="combo">Chain: ${suitById[state.chainSuit].name} x${state.chainLength} — next ${suitById[state.chainSuit].name} card is multiplied</span>`
      : `<span>Chain same-colour cards to multiply their effects.</span>`;
    const logLines = state.log.slice(-7).map((l) => `<div>${esc(l)}</div>`).join("");
    app.innerHTML = `
      ${sidePanel(state.keeper, true)}
      <div class="hand keeper-hand">${keeperBacks}</div>
      <div class="midline"><span>Round <b>${state.round}</b>${state.round >= 8 ? " — the Keeper's light grows" : ""}</span>${comboNote}</div>
      ${sidePanel(state.player, false)}
      <div class="hand" id="player-hand">${state.player.hand.map(cardHtml).join("")}</div>
      <div class="controls">
        <button id="end-turn" ${state.over ? "disabled" : ""}>End turn</button>
        <button id="restart">Restart duel</button>
        <span class="hint">Click a glowing card to play it. Light refills each round.</span>
      </div>
      <div class="log">${logLines}</div>`;

    app.querySelectorAll("#player-hand .card.playable").forEach((el) => {
      el.addEventListener("click", () => {
        if (Engine.playCard(state, "player", Number(el.dataset.index))) {
          if (state.over) screen = "end";
          render();
        }
      });
    });
    document.getElementById("end-turn").addEventListener("click", () => {
      Engine.endTurn(state);
      if (state.over) screen = "end";
      render();
    });
    document.getElementById("restart").addEventListener("click", () => startGame());
  }

  function render() {
    if (screen === "title") renderTitle();
    else if (screen === "end") renderEnd();
    else renderPlay();
  }

  // Deterministic screenshot staging.
  const shot = new URLSearchParams(location.search).get("shot");
  if (shot === "play" || shot === "win" || shot === "loss") {
    state = Engine.newGame(20261218);
    // Play a few greedy rounds so the table looks lived-in.
    for (let r = 0; r < 3 && !state.over; r++) {
      let steps = 0;
      while (!state.over && steps++ < 12 && Engine.greedyStep(state, "player")) {}
      Engine.endTurn(state);
    }
    if (shot === "win") {
      state.keeper.life = 0;
      state.over = true;
      state.winner = "player";
      state.player.score += 500 + Math.max(0, state.player.life) * 10;
      screen = "end";
    } else if (shot === "loss") {
      state.player.life = 0;
      state.over = true;
      state.winner = "keeper";
      screen = "end";
    } else {
      screen = "play";
    }
  }
  render();
})();
