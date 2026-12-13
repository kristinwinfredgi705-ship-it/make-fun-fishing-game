// The fish of Lantern Lake: twelve original species, from reed minnows
// to the moonlit legend that only rises for a glowing lure at dusk.
// Each species knows its rarity, weight range, coin value, favourite
// water (shallow reeds or the deep middle), favourite light, and the
// colours the renderer paints it with.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9c4', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', stars: 2 },
  rare:      { label: 'Rare',      color: '#5db7e8', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ea', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffcf5c', stars: 5 },
};

// body / belly / fin / stripe colours, body shape ('slim'|'round'|'long'),
// and a flavour line for the catch card and log.
export const SPECIES = [
  { id:'minnow',  name:'Reed Minnow',     zh:'芦苇鲦', rarity:'common',    minKg:0.08, maxKg:0.4,  coins:6,   zone:'shallow', light:'day',   shape:'slim',  body:'#9fb8a8', belly:'#e8f0e2', fin:'#6f8f7d', stripe:'#5f7f6e', fight:0.35, flavor:'Darts between the reed stems, brave as a spark.' },
  { id:'perch',   name:'Lantern Perch',   zh:'灯笼鲈', rarity:'common',    minKg:0.3,  maxKg:1.4,  coins:14,  zone:'shallow', light:'day',   shape:'round', body:'#d9903f', belly:'#f6ddae', fin:'#a85f22', stripe:'#7c4517', fight:0.55, flavor:'Its stripes glow amber when the dock lamp is lit.' },
  { id:'carp',    name:'Amber Carp',      zh:'琥珀鲤', rarity:'common',    minKg:0.8,  maxKg:3.6,  coins:22,  zone:'any',     light:'day',   shape:'round', body:'#c9853a', belly:'#f2d9a7', fin:'#9a5f24', stripe:'#8a5520', fight:0.7,  flavor:'An old lake soul; it has seen a hundred summers.' },
  { id:'trout',   name:'Mist Trout',      zh:'雾鳟',   rarity:'uncommon',  minKg:0.5,  maxKg:2.2,  coins:38,  zone:'deep',    light:'dawn',  shape:'slim',  body:'#7fa8b8', belly:'#eef4f2', fin:'#4f7d90', stripe:'#d97b8c', fight:0.85, flavor:'Only rises while dawn mist still hugs the water.' },
  { id:'catfish', name:'Mud Catfish',     zh:'泥鲶',   rarity:'uncommon',  minKg:1.2,  maxKg:5.0,  coins:46,  zone:'deep',    light:'dusk',  shape:'long',  body:'#5d6b73', belly:'#c9cfc4', fin:'#3f4a50', stripe:'#39434a', fight:1.0,  flavor:'Whiskers first, questions later. Bottom-dweller.' },
  { id:'koi',     name:'Ember Koi',       zh:'余烬锦鲤',rarity:'rare',     minKg:0.9,  maxKg:3.0,  coins:95,  zone:'shallow', light:'dusk',  shape:'round', body:'#f2ede2', belly:'#fffaf0', fin:'#e07840', stripe:'#d94f30', fight:0.9,  flavor:'A coal that learned to swim; dusk sets it alight.' },
  { id:'pike',    name:'Reed Pike',       zh:'芦梭鱼', rarity:'rare',      minKg:1.5,  maxKg:6.5,  coins:110, zone:'any',     light:'day',   shape:'long',  body:'#5f7d4a', belly:'#dde5c4', fin:'#42592f', stripe:'#e8e4b8', fight:1.25, flavor:'A green torpedo lying in wait among the reeds.' },
  { id:'eel',     name:'Silver Eel',      zh:'银鳗',   rarity:'rare',      minKg:0.6,  maxKg:2.8,  coins:120, zone:'deep',    light:'night', shape:'long',  body:'#aebfc6', belly:'#f0f4f4', fin:'#7d929c', stripe:'#8fa5ae', fight:1.15, flavor:'Moonlight given a spine; slippery as a rumour.' },
  { id:'sturgeon',name:'Stone Sturgeon',  zh:'石鲟',   rarity:'epic',      minKg:4.0,  maxKg:14.0, coins:240, zone:'deep',    light:'any',   shape:'long',  body:'#6b7a86', belly:'#d5d9d2', fin:'#47545e', stripe:'#e8e2c8', fight:1.6,  flavor:'Armoured like the lakebed itself. Bring a strong rod.' },
  { id:'moonfish',name:'Moon Moth Fish',  zh:'月蛾鱼', rarity:'epic',      minKg:0.4,  maxKg:1.6,  coins:280, zone:'shallow', light:'night', shape:'round', body:'#cfd8f2', belly:'#ffffff', fin:'#93a7dd', stripe:'#f2c94c', fight:1.05, flavor:'Drawn to lamplight the way moths are drawn to flame.' },
  { id:'dragon',  name:'Jade Dragonfish', zh:'翡翠龙鱼',rarity:'epic',     minKg:2.0,  maxKg:7.5,  coins:340, zone:'deep',    light:'dusk',  shape:'long',  body:'#2e9e7b', belly:'#d9f2df', fin:'#1c6b52', stripe:'#f2c94c', fight:1.8,  flavor:'Jade scales, gold whiskers, and a temper to match.' },
  { id:'lantern', name:'The Lantern Keeper', zh:'守灯鱼', rarity:'legendary', minKg:3.0, maxKg:9.0, coins:900, zone:'deep', light:'night', shape:'round', body:'#ffb84d', belly:'#fff3d6', fin:'#e07b2a', stripe:'#fff7e0', fight:2.2, flavor:'It tends the lake\u2019s light. Tonight, it chose you.' },
];

