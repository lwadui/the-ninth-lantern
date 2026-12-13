// The Ninth Lantern — rendering. Pure string builders: main.js owns state
// and event wiring, everything visual is produced here.
import { CARD_BY_ID, cardCost, cardText } from './data-cards.js';
import { RELIC_BY_ID, ENEMY_BY_ID } from './data-enemies.js';
import { DIFFICULTIES, NODE_LABEL, intentHitDamage, incomingDamage, reachableNodes } from './engine.js';

export const esc = s => String(s).replace(/[&<>"']/g, ch =>
  ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));

// ---------- creature art (inline SVG silhouettes) --------------------------
const SHAPE_EXTRA = {
  moth: h => `<ellipse cx="34" cy="52" rx="30" ry="17" fill="hsl(${h},55%,42%)" opacity=".75" transform="rotate(-28 34 52)"/>
              <ellipse cx="106" cy="52" rx="30" ry="17" fill="hsl(${h},55%,42%)" opacity=".75" transform="rotate(28 106 52)"/>
              <path d="M62 34 Q48 12 36 10 M78 34 Q92 12 104 10" stroke="hsl(${h},60%,60%)" stroke-width="3" fill="none"/>`,
  crab: h => `<circle cx="26" cy="58" r="17" fill="hsl(${h},62%,40%)"/><circle cx="114" cy="58" r="17" fill="hsl(${h},62%,40%)"/>
              <path d="M20 44 L34 56 M120 44 L106 56" stroke="hsl(${h},70%,26%)" stroke-width="5"/>
              <path d="M38 104 l-14 12 M102 104 l14 12 M48 110 l-8 13 M92 110 l8 13" stroke="hsl(${h},55%,34%)" stroke-width="5" stroke-linecap="round"/>`,
  imp: h => `<path d="M48 36 L38 10 L60 26 M92 36 L102 10 L80 26" fill="hsl(${h},60%,38%)"/>
             <path d="M104 96 Q128 88 124 66" stroke="hsl(${h},65%,45%)" stroke-width="5" fill="none"/><circle cx="124" cy="63" r="6" fill="hsl(${h},80%,58%)"/>`,
  ghost: h => `<path d="M40 118 q8-12 15 0 q8-12 15 0 q8-12 15 0 q8-12 15 0" fill="hsl(${h},45%,30%)"/>
               <ellipse cx="70" cy="86" rx="11" ry="15" fill="hsl(${h},40%,18%)"/>`,
  hound: h => `<path d="M46 34 L40 8 L62 24 M94 34 L100 8 L78 24" fill="hsl(${h},55%,32%)"/>
               <path d="M56 84 h28 l-5 16 h-18 z" fill="hsl(${h},45%,24%)"/>
               <path d="M60 100 l3 8 M70 100 l3 8 M80 100 l3 8" stroke="#e8e2d0" stroke-width="3"/>`,
  eel: h => `<path d="M24 112 Q44 66 70 78 Q98 90 108 40" stroke="hsl(${h},70%,42%)" stroke-width="17" fill="none" stroke-linecap="round" opacity=".9"/>
             <circle cx="88" cy="66" r="5" fill="hsl(${h},85%,66%)"/><circle cx="58" cy="86" r="4" fill="hsl(${h},85%,66%)"/>`,
  acolyte: h => `<path d="M70 8 L102 62 H38 Z" fill="hsl(${h},45%,30%)"/>
                 <circle cx="70" cy="104" r="13" fill="hsl(46,85%,52%)"/><rect x="63" y="84" width="14" height="9" rx="3" fill="hsl(46,70%,40%)"/>`,
  warden: h => `<rect x="42" y="66" width="56" height="44" rx="7" fill="hsl(${h},60%,20%)"/>
                <rect x="52" y="76" width="36" height="26" rx="4" fill="hsl(28,95%,52%)"/>
                <path d="M70 76 v26 M52 89 h36" stroke="hsl(${h},70%,16%)" stroke-width="4"/>
                <path d="M48 30 h44 l-6-16 H54 Z" fill="hsl(${h},50%,30%)"/>`,
  revenant: h => `<path d="M30 116 q13-16 26 0 q13-16 26 0 q13-16 28 0 v8 H30 Z" fill="hsl(${h},65%,36%)"/>
                  <path d="M44 44 Q70 22 96 44" stroke="hsl(${h},80%,62%)" stroke-width="5" fill="none"/>`,
  mother: h => `<path d="M40 34 L48 8 L62 28 L70 4 L78 28 L92 8 L100 34 Z" fill="hsl(46,85%,50%)"/>
                <path d="M34 110 q-12 14-4 22 M52 116 q-6 14 2 20 M88 116 q6 14-2 20 M106 110 q12 14 4 22" stroke="hsl(${h},60%,40%)" stroke-width="7" fill="none" stroke-linecap="round"/>`,
};

