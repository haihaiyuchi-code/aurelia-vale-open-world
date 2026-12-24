// Rendering for Aurelia Vale: terrain, roads, landmarks, characters, HUD,
// minimap and the full parchment map. Plain canvas, no images or fonts.
import { WORLD, VIEW, LANDMARKS, ROUTE, QUESTS, HELP_LINES } from './config.js';
import { terrainAt, riverX, coastX, hash2 } from './world.js';

const TERRAIN_COLORS = {
  meadow: ['#7cb85a', '#80bb5e', '#78b356', '#84bf62'],
  forest: ['#528e4e', '#568f50', '#4f8a4b', '#5a9454'],
  sand: ['#e6cf9a', '#e9d3a1', '#e2ca93'],
  mountain: ['#9c978e', '#a19b92', '#96918a'],
  river: ['#4aa8c8', '#53b2d2'],
  sea: ['#2e7fb8', '#3589c2'],
};

export function landmarkById(id) { return LANDMARKS.find((l) => l.id === id); }

export function nearestLandmark(x, y) {
  let best = null, bd = 1e9;
  for (const l of LANDMARKS) {
    const d = Math.hypot(x - l.x, y - l.y);
    if (d < bd) { bd = d; best = l; }
  }
  return { landmark: best, distance: bd };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.save();
  ctx.fillStyle = `rgba(24,32,38,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}

function drawTerrain(ctx, state, cam) {
  const cell = 60;
  const x0 = Math.max(0, Math.floor((cam.x - VIEW.w / cam.zoom / 2) / cell) * cell);
  const x1 = Math.min(WORLD.w, cam.x + VIEW.w / cam.zoom / 2 + cell);
  const y0 = Math.max(0, Math.floor((cam.y - VIEW.h / cam.zoom / 2) / cell) * cell);
  const y1 = Math.min(WORLD.h, cam.y + VIEW.h / cam.zoom / 2 + cell);
  for (let y = y0; y < y1; y += cell) {
    for (let x = x0; x < x1; x += cell) {
      const kind = terrainAt(x + cell / 2, y + cell / 2);
      const colors = TERRAIN_COLORS[kind];
      ctx.fillStyle = colors[Math.floor(hash2(x, y) * colors.length)];
      ctx.fillRect(x, y, cell + 1, cell + 1);
      if (kind === 'river' || kind === 'sea') {
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        const off = (state.time * 22 + hash2(y, x) * 40) % 44;
        ctx.beginPath();
        ctx.moveTo(x + 8 + off * 0.4, y + 18 + hash2(x, y) * 22);
        ctx.lineTo(x + 34 + off * 0.4, y + 18 + hash2(x, y) * 22);
        ctx.stroke();
      } else if (kind === 'meadow' || kind === 'forest') {
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        for (let i = 0; i < 3; i++) {
          const gx = x + hash2(x + i * 17, y) * cell;
          const gy = y + hash2(x, y + i * 23) * cell;
          ctx.fillRect(gx, gy, 2, 6);
        }
      }
    }
  }
  // Snowy peaks along the north ridge.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let x = 1650; x < 3200; x += 170) {
    const y = 150 + hash2(x, 3) * 90;
    if (x < x0 - 200 || x > x1 + 200) continue;
    ctx.beginPath();
    ctx.moveTo(x - 95, y + 130); ctx.lineTo(x, y - 60); ctx.lineTo(x + 95, y + 130);
    ctx.closePath();
    ctx.fillStyle = '#8d8a92'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 6); ctx.lineTo(x, y - 60); ctx.lineTo(x + 34, y + 6);
    ctx.lineTo(x + 12, y - 4); ctx.lineTo(x, y + 10); ctx.lineTo(x - 14, y - 2);
    ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
  }
}

function drawRoute(ctx, state) {
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 44;
  ctx.beginPath();
  ROUTE.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  ctx.strokeStyle = '#dcbf87'; ctx.lineWidth = 34;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,190,0.9)'; ctx.lineWidth = 3;
  ctx.setLineDash([16, 20]); ctx.lineDashOffset = -state.time * 30;
  ctx.stroke();
  ctx.setLineDash([]);
  // Stonebridge deck over the river.
  const bx = riverX(1260);
  ctx.fillStyle = '#a89a80';
  roundRect(ctx, bx - 215, 1196, 430, 128, 18); ctx.fill();
  ctx.strokeStyle = '#7d7057'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,78,58,0.55)'; ctx.lineWidth = 2;
  for (let x = bx - 190; x < bx + 200; x += 38) {
    ctx.beginPath(); ctx.moveTo(x, 1202); ctx.lineTo(x, 1318); ctx.stroke();
  }
  ctx.fillStyle = '#8a7a5c';
  ctx.fillRect(bx - 215, 1190, 430, 14); ctx.fillRect(bx - 215, 1316, 430, 14);
  ctx.restore();
}

function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.4 + t.x * 0.05) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 16 * t.s, 26 * t.s, 9 * t.s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(t.x - 4 * t.s, t.y, 8 * t.s, 20 * t.s);
  const greens = ['#2f7a3d', '#37914a', '#2a6e38'];
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = greens[i];
    ctx.beginPath();
    ctx.arc(t.x + sway * (i + 1) * 0.4, t.y - (18 + i * 15) * t.s, (27 - i * 6) * t.s, 0, 7);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,190,0.35)';
  ctx.beginPath(); ctx.arc(t.x - 9 * t.s + sway, t.y - 34 * t.s, 8 * t.s, 0, 7); ctx.fill();
}

function drawHouse(ctx, x, y, roof, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(6, 34, 58, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f3e2bc'; ctx.fillRect(-46, -12, 92, 48);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(0, -58); ctx.lineTo(58, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(-58, -10); ctx.lineTo(0, -58); ctx.lineTo(0, -10); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-10, 6, 20, 30);
  ctx.fillStyle = '#ffe9a3';
  ctx.fillRect(-36, 2, 16, 16); ctx.fillRect(20, 2, 16, 16);
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 2;
  ctx.strokeRect(-36, 2, 16, 16); ctx.strokeRect(20, 2, 16, 16);
  ctx.restore();
}

function drawLandmarks(ctx, state) {
  const t = state.time;
  // Ember Village: five cottages around a well and market stalls.
  const houses = [[500, 1430, '#c65b39'], [740, 1430, '#a34d63'], [470, 1620, '#7a6fc0'], [770, 1620, '#4d8a7a'], [620, 1360, '#d18a3a']];
  houses.forEach(([x, y, roof]) => drawHouse(ctx, x, y, roof, 0.95));
  ctx.fillStyle = '#9a8a70';
  ctx.beginPath(); ctx.arc(620, 1520, 26, 0, 7); ctx.fill();
  ctx.fillStyle = '#53b2d2';
  ctx.beginPath(); ctx.arc(620, 1520, 18, 0, 7); ctx.fill();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(586, 1496); ctx.lineTo(620, 1462); ctx.lineTo(654, 1496); ctx.closePath(); ctx.fill();
  // Crystal Grove.
  for (let i = 0; i < 9; i++) {
    const x = 430 + Math.cos(i * 2.4) * (40 + (i % 3) * 34);
    const y = 560 + Math.sin(i * 2.4) * (34 + (i % 3) * 26);
    const h = 42 + (i % 4) * 16;
    ctx.fillStyle = i % 2 ? '#7fd8f0' : '#b48cff';
    ctx.beginPath();
    ctx.moveTo(x - 13, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 13, y); ctx.lineTo(x, y + 8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x, y - h); ctx.lineTo(x, y + 8); ctx.closePath(); ctx.fill();
  }
  // Windmill Hill.
  ctx.save(); ctx.translate(1080, 920);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(10, 62, 52, 14, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.moveTo(-34, 62); ctx.lineTo(-20, -78); ctx.lineTo(20, -78); ctx.lineTo(34, 62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b5522f';
  ctx.beginPath(); ctx.moveTo(-30, -76); ctx.lineTo(0, -112); ctx.lineTo(30, -76); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(-11, 22, 22, 40);
  ctx.fillStyle = '#ffe9a3'; ctx.fillRect(-8, -48, 16, 18);
  ctx.save(); ctx.translate(0, -66); ctx.rotate(t * 0.55);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(12, -16); ctx.lineTo(10, -88); ctx.lineTo(-4, -88); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#a98a5a'; ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath(); ctx.arc(0, -66, 9, 0, 7); ctx.fill();
  ctx.restore();
  // Sunken Chapel: broken pillars, arch and rose window.
  ctx.save(); ctx.translate(2050, 760);
  ctx.fillStyle = 'rgba(70,64,90,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 66, 150, 30, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#cfc8bd';
  [-120, -72, 72, 120].forEach((x, i) => {
    const h = [96, 132, 118, 78][i];
    ctx.fillRect(x - 14, 60 - h, 28, h);
    ctx.fillRect(x - 20, 54 - h, 40, 12);
  });
  ctx.fillRect(-52, -92, 104, 152);
  ctx.beginPath(); ctx.moveTo(-64, -90); ctx.lineTo(0, -142); ctx.lineTo(64, -90); ctx.closePath();
  ctx.fillStyle = '#8d84a8'; ctx.fill();
  ctx.fillStyle = '#6fc3df';
  ctx.beginPath(); ctx.arc(0, -52, 24, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f4e9c8'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(0, -52);
    ctx.lineTo(Math.cos(i) * 24, -52 + Math.sin(i) * 24); ctx.stroke();
  }
  ctx.fillStyle = '#4a4258'; ctx.fillRect(-18, 6, 36, 54);
  ctx.restore();
  state.world.braziers.forEach((b) => drawBrazier(ctx, b, t));
  // Sky Shrine: vermilion gate, stone lanterns and the great bell.
  ctx.save(); ctx.translate(2520, 400);
  ctx.fillStyle = '#c8c2b4';
  ctx.beginPath(); ctx.ellipse(0, 58, 130, 26, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#c63f2e';
  ctx.fillRect(-86, -78, 16, 138); ctx.fillRect(70, -78, 16, 138);
  ctx.fillRect(-112, -104, 224, 18); ctx.fillRect(-94, -70, 188, 12);
  ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-8, -86, 16, 34);
  const sway = state.bellRung ? Math.sin(t * 5) * 0.16 : Math.sin(t * 0.8) * 0.03;
  ctx.save(); ctx.translate(0, -52); ctx.rotate(sway);
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath(); ctx.moveTo(-30, 44); ctx.quadraticCurveTo(-34, -6, -14, -22);
  ctx.lineTo(14, -22); ctx.quadraticCurveTo(34, -6, 30, 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9862e'; ctx.fillRect(-32, 40, 64, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-20, -16, 9, 50);
  ctx.restore();
  [-130, 130].forEach((x) => {
    ctx.fillStyle = '#9a958c'; ctx.fillRect(x - 8, 6, 16, 48);
    ctx.fillStyle = '#ffe9a3'; ctx.fillRect(x - 13, -16, 26, 24);
    ctx.fillStyle = '#6e6a62';
    ctx.beginPath(); ctx.moveTo(x - 20, -16); ctx.lineTo(x, -34); ctx.lineTo(x + 20, -16); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
  // Lantern Harbor: docks, boats, crates and lantern posts.
  ctx.save(); ctx.translate(3050, 1620);
  ctx.fillStyle = '#8a6a44';
  ctx.fillRect(-30, -120, 210, 26); ctx.fillRect(-30, 40, 210, 26);
  for (let x = -20; x < 180; x += 34) { ctx.fillRect(x, -128, 8, 42); ctx.fillRect(x, 32, 8, 42); }
  drawBoat(ctx, 120, -52, '#c65b39', t);
  drawBoat(ctx, 86, 118, '#4d8a7a', t + 2);
  drawHouse(ctx, -120, -70, '#4d7a9e', 0.9);
  drawHouse(ctx, -140, 90, '#a34d63', 0.85);
  [[-40, -60], [-8, -44], [-46, 130]].forEach(([x, y]) => {
    ctx.fillStyle = '#b08954'; ctx.fillRect(x, y, 34, 34);
    ctx.strokeStyle = '#7a5a34'; ctx.strokeRect(x, y, 34, 34);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34, y + 34); ctx.stroke();
  });
  ctx.restore();
  // Dawn Lighthouse.
  ctx.save(); ctx.translate(3260, 1080);
  if (state.beaconLit) {
    const a = t * 0.5;
    const grad = ctx.createRadialGradient(0, -150, 10, 0, -150, 520);
    grad.addColorStop(0, 'rgba(255,230,150,0.55)');
    grad.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, -150, 520, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,180,0.35)';
    ctx.beginPath(); ctx.moveTo(0, -150);
    ctx.lineTo(Math.cos(a) * 560, -150 + Math.sin(a) * 180);
    ctx.lineTo(Math.cos(a + 0.22) * 560, -150 + Math.sin(a + 0.22) * 180);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(12, 66, 62, 15, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d2' : '#c63f2e';
    const wTop = 30 - i * 2.4, wBot = 34 - i * 2.4;
    ctx.beginPath();
    ctx.moveTo(-wBot, 64 - i * 38); ctx.lineTo(-wTop, 26 - i * 38);
    ctx.lineTo(wTop, 26 - i * 38); ctx.lineTo(wBot, 64 - i * 38);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#33404c'; ctx.fillRect(-26, -150, 52, 30);
  ctx.fillStyle = state.beaconLit ? '#ffe98a' : '#9fb6c4';
  ctx.fillRect(-17, -144, 34, 19);
  ctx.fillStyle = '#c63f2e';
  ctx.beginPath(); ctx.moveTo(-32, -148); ctx.lineTo(0, -184); ctx.lineTo(32, -148); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a2f22'; ctx.fillRect(-10, 30, 20, 34);
  ctx.restore();
}

function drawBoat(ctx, x, y, color, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 1.6 + x) * 3);
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath(); ctx.moveTo(-58, 0); ctx.lineTo(58, 0); ctx.lineTo(38, 26); ctx.lineTo(-38, 26); ctx.closePath(); ctx.fill();
  ctx.fillRect(-3, -74, 6, 76);
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.moveTo(4, -72); ctx.lineTo(4, -8); ctx.lineTo(48, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-4, -66); ctx.lineTo(-4, -12); ctx.lineTo(-36, -12); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawBrazier(ctx, b, t) {
  ctx.fillStyle = '#5a5266';
  ctx.fillRect(b.x - 5, b.y, 10, 30);
  ctx.beginPath(); ctx.moveTo(b.x - 24, b.y); ctx.lineTo(b.x + 24, b.y); ctx.lineTo(b.x + 12, b.y + 14); ctx.lineTo(b.x - 12, b.y + 14); ctx.closePath(); ctx.fill();
  if (b.lit) {
    const flick = Math.sin(t * 11 + b.x) * 4;
    const grad = ctx.createRadialGradient(b.x, b.y - 22, 4, b.x, b.y - 22, 78);
    grad.addColorStop(0, 'rgba(255,200,90,0.75)');
    grad.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(b.x, b.y - 22, 78, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff9d3c';
    ctx.beginPath(); ctx.moveTo(b.x - 15, b.y - 2); ctx.quadraticCurveTo(b.x + flick, b.y - 58, b.x + 15, b.y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe28a';
    ctx.beginPath(); ctx.moveTo(b.x - 8, b.y - 2); ctx.quadraticCurveTo(b.x - flick, b.y - 38, b.x + 8, b.y - 2); ctx.closePath(); ctx.fill();
  }
}

function drawPerson(ctx, x, y, color, face, walk, scale = 1, hood = '#3f6d8e') {
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 24 + bob, 17, 6, 0, 0, 7); ctx.fill();
  const step = Math.sin(walk) * 8;
  ctx.strokeStyle = '#4a3626'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-5 + step * Math.cos(face), 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 8); ctx.lineTo(5 - step * Math.cos(face), 24); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(-13, 14); ctx.quadraticCurveTo(-16, -16, 0, -20);
  ctx.quadraticCurveTo(16, -16, 13, 14); ctx.quadraticCurveTo(0, 20, -13, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath(); ctx.moveTo(-13, 14); ctx.quadraticCurveTo(-16, -16, 0, -20); ctx.lineTo(0, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(0, -26, 11, 0, 7); ctx.fill();
  ctx.fillStyle = hood;
  ctx.beginPath(); ctx.arc(0, -29, 12.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-12, -30); ctx.lineTo(0, -46); ctx.lineTo(12, -30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2b2118';
  const ex = Math.cos(face) * 3.4, ey = Math.sin(face) * 1.6;
  ctx.beginPath(); ctx.arc(-4 + ex, -25 + ey, 1.7, 0, 7); ctx.arc(4 + ex, -25 + ey, 1.7, 0, 7); ctx.fill();
  ctx.restore();
}

function drawCart(ctx, cart, time, moving) {
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 26, 74, 16, 0, 0, 7); ctx.fill();
  // Horse in front.
  const gallop = moving ? Math.sin(time * 13) * 7 : 0;
  ctx.strokeStyle = '#6e4a30'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  [[42, 10, gallop], [42, -8, -gallop], [76, 10, -gallop], [76, -8, gallop]].forEach(([x, y, s]) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + s, y + 24); ctx.stroke();
  });
  ctx.fillStyle = '#8a5f3c';
  ctx.beginPath(); ctx.ellipse(60, 0, 34, 17, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(92, -8); ctx.rotate(0.5);
  ctx.fillRect(-8, -26, 17, 34);
  ctx.fillStyle = '#75502f';
  ctx.beginPath(); ctx.ellipse(2, -30, 17, 10, 0.4, 0, 7); ctx.fill();
  ctx.fillStyle = '#3c2a1a';
  ctx.beginPath(); ctx.moveTo(-6, -38); ctx.lineTo(-2, -52); ctx.lineTo(4, -38); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#3c2a1a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(28, -4); ctx.quadraticCurveTo(10, 8, 14, 26); ctx.stroke();
  ctx.strokeStyle = '#5a4630'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(34, 8); ctx.lineTo(-6, 12); ctx.moveTo(34, -8); ctx.lineTo(-6, -12); ctx.stroke();
  // Cart bed, canopy, lantern and wheels.
  ctx.fillStyle = '#a9743f'; roundRect(ctx, -58, -30, 62, 60, 8); ctx.fill();
  ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(-60, -30); ctx.quadraticCurveTo(-28, -58, 6, -30); ctx.lineTo(6, -18);
  ctx.quadraticCurveTo(-28, -42, -60, -18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3e2bc'; ctx.fillRect(-50, -16, 20, 18); ctx.fillRect(-24, 4, 18, 16);
  // Wheels seen from above: slim ellipses along the cart's length, so the
  // cart reads upright at any heading instead of tipped on its side.
  [-38, 2].forEach((x) => {
    [34, -34].forEach((y) => {
      ctx.fillStyle = '#5a3a22';
      ctx.beginPath(); ctx.ellipse(x, y, 17, 6.5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.ellipse(x, y, 6, 3.4, 0, 0, 7); ctx.fill();
      if (moving) {
        ctx.strokeStyle = 'rgba(90,58,34,0.7)'; ctx.lineWidth = 2.4;
        const off = Math.sin(time * 16 + x) * 8;
        ctx.beginPath(); ctx.moveTo(x - 13, y); ctx.lineTo(x + 13, y); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + off, y - 5); ctx.lineTo(x + off, y + 5); ctx.stroke();
      }
    });
  });
  ctx.fillStyle = '#ffe28a';
  ctx.beginPath(); ctx.arc(10, -34, 6, 0, 7); ctx.fill();
  ctx.restore();
}

function drawEntities(ctx, state) {
  const t = state.time;
  const w = state.world;
  w.flowers.forEach((f) => {
    const colors = ['#ff8fab', '#ffe28a', '#ffffff', '#c9a8ff'];
    ctx.fillStyle = colors[f.c];
    ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, 7); ctx.fill();
  });
  w.rocks.forEach((r) => {
    ctx.fillStyle = '#8d8a92';
    ctx.beginPath();
    ctx.moveTo(r.x - 22 * r.s, r.y + 10 * r.s);
    ctx.lineTo(r.x - 8 * r.s, r.y - 18 * r.s);
    ctx.lineTo(r.x + 14 * r.s, r.y - 12 * r.s);
    ctx.lineTo(r.x + 24 * r.s, r.y + 10 * r.s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.beginPath(); ctx.moveTo(r.x - 8 * r.s, r.y - 18 * r.s); ctx.lineTo(r.x + 14 * r.s, r.y - 12 * r.s); ctx.lineTo(r.x, r.y + 8 * r.s); ctx.closePath(); ctx.fill();
  });
  const sortedTrees = w.trees.filter((tr) =>
    Math.abs(tr.x - state.cam.x) < 950 && Math.abs(tr.y - state.cam.y) < 620);
  sortedTrees.sort((a, b) => a.y - b.y).forEach((tr) => drawTree(ctx, tr, t));
  w.herbs.forEach((h) => {
    if (h.taken) return;
    ctx.strokeStyle = '#2f9e5f'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(h.x, h.y + 8);
      ctx.quadraticCurveTo(h.x + i * 9, h.y - 8, h.x + i * 13, h.y - 17); ctx.stroke();
    }
    ctx.fillStyle = '#b8ffd0';
    ctx.beginPath(); ctx.arc(h.x, h.y - 18, 4, 0, 7); ctx.fill();
  });
  w.shards.forEach((s) => {
    if (s.taken) return;
    const bob = Math.sin(t * 3 + s.id) * 5;
    const grad = ctx.createRadialGradient(s.x, s.y + bob, 2, s.x, s.y + bob, 44);
    grad.addColorStop(0, 'rgba(255,220,120,0.8)');
    grad.addColorStop(1, 'rgba(255,190,60,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(s.x, s.y + bob, 44, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(s.x, s.y + bob); ctx.rotate(Math.sin(t * 2 + s.id) * 0.25);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(11, 0); ctx.lineTo(0, 22); ctx.lineTo(-11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(11, 0); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.restore();
  });
  w.chests.forEach((c) => {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 18, 30, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a5a30'; roundRect(ctx, c.x - 27, c.y - 8, 54, 30, 5); ctx.fill();
    ctx.fillStyle = c.opened ? '#6e4525' : '#a9743f';
    if (c.opened) { ctx.save(); ctx.translate(c.x - 27, c.y - 8); ctx.rotate(-0.7); roundRect(ctx, 0, -18, 54, 18, 8); ctx.fill(); ctx.restore(); }
    else { roundRect(ctx, c.x - 27, c.y - 26, 54, 20, 9); ctx.fill(); }
    ctx.fillStyle = '#ffd166'; ctx.fillRect(c.x - 6, c.y - 12, 12, 15);
    if (!c.opened) {
      ctx.fillStyle = `rgba(255,230,150,${0.5 + Math.sin(t * 4 + c.id) * 0.3})`;
      ctx.beginPath(); ctx.arc(c.x, c.y - 34 + Math.sin(t * 3) * 3, 4, 0, 7); ctx.fill();
    }
  });
  w.slimes.forEach((s) => {
    if (s.dead > 0) return;
    const squash = 1 + Math.sin(t * 7 + s.hop) * 0.14;
    ctx.save(); ctx.translate(s.x, s.y); ctx.scale(squash, 2 - squash > 1.25 ? 1 : 1 / squash);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 17, 24, 7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = s.flash > 0 ? '#ffffff' : '#62c370';
    ctx.beginPath(); ctx.arc(0, 0, 23, Math.PI, 0); ctx.quadraticCurveTo(23, 18, 0, 18);
    ctx.quadraticCurveTo(-23, 18, -23, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(-8, -12, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#17351f';
    ctx.beginPath(); ctx.arc(-7, -2, 3, 0, 7); ctx.arc(8, -2, 3, 0, 7); ctx.fill();
    ctx.restore();
    if (s.hp < 3) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(s.x - 20, s.y - 42, 40, 6);
      ctx.fillStyle = '#7ee787'; ctx.fillRect(s.x - 19, s.y - 41, 38 * (s.hp / 3), 4);
    }
  });
  state.npcs.forEach((n) => {
    drawPerson(ctx, n.x, n.y, n.color, n.face, n.walk, 0.95, n.color);
    ctx.font = '600 13px Georgia, serif';
    ctx.textAlign = 'center';
    const wText = ctx.measureText(n.name).width + 16;
    ctx.fillStyle = 'rgba(24,32,38,0.72)';
    roundRect(ctx, n.x - wText / 2, n.y - 72, wText, 20, 9); ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(n.name, n.x, n.y - 58);
  });
  // Quest beacon: a pillar of light at the current target.
  const quest = QUESTS[state.questIndex];
  if (quest && state.screen === 'play') {
    const target = questTarget(state);
    if (target) {
      const pulse = 0.55 + Math.sin(t * 4) * 0.2;
      const grad = ctx.createLinearGradient(target.x, target.y - 260, target.x, target.y);
      grad.addColorStop(0, 'rgba(255,215,110,0)');
      grad.addColorStop(1, `rgba(255,215,110,${pulse})`);
      ctx.fillStyle = grad;
      ctx.fillRect(target.x - 17, target.y - 260, 34, 260);
      ctx.strokeStyle = `rgba(255,215,110,${pulse + 0.25})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(target.x, target.y + 8, 44 + Math.sin(t * 4) * 7, 15, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#ffe28a';
      ctx.save(); ctx.translate(target.x, target.y - 96 + Math.sin(t * 3.4) * 8); ctx.rotate(Math.PI / 4);
      ctx.fillRect(-11, -11, 22, 22); ctx.restore();
    }
  }
}

