// The Ninth Lantern — run engine. Pure logic, no DOM: the browser UI and
// the headless balance bot drive exactly the same functions.
import { CARDS, CARD_BY_ID, REWARD_POOL, cardFx, cardCost, starterDeck } from './data-cards.js';
import { ENEMIES, ENEMY_BY_ID, RELICS, RELIC_BY_ID, EVENTS } from './data-enemies.js';

// ---------- seeded RNG (mulberry32 over a hashed string seed) -------------
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seedStr) {
  let a = hashSeed(String(seedStr));
  const rng = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  rng.int = (lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
  rng.pick = arr => arr[Math.floor(rng() * arr.length)];
  rng.shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  rng.chance = p => rng() < p;
  return rng;
}

export const DIFFICULTIES = {
  ember:   { name:'Ember',   hp:80, enemyHp:0.84, enemyDmg:0.8,  blurb:'A gentler climb. Learn the tower.' },
  flame:   { name:'Flame',   hp:74, enemyHp:0.94, enemyDmg:0.88, blurb:'The climb as the keepers knew it.' },
  inferno: { name:'Inferno', hp:68, enemyHp:1.04, enemyDmg:1.0,  blurb:'The tower is already burning.' },
};
export const FLOORS = 12;

// ---------- map ------------------------------------------------------------
const NODE_LABEL = { battle:'Battle', elite:'Elite', event:'Event', shop:'Shop',
                     rest:'Rest', chest:'Chest', boss:'The Ninth Keeper' };
export { NODE_LABEL };

function nodeTypeFor(rng, floor) {
  if (floor === 0) return 'battle';
  const roll = rng();
  if (floor >= 3 && roll < 0.14) return 'elite';
  if (roll < 0.52) return 'battle';
  if (roll < 0.68) return 'event';
  if (roll < 0.78) return 'shop';
  if (roll < 0.88) return 'rest';
  return 'chest';
}

export function genMap(rng) {
  const widths = [3, 3, 4, 3, 4, 3, 4, 3, 4, 3, 2, 1];
  const rows = [];
  for (let f = 0; f < FLOORS; f++) {
    const w = widths[f];
    const row = [];
    for (let i = 0; i < w; i++) {
      row.push({
        id: `f${f}n${i}`, floor: f,
        x: w === 1 ? 0.5 : 0.12 + (0.76 * i) / (w - 1) + (rng() - 0.5) * 0.05,
        type: f === FLOORS - 1 ? 'boss' : nodeTypeFor(rng, f),
        edges: [], visited: false,
      });
    }
    rows.push(row);
  }
  // guaranteed landmarks so every run has a shape
  rows[4][rng.int(0, rows[4].length - 1)].type = 'elite';
  rows[8][rng.int(0, rows[8].length - 1)].type = 'elite';
  rows[5][rng.int(0, rows[5].length - 1)].type = 'chest';
  rows[7][rng.int(0, rows[7].length - 1)].type = 'shop';
  rows[10].forEach(n => { n.type = 'rest'; });
  rows[0].forEach(n => { n.type = 'battle'; });
  // edges: each node to its 1-2 nearest neighbours above; no orphans
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const node of rows[f]) {
      const sorted = [...rows[f + 1]].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.edges.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.edges.push(sorted[1].id);
    }
    for (const up of rows[f + 1]) {
      if (!rows[f].some(n => n.edges.includes(up.id))) {
        const near = [...rows[f]].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        near.edges.push(up.id);
      }
    }
  }
  return rows;
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachableNodes(run) {
  if (!run.currentNode) return run.map[0];
  const cur = nodeById(run, run.currentNode);
  return cur.edges.map(id => nodeById(run, id)).filter(Boolean);
}