export function enemyArt(enemy, big = false) {
  const h = enemy.hue;
  const extra = (SHAPE_EXTRA[enemy.shape] || SHAPE_EXTRA.ghost)(h);
  return `<svg class="creature ${big ? 'creature-big' : ''}" viewBox="0 0 140 140" aria-hidden="true">
    <defs><radialGradient id="g${enemy.defId}" cx="42%" cy="34%">
      <stop offset="0%" stop-color="hsl(${h},62%,52%)"/><stop offset="100%" stop-color="hsl(${h},58%,24%)"/>
    </radialGradient></defs>
    ${extra}
    <ellipse cx="70" cy="72" rx="34" ry="42" fill="url(#g${enemy.defId})"/>
    <circle cx="57" cy="62" r="5.5" fill="#ffe9a8"/><circle cx="83" cy="62" r="5.5" fill="#ffe9a8"/>
    <circle cx="57" cy="62" r="2.4" fill="#1a1206"/><circle cx="83" cy="62" r="2.4" fill="#1a1206"/>
    <path d="M58 86 Q70 93 82 86" stroke="hsl(${h},70%,16%)" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  </svg>`;
}

export function keeperArt() {
  return `<svg class="creature creature-keeper" viewBox="0 0 140 140" aria-hidden="true">
    <defs><radialGradient id="keeperGlow" cx="50%" cy="50%">
      <stop offset="0%" stop-color="hsl(44,100%,72%)" stop-opacity=".95"/>
      <stop offset="100%" stop-color="hsl(44,100%,55%)" stop-opacity="0"/>
    </radialGradient></defs>
    <circle cx="102" cy="82" r="34" fill="url(#keeperGlow)"/>
    <path d="M70 30 Q94 44 92 84 L96 126 H44 L48 84 Q46 44 70 30 Z" fill="hsl(222,42%,30%)"/>
    <path d="M70 8 Q92 22 90 48 Q80 34 70 34 Q60 34 50 48 Q48 22 70 8 Z" fill="hsl(222,50%,20%)"/>
    <circle cx="70" cy="44" r="12" fill="hsl(32,58%,74%)"/>
    <circle cx="65.5" cy="43" r="1.9" fill="#241a10"/><circle cx="74.5" cy="43" r="1.9" fill="#241a10"/>
    <path d="M65 51 Q70 54 75 51" stroke="#8a5a3a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M54 60 Q70 70 86 60 L88 72 Q70 82 52 72 Z" fill="hsl(16,72%,46%)"/>
    <path d="M86 82 L100 88" stroke="hsl(222,42%,36%)" stroke-width="9" stroke-linecap="round"/>
    <path d="M102 76 v-6 M96 70 h12" stroke="hsl(38,70%,34%)" stroke-width="3.5"/>
    <rect x="93" y="76" width="19" height="27" rx="3" fill="hsl(38,70%,30%)"/>
    <rect x="96.5" y="80" width="12" height="19" rx="2" fill="hsl(46,100%,64%)"/>
    <path d="M102.5 84 q4 6 0 11 q-4-5 0-11" fill="hsl(24,100%,55%)"/>
    <path d="M52 122 h36" stroke="hsl(222,50%,16%)" stroke-width="6" stroke-linecap="round"/>
  </svg>`;
}