export function questTarget(state) {
  const quest = QUESTS[state.questIndex];
  if (!quest) return null;
  if (state.questIndex === 0) {
    const near = state.world.shards.filter((s) => !s.taken &&
      Math.hypot(s.x - 1080, s.y - 920) < 260);
    if (near.length) return near[0];
  }
  if (state.questIndex === 2) {
    const b = state.world.braziers.find((x) => !x.lit);
    if (b) return b;
  }
  return landmarkById(quest.target);
}

function drawPlayer(ctx, state) {
  const p = state.player;
  if (p.mounted) {
    drawCart(ctx, state.cart, state.time, p.speed > 30);
    drawPerson(ctx, state.cart.x - Math.cos(state.cart.angle) * 26,
      state.cart.y - Math.sin(state.cart.angle) * 26 - 16, '#c65b39', p.face, 0, 0.92);
    return;
  }
  drawCart(ctx, state.cart, state.time, false);
  if (p.hurtT > 0 && Math.floor(state.time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  drawPerson(ctx, p.x, p.y, '#c65b39', p.face, p.walk, 1.05);
  ctx.globalAlpha = 1;
  // Sword: rests at the side, sweeps in a bright arc when swung.
  const swingP = p.swing > 0 ? 1 - p.swing / 0.24 : 0;
  const ang = p.swing > 0 ? p.face - 1.5 + swingP * 2.6 : p.face + 0.75;
  const hx = p.x + Math.cos(p.face) * 14, hy = p.y - 6 + Math.sin(p.face) * 8;
  if (p.swing > 0) {
    ctx.strokeStyle = `rgba(190,235,255,${0.65 * (1 - swingP)})`;
    ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(p.x, p.y - 8, 52, p.face - 1.5, ang); ctx.stroke();
  }
  ctx.strokeStyle = '#dfe9f2'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx, hy);
  ctx.lineTo(hx + Math.cos(ang) * 40, hy + Math.sin(ang) * 40); ctx.stroke();
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hx - Math.cos(ang) * 7, hy - Math.sin(ang) * 7);
  ctx.lineTo(hx + Math.cos(ang) * 5, hy + Math.sin(ang) * 5); ctx.stroke();
}