// ---------- run state ------------------------------------------------------
export function newRun(seed, difficulty = 'flame') {
  const rng = makeRng(seed);
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.flame;
  return {
    seed: String(seed), difficulty, rng,
    hp: diff.hp, maxHp: diff.hp, gold: 60,
    deck: starterDeck(), relics: [],
    map: genMap(rng), currentNode: null, floor: 0,
    screen: 'map', combat: null, reward: null, shop: null,
    event: null, message: '', log: [],
    stats: { combats: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0, bossTurns: 0 },
    over: false, won: false,
  };
}
export const hasRelic = (run, id) => run.relics.includes(id);

function heal(run, amt) { run.hp = Math.min(run.maxHp, run.hp + amt); }
function gainGold(run, amt) { run.gold += amt; if (amt > 0) run.stats.goldEarned += amt; }

export function addRelic(run, id) {
  if (hasRelic(run, id)) { gainGold(run, 40); return; }
  run.relics.push(id);
  if (id === 'salt-heart') { run.maxHp += 14; heal(run, 14); }
}
function relicChoices(run, n = 3) {
  const pool = RELICS.filter(r => !hasRelic(run, r.id));
  return run.rng.shuffle([...pool]).slice(0, n).map(r => r.id);
}
function cardChoices(run, n = 3, elite = false) {
  const out = [];
  const weights = elite ? [['Common',0.35],['Uncommon',0.4],['Rare',0.25]]
                        : [['Common',0.58],['Uncommon',0.31],['Rare',0.11]];
  let guard = 0;
  while (out.length < n && guard++ < 60) {
    let roll = run.rng(), rarity = 'Common';
    for (const [r, w] of weights) { if (roll < w) { rarity = r; break; } roll -= w; }
    const pool = REWARD_POOL.filter(c => c.rarity === rarity && !out.includes(c.id));
    if (pool.length) out.push(run.rng.pick(pool).id);
  }
  return out;
}

// ---------- entering rooms -------------------------------------------------
export function enterNode(run, node) {
  node.visited = true;
  run.currentNode = node.id;
  run.floor = node.floor;
  run.message = '';
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'event') {
    run.event = run.rng.pick(EVENTS);
    run.screen = 'event';
  } else if (node.type === 'shop') {
    run.shop = genShop(run);
    run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'chest') {
    const gold = run.rng.int(55, 95);
    gainGold(run, gold);
    run.reward = { kind:'chest', gold, cards: cardChoices(run), relics: hasRelic(run,'drowned-key') ? relicChoices(run) : [] };
    run.screen = 'reward';
  }
}

function genShop(run) {
  const discount = hasRelic(run, 'tide-coin') ? 0.75 : 1;
  const price = base => Math.round(base * discount);
  const items = cardChoices(run, 4).map(id => ({
    kind:'card', id, sold:false,
    price: price({ Common:45, Uncommon:75, Rare:130 }[CARD_BY_ID[id].rarity]),
  }));
  const relicPool = relicChoices(run, 1);
  if (relicPool.length) items.push({ kind:'relic', id:relicPool[0], sold:false, price:price(150) });
  items.push({ kind:'remove', sold:false, price:price(60) });
  items.push({ kind:'heal', sold:false, price:price(40) });
  items.push({ kind:'upgrade', sold:false, price:price(70) });
  return { items };
}

export function buyShopItem(run, idx, cardIdx = -1) {
  const item = run.shop.items[idx];
  if (!item || item.sold || run.gold < item.price) return false;
  if ((item.kind === 'remove' || item.kind === 'upgrade') &&
      (cardIdx < 0 || cardIdx >= run.deck.length)) return false;
  if (item.kind === 'upgrade' && run.deck[cardIdx].up) return false;
  run.gold -= item.price;
  item.sold = true;
  if (item.kind === 'card') run.deck.push({ id:item.id, up:false });
  else if (item.kind === 'relic') addRelic(run, item.id);
  else if (item.kind === 'heal') heal(run, 25);
  else if (item.kind === 'remove') run.deck.splice(cardIdx, 1);
  else if (item.kind === 'upgrade') run.deck[cardIdx].up = true;
  return true;
}