// ---------- cards ----------------------------------------------------------
export function cardHtml(card, { action = '', index = 0, playable = true, selected = false, small = false, price = null, handCount = 0 } = {}) {
  const def = CARD_BY_ID[card.id];
  const cost = cardCost(card);
  const rarityClass = def.rarity.toLowerCase();
  // Fan the hand around its real centre so edge cards stay fully readable;
  // cards sit side by side with a gap instead of overlapping each other.
  const offset = handCount > 1 ? index - (handCount - 1) / 2 : 0;
  const rot = small ? 0 : offset * 1.5;
  const lift = small ? 0 : Math.abs(offset) * 4;
  return `<div class="card-wrap" style="--rot:${rot}deg;--lift:${lift}px">
    <button type="button" class="card card-${def.type.toLowerCase()} rarity-${rarityClass}
      ${playable ? '' : 'card-unplayable'} ${selected ? 'card-selected' : ''} ${small ? 'card-small' : ''}"
      ${action ? `data-action="${action}" data-index="${index}"` : 'disabled'}
      title="${esc(def.name)} — ${esc(cardText(card))}">
      <span class="card-cost ${cost >= 99 ? 'card-cost-curse' : ''}">${cost >= 99 ? '✝' : cost}</span>
      <span class="card-name">${esc(def.name)}${card.up ? '<span class="card-up">+</span>' : ''}</span>
      <span class="card-art" style="background:radial-gradient(circle at 50% 38%, hsl(${def.hue},82%,58%), hsl(${def.hue},70%,26%) 78%)">
        <span class="card-glyph">${def.glyph}</span>
      </span>
      <span class="card-type">${def.type} · ${def.rarity}</span>
      <span class="card-text">${esc(cardText(card))}</span>
      ${price !== null ? `<span class="card-price">◎ ${price} gold</span>` : ''}
      ${!small && action === 'play-card' ? `<span class="card-key">${index + 1}</span>` : ''}
    </button>
  </div>`;
}

// ---------- top bar --------------------------------------------------------
export function topBarHtml(run, muted) {
  const relics = run.relics.map(id => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic-chip" title="${esc(r.name)} — ${esc(r.text)}" style="--hue:${r.hue}">${r.glyph}</span>`;
  }).join('');
  return `<header class="topbar">
    <div class="brand"><span class="brand-lantern">✦</span> THE NINTH LANTERN</div>
    <div class="top-stats">
      <span class="stat stat-hp" title="Health">♥ ${run.hp}<small>/${run.maxHp}</small></span>
      <span class="stat stat-gold" title="Gold">◎ ${run.gold}</span>
      <span class="stat" title="Floor">Floor ${Math.min(run.floor + 1, 12)}<small>/12</small></span>
      <span class="stat" title="Seed">Seed ${esc(run.seed)}</span>
      <span class="relic-row">${relics}</span>
    </div>
    <div class="top-actions">
      <button type="button" class="btn btn-ghost" data-action="show-deck" title="View deck (D)">Deck (${run.deck.length})</button>
      <button type="button" class="btn btn-ghost" data-action="show-help" title="How to play">?</button>
      <button type="button" class="btn btn-ghost" data-action="toggle-mute" title="Sound (M)">${muted ? '🔇' : '🔊'}</button>
    </div>
  </header>`;
}