function drawLabels(ctx, state) {
  ctx.textAlign = 'center';
  LANDMARKS.forEach((l) => {
    const d = Math.hypot(state.player.x - l.x, state.player.y - l.y);
    if (d > 780 && state.screen === 'play') return;
    ctx.font = '700 21px Georgia, serif';
    const label = `${l.icon} ${l.name}`;
    const w = ctx.measureText(label).width + 26;
    const y = l.y - 168;
    ctx.fillStyle = 'rgba(24,32,38,0.68)';
    roundRect(ctx, l.x - w / 2, y - 24, w, 34, 16); ctx.fill();
    ctx.strokeStyle = l.tint; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(label, l.x, y);
  });
}

function drawParticles(ctx, state) {
  state.particles.forEach((pt) => {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, 7); ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.font = '700 19px Georgia, serif';
  ctx.textAlign = 'center';
  state.floaters.forEach((f) => {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.strokeStyle = 'rgba(24,32,38,0.8)'; ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  });
  ctx.globalAlpha = 1;
}

export function drawWorld(ctx, state) {
  const cam = state.cam;
  ctx.save();
  ctx.fillStyle = '#79b657';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.translate(VIEW.w / 2, VIEW.h / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, state, cam);
  drawRoute(ctx, state);
  drawEntities(ctx, state);
  drawLandmarks(ctx, state);
  drawPlayer(ctx, state);
  drawLabels(ctx, state);
  drawParticles(ctx, state);
  ctx.restore();
  // Day / dusk / night tint with a warm lantern pool around the hero.
  const day = state.dayT;
  const darkness = Math.max(0, Math.sin((day - 0.72) * Math.PI * 2)) * 0.42;
  if (darkness > 0.02) {
    ctx.fillStyle = `rgba(16,24,58,${darkness})`;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    const grad = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, 40, VIEW.w / 2, VIEW.h / 2, 330);
    grad.addColorStop(0, 'rgba(255,196,96,0.34)');
    grad.addColorStop(1, 'rgba(255,196,96,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  }
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(10,18,24,0.32)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x - 8, y - 8, w + 16, h + 16, 0.78);
  ctx.save();
  roundRect(ctx, x, y, w, h, 10); ctx.clip();
  const sx = w / WORLD.w, sy = h / WORLD.h;
  for (let gy = 0; gy < 24; gy++) {
    for (let gx = 0; gx < 36; gx++) {
      const kind = terrainAt(gx * 100 + 50, gy * 100 + 50);
      ctx.fillStyle = TERRAIN_COLORS[kind][0];
      ctx.fillRect(x + gx * 100 * sx, y + gy * 100 * sy, 100 * sx + 1, 100 * sy + 1);
    }
  }
  ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 2.4; ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(x + rx * sx, y + ry * sy) : ctx.moveTo(x + rx * sx, y + ry * sy)));
  ctx.stroke(); ctx.setLineDash([]);
  LANDMARKS.forEach((l) => {
    ctx.fillStyle = l.tint;
    ctx.beginPath(); ctx.arc(x + l.x * sx, y + l.y * sy, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(24,32,38,0.8)'; ctx.lineWidth = 1.2; ctx.stroke();
  });
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x + target.x * sx, y + target.y * sy, 8 + Math.sin(state.time * 5) * 2.4, 0, 7); ctx.stroke();
  }
  const p = state.player;
  ctx.save();
  ctx.translate(x + p.x * sx, y + p.y * sy);
  ctx.rotate(p.face);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -5.5); ctx.lineTo(-3, 0); ctx.lineTo(-6, 5.5); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c63f2e'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.font = '700 12px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a3';
  ctx.fillText('AURELIA VALE', x + 4, y + 15);
}