// Where and when to look for a species — shown as a hint in the log
// for the ones still missing, so completing the log is a plan.
export function habitatHint(sp) {
  const zone = sp.zone === 'deep' ? 'deep 深水' : sp.zone === 'shallow' ? 'shallows 浅滩' : 'any water';
  const light = { dawn: 'dawn 黎明', day: 'day 白天', dusk: 'dusk 黄昏', night: 'night 夜晚', any: 'any light' }[sp.light];
  return `${zone} · ${light}`;
}

export const BAITS = [
  { id:'worm',  name:'Garden Worm',  zh:'蚯蚓',   cost:0,  lure:1.0, rareBoost:0,    desc:'Free. Honest bait for honest fish.' },
  { id:'shrimp',name:'River Shrimp', zh:'河虾',   cost:18, lure:1.35, rareBoost:0.6, desc:'Bites come faster; better fish notice.' },
  { id:'glow',  name:'Glow Lure',    zh:'夜光饵', cost:45, lure:1.6, rareBoost:1.6, desc:'Shines at dusk. Legends follow light.' },
];

export const RODS = [
  { id:'bamboo', name:'Bamboo Rod',   zh:'竹竿',   cost:0,   power:1.0,  calm:1.0,  desc:'Your grandfather\u2019s rod. It creaks kindly.' },
  { id:'willow', name:'Willow Rod',   zh:'柳木竿', cost:160, power:1.35, calm:1.25, desc:'Bends deeper, forgives a hard pull.' },
  { id:'carbon', name:'Mooncarbon Rod', zh:'月碳竿', cost:420, power:1.8, calm:1.6, desc:'Feather-light, stubborn as a mule.' },
];

// Pick a species for a cast: zone, light and bait tilt the odds, rarity
// sets the base weight. rng is a seeded function returning [0,1).
export function rollSpecies(rng, zone, light, bait) {
  const base = { common: 46, uncommon: 26, rare: 15, epic: 7, legendary: 1.4 };
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = base[s.rarity];
    if (s.zone === zone) w *= 2.1; else if (s.zone !== 'any') w *= 0.35;
    if (s.light === light) w *= 2.4; else if (s.light !== 'any') w *= 0.45;
    if (s.rarity === 'rare' || s.rarity === 'epic' || s.rarity === 'legendary') {
      w *= 1 + bait.rareBoost * (s.rarity === 'legendary' ? 2.2 : 1);
    }
    if (s.id === 'lantern' && bait.id !== 'glow') w *= 0.06;
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    r -= weights[i];
    if (r <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

// Weight leans small; a big specimen is a story. Value scales with size.
export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.6);
  const kg = species.minKg + (species.maxKg - species.minKg) * t;
  const sizeBonus = 0.7 + 0.9 * t;
  const coins = Math.max(2, Math.round(species.coins * sizeBonus));
  const trophy = t > 0.88;
  return { species, kg: Math.round(kg * 100) / 100, coins, trophy, t };
}
