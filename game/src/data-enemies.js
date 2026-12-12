// The Ninth Lantern — bestiary, relics and events of the drowned tower.
// Enemy moves are intent patterns: atk (d = damage, h = hits), blk, buff
// (Strength), weak / vuln (applied to you), curse (adds a Curse to discard).
export const ENEMIES = [
  { id:'soot-moth', name:'Soot Moth', tier:'normal', hp:[24,30], hue:36, shape:'moth', gold:[10,16],
    blurb:'It circles any light that still remembers burning.',
    moves:[{k:'atk',d:6},{k:'atk',d:4,h:2},{k:'weak',a:1},{k:'atk',d:8}] },
  { id:'brine-crab', name:'Brine Crab', tier:'normal', hp:[32,40], hue:12, shape:'crab', gold:[12,18],
    blurb:'Its shell is a tide chart. The claws are punctuation.',
    moves:[{k:'blk',a:8},{k:'atk',d:9},{k:'atk',d:7},{k:'blk',a:10}] },
  { id:'wick-thief', name:'Wick Thief', tier:'normal', hp:[26,32], hue:150, shape:'imp', gold:[16,24],
    blurb:'Steals candle-ends, sells them back to the dark.',
    moves:[{k:'atk',d:5,h:2},{k:'buff',s:1},{k:'atk',d:8},{k:'weak',a:1}] },
  { id:'drowned-chorister', name:'Drowned Chorister', tier:'normal', hp:[30,38], hue:210, shape:'ghost', gold:[13,20],
    blurb:'Still singing the verse the flood interrupted.',
    moves:[{k:'vuln',a:1},{k:'atk',d:10},{k:'atk',d:6},{k:'heal',a:6}] },
  { id:'rust-hound', name:'Rust Hound', tier:'normal', hp:[34,42], hue:24, shape:'hound', gold:[13,19],
    blurb:'It fetches shipwrecks. It does not bring them back.',
    moves:[{k:'atk',d:8},{k:'atk',d:11},{k:'buff',s:2},{k:'atk',d:6,h:2}] },
  { id:'glass-eel', name:'Glass Eel', tier:'normal', hp:[28,36], hue:186, shape:'eel', gold:[14,21],
    blurb:'Transparent, except for everything it has eaten.',
    moves:[{k:'atk',d:4,h:3},{k:'weak',a:2},{k:'atk',d:9},{k:'blk',a:7}] },
  { id:'bell-acolyte', name:'Bell Acolyte', tier:'normal', hp:[38,46], hue:262, shape:'acolyte', gold:[15,22],
    blurb:'Rings the small bells so the big one stays asleep.',
    moves:[{k:'buff',s:2},{k:'atk',d:9},{k:'blk',a:9},{k:'atk',d:12}] },
  { id:'furnace-warden', name:'Furnace Warden', tier:'elite', hp:[78,88], hue:8, shape:'warden', gold:[34,44],
    blurb:'Keeper of the third fire. It has never once blinked.',
    moves:[{k:'atk',d:12},{k:'buff',s:2},{k:'atk',d:7,h:2},{k:'blk',a:14},{k:'atk',d:15}] },
  { id:'tide-revenant', name:'Tide Revenant', tier:'elite', hp:[70,80], hue:196, shape:'revenant', gold:[34,44],
    blurb:'The last keeper but one. The sea kept the receipt.',
    moves:[{k:'vuln',a:2},{k:'atk',d:14},{k:'curse'},{k:'atk',d:8,h:2},{k:'heal',a:10}] },
  { id:'mother-of-low-tide', name:'Mother of Low Tide', tier:'boss', hp:[168,168], hue:224, shape:'mother', gold:[90,90],
    blurb:'She collects every light the tower ever owed her.',
    moves:[{k:'atk',d:12},{k:'buff',s:2},{k:'atk',d:7,h:2},{k:'vuln',a:2},{k:'atk',d:16},{k:'blk',a:16},{k:'curse'},{k:'atk',d:9,h:3}] },
];
export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map(e => [e.id, e]));