// ---------- title ----------------------------------------------------------
export function titleHtml(records, selectedDiff, seed) {
  const diffs = Object.entries(DIFFICULTIES).map(([key, d]) => `
    <button type="button" class="diff-card ${key === selectedDiff ? 'diff-selected' : ''}"
      data-action="pick-diff" data-diff="${key}">
      <strong>${d.name}</strong><span>${d.blurb}</span><small>${d.hp} HP</small>
    </button>`).join('');
  return `<section class="title-screen">
    <div class="title-art">${keeperArt()}
      <div class="title-tower" aria-hidden="true">${'<i></i>'.repeat(9)}</div>
    </div>
    <h1 class="game-title">THE NINTH<br>LANTERN</h1>
    <p class="tagline">A roguelike deckbuilder of tide and ember. Climb twelve flooded floors,
      build a deck from sparks and salt, and relight the ninth lantern — or join the keepers
      the sea already collected.</p>
    <div class="diff-row">${diffs}</div>
    <div class="title-controls">
      <label class="seed-label">Seed <input id="seed-input" class="seed-input" value="${esc(seed)}" maxlength="24"></label>
      <button type="button" class="btn btn-primary btn-big" data-action="start-run">Light the lantern →</button>
      <button type="button" class="btn" data-action="show-help">How to play</button>
    </div>
    <p class="title-meta">30 cards · 10 creatures · 10 relics · 5 events · branching map · seeded runs</p>
    ${records.runs ? `<p class="records">Runs ${records.runs} · Victories ${records.wins} · Best floor ${records.bestFloor}/12</p>` : ''}
  </section>`;
}

export function helpHtml() {
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal" role="dialog">
    <h2>How to play</h2>
    <ul class="help-list">
      <li><strong>Climb:</strong> pick a glowing room on the map. Battles, elites, events, shops, rests and chests branch upward to the Mother of Low Tide on floor 12.</li>
      <li><strong>Fight:</strong> you have <strong>3 Energy</strong> and draw <strong>5 cards</strong> each turn. Click a card to play it; targeted cards then ask you to click an enemy. Keys <kbd>1</kbd>–<kbd>9</kbd> play cards, <kbd>E</kbd> ends the turn.</li>
      <li><strong>Intents:</strong> the badge above each enemy is exact — ⚔ 12 means 12 damage is coming. Block absorbs it, Weak cuts enemy damage by 25%, Vulnerable makes hits land 50% harder, Burn ticks through Block.</li>
      <li><strong>Build:</strong> after each fight choose 1 of 3 cards (or skip for gold). Elites grant a relic choice. Rests heal or upgrade a card; shops sell cards, relics, removal and healing.</li>
      <li><strong>Keys:</strong> <kbd>D</kbd> deck · <kbd>M</kbd> mute · <kbd>Esc</kbd> close / deselect.</li>
    </ul>
    <button type="button" class="btn btn-primary" data-action="close-modal">Back to the climb</button>
  </div></div>`;
}

export function deckHtml(run) {
  const sorted = [...run.deck].sort((a, b) =>
    CARD_BY_ID[a.id].name.localeCompare(CARD_BY_ID[b.id].name));
  return `<div class="modal-backdrop" data-action="close-modal"><div class="modal modal-wide" role="dialog">
    <h2>Your deck (${run.deck.length} cards)</h2>
    <div class="deck-grid">${sorted.map((c, i) => cardHtml(c, { index:i, small:true })).join('')}</div>
    <button type="button" class="btn btn-primary" data-action="close-modal">Close</button>
  </div></div>`;
}

// ---------- map ------------------------------------------------------------
const NODE_ICON = { battle:'⚔', elite:'☠', event:'?', shop:'◎', rest:'♨', chest:'⚷', boss:'♛' };

export function mapHtml(run) {
  const reachable = new Set(reachableNodes(run).map(n => n.id));
  const height = 462;
  const pos = n => ({ x: n.x * 100, y: height - 44 - n.floor * ((height - 88) / 11) });
  let lines = '';
  for (const row of run.map) for (const n of row) {
    for (const edgeId of n.edges) {
      const target = run.map.flat().find(m => m.id === edgeId);
      const a = pos(n), b = pos(target);
      const walked = n.visited && target.visited;
      const open = run.currentNode === n.id && reachable.has(edgeId);
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="map-line ${walked ? 'map-line-walked' : ''} ${open ? 'map-line-open' : ''}"/>`;
    }
  }
  const nodes = run.map.flat().map(n => {
    const p = pos(n);
    const isReachable = reachable.has(n.id);
    const isCurrent = run.currentNode === n.id;
    return `<button type="button" class="map-node node-${n.type}
        ${isReachable ? 'node-reachable' : ''} ${n.visited ? 'node-visited' : ''} ${isCurrent ? 'node-current' : ''}"
        style="left:${p.x}%;top:${p.y}px"
        ${isReachable ? `data-action="enter-node" data-id="${n.id}"` : 'disabled'}
        title="Floor ${n.floor + 1} — ${NODE_LABEL[n.type]}">
        <span class="node-icon">${NODE_ICON[n.type]}</span>
        <span class="node-label">${NODE_LABEL[n.type]}</span>
      </button>`;
  }).join('');
  return `<section class="map-screen">
    <div class="screen-head">
      <h2>${run.currentNode ? 'Choose your next room' : 'The tower, twelve floors up'}</h2>
      <p>♥ ${run.hp}/${run.maxHp} · ◎ ${run.gold} gold · ${run.deck.length} cards · ${run.relics.length} relics.
         Glowing rooms are reachable. The Mother of Low Tide waits at the top.</p>
      <div class="map-legend">${Object.entries(NODE_LABEL).map(([k, v]) =>
        `<span><i class="legend-dot node-${k}">${NODE_ICON[k]}</i>${v}</span>`).join('')}</div>
    </div>
    <div class="map-board" style="height:${height}px">
      <svg class="map-lines" viewBox="0 0 100 ${height}" preserveAspectRatio="none">${lines}</svg>
      ${nodes}
    </div>
  </section>`;
}