export function restHeal(run) { heal(run, Math.round(run.maxHp * 0.3)); run.screen = 'map'; }
export function restUpgrade(run, cardIdx) {
  if (run.deck[cardIdx] && !run.deck[cardIdx].up) run.deck[cardIdx].up = true;
  run.screen = 'map';
}

export function resolveEvent(run, choiceIdx) {
  const choice = run.event.choices[choiceIdx];
  const d = choice.do || {};
  const notes = [];
  if (d.gold) {
    if (d.gold < 0 && run.gold < -d.gold) { notes.push('You cannot afford that.'); return notes; }
    gainGold(run, d.gold); notes.push(`${d.gold > 0 ? 'Gained' : 'Paid'} ${Math.abs(d.gold)} gold.`);
  }
  if (d.hp) { run.hp += d.hp; notes.push(`Took ${-d.hp} damage.`); }
  if (d.heal) { heal(run, d.heal); notes.push(`Healed ${d.heal} HP.`); }
  if (d.curse) { run.deck.push({ id:d.curse, up:false }); notes.push(`A curse joins your deck: ${CARD_BY_ID[d.curse].name}.`); }
  if (d.rareCard || d.uncommonCard) {
    const rarity = d.rareCard ? 'Rare' : 'Uncommon';
    const card = run.rng.pick(REWARD_POOL.filter(c => c.rarity === rarity));
    run.deck.push({ id:card.id, up:false }); notes.push(`Gained ${card.name}.`);
  }
  if (d.upgradeRandom) {
    const pool = run.deck.filter(c => !c.up && CARD_BY_ID[c.id].up);
    if (pool.length) { const c = run.rng.pick(pool); c.up = true; notes.push(`Upgraded ${CARD_BY_ID[c.id].name}.`); }
  }
  if (d.removeRandom && run.deck.length > 5) {
    const i = run.rng.int(0, run.deck.length - 1);
    notes.push(`Removed ${CARD_BY_ID[run.deck[i].id].name} from your deck.`);
    run.deck.splice(i, 1);
  }
  if (d.relic) {
    const [id] = relicChoices(run, 1);
    if (id) { addRelic(run, id); notes.push(`Gained relic: ${RELIC_BY_ID[id].name}.`); }
  }
  run.event = null;
  if (run.hp <= 0) { run.hp = 0; run.over = true; run.screen = 'over'; }
  else run.screen = 'map';
  return notes;
}

// ---------- combat ---------------------------------------------------------
function spawnEnemy(run, def, floor) {
  const diff = DIFFICULTIES[run.difficulty];
  const hpMul = (1 + floor * 0.04) * diff.enemyHp;
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * hpMul);
  return {
    defId: def.id, name: def.name, shape: def.shape, hue: def.hue, tier: def.tier,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, burn: 0,
    moveIdx: run.rng.int(0, def.moves.length - 1), intent: null,
  };
}