export const RELICS = [
  { id:'brass-wick', name:'Brass Wick', glyph:'♨', hue:40,
    text:'Gain 2 Energy on the first turn of each combat.' },
  { id:'salt-heart', name:'Salt Heart', glyph:'♥', hue:350,
    text:'+14 Max HP. Heal 14 HP when taken.' },
  { id:'mothwing-charm', name:'Mothwing Charm', glyph:'🦋', hue:286,
    text:'Draw 2 extra cards on the first turn of each combat.' },
  { id:'iron-bell', name:'Iron Bell', glyph:'♪', hue:262,
    text:'Start each combat with 8 Block.' },
  { id:'ember-ledger', name:'Ember Ledger', glyph:'☰', hue:28,
    text:'Gain 30% more gold from combat.' },
  { id:'glass-anchor', name:'Glass Anchor', glyph:'⚓', hue:196,
    text:'Heal 3 HP after each combat.' },
  { id:'tide-coin', name:'Tide Coin', glyph:'◎', hue:52,
    text:'Shop prices are 25% lower.' },
  { id:'soot-crown', name:'Soot Crown', glyph:'♛', hue:0,
    text:'Start each combat with 1 Strength.' },
  { id:'drowned-key', name:'Drowned Key', glyph:'⚷', hue:174,
    text:'Chests also grant a relic choice.' },
  { id:'candle-stub', name:'Candle Stub', glyph:'✦', hue:44,
    text:'Your Block is only halved at the start of your turn.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Events: each choice is resolved by the engine from its `do` payload.
export const EVENTS = [
  { id:'flooded-shrine', name:'The Flooded Shrine', glyph:'⛩',
    text:'A shrine to a saint of low water. Coins glint under the surface, and something glints back.',
    choices:[
      { label:'Dive for the coins', hint:'Gain 55 gold. Take 6 damage.', do:{ gold:55, hp:-6 } },
      { label:'Leave an offering', hint:'Pay 30 gold. Upgrade a random card.', do:{ gold:-30, upgradeRandom:1 } },
      { label:'Pray, then leave', hint:'Heal 8 HP.', do:{ heal:8 } },
    ] },
  { id:'moth-merchant', name:'The Moth Merchant', glyph:'🦋',
    text:'"Memories, keeper? I trade in the bright ones." Its wings are covered in price tags.',
    choices:[
      { label:'Sell a memory', hint:'Gain 70 gold. Add a Curse: Drowned Name.', do:{ gold:70, curse:'drowned-name' } },
      { label:'Buy a bottled dawn', hint:'Pay 45 gold. Heal 16 HP.', do:{ gold:-45, heal:16 } },
      { label:'Walk on', hint:'Nothing happens.', do:{} },
    ] },
  { id:'stairwell-choir', name:'Stairwell Choir', glyph:'♪',
    text:'Voices harmonise three floors down. The harmony is almost a word. Almost your name.',
    choices:[
      { label:'Sing along', hint:'Gain a random Rare card. Take 5 damage.', do:{ rareCard:1, hp:-5 } },
      { label:'Cover your ears', hint:'Remove a random card from your deck.', do:{ removeRandom:1 } },
      { label:'Listen, learn, leave', hint:'Upgrade a random card.', do:{ upgradeRandom:1 } },
    ] },
  { id:'keepers-cache', name:"Keeper's Cache", glyph:'⚷',
    text:'A previous keeper hid supplies behind a loose brick. The brick is still loose. So is the floor.',
    choices:[
      { label:'Take everything', hint:'Gain a random relic. Take 8 damage.', do:{ relic:1, hp:-8 } },
      { label:'Take only the food', hint:'Heal 12 HP.', do:{ heal:12 } },
      { label:'Leave it for the next keeper', hint:'Gain 25 gold. (Karma pays.)', do:{ gold:25 } },
    ] },
  { id:'mirror-pool', name:'The Mirror Pool', glyph:'◐',
    text:'The pool shows you older, stronger, and holding a card you do not own yet.',
    choices:[
      { label:'Reach in', hint:'Gain a random Uncommon card. Add a Curse: Sootlung.', do:{ uncommonCard:1, curse:'sootlung' } },
      { label:'Break the surface', hint:'Gain 40 gold.', do:{ gold:40 } },
      { label:'Rest by the water', hint:'Heal 10 HP. Upgrade a random card.', do:{ heal:10, upgradeRandom:1 } },
    ] },
];