// ---------- battle ---------------------------------------------------------
function intentBadge(run, enemy) {
  const m = enemy.intent;
  if (!m) return '';
  let icon = '?', text = '';
  if (m.k === 'atk') { const per = intentHitDamage(run, enemy); icon = '⚔'; text = (m.h || 1) > 1 ? `${per}×${m.h}` : `${per}`; }
  else if (m.k === 'blk') { icon = '🛡'; text = `${m.a}`; }
  else if (m.k === 'buff') { icon = '↑'; text = `STR +${m.s}`; }
  else if (m.k === 'weak') { icon = '↓'; text = `Weak ${m.a}`; }
  else if (m.k === 'vuln') { icon = '◎'; text = `Vuln ${m.a}`; }
  else if (m.k === 'heal') { icon = '✚'; text = `${m.a}`; }
  else if (m.k === 'curse') { icon = '✝'; text = 'Curse'; }
  const danger = m.k === 'atk' && intentHitDamage(run, enemy) * (m.h || 1) >= 14;
  return `<div class="intent ${danger ? 'intent-danger' : ''}" title="Intent: ${esc(text)}">${icon} ${esc(text)}</div>`;
}

function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip chip-block">🛡 ${entity.block}</span>`);
  if (entity.str) chips.push(`<span class="chip chip-str">STR ${entity.str > 0 ? '+' : ''}${entity.str}</span>`);
  if (isPlayer && entity.dex) chips.push(`<span class="chip chip-dex">DEX +${entity.dex}</span>`);
  if (entity.vuln > 0) chips.push(`<span class="chip chip-vuln">Vulnerable ${entity.vuln}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip chip-weak">Weak ${entity.weak}</span>`);
  if (!isPlayer && entity.burn > 0) chips.push(`<span class="chip chip-burn">Burn ${entity.burn}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

function hpBar(hp, maxHp) {
  const pct = Math.max(0, Math.round((hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpfill ${pct <= 30 ? 'hpfill-low' : ''}" style="width:${pct}%"></div>
    <span>${hp} / ${maxHp}</span></div>`;
}

