// The Ninth Lantern — card catalogue.
// Every card is data: the engine interprets `fx`, the renderer prints `text`.
// fx keys: dmg, hits, aoe, block, draw, energy, str, dex, vuln, weak, burn,
// heal, gold, exhaust (self), power {…per-turn…}, blockDmg, selfWeak, curseHp.
export const CARDS = [
  // ---- starter kit -------------------------------------------------------
  { id:'spark-jab', name:'Spark Jab', cost:1, type:'Attack', rarity:'Starter', glyph:'✦', hue:28,
    text:'Deal 6 damage.', fx:{ dmg:6 },
    up:{ text:'Deal 9 damage.', fx:{ dmg:9 } } },
  { id:'tide-guard', name:'Tide Guard', cost:1, type:'Skill', rarity:'Starter', glyph:'≈', hue:196,
    text:'Gain 5 Block.', fx:{ block:5 },
    up:{ text:'Gain 8 Block.', fx:{ block:8 } } },
  { id:'kindle', name:'Kindle', cost:1, type:'Attack', rarity:'Starter', glyph:'♨', hue:16,
    text:'Deal 4 damage. Gain 3 Block.', fx:{ dmg:4, block:3 },
    up:{ text:'Deal 6 damage. Gain 5 Block.', fx:{ dmg:6, block:5 } } },

  // ---- common ------------------------------------------------------------
  { id:'ember-arc', name:'Ember Arc', cost:1, type:'Attack', rarity:'Common', glyph:'⌒', hue:24,
    text:'Deal 7 damage. Draw 1 card.', fx:{ dmg:7, draw:1 },
    up:{ text:'Deal 10 damage. Draw 1 card.', fx:{ dmg:10 } } },
  { id:'cinder-shield', name:'Cinder Shield', cost:1, type:'Skill', rarity:'Common', glyph:'⬢', hue:210,
    text:'Gain 8 Block.', fx:{ block:8 },
    up:{ text:'Gain 11 Block.', fx:{ block:11 } } },
  { id:'quick-wick', name:'Quick Wick', cost:0, type:'Attack', rarity:'Common', glyph:'↯', hue:44,
    text:'Deal 3 damage. Draw 1 card. Exhaust.', fx:{ dmg:3, draw:1, exhaust:1 },
    up:{ text:'Deal 5 damage. Draw 1 card. Exhaust.', fx:{ dmg:5 } } },
  { id:'soot-bomb', name:'Soot Bomb', cost:1, type:'Attack', rarity:'Common', glyph:'✹', hue:0,
    text:'Deal 5 damage to ALL enemies.', fx:{ dmg:5, aoe:1 },
    up:{ text:'Deal 8 damage to ALL enemies.', fx:{ dmg:8 } } },
  { id:'oil-slick', name:'Oil Slick', cost:1, type:'Skill', rarity:'Common', glyph:'◐', hue:150,
    text:'Apply 2 Weak. Gain 4 Block.', fx:{ weak:2, block:4 },
    up:{ text:'Apply 3 Weak. Gain 6 Block.', fx:{ weak:3, block:6 } } },
  { id:'glass-shard', name:'Glass Shard', cost:1, type:'Attack', rarity:'Common', glyph:'◆', hue:186,
    text:'Deal 4 damage twice.', fx:{ dmg:4, hits:2 },
    up:{ text:'Deal 5 damage twice.', fx:{ dmg:5 } } },
  { id:'mend-wick', name:'Mend the Wick', cost:1, type:'Skill', rarity:'Common', glyph:'✚', hue:120,
    text:'Heal 4 HP. Gain 4 Block.', fx:{ heal:4, block:4 },
    up:{ text:'Heal 7 HP. Gain 6 Block.', fx:{ heal:7, block:6 } } },
  { id:'stoke', name:'Stoke', cost:0, type:'Skill', rarity:'Common', glyph:'▲', hue:36,
    text:'Gain 2 Energy. Exhaust.', fx:{ energy:2, exhaust:1 },
    up:{ text:'Gain 3 Energy. Exhaust.', fx:{ energy:3 } } },
  { id:'brine-lash', name:'Brine Lash', cost:1, type:'Attack', rarity:'Common', glyph:'∿', hue:174,
    text:'Deal 5 damage. Apply 1 Vulnerable.', fx:{ dmg:5, vuln:1 },
    up:{ text:'Deal 7 damage. Apply 2 Vulnerable.', fx:{ dmg:7, vuln:2 } } },
  { id:'ash-veil', name:'Ash Veil', cost:2, type:'Skill', rarity:'Common', glyph:'☁', hue:230,
    text:'Gain 13 Block. Draw 1 card.', fx:{ block:13, draw:1 },
    up:{ text:'Gain 17 Block. Draw 1 card.', fx:{ block:17 } } },
  { id:'salt-throw', name:'Salt Throw', cost:1, type:'Attack', rarity:'Common', glyph:'✧', hue:52,
    text:'Deal 6 damage. Apply 2 Burn.', fx:{ dmg:6, burn:2 },
    up:{ text:'Deal 8 damage. Apply 3 Burn.', fx:{ dmg:8, burn:3 } } },
  { id:'lantern-swing', name:'Lantern Swing', cost:2, type:'Attack', rarity:'Common', glyph:'☀', hue:20,
    text:'Deal 13 damage.', fx:{ dmg:13 },
    up:{ text:'Deal 18 damage.', fx:{ dmg:18 } } },

  // ---- uncommon ----------------------------------------------------------
  { id:'furnace-heart', name:'Furnace Heart', cost:2, type:'Power', rarity:'Uncommon', glyph:'♥', hue:8,
    text:'At the start of your turn, gain 1 Strength.', fx:{ power:{ strPerTurn:1 } },
    up:{ text:'At the start of your turn, gain 1 Strength. Gain 1 Strength now.', fx:{ str:1 } } },
  { id:'salt-ward', name:'Salt Ward', cost:1, type:'Power', rarity:'Uncommon', glyph:'⛨', hue:200,
    text:'At the start of your turn, gain 4 Block.', fx:{ power:{ blockPerTurn:4 } },
    up:{ text:'At the start of your turn, gain 6 Block.', fx:{ power:{ blockPerTurn:6 } } } },
  { id:'bell-toll', name:'Bell Toll', cost:2, type:'Attack', rarity:'Uncommon', glyph:'♪', hue:262,
    text:'Deal 9 damage to ALL enemies. Apply 1 Vulnerable to ALL.', fx:{ dmg:9, aoe:1, vuln:1 },
    up:{ text:'Deal 12 damage to ALL enemies. Apply 2 Vulnerable to ALL.', fx:{ dmg:12, vuln:2 } } },
  { id:'wickweave', name:'Wickweave', cost:1, type:'Skill', rarity:'Uncommon', glyph:'✿', hue:96,
    text:'Draw 3 cards.', fx:{ draw:3 },
    up:{ text:'Draw 4 cards.', fx:{ draw:4 } } },
  { id:'iron-wick', name:'Iron Wick', cost:1, type:'Power', rarity:'Uncommon', glyph:'⚓', hue:216,
    text:'Gain 2 Dexterity. (Block cards give +2.)', fx:{ dex:2 },
    up:{ text:'Gain 3 Dexterity.', fx:{ dex:3 } } },
  { id:'pyre-offering', name:'Pyre Offering', cost:1, type:'Skill', rarity:'Uncommon', glyph:'♱', hue:330,
    text:'Gain 2 Energy. Draw 2 cards. Exhaust.', fx:{ energy:2, draw:2, exhaust:1 },
    up:{ text:'Gain 2 Energy. Draw 3 cards. Exhaust.', fx:{ draw:3 } } },
  { id:'tidewall', name:'Tidewall', cost:1, type:'Attack', rarity:'Uncommon', glyph:'▦', hue:188,
    text:'Deal damage equal to your Block.', fx:{ blockDmg:1 },
    up:{ text:'Gain 5 Block. Deal damage equal to your Block.', fx:{ block:5 } } },
  { id:'gloaming-step', name:'Gloaming Step', cost:1, type:'Skill', rarity:'Uncommon', glyph:'☾', hue:248,
    text:'Gain 7 Block. Apply 2 Weak to ALL enemies.', fx:{ block:7, weak:2, aoe:1 },
    up:{ text:'Gain 10 Block. Apply 2 Weak to ALL enemies.', fx:{ block:10 } } },
  { id:'emberstorm', name:'Emberstorm', cost:2, type:'Attack', rarity:'Uncommon', glyph:'✺', hue:14,
    text:'Deal 3 damage to ALL enemies 3 times.', fx:{ dmg:3, hits:3, aoe:1 },
    up:{ text:'Deal 4 damage to ALL enemies 3 times.', fx:{ dmg:4 } } },
  { id:'second-wind', name:'Second Wind', cost:1, type:'Skill', rarity:'Uncommon', glyph:'❀', hue:140,
    text:'Heal 6 HP. Draw 2 cards. Exhaust.', fx:{ heal:6, draw:2, exhaust:1 },
    up:{ text:'Heal 10 HP. Draw 2 cards. Exhaust.', fx:{ heal:10 } } },
  { id:'moth-swarm', name:'Moth Swarm', cost:1, type:'Attack', rarity:'Uncommon', glyph:'🦋', hue:286,
    text:'Deal 2 damage 4 times.', fx:{ dmg:2, hits:4 },
    up:{ text:'Deal 3 damage 4 times.', fx:{ dmg:3 } } },
  { id:'deep-breath', name:'Deep Breath', cost:0, type:'Skill', rarity:'Uncommon', glyph:'○', hue:168,
    text:'Gain 1 Energy. Draw 1 card. Exhaust.', fx:{ energy:1, draw:1, exhaust:1 },
    up:{ text:'Gain 1 Energy. Draw 2 cards. Exhaust.', fx:{ draw:2 } } },

  // ---- rare --------------------------------------------------------------
  { id:'ninth-bell', name:'The Ninth Bell', cost:3, type:'Attack', rarity:'Rare', glyph:'🔔', hue:46,
    text:'Deal 22 damage. Apply 2 Vulnerable.', fx:{ dmg:22, vuln:2 },
    up:{ text:'Deal 30 damage. Apply 3 Vulnerable.', fx:{ dmg:30, vuln:3 } } },
  { id:'sunken-sun', name:'Sunken Sun', cost:3, type:'Attack', rarity:'Rare', glyph:'◉', hue:32,
    text:'Deal 15 damage to ALL enemies. Heal 6 HP.', fx:{ dmg:15, aoe:1, heal:6 },
    up:{ text:'Deal 20 damage to ALL enemies. Heal 9 HP.', fx:{ dmg:20, heal:9 } } },
  { id:'eternal-flame', name:'Eternal Flame', cost:2, type:'Power', rarity:'Rare', glyph:'♾', hue:18,
    text:'Gain 1 Energy and draw 1 extra card each turn.', fx:{ power:{ energyPerTurn:1, drawPerTurn:1 } },
    up:{ cost:1, text:'Gain 1 Energy and draw 1 extra card each turn.', fx:{} } },
  { id:'heart-of-glass', name:'Heart of Glass', cost:2, type:'Attack', rarity:'Rare', glyph:'◇', hue:192,
    text:'Deal 5 damage 4 times.', fx:{ dmg:5, hits:4 },
    up:{ text:'Deal 7 damage 4 times.', fx:{ dmg:7 } } },
  { id:'second-dawn', name:'Second Dawn', cost:2, type:'Skill', rarity:'Rare', glyph:'☼', hue:54,
    text:'Heal 14 HP. Gain 2 Strength. Exhaust.', fx:{ heal:14, str:2, exhaust:1 },
    up:{ text:'Heal 20 HP. Gain 3 Strength. Exhaust.', fx:{ heal:20, str:3 } } },
  { id:'ledger-of-ashes', name:'Ledger of Ashes', cost:1, type:'Power', rarity:'Rare', glyph:'☰', hue:270,
    text:'Whenever you play an Attack, gain 2 Block.', fx:{ power:{ blockOnAttack:2 } },
    up:{ text:'Whenever you play an Attack, gain 3 Block.', fx:{ power:{ blockOnAttack:3 } } } },
  { id:'tide-kings-debt', name:"Tide King's Debt", cost:1, type:'Attack', rarity:'Rare', glyph:'♛', hue:204,
    text:'Deal 10 damage. Gain 20 gold.', fx:{ dmg:10, gold:20 },
    up:{ text:'Deal 14 damage. Gain 30 gold.', fx:{ dmg:14, gold:30 } } },

  // ---- curses ------------------------------------------------------------
  { id:'drowned-name', name:'Drowned Name', cost:99, type:'Curse', rarity:'Curse', glyph:'✝', hue:240,
    text:'Unplayable. At end of turn, lose 1 HP.', fx:{ curseHp:1 } },
  { id:'sootlung', name:'Sootlung', cost:99, type:'Curse', rarity:'Curse', glyph:'☠', hue:0,
    text:'Unplayable. At end of turn, lose 2 HP.', fx:{ curseHp:2 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const REWARD_POOL = CARDS.filter(c => ['Common','Uncommon','Rare'].includes(c.rarity));

export function cardFx(card) {
  const def = CARD_BY_ID[card.id];
  if (!card.up || !def.up) return def.fx;
  return { ...def.fx, ...def.up.fx };
}
export function cardCost(card) {
  const def = CARD_BY_ID[card.id];
  return card.up && def.up && def.up.cost !== undefined ? def.up.cost : def.cost;
}
export function cardText(card) {
  const def = CARD_BY_ID[card.id];
  return card.up && def.up ? def.up.text : def.text;
}
export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push({ id:'spark-jab', up:false });
  for (let i = 0; i < 4; i++) deck.push({ id:'tide-guard', up:false });
  deck.push({ id:'kindle', up:false });
  return deck;
}
