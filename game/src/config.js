// Aurelia Vale — shared constants: world size, landmarks, the golden route,
// and the quest chain that pulls the player across the whole map.
export const WORLD = { w: 3600, h: 2400 };
export const VIEW = { w: 1280, h: 720 };

export const LANDMARKS = [
  { id: 'village', name: 'Ember Village', x: 620, y: 1520, icon: '⌂', tint: '#ffb45e' },
  { id: 'grove', name: 'Crystal Grove', x: 430, y: 560, icon: '◆', tint: '#8fe3ff' },
  { id: 'windmill', name: 'Windmill Hill', x: 1080, y: 920, icon: '✦', tint: '#ffe28a' },
  { id: 'bridge', name: 'Stonebridge', x: 1680, y: 1260, icon: '═', tint: '#d8c9a3' },
  { id: 'ruin', name: 'Sunken Chapel', x: 2050, y: 760, icon: '†', tint: '#c9b8ff' },
  { id: 'shrine', name: 'Sky Shrine', x: 2520, y: 400, icon: '☀', tint: '#ffd166' },
  { id: 'harbor', name: 'Lantern Harbor', x: 3050, y: 1620, icon: '⚓', tint: '#7fd1c0' },
  { id: 'lighthouse', name: 'Dawn Lighthouse', x: 3260, y: 1080, icon: '♜', tint: '#ff9d7a' },
];

// The golden route: a dirt road the player can follow on foot or by cart.
export const ROUTE = [
  [620, 1520], [820, 1360], [1080, 1120], [1080, 920], [1330, 1080],
  [1680, 1260], [1880, 1250], [1990, 1040], [2050, 760], [2280, 560], [2520, 400],
  [2760, 700], [2980, 1020], [3260, 1080], [3180, 1380], [3050, 1620],
];

export const QUESTS = [
  { title: 'The Cold Hearth', text: 'Follow the golden route to Windmill Hill and gather 3 sun shards.', target: 'windmill', need: 3 },
  { title: 'Crossing the Vale', text: 'Ride or walk east and cross Stonebridge over the river.', target: 'bridge', need: 1 },
  { title: 'Braziers of the Chapel', text: 'Light the 3 braziers in the Sunken Chapel (press E beside each).', target: 'ruin', need: 3 },
  { title: 'The Sky Bell', text: 'Climb to the Sky Shrine and ring the bell (press E).', target: 'shrine', need: 1 },
  { title: 'Light for the Coast', text: 'Carry the dawn flame to the lighthouse and light its beacon (E).', target: 'lighthouse', need: 1 },
  { title: 'Vale Restored', text: 'The beacon burns again. Free-roam: find every shard and herb!', target: 'harbor', need: 0 },
];

export const NPC_LINES = [
  { name: 'Mira the baker', x: 560, y: 1460, color: '#e86a92', line: 'The hearth went cold when the shards scattered. Follow the gold road, love.' },
  { name: 'Old Tam', x: 700, y: 1580, color: '#7a9e7e', line: 'My cart is by the stable. Press F to hitch up — she flies on the road.' },
  { name: 'Sister Wren', x: 2000, y: 830, color: '#9b8cff', line: 'Three braziers, three little suns. The chapel remembers being warm.' },
  { name: 'Captain Lio', x: 3000, y: 1560, color: '#4aa3a2', line: 'No beacon, no safe harbor. Light that tower and the fleet comes home.' },
  { name: 'Pip', x: 1120, y: 980, color: '#f2c14e', line: 'I hid shards all over the vale. Twenty-four! Bet you cannot find them all.' },
];

export const HELP_LINES = [
  'WASD / arrows — walk        Shift — sprint (stamina)',
  'Mouse — aim    Click / Space — swing sword',
  'E — talk, light, ring, open    F — mount / leave the dawncart',
  'M or Tab — full map    Wheel — zoom    P — pause    H — help',
  'Follow the dotted golden route, or wander: shards hide everywhere.',
];