export function battleHtml(run, ui) {
  const c = run.combat;
  const incoming = incomingDamage(run);
  const enemies = c.enemies.map((e, i) => {
    const aliveIdx = c.enemies.filter(x => x.hp > 0).indexOf(e);
    const targetable = ui.selectedCard !== null && e.hp > 0;
    return `<div class="enemy ${e.hp <= 0 ? 'enemy-dead' : ''} ${targetable ? 'enemy-targetable' : ''}"
        data-enemy="${i}" ${targetable ? `data-action="target-enemy" data-index="${aliveIdx}"` : ''}>
      ${e.hp > 0 ? intentBadge(run, e) : ''}
      <div class="enemy-art">${enemyArt(e, e.tier !== 'normal')}</div>
      <div class="enemy-name">${esc(e.name)}${e.tier !== 'normal' ? ` <span class="tier">${e.tier.toUpperCase()}</span>` : ''}</div>
      ${hpBar(Math.max(0, e.hp), e.maxHp)}
      ${statusChips(e)}
    </div>`;
  }).join('');
  const hand = c.hand.map((card, i) => {
    const def = CARD_BY_ID[card.id];
    const playable = def.type !== 'Curse' && cardCost(card) <= c.energy;
    return cardHtml(card, { action:'play-card', index:i, playable, selected: ui.selectedCard === i, handCount: c.hand.length });
  }).join('');
  const powers = c.powers.map(p =>
    `<span class="power-chip" title="${esc(p.name)}">${p.glyph} ${esc(p.name)}</span>`).join('');
  const log = c.log.slice(-4).map(line => `<div>${esc(line)}</div>`).join('');
  // First battle of the run only: a three-step guide that advances as the
  // player acts (pick a card → pick a target → end the turn) and is gone
  // from the second fight onward.
  const playedAny = c.discard.length + c.exhaust.length > 0 || c.powers.length > 0;
  const guideStep = ui.selectedCard !== null ? 2 : (playedAny || c.turn > 1 ? 3 : 1);
  const guide = run.stats.combats === 1 ? `<div class="guide-bar" role="note">
      ${['① Click a card in your hand to play it', '② Click an enemy to aim it', '③ Done? Press End Turn — the badge above each enemy is the damage coming']
        .map((text, i) => `<span class="guide-step ${guideStep === i + 1 ? 'guide-active' : guideStep > i + 1 ? 'guide-done' : ''}">${guideStep > i + 1 ? '✓ ' : ''}${text}</span>`).join('<span class="guide-arrow">→</span>')}
    </div>` : '';
  return `<section class="battle-screen">
    <div class="battle-field">
      <div class="player-side" data-player="1">
        <div class="player-art">${keeperArt()}</div>
        <div class="enemy-name">Wren, Lantern Keeper</div>
        ${hpBar(run.hp, run.maxHp)}
        ${statusChips(c, true)}
        ${powers ? `<div class="powers">${powers}</div>` : ''}
      </div>
      <div class="battle-mid">
        <div class="turn-banner">Turn ${c.turn} · Floor ${run.floor + 1} — ${c.kind === 'boss' ? 'The Mother of Low Tide' : c.kind === 'elite' ? 'Elite' : 'Battle'}</div>
        <div class="incoming ${incoming > c.block ? 'incoming-danger' : ''}">
          Incoming damage: <strong>${incoming}</strong> · Your Block: <strong>${c.block}</strong>
        </div>
        <div class="battle-log">${log}</div>
        ${ui.selectedCard !== null ? '<div class="target-hint">Choose a target (Esc to cancel)</div>' : ''}
      </div>
      <div class="enemy-side">${enemies}</div>
    </div>
    ${guide}
    <div class="hand-bar">
      <div class="pile pile-draw" title="Draw pile">🂠<span>${c.draw.length}</span><small>Draw</small></div>
      <div class="energy-orb" title="Energy"><strong>${c.energy}</strong><small>/${c.maxEnergy} Energy</small></div>
      <div class="hand">${hand || '<p class="empty-hand">No cards in hand.</p>'}</div>
      <div class="hand-actions">
        <button type="button" class="btn btn-primary btn-end ${run.stats.combats === 1 && guideStep === 3 ? 'btn-guide-glow' : ''}" data-action="end-turn">End Turn ⏎</button>
        <div class="pile-row">
          <span class="pile" title="Discard pile">♻ ${c.discard.length}<small>Discard</small></span>
          <span class="pile" title="Exhaust pile">✦ ${c.exhaust.length}<small>Exhaust</small></span>
        </div>
      </div>
    </div>
  </section>`;
}