export function drawHud(ctx, state) {
  const p = state.player;
  // Hearts, stamina and purse.
  panel(ctx, 18, 16, 308, 92);
  for (let i = 0; i < p.maxHp; i++) {
    const x = 46 + i * 34, y = 44;
    ctx.fillStyle = i < p.hp ? '#ff5d73' : 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, y + 11);
    ctx.bezierCurveTo(x - 15, y - 4, x - 7, y - 16, x, y - 6);
    ctx.bezierCurveTo(x + 7, y - 16, x + 15, y - 4, x, y + 11);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, 34, 66, 176, 12, 6); ctx.fill();
  ctx.fillStyle = '#7ee787';
  roundRect(ctx, 34, 66, 176 * Math.max(0, p.stamina / 100), 12, 6); ctx.fill();
  ctx.font = '700 17px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166'; ctx.fillText(`◆ ${state.shards}/24`, 224, 46);
  ctx.fillStyle = '#9fe8b0'; ctx.fillText(`❀ ${state.herbs}/12`, 224, 72);
  ctx.fillStyle = '#ffe9a3'; ctx.fillText(`● ${state.gold} gold`, 224, 96);
  // Quest card with a bearing arrow to the target.
  const quest = QUESTS[state.questIndex];
  if (quest) {
    panel(ctx, 392, 16, 496, 96);
    ctx.textAlign = 'center';
    ctx.font = '700 22px Georgia, serif'; ctx.fillStyle = '#ffe28a';
    ctx.fillText(`✦ ${quest.title}`, 640, 46);
    ctx.font = '16px Georgia, serif'; ctx.fillStyle = '#fff6dd';
    wrapText(ctx, quest.text, 640, 70, 452, 19);
    const target = questTarget(state);
    if (target && quest.need > 0) {
      const d = Math.round(Math.hypot(target.x - p.x, target.y - p.y) / 10);
      ctx.font = '700 15px Georgia, serif'; ctx.fillStyle = '#ffd166';
      const progress = quest.need > 1 ? `  ·  ${state.questCount}/${quest.need}` : '';
      ctx.fillText(`target ${d} m${progress}`, 640, 104);
      const ang = Math.atan2(target.y - p.y, target.x - p.x);
      ctx.save(); ctx.translate(640, 128); ctx.rotate(ang);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(-8, -8); ctx.lineTo(-3, 0); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  drawMinimap(ctx, state, 1028, 24, 228, 152);
  // Location, clock and travel mode.
  const near = nearestLandmark(p.x, p.y);
  const place = near.distance < 420 ? near.landmark.name : 'The Wild Vale';
  const hours = Math.floor(state.dayT * 24);
  const mins = Math.floor((state.dayT * 24 - hours) * 60);
  panel(ctx, 18, 642, 430, 58);
  ctx.textAlign = 'left';
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#fff6dd';
  ctx.fillText(`⌂ ${place}`, 36, 668);
  ctx.font = '15px Georgia, serif'; ctx.fillStyle = '#cfe3d8';
  ctx.fillText(`${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}  ·  ${p.mounted ? 'riding the dawncart (F to hop off)' : 'on foot (F at the cart to ride)'}  ·  M map`, 36, 691);
  // Context prompt.
  if (state.prompt) {
    ctx.font = '700 19px Georgia, serif'; ctx.textAlign = 'center';
    const w = ctx.measureText(state.prompt).width + 38;
    panel(ctx, 640 - w / 2, 606, w, 40, 0.88);
    ctx.fillStyle = '#ffe28a';
    ctx.fillText(state.prompt, 640, 633);
  }
  if (state.dialogue) {
    panel(ctx, 300, 540, 680, 92, 0.92);
    ctx.textAlign = 'left';
    ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#ffd166';
    ctx.fillText(state.dialogue.name, 330, 572);
    ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#fff6dd';
    wrapText(ctx, state.dialogue.line, 330, 598, 620, 22, 'left');
  }
  if (state.toast && state.toast.t > 0) {
    ctx.globalAlpha = Math.min(1, state.toast.t);
    ctx.font = '700 30px Georgia, serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(24,32,38,0.85)'; ctx.lineWidth = 6;
    ctx.strokeText(state.toast.text, 640, 196);
    ctx.fillStyle = '#ffe28a';
    ctx.fillText(state.toast.text, 640, 196);
    ctx.globalAlpha = 1;
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, align = 'center') {
  const words = text.split(' ');
  let line = '', yy = y;
  ctx.textAlign = align;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word; yy += lineHeight;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, yy);
  return yy;
}

export function drawMapOverlay(ctx, state) {
  ctx.fillStyle = 'rgba(12,20,26,0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = 120, y = 54, w = 1040, h = 612;
  ctx.fillStyle = '#e9d9ae';
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save();
  roundRect(ctx, x + 14, y + 54, w - 28, h - 104, 12); ctx.clip();
  const mx = x + 14, my = y + 54, mw = w - 28, mh = h - 104;
  const sx = mw / WORLD.w, sy = mh / WORLD.h;
  for (let gy = 0; gy < 48; gy++) {
    for (let gx = 0; gx < 72; gx++) {
      const kind = terrainAt(gx * 50 + 25, gy * 50 + 25);
      ctx.fillStyle = TERRAIN_COLORS[kind][1] || TERRAIN_COLORS[kind][0];
      ctx.fillRect(mx + gx * 50 * sx, my + gy * 50 * sy, 50 * sx + 1, 50 * sy + 1);
    }
  }
  ctx.strokeStyle = '#b98d4f'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath();
  ROUTE.forEach(([rx, ry], i) => (i ? ctx.lineTo(mx + rx * sx, my + ry * sy) : ctx.moveTo(mx + rx * sx, my + ry * sy)));
  ctx.stroke();
  ctx.strokeStyle = '#ffe9a3'; ctx.lineWidth = 2.6; ctx.setLineDash([8, 7]);
  ctx.stroke(); ctx.setLineDash([]);
  state.world.shards.forEach((s) => {
    if (s.taken) return;
    ctx.fillStyle = '#e8a812';
    ctx.save(); ctx.translate(mx + s.x * sx, my + s.y * sy); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.4, -3.4, 6.8, 6.8); ctx.restore();
  });
  LANDMARKS.forEach((l) => {
    const lx = mx + l.x * sx, ly = my + l.y * sy;
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath(); ctx.arc(lx, ly, 15, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.font = '16px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#5a4630';
    ctx.fillText(l.icon, lx, ly + 6);
    ctx.font = '700 16px Georgia, serif';
    ctx.strokeStyle = 'rgba(233,217,174,0.9)'; ctx.lineWidth = 4;
    ctx.strokeText(l.name, lx, ly - 22);
    ctx.fillStyle = '#43331f';
    ctx.fillText(l.name, lx, ly - 22);
  });
  const target = questTarget(state);
  if (target) {
    ctx.strokeStyle = '#c63f2e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(mx + target.x * sx, my + target.y * sy, 24 + Math.sin(state.time * 5) * 4, 0, 7); ctx.stroke();
  }
  const p = state.player;
  ctx.save();
  ctx.translate(mx + p.x * sx, my + p.y * sy); ctx.rotate(p.face);
  ctx.fillStyle = '#c63f2e';
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -9); ctx.lineTo(-5, 0); ctx.lineTo(-10, 9); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.font = '700 32px Georgia, serif'; ctx.fillStyle = '#43331f';
  ctx.fillText('✦  Map of Aurelia Vale  ✦', 640, y + 40);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Golden dashes: the road  ·  ◆ sun shards  ·  red ring: quest target  ·  M / Esc to close', 640, y + h - 18);
}