export function startCombat(run, kind) {
  const floor = run.floor;
  let defs = [];
  if (kind === 'boss') defs = [ENEMY_BY_ID['mother-of-low-tide']];
  else if (kind === 'elite') defs = [run.rng.pick(ENEMIES.filter(e => e.tier === 'elite'))];
  else {
    const pool = ENEMIES.filter(e => e.tier === 'normal');
    defs = [run.rng.pick(pool)];
    if (floor >= 2 && run.rng.chance(0.32)) defs.push(run.rng.pick(pool));
  }
  const c = {
    kind, enemies: defs.map(d => spawnEnemy(run, d, floor)),
    draw: run.rng.shuffle(run.deck.map(card => ({ ...card }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 0,
    block: hasRelic(run,'iron-bell') ? 8 : 0,
    str: hasRelic(run,'soot-crown') ? 1 : 0,
    dex: 0, vuln: 0, weak: 0, powers: [], log: [],
  };
  run.combat = c;
  run.screen = 'battle';
  run.stats.combats++;
  if (kind === 'elite') run.stats.elites++;
  for (const e of c.enemies) rollIntent(run, e);
  beginPlayerTurn(run, true);
}

function rollIntent(run, enemy) {
  const def = ENEMY_BY_ID[enemy.defId];
  enemy.intent = def.moves[enemy.moveIdx % def.moves.length];
  enemy.moveIdx++;
}

// Exact damage one intent hit will deal right now (what the badge shows).
export function intentHitDamage(run, enemy) {
  const m = enemy.intent;
  if (!m || m.k !== 'atk') return 0;
  const diff = DIFFICULTIES[run.difficulty];
  let dmg = (m.d + Math.floor(run.floor / 3) + enemy.str) * diff.enemyDmg;
  if (enemy.weak > 0) dmg *= 0.75;
  if (run.combat && run.combat.vuln > 0) dmg *= 1.5;
  return Math.max(0, Math.floor(dmg));
}
export function incomingDamage(run) {
  if (!run.combat) return 0;
  return run.combat.enemies.filter(e => e.hp > 0)
    .reduce((sum, e) => sum + intentHitDamage(run, e) * (e.intent.h || 1), 0);
}

function powerSum(c, key) { return c.powers.reduce((s, p) => s + (p.fx[key] || 0), 0); }

function drawCards(run, n, events) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.draw.length) {
      if (!c.discard.length) break;
      c.draw = run.rng.shuffle(c.discard);
      c.discard = [];
      events.push({ kind:'shuffle', text:'Discard shuffled into draw pile.' });
    }
    c.hand.push(c.draw.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  if (c.kind === 'boss') run.stats.bossTurns = c.turn;
  if (!first) {
    c.block = hasRelic(run,'candle-stub') ? Math.floor(c.block / 2) : 0;
    if (c.vuln > 0) c.vuln--;
    if (c.weak > 0) c.weak--;
  }
  c.str += powerSum(c, 'strPerTurn');
  c.block += powerSum(c, 'blockPerTurn');
  c.energy = c.maxEnergy + powerSum(c, 'energyPerTurn');
  if (first && hasRelic(run,'brass-wick')) c.energy += 2;
  const drawN = 5 + powerSum(c, 'drawPerTurn') + (first && hasRelic(run,'mothwing-charm') ? 2 : 0);
  drawCards(run, drawN, []);
}

function damageEnemy(run, enemy, raw, events, ignoreBlock = false) {
  let dmg = raw;
  if (enemy.vuln > 0 && !ignoreBlock) dmg = Math.floor(dmg * 1.5);
  let dealt = dmg;
  if (!ignoreBlock && enemy.block > 0) {
    const absorbed = Math.min(enemy.block, dmg);
    enemy.block -= absorbed;
    dealt = dmg - absorbed;
  }
  enemy.hp -= dealt;
  run.stats.damageDealt += Math.max(0, dealt);
  events.push({ kind:'hit', target:enemy, amount:dealt, blocked:dmg - dealt,
                text:`${enemy.name} takes ${dealt}.` });
  if (enemy.hp <= 0) events.push({ kind:'kill', target:enemy, text:`${enemy.name} is extinguished.` });
  return dealt;
}

function damagePlayer(run, raw, events, source) {
  const c = run.combat;
  let dmg = raw;
  const absorbed = Math.min(c.block, dmg);
  c.block -= absorbed;
  dmg -= absorbed;
  run.hp -= dmg;
  events.push({ kind:'hurt', amount:dmg, blocked:absorbed,
                text:`${source} hits you for ${dmg}${absorbed ? ` (${absorbed} blocked)` : ''}.` });
  if (run.hp <= 0) { run.hp = 0; run.over = true; run.screen = 'over'; }
}

export function cardNeedsTarget(card) {
  const fx = cardFx(card);
  return !fx.aoe && (fx.dmg || fx.vuln || fx.weak || fx.burn) && !fx.blockDmg ? true
       : !fx.aoe && !!fx.blockDmg;
}

export function playCard(run, handIdx, targetIdx = 0) {
  const c = run.combat;
  const events = [];
  if (!c || run.over) return events;
  const card = c.hand[handIdx];
  if (!card) return events;
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const cost = cardCost(card);
  if (def.type === 'Curse' || cost > c.energy) return events;
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  events.push({ kind:'play', card, text:`You play ${def.name}${card.up ? '+' : ''}.` });

  const alive = c.enemies.filter(e => e.hp > 0);
  const targets = fx.aoe ? alive : [alive[Math.min(targetIdx, alive.length - 1)]].filter(Boolean);

  if (fx.block) c.block += fx.block + c.dex;
  if (fx.str) c.str += fx.str;
  if (fx.dex) c.dex += fx.dex;
  if (fx.energy) c.energy += fx.energy;
  if (fx.heal) heal(run, fx.heal);
  if (fx.gold) gainGold(run, fx.gold);
  if (fx.power) c.powers.push({ id:def.id, name:def.name, glyph:def.glyph, fx:fx.power });
  if (def.type === 'Attack' && powerSum(c,'blockOnAttack')) c.block += powerSum(c,'blockOnAttack');

  for (const t of targets) {
    if (fx.vuln) t.vuln += fx.vuln;
    if (fx.weak) t.weak += fx.weak;
    if (fx.burn) t.burn += fx.burn;
    const hits = fx.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (t.hp <= 0) break;
      if (fx.dmg) damageEnemy(run, t, fx.dmg + c.str, events);
      else if (fx.blockDmg) damageEnemy(run, t, c.block + c.str, events);
    }
  }
  if (fx.draw) drawCards(run, fx.draw, events);
  if (def.type === 'Power' || fx.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  c.log.push(...events.map(e => e.text));
  checkCombatEnd(run, events);
  return events;
}

function checkCombatEnd(run, events) {
  const c = run.combat;
  if (!c || run.over) return;
  if (c.enemies.every(e => e.hp <= 0)) {
    if (hasRelic(run,'glass-anchor')) heal(run, 3);
    let gold = c.enemies.reduce((s, e) => {
      const g = ENEMY_BY_ID[e.defId].gold;
      return s + run.rng.int(g[0], g[1]);
    }, 0);
    if (hasRelic(run,'ember-ledger')) gold = Math.round(gold * 1.3);
    gainGold(run, gold);
    events.push({ kind:'victory', text:`Victory. +${gold} gold.` });
    if (c.kind === 'boss') {
      run.won = true; run.over = true; run.screen = 'win';
      run.reward = { kind:'boss', gold, cards:[], relics:[] };
    } else {
      run.reward = {
        kind: c.kind, gold,
        cards: cardChoices(run, 3, c.kind === 'elite'),
        relics: c.kind === 'elite' ? relicChoices(run) : [],
      };
      run.screen = 'reward';
    }
    run.combat = null;
  }
}

export function endTurn(run) {
  const c = run.combat;
  const events = [];
  if (!c || run.over) return events;
  // curses bite, hand discards
  for (const card of c.hand) {
    const fx = cardFx(card);
    if (fx.curseHp) {
      run.hp -= fx.curseHp;
      events.push({ kind:'hurt', amount:fx.curseHp, text:`${CARD_BY_ID[card.id].name} costs you ${fx.curseHp} HP.` });
    }
  }
  if (run.hp <= 0) { run.hp = 0; run.over = true; run.screen = 'over'; return events; }
  c.discard.push(...c.hand);
  c.hand = [];
  // enemies act
  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    if (e.burn > 0) {
      damageEnemy(run, e, e.burn, events, true);
      e.burn = Math.max(0, e.burn - 1);
      if (e.hp <= 0) continue;
    }
    const m = e.intent;
    if (m.k === 'atk') {
      const per = intentHitDamage(run, e);
      for (let h = 0; h < (m.h || 1); h++) {
        damagePlayer(run, per, events, e.name);
        if (run.over) return events;
      }
    } else if (m.k === 'blk') { e.block += m.a; events.push({ kind:'enemyBlock', target:e, text:`${e.name} gains ${m.a} Block.` }); }
    else if (m.k === 'buff') { e.str += m.s; events.push({ kind:'buff', target:e, text:`${e.name} gains ${m.s} Strength.` }); }
    else if (m.k === 'weak') { c.weak += m.a; events.push({ kind:'debuff', text:`${e.name} Weakens you (${m.a}).` }); }
    else if (m.k === 'vuln') { c.vuln += m.a; events.push({ kind:'debuff', text:`${e.name} makes you Vulnerable (${m.a}).` }); }
    else if (m.k === 'heal') { e.hp = Math.min(e.maxHp, e.hp + m.a); events.push({ kind:'enemyHeal', target:e, text:`${e.name} mends ${m.a} HP.` }); }
    else if (m.k === 'curse') {
      c.discard.push({ id:'drowned-name', up:false });
      events.push({ kind:'curse', text:`${e.name} whispers a Drowned Name into your discard pile.` });
    }
    if (e.vuln > 0) e.vuln--;
    if (e.weak > 0) e.weak--;
    e.block = 0;
    rollIntent(run, e);
  }
  c.log.push(...events.map(e => e.text));
  checkCombatEnd(run, events);
  if (run.combat && !run.over) beginPlayerTurn(run);
  return events;
}

// ---------- rewards --------------------------------------------------------
export function takeRewardCard(run, idx) {
  if (idx >= 0 && run.reward.cards[idx]) run.deck.push({ id:run.reward.cards[idx], up:false });
  else if (idx < 0) gainGold(run, 8); // skip pays a little
  run.reward.cards = [];
  if (!run.reward.relics.length) { run.reward = null; run.screen = 'map'; }
}
export function takeRewardRelic(run, idx) {
  if (idx >= 0 && run.reward.relics[idx]) addRelic(run, run.reward.relics[idx]);
  run.reward.relics = [];
  if (!run.reward.cards.length) { run.reward = null; run.screen = 'map'; }
}

// ---------- greedy balance bot ---------------------------------------------
function botCardScore(run, card) {
  const c = run.combat;
  const def = CARD_BY_ID[card.id];
  const fx = cardFx(card);
  const incoming = incomingDamage(run);
  const alive = c.enemies.filter(e => e.hp > 0);
  const weakest = Math.min(...alive.map(e => e.hp + e.block));
  let score = 0;
  if (fx.energy || fx.draw) score += 30 + (fx.draw || 0) * 6 + (fx.energy || 0) * 8;
  if (fx.power) score += 26 - c.turn * 2;
  if (fx.str || fx.dex) score += 22;
  if (fx.dmg) {
    const total = (fx.dmg + c.str) * (fx.hits || 1) * (fx.aoe ? alive.length : 1);
    score += total * 1.6;
    if (!fx.aoe && total >= weakest) score += 60; // take the kill
  }
  if (fx.blockDmg) score += c.block * 1.6;
  if (fx.block) score += Math.min(fx.block + c.dex, Math.max(0, incoming - c.block)) * 1.5
                        + (incoming > c.block ? 4 : 0);
  if (fx.weak || fx.vuln || fx.burn) score += 8;
  if (fx.heal) score += run.hp < run.maxHp * 0.6 ? fx.heal * 1.4 : fx.heal * 0.3;
  if (def.type === 'Curse') score = -999;
  return score / (cardCost(card) + 0.6);
}

function botCombat(run) {
  let guard = 0;
  while (run.combat && !run.over && guard++ < 300) {
    const c = run.combat;
    let best = -1, bestScore = 1.5;
    c.hand.forEach((card, i) => {
      if (cardCost(card) > c.energy || CARD_BY_ID[card.id].type === 'Curse') return;
      const s = botCardScore(run, card);
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) { endTurn(run); continue; }
    const alive = c.enemies.filter(e => e.hp > 0);
    const target = alive.indexOf(alive.reduce((a, b) => (a.hp + a.block < b.hp + b.block ? a : b)));
    playCard(run, best, target);
  }
}

function botPickNode(run) {
  const options = reachableNodes(run);
  const hpFrac = run.hp / run.maxHp;
  const rank = n => {
    if (n.type === 'boss') return 0;
    if (n.type === 'rest') return hpFrac < 0.55 ? 100 : 30;
    if (n.type === 'elite') return hpFrac > 0.62 ? 80 : 5;
    if (n.type === 'shop') return run.gold >= 90 ? 70 : 25;
    if (n.type === 'chest') return 65;
    if (n.type === 'event') return 55;
    return 50;
  };
  return options.sort((a, b) => rank(b) - rank(a))[0];
}

export function simulateRun(seed, difficulty = 'flame') {
  const run = newRun(seed, difficulty);
  let guard = 0;
  while (!run.over && guard++ < 200) {
    if (run.screen === 'map') enterNode(run, botPickNode(run));
    else if (run.screen === 'battle') botCombat(run);
    else if (run.screen === 'reward') {
      if (run.reward.cards.length) {
        const scored = run.reward.cards.map((id, i) => {
          const def = CARD_BY_ID[id];
          const fx = def.fx;
          const value = (fx.dmg || 0) * (fx.hits || 1) + (fx.block || 0) * 0.7
            + (fx.power ? 12 : 0) + (fx.draw || 0) * 4 + (fx.str || 0) * 8
            + ({ Common:0, Uncommon:4, Rare:9 }[def.rarity]);
          return [value, i];
        }).sort((a, b) => b[0] - a[0]);
        takeRewardCard(run, run.deck.length > 22 && scored[0][0] < 8 ? -1 : scored[0][1]);
      }
      if (run.reward && run.reward.relics.length) takeRewardRelic(run, 0);
    }
    else if (run.screen === 'event') {
      const hpFrac = run.hp / run.maxHp;
      let idx = run.event.choices.findIndex(ch => (ch.do.heal && hpFrac < 0.6));
      if (idx < 0) idx = run.event.choices.findIndex(ch => ch.do.gold > 0 && !ch.do.curse);
      if (idx < 0) idx = run.event.choices.length - 1;
      resolveEvent(run, idx);
    }
    else if (run.screen === 'shop') {
      let bought = true, loops = 0;
      while (bought && loops++ < 6) {
        bought = false;
        const items = run.shop.items;
        const relicIdx = items.findIndex(it => it.kind === 'relic' && !it.sold && run.gold >= it.price + 20);
        const cardIdx = items.findIndex(it => it.kind === 'card' && !it.sold && run.gold >= it.price
          && CARD_BY_ID[it.id].rarity !== 'Common');
        const healIdx = items.findIndex(it => it.kind === 'heal' && !it.sold && run.gold >= it.price);
        if (run.hp < run.maxHp * 0.45 && healIdx >= 0) bought = buyShopItem(run, healIdx);
        else if (relicIdx >= 0) bought = buyShopItem(run, relicIdx);
        else if (cardIdx >= 0) bought = buyShopItem(run, cardIdx);
      }
      run.shop = null; run.screen = 'map';
    }
    else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.62) restHeal(run);
      else {
        const idx = run.deck.findIndex(c => !c.up && CARD_BY_ID[c.id].rarity !== 'Starter');
        if (idx >= 0) restUpgrade(run, idx); else restHeal(run);
      }
    }
    else break;
  }
  return { won: run.won, floor: run.floor, hp: run.hp, maxHp: run.maxHp,
           bossTurns: run.stats.bossTurns, turns: run.stats.turns,
           deckSize: run.deck.length, relics: run.relics.length };
}

export { CARDS, CARD_BY_ID, ENEMIES, RELICS, EVENTS };