// ---------- reward / event / shop / rest / endings -------------------------
export function rewardHtml(run) {
  const r = run.reward;
  const title = r.kind === 'elite' ? 'Elite extinguished!' : r.kind === 'chest' ? 'The chest sighs open'
    : 'Victory — the light holds';
  let body = `<p class="reward-gold">+◎ ${r.gold} gold</p>`;
  if (r.cards.length) {
    body += `<h3>Choose a card for your deck</h3>
      <div class="choice-row">${r.cards.map((id, i) =>
        cardHtml({ id, up:false }, { action:'take-card', index:i, small:true })).join('')}</div>
      <button type="button" class="btn" data-action="skip-card">Skip (+8 gold)</button>`;
  }
  if (r.relics.length) {
    body += `<h3>Choose a relic</h3><div class="choice-row">${r.relics.map((id, i) => {
      const relic = RELIC_BY_ID[id];
      return `<button type="button" class="relic-card" data-action="take-relic" data-index="${i}">
        <span class="relic-glyph" style="--hue:${relic.hue}">${relic.glyph}</span>
        <strong>${esc(relic.name)}</strong><span>${esc(relic.text)}</span></button>`;
    }).join('')}</div>
    <button type="button" class="btn" data-action="skip-relic">Leave them</button>`;
  }
  return `<section class="panel-screen"><div class="panel">
    <h2>${title}</h2>${body}
    <p class="panel-foot">♥ ${run.hp}/${run.maxHp} · ◎ ${run.gold} · Deck ${run.deck.length} cards</p>
  </div></section>`;
}

export function eventHtml(run) {
  const ev = run.event;
  return `<section class="panel-screen"><div class="panel">
    <div class="event-glyph">${ev.glyph}</div>
    <h2>${esc(ev.name)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    <div class="event-choices">${ev.choices.map((ch, i) => `
      <button type="button" class="btn btn-choice" data-action="event-choice" data-index="${i}">
        <strong>${esc(ch.label)}</strong><span>${esc(ch.hint)}</span>
      </button>`).join('')}
    </div>
  </div></section>`;
}