export function drawTitle(ctx, state) {
  drawWorld(ctx, state);
  ctx.fillStyle = 'rgba(14,24,32,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 300, 92, 680, 520, 0.88);
  ctx.textAlign = 'center';
  ctx.font = '700 64px Georgia, serif'; ctx.fillStyle = '#ffe28a';
  ctx.fillText('AURELIA VALE', 640, 184);
  ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = '#cfe3d8';
  ctx.fillText('an open-world quest across one small, bright kingdom', 640, 220);
  ctx.font = '18px Georgia, serif'; ctx.fillStyle = '#fff6dd';
  wrapText(ctx, 'The dawn beacon has gone dark and the village hearth is cold. ' +
    'Walk or ride the golden route from Ember Village to the lighthouse, ' +
    'gather sun shards, light the chapel braziers, ring the sky bell — ' +
    'or leave the road and see what the vale is hiding.', 640, 262, 580, 25);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#ffe9a3';
  HELP_LINES.forEach((line, i) => ctx.fillText(line, 640, 392 + i * 27));
  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.font = '700 27px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('Press ENTER or click to begin', 640, 568);
  ctx.globalAlpha = 1;
}

export function drawWin(ctx, state) {
  drawWorld(ctx, state);
  drawHud(ctx, state);
  ctx.fillStyle = 'rgba(14,24,32,0.45)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 340, 150, 600, 420, 0.9);
  ctx.textAlign = 'center';
  ctx.font = '700 48px Georgia, serif'; ctx.fillStyle = '#ffe28a';
  ctx.fillText('☀ VALE RESTORED ☀', 640, 232);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#fff6dd';
  wrapText(ctx, 'The beacon turns over Lantern Harbor, the chapel is warm, ' +
    'and somewhere above the shrine the sky bell is still humming.', 640, 276, 500, 26);
  ctx.font = '700 21px Georgia, serif'; ctx.fillStyle = '#ffe9a3';
  const mins = Math.floor(state.elapsed / 60), secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`Time ${mins}:${String(secs).padStart(2, '0')}   ·   ◆ ${state.shards}/24 shards   ·   ❀ ${state.herbs}/12 herbs`, 640, 372);
  ctx.fillText(`● ${state.gold} gold   ·   ${state.kills} slimes bounced   ·   ${Math.round(state.distance / 10)} m travelled`, 640, 408);
  ctx.font = '700 24px Georgia, serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('Press ENTER to keep exploring', 640, 492);
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(12,20,26,0.66)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 330, 190, 620, 320, 0.92);
  ctx.textAlign = 'center';
  ctx.font = '700 34px Georgia, serif'; ctx.fillStyle = '#ffe28a';
  ctx.fillText('How to roam', 640, 252);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#fff6dd';
  HELP_LINES.forEach((line, i) => ctx.fillText(line, 640, 302 + i * 34));
  ctx.font = '700 19px Georgia, serif'; ctx.fillStyle = '#ffd166';
  ctx.fillText('H or Esc to close', 640, 486);
}
