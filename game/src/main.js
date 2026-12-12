// The Ninth Lantern — boot, input and screen flow. All rules live in
// engine.js; all markup lives in render.js; this file wires them together.
import {
  newRun, enterNode, nodeById, playCard, endTurn, cardNeedsTarget,
  takeRewardCard, takeRewardRelic, resolveEvent, buyShopItem,
  restHeal, restUpgrade, simulateRun, DIFFICULTIES,
} from './engine.js';
import { CARD_BY_ID, cardCost } from './data-cards.js';
import {
  topBarHtml, titleHtml, helpHtml, deckHtml, mapHtml, battleHtml,
  rewardHtml, eventHtml, shopHtml, restHtml, endingHtml, esc,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const overlay = document.getElementById('overlay');
const params = new URLSearchParams(location.search);

const ui = {
  screen: 'title',
  difficulty: 'flame',
  seed: params.get('seed') || `lantern-${Math.floor(Math.random() * 90000 + 10000)}`,
  selectedCard: null,
  modal: null,
  pickMode: null,      // shop: 'remove' | 'upgrade'
  pickItem: -1,
  restMode: null,
  recorded: false,
};
let run = null;

function loadRecords() {
  try { return JSON.parse(localStorage.getItem('ninth-lantern-records')) || { runs:0, wins:0, bestFloor:0 }; }
  catch { return { runs:0, wins:0, bestFloor:0 }; }
}
function saveRecords(records) {
  try { localStorage.setItem('ninth-lantern-records', JSON.stringify(records)); } catch { /* private mode */ }
}

function render() {
  let html = '';
  if (ui.screen === 'title') {
    html = titleHtml(loadRecords(), ui.difficulty, ui.seed);
  } else if (run) {
    html = topBarHtml(run, isMuted());
    if (run.screen === 'map') html += mapHtml(run);
    else if (run.screen === 'battle') html += battleHtml(run, ui);
    else if (run.screen === 'reward') html += rewardHtml(run);
    else if (run.screen === 'event') html += eventHtml(run);
    else if (run.screen === 'shop') html += shopHtml(run, ui);
    else if (run.screen === 'rest') html += restHtml(run, ui);
    else if (run.screen === 'win' || run.screen === 'over') html += endingHtml(run);
  }
  app.innerHTML = html;
  overlay.innerHTML = ui.modal === 'help' ? helpHtml()
    : ui.modal === 'deck' && run ? deckHtml(run) : '';
  if ((run?.screen === 'win' || run?.screen === 'over') && !ui.recorded && !params.get('scene')) {
    ui.recorded = true;
    const records = loadRecords();
    records.runs++;
    if (run.won) records.wins++;
    records.bestFloor = Math.max(records.bestFloor, run.floor + 1);
    saveRecords(records);
  }
}

function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function floater(text, anchorEl, cls = '') {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${cls}`;
  el.textContent = text;
  el.style.left = `${rect.left + rect.width / 2 + (Math.random() * 36 - 18)}px`;
  el.style.top = `${rect.top + rect.height * 0.32}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

// Play combat events back as sound, shake and floating numbers after render.
function presentEvents(events) {
  render();
  for (const ev of events) {
    if (ev.kind === 'hit' || ev.kind === 'kill') {
      const idx = run.combat ? run.combat.enemies.indexOf(ev.target) : -1;
      const el = idx >= 0 ? app.querySelector(`[data-enemy="${idx}"] .enemy-art`) : null;
      if (el) { el.classList.remove('shaking'); void el.offsetWidth; el.classList.add('shaking'); }
      if (ev.amount > 0) floater(`-${ev.amount}`, el);
      if (ev.blocked > 0) floater(`🛡 ${ev.blocked}`, el, 'floater-block');
      sfx(ev.kind === 'kill' ? 'kill' : ev.amount >= 14 ? 'bigHit' : 'hit');
    } else if (ev.kind === 'hurt') {
      const el = app.querySelector('[data-player] .player-art');
      if (el) { el.classList.remove('shaking'); void el.offsetWidth; el.classList.add('shaking'); }
      if (ev.amount > 0) floater(`-${ev.amount}`, el, 'floater-hurt');
      if (ev.blocked > 0) floater(`🛡 ${ev.blocked}`, el, 'floater-block');
      sfx('hurt');
    } else if (ev.kind === 'play') {
      const def = CARD_BY_ID[ev.card.id];
      sfx(def.type === 'Power' ? 'power' : def.type === 'Attack' ? 'card' : 'block');
      if (ev.card.id === 'ninth-bell' || ev.card.id === 'bell-toll') sfx('bell');
    } else if (ev.kind === 'victory') {
      sfx('coin');
    }
  }
  if (run.screen === 'win') sfx('win');
  if (run.screen === 'over') sfx('lose');
}

function startRun(seed, difficulty) {
  run = newRun(seed, difficulty);
  ui.screen = 'game';
  ui.selectedCard = null;
  ui.pickMode = null;
  ui.restMode = null;
  ui.recorded = false;
  sfx('bell');
  render();
}

function tryPlayCard(handIdx, targetIdx = null) {
  const c = run.combat;
  const card = c.hand[handIdx];
  if (!card) return;
  const def = CARD_BY_ID[card.id];
  if (def.type === 'Curse') { toast(`${def.name} is unplayable. It only whispers.`); return; }
  if (cardCost(card) > c.energy) { toast(`Not enough Energy for ${def.name}.`); return; }
  const alive = c.enemies.filter(e => e.hp > 0);
  if (cardNeedsTarget(card) && alive.length > 1 && targetIdx === null) {
    ui.selectedCard = ui.selectedCard === handIdx ? null : handIdx;
    sfx('click');
    render();
    return;
  }
  ui.selectedCard = null;
  presentEvents(playCard(run, handIdx, targetIdx ?? 0));
}

const actions = {
  'pick-diff': el => { ui.difficulty = el.dataset.diff; sfx('click'); render(); },
  'start-run': () => {
    const input = document.getElementById('seed-input');
    ui.seed = (input && input.value.trim()) || ui.seed;
    startRun(ui.seed, ui.difficulty);
  },
  'show-help': () => { ui.modal = 'help'; render(); },
  'show-deck': () => { ui.modal = 'deck'; render(); },
  'close-modal': (el, event) => {
    if (el.classList.contains('modal-backdrop') && event.target !== el) return;
    ui.modal = null; render();
  },
  'toggle-mute': () => { setMuted(!isMuted()); render(); },
  'enter-node': el => {
    const node = nodeById(run, el.dataset.id);
    ui.selectedCard = null;
    enterNode(run, node);
    sfx(run.screen === 'battle' ? 'bell' : 'click');
    render();
  },
  'play-card': el => tryPlayCard(Number(el.dataset.index)),
  'target-enemy': el => {
    if (ui.selectedCard !== null) tryPlayCard(ui.selectedCard, Number(el.dataset.index));
  },
  'end-turn': () => { ui.selectedCard = null; presentEvents(endTurn(run)); },
  'take-card': el => { takeRewardCard(run, Number(el.dataset.index)); sfx('card'); render(); },
  'skip-card': () => { takeRewardCard(run, -1); sfx('coin'); render(); },
  'take-relic': el => { takeRewardRelic(run, Number(el.dataset.index)); sfx('power'); render(); },
  'skip-relic': () => { takeRewardRelic(run, -1); render(); },
  'event-choice': el => {
    const notes = resolveEvent(run, Number(el.dataset.index));
    sfx('click');
    render();
    if (notes.length) toast(notes.join(' '));
    if (run.screen === 'over') sfx('lose');
  },
  'buy-item': el => {
    const idx = Number(el.dataset.index);
    const item = run.shop.items[idx];
    if (run.gold < item.price) { toast('Not enough gold. The tide does not haggle.'); return; }
    if (item.kind === 'remove' || item.kind === 'upgrade') {
      ui.pickMode = item.kind; ui.pickItem = idx; render(); return;
    }
    if (buyShopItem(run, idx)) sfx(item.kind === 'relic' ? 'power' : 'coin');
    render();
  },
  'pick-deck-card': el => {
    if (buyShopItem(run, ui.pickItem, Number(el.dataset.index))) sfx('coin');
    else toast('That card cannot be chosen.');
    ui.pickMode = null; ui.pickItem = -1;
    render();
  },
  'cancel-pick': () => { ui.pickMode = null; ui.pickItem = -1; render(); },
  'leave-shop': () => { run.shop = null; run.screen = 'map'; sfx('click'); render(); },
  'rest-heal': () => { restHeal(run); sfx('power'); render(); },
  'rest-upgrade': () => { ui.restMode = 'upgrade'; render(); },
  'rest-back': () => { ui.restMode = null; render(); },
  'rest-upgrade-card': el => {
    restUpgrade(run, Number(el.dataset.index));
    ui.restMode = null; sfx('power'); render();
  },
  'restart-same': () => startRun(run.seed, run.difficulty),
  'back-to-title': () => { ui.screen = 'title'; run = null; render(); },
};

document.addEventListener('click', event => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const handler = actions[el.dataset.action];
  if (handler) handler(el, event);
});

document.addEventListener('keydown', event => {
  if (event.target.tagName === 'INPUT') {
    if (event.key === 'Enter') actions['start-run']();
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (ui.modal) { ui.modal = null; render(); }
    else if (ui.selectedCard !== null) { ui.selectedCard = null; render(); }
  } else if (key === 'm') { setMuted(!isMuted()); render(); }
  else if (key === 'd' && run) { ui.modal = ui.modal === 'deck' ? null : 'deck'; render(); }
  else if (ui.screen === 'title' && key === 'enter') actions['start-run']();
  else if (run && run.screen === 'battle' && !ui.modal) {
    if (key === 'e' || key === 'enter') actions['end-turn']();
    else if (/^[1-9]$/.test(key)) tryPlayCard(Number(key) - 1);
  }
});

// ---------- screenshot scenes & autotest -----------------------------------
// ?scene=battle|map|reward|title arranges a real mid-run state so the
// screenshots show the game itself; ?autotest=1 plays full runs headlessly.
function sceneRun() {
  const seed = params.get('seed') || 'ninth-lantern';
  run = newRun(seed, 'flame');
  ui.screen = 'game';
  run.gold = 137;
  run.hp = 54;
  run.relics = ['iron-bell', 'ember-ledger', 'mothwing-charm'];
  run.deck.push(
    { id:'ember-arc', up:true }, { id:'bell-toll', up:false },
    { id:'furnace-heart', up:false }, { id:'glass-shard', up:true },
    { id:'wickweave', up:false }, { id:'ninth-bell', up:false },
  );
  // walk a visited path up to floor 4
  let node = run.map[0][1];
  for (let f = 0; f < 4; f++) {
    node.visited = true;
    run.currentNode = node.id;
    run.floor = node.floor;
    node = nodeById(run, node.edges[0]);
  }
  return node;
}

function setupScene(name) {
  if (name === 'title') { ui.screen = 'title'; render(); return; }
  const next = sceneRun();
  if (name === 'map') {
    render();
  } else if (name === 'battle') {
    // find a two-enemy battle on this floor for the cover shot
    run.floor = 5;
    let guard = 0;
    do {
      run.rng = run.rng; // keep the same stream; re-enter until two foes
      enterNode(run, { ...next, type:'battle', floor:5, visited:true });
      guard++;
    } while (run.combat.enemies.length < 2 && guard < 40);
    const c = run.combat;
    c.block = 9; c.str = 2; c.turn = 3;
    c.enemies[0].vuln = 2;
    if (c.enemies[1]) c.enemies[1].burn = 3;
    c.powers.push({ id:'furnace-heart', name:'Furnace Heart', glyph:'♥', fx:{ strPerTurn:1 } });
    c.hand = [
      { id:'ninth-bell', up:false }, { id:'ember-arc', up:true },
      { id:'tide-guard', up:true }, { id:'quick-wick', up:false },
      { id:'soot-bomb', up:false },
    ];
    c.energy = 3;
    c.log = ['You play Ember Arc+. Glass Eel takes 13.', 'Soot Moth hits you for 0 (6 blocked).'];
    render();
  } else if (name === 'reward') {
    run.reward = { kind:'elite', gold:41,
      cards:['eternal-flame', 'heart-of-glass', 'gloaming-step'],
      relics:['brass-wick', 'salt-heart', 'soot-crown'] };
    run.screen = 'reward';
    render();
  } else {
    render();
  }
}

function runAutotest() {
  const N = 200;
  const results = {};
  for (const diff of Object.keys(DIFFICULTIES)) {
    let wins = 0, bossRuns = 0, bossTurns = 0;
    for (let i = 0; i < N; i++) {
      const r = simulateRun(`autotest-${i}`, diff);
      if (r.won) wins++;
      if (r.bossTurns > 0) { bossRuns++; bossTurns += r.bossTurns; }
    }
    results[diff] = { winRate: wins / N, bossRate: bossRuns / N,
                      avgBossTurns: bossRuns ? bossTurns / bossRuns : 0 };
  }
  window.__autotest = results;
  app.innerHTML = `<section class="autotest"><h2>Autotest — greedy bot, ${N} full runs per difficulty</h2>
    ${Object.entries(results).map(([diff, r]) =>
      `<div>${esc(DIFFICULTIES[diff].name)}: win rate <strong>${(r.winRate * 100).toFixed(1)}%</strong>
       · reached boss ${(r.bossRate * 100).toFixed(1)}%
       · avg boss fight ${r.avgBossTurns.toFixed(1)} turns</div>`).join('')}
    <p>Every run played the complete loop: map → battles → rewards → elites → boss.</p></section>`;
}

if (params.get('autotest')) runAutotest();
else if (params.get('scene')) setupScene(params.get('scene'));
else render();
