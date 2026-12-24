// World generation for Aurelia Vale: deterministic terrain, the winding
// river, roads, forests, mountains, collectibles and collision queries.
// Everything is seeded, so every visit crosses the same vale.
import { WORLD, ROUTE, LANDMARKS } from './config.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

export function riverX(y) {
  return 1680 + Math.sin(y / 420) * 190 + Math.sin(y / 137) * 55;
}

export function coastX(y) {
  return 3180 + Math.sin(y / 520) * 130;
}

// Terrain kind at a point: sea, river, sand, mountain, forest, meadow.
export function terrainAt(x, y) {
  if (x > coastX(y)) return 'sea';
  if (Math.abs(x - riverX(y)) < 78) return 'river';
  if (x > coastX(y) - 90 || Math.abs(x - riverX(y)) < 118) return 'sand';
  if (y < 470 - Math.sin(x / 700) * 90 && x > 1500) return 'mountain';
  if (x < 980 && y < 1150) return 'forest';
  if (x < 520 && y > 1750) return 'forest';
  return 'meadow';
}

export function distToRoute(x, y) {
  let best = 1e9;
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, ay] = ROUTE[i];
    const [bx, by] = ROUTE[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    const px = ax + dx * t, py = ay + dy * t;
    best = Math.min(best, Math.hypot(x - px, y - py));
  }
  return best;
}

export function nearLandmark(x, y, radius) {
  return LANDMARKS.some((l) => Math.hypot(x - l.x, y - l.y) < radius);
}

export function buildWorld(seed = 7) {
  const rng = makeRng(seed * 7919 + 13);
  const trees = [], rocks = [], flowers = [], shards = [], herbs = [], chests = [];
  for (let i = 0; i < 2600; i++) {
    const x = 60 + rng() * (WORLD.w - 120);
    const y = 60 + rng() * (WORLD.h - 120);
    const t = terrainAt(x, y);
    if (distToRoute(x, y) < 52 || nearLandmark(x, y, 150)) continue;
    // Keep the Stonebridge deck and the harbor docks clear of trees/rocks.
    if (Math.abs(y - 1260) < 105 && Math.abs(x - riverX(1260)) < 260) continue;
    if (x > 2920 && Math.abs(y - 1620) < 190) continue;
    if (t === 'forest' && rng() < 0.92) trees.push({ x, y, s: 0.8 + rng() * 0.7, hue: rng() });
    else if (t === 'meadow' && rng() < 0.16) trees.push({ x, y, s: 0.7 + rng() * 0.6, hue: rng() });
    else if (t === 'mountain' && rng() < 0.5) rocks.push({ x, y, s: 0.7 + rng() * 1.1, seed: rng() * 9 });
    else if ((t === 'meadow' || t === 'forest') && rng() < 0.4) flowers.push({ x, y, c: Math.floor(rng() * 4) });
  }
  // Hand-placed rewards reward leaving the road: grove, peaks, shore, ruin.
  const shardSpots = [
    [1010, 860], [1150, 850], [1080, 1010], [430, 500], [360, 640], [500, 620],
    [1680, 1120], [2050, 660], [1960, 820], [2150, 830], [2520, 320], [2380, 470],
    [2680, 470], [3260, 980], [3120, 1240], [3050, 1500], [620, 1380], [820, 1700],
    [1400, 1500], [2300, 1300], [2700, 1750], [900, 420], [1750, 420], [2900, 620],
  ];
  shardSpots.forEach(([x, y], i) => shards.push({ id: i, x, y, taken: false }));
  for (let i = 0; i < 12; i++) {
    let x = 0, y = 0, t = 'sea';
    while (t === 'sea' || t === 'river' || t === 'mountain') {
      x = 120 + rng() * 2900; y = 200 + rng() * 2000; t = terrainAt(x, y);
    }
    herbs.push({ id: i, x, y, taken: false });
  }
  [[470, 560], [2130, 700], [2980, 1680], [1290, 1780]].forEach(([x, y], i) =>
    chests.push({ id: i, x, y, opened: false }));
  const slimes = [];
  const slimeHomes = [[760, 760], [520, 900], [1900, 900], [2200, 620], [1450, 1700], [2620, 980], [980, 1900], [2400, 1500]];
  slimeHomes.forEach(([x, y], i) => slimes.push({
    id: i, x, y, homeX: x, homeY: y, hp: 3, vx: 0, vy: 0, hop: rng() * 6, flash: 0, dead: 0,
  }));
  const braziers = [
    { x: 1970, y: 690, lit: false }, { x: 2130, y: 690, lit: false }, { x: 2050, y: 850, lit: false },
  ];
  return { trees, rocks, flowers, shards, herbs, chests, slimes, braziers };
}

// Speed factor and blocking for a point: water slows wading, deep sea and
// steep peaks block, the road is fast (that is why the route matters).
export function groundAt(x, y, mounted) {
  const t = terrainAt(x, y);
  if (t === 'sea') return { factor: 0, blocked: true, kind: t };
  if (t === 'river') {
    const onBridge = Math.abs(y - 1260) < 62 && Math.abs(x - riverX(1260)) < 210;
    if (onBridge) return { factor: 1.15, blocked: false, kind: 'bridge' };
    return mounted ? { factor: 0.25, blocked: false, kind: t } : { factor: 0.42, blocked: false, kind: t };
  }
  if (t === 'mountain') return { factor: mounted ? 0.45 : 0.62, blocked: false, kind: t };
  if (distToRoute(x, y) < 46) return { factor: mounted ? 1.3 : 1.12, blocked: false, kind: 'road' };
  if (t === 'forest') return { factor: 0.88, blocked: false, kind: t };
  if (t === 'sand') return { factor: 0.8, blocked: false, kind: t };
  return { factor: 1, blocked: false, kind: t };
}

export function clampToWorld(p, margin = 40) {
  p.x = Math.max(margin, Math.min(WORLD.w - margin, p.x));
  p.y = Math.max(margin, Math.min(WORLD.h - margin, p.y));
}