export function shopHtml(run, ui) {
  const items = run.shop.items.map((item, i) => {
    if (item.kind === 'card') {
      return `<div class="shop-slot ${item.sold ? 'shop-sold' : ''}">
        ${cardHtml({ id:item.id, up:false }, { action: item.sold ? '' : 'buy-item', index:i, price:item.price })}
        ${item.sold ? '<span class="sold-tag">SOLD</span>' : ''}</div>`;
    }
    const label = item.kind === 'relic' ? `${RELIC_BY_ID[item.id].glyph} ${RELIC_BY_ID[item.id].name}`
      : item.kind === 'remove' ? '✂ Remove a card'
      : item.kind === 'heal' ? '✚ Heal 25 HP' : '⬆ Upgrade a card';
    const sub = item.kind === 'relic' ? RELIC_BY_ID[item.id].text
      : item.kind === 'remove' ? 'Thin your deck.' : item.kind === 'heal' ? 'Warm soup, dry socks.'
      : 'Smith a card to its + form.';
    return `<button type="button" class="shop-service ${item.sold ? 'shop-sold' : ''}"
      ${item.sold ? 'disabled' : `data-action="buy-item" data-index="${i}"`}>
      <strong>${esc(label)}</strong><span>${esc(sub)}</span>
      <span class="card-price">◎ ${item.price} gold</span>${item.sold ? '<span class="sold-tag">SOLD</span>' : ''}
    </button>`;
  }).join('');
  let picker = '';
  if (ui.pickMode) {
    picker = `<h3>Choose a card to ${ui.pickMode === 'remove' ? 'remove' : 'upgrade'}</h3>
      <div class="deck-grid deck-grid-pick">${run.deck.map((c, i) =>
        cardHtml(c, { action:'pick-deck-card', index:i, small:true,
                      playable: ui.pickMode === 'remove' || !c.up })).join('')}</div>
      <button type="button" class="btn" data-action="cancel-pick">Cancel</button>`;
  }
  return `<section class="panel-screen panel-wide"><div class="panel panel-shop">
    <h2>◎ The Drowned Market</h2>
    <p>"Everything must go. The tide insists." You have ◎ ${run.gold} gold.</p>
    <div class="shop-grid">${items}</div>${picker}
    <button type="button" class="btn btn-primary" data-action="leave-shop">Leave the market →</button>
  </div></section>`;
}

export function restHtml(run, ui) {
  let body = '';
  if (ui.restMode === 'upgrade') {
    body = `<h3>Choose a card to upgrade</h3>
      <div class="deck-grid deck-grid-pick">${run.deck.map((c, i) =>
        cardHtml(c, { action:'rest-upgrade-card', index:i, small:true, playable:!c.up })).join('')}</div>
      <button type="button" class="btn" data-action="rest-back">Back</button>`;
  } else {
    body = `<div class="event-choices">
      <button type="button" class="btn btn-choice" data-action="rest-heal">
        <strong>♨ Rest by the brazier</strong><span>Heal ${Math.round(run.maxHp * 0.3)} HP (30% of max).</span></button>
      <button type="button" class="btn btn-choice" data-action="rest-upgrade">
        <strong>⬆ Smith a card</strong><span>Upgrade one card to its + form.</span></button>
    </div>`;
  }
  return `<section class="panel-screen"><div class="panel">
    <div class="event-glyph">♨</div>
    <h2>A dry landing</h2>
    <p class="event-text">For once, the floor is only damp. ♥ ${run.hp}/${run.maxHp}.</p>
    ${body}
  </div></section>`;
}

export function endingHtml(run) {
  const s = run.stats;
  const won = run.won;
  return `<section class="panel-screen"><div class="panel ending">
    <div class="event-glyph">${won ? '☀' : '☾'}</div>
    <h2>${won ? 'The ninth lantern burns again' : 'The light goes out'}</h2>
    <p class="event-text">${won
      ? 'Dawn, of a sort, reaches the top of the tower. Somewhere below, the tide gives back a name or two.'
      : `Wren's lantern sinks on floor ${run.floor + 1}. The tower keeps the light. It always keeps the light.`}</p>
    <div class="ending-stats">
      <span>Floors climbed<strong>${run.floor + 1}/12</strong></span>
      <span>Combats<strong>${s.combats}</strong></span>
      <span>Cards played<strong>${s.cardsPlayed}</strong></span>
      <span>Damage dealt<strong>${s.damageDealt}</strong></span>
      <span>Deck size<strong>${run.deck.length}</strong></span>
      <span>Relics<strong>${run.relics.length}</strong></span>
      <span>Gold earned<strong>◎ ${s.goldEarned}</strong></span>
      <span>Seed<strong>${esc(run.seed)}</strong></span>
    </div>
    <div class="title-controls">
      <button type="button" class="btn btn-primary btn-big" data-action="restart-same">Climb again (same seed)</button>
      <button type="button" class="btn btn-big" data-action="back-to-title">New climb</button>
    </div>
  </div></section>`;
}

export { ENEMY_BY_ID };
