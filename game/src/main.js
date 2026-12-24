// Aurelia Vale — game state, movement, combat, pickups and the main loop.
// Walk or ride a cart across one continuous vale: village, windmill, bridge,
// chapel, shrine, harbor and lighthouse, tied together by a golden route.
import { VIEW, NPC_LINES } from './config.js';
import { buildWorld, groundAt, clampToWorld, makeRng } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { checkQuest, interactionFor, performInteraction } from './quests.js';
import { drawWorld, drawHud, drawMapOverlay, drawTitle, drawWin, drawHelp } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const input = createInput(canvas);
const audio = createAudio();
const rng = makeRng(seed * 31 + 5);

export function createState() {
  return {
    screen: 'title',
    paused: false, showMap: false, showHelp: false,
    time: 0, elapsed: 0, dayT: 0.34, distance: 0,
    world: buildWorld(seed),
    player: {
      x: 620, y: 1600, vx: 0, vy: 0, face: -Math.PI / 2, walk: 0,
      hp: 5, maxHp: 5, stamina: 100, mounted: false, speed: 0,
      swing: 0, swingCd: 0, hurtT: 0, stepT: 0,
    },
    cart: { x: 712, y: 1660, angle: -0.5 },
    cam: { x: 760, y: 1460, zoom: 1 },
    npcs: NPC_LINES.map((n, i) => ({ ...n, homeX: n.x, homeY: n.y, face: i, walk: 0, wanderT: rng() * 4 })),
    questIndex: 0, questCount: 0, shardsNearWindmill: 0,
    shards: 0, herbs: 0, gold: 0, kills: 0,
    bellRung: false, beaconLit: false,
    dialogue: null, toast: null, prompt: null,
    particles: [], floaters: [],
  };
}

const state = createState();

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const sp = 40 + rng() * 170;
    state.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 50,
      life: 0.7 + rng() * 0.7, maxLife: 1.2, size: 2.4 + rng() * 3, color,
    });
  }
}

function floater(x, y, text, color = '#ffe28a') {
  state.floaters.push({ x, y, text, color, life: 1.6 });
}

const fx = {
  burst, floater,
  sound(name) { if (audio[name]) audio[name](); },
  questDone(next) {
    state.toast = { text: next ? `Quest complete — ${next.title}` : 'Quest complete', t: 3.4 };
    audio.quest();
    burst(state.player.x, state.player.y - 30, '#ffe28a', 44);
  },
};

if (shotName) {
  applyShot(state, shotName);
  // Warm the scene so screenshots show a lived-in frame, not a first tick.
  for (let i = 0; i < 90; i++) update(1 / 60, true);
  applyShot(state, shotName);
}

function swingSword() {
  const p = state.player;
  if (p.mounted || p.swingCd > 0) return;
  p.swing = 0.24;
  p.swingCd = 0.36;
  audio.swing();
  state.world.slimes.forEach((s) => {
    if (s.dead > 0) return;
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    const ang = Math.atan2(s.y - p.y, s.x - p.x);
    let diff = Math.abs(ang - p.face) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (d < 96 && diff < 1.35) {
      s.hp -= 1;
      s.flash = 0.16;
      s.vx += Math.cos(ang) * 330;
      s.vy += Math.sin(ang) * 330;
      burst(s.x, s.y - 10, '#9fe8b0', 12);
      audio.hit();
      if (s.hp <= 0) {
        s.dead = 14;
        state.kills += 1;
        state.gold += 12;
        floater(s.x, s.y - 48, '+12 gold', '#ffd166');
        burst(s.x, s.y - 8, '#62c370', 30);
      }
    }
  });
}

function updatePlayer(dt) {
  const p = state.player;
  const axis = input.axis();
  const sprinting = (input.held.has('ShiftLeft') || input.held.has('ShiftRight')) && p.stamina > 1 && !p.mounted;
  if (sprinting && axis.moving) p.stamina = Math.max(0, p.stamina - 26 * dt);
  else p.stamina = Math.min(100, p.stamina + 17 * dt);
  const base = p.mounted ? 355 : sprinting ? 305 : 212;
  const ground = groundAt(p.x, p.y, p.mounted);
  const targetSpeed = axis.moving ? base * ground.factor : 0;
  const accel = p.mounted ? 2.4 : 9;
  p.vx += (axis.x * targetSpeed - p.vx) * Math.min(1, accel * dt);
  p.vy += (axis.y * targetSpeed - p.vy) * Math.min(1, accel * dt);
  if (axis.moving) {
    const want = Math.atan2(axis.y, axis.x);
    let diff = want - p.face;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    p.face += diff * Math.min(1, (p.mounted ? 4.2 : 14) * dt);
  }
  const nx = p.x + p.vx * dt;
  const ny = p.y + p.vy * dt;
  if (!groundAt(nx, p.y, p.mounted).blocked) p.x = nx;
  if (!groundAt(p.x, ny, p.mounted).blocked) p.y = ny;
  clampToWorld(p);
  p.speed = Math.hypot(p.vx, p.vy);
  state.distance += p.speed * dt;
  p.walk += p.speed * dt * 0.055;
  if (p.speed > 40) {
    p.stepT -= dt;
    if (p.stepT <= 0) {
      p.stepT = p.mounted ? 0.24 : 0.34;
      if (p.mounted) audio.cart(); else audio.step();
      if (ground.kind === 'road' || ground.kind === 'sand') {
        burst(p.x, p.y + 18, 'rgba(220,191,135,0.9)', 2);
      }
      if (ground.kind === 'river') burst(p.x, p.y + 14, '#bfe9ff', 5);
    }
  }
  if (p.mounted) {
    state.cart.x = p.x;
    state.cart.y = p.y;
    state.cart.angle = p.face;
  }
  p.swing = Math.max(0, p.swing - dt);
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
}

function updateNpcs(dt) {
  state.npcs.forEach((n) => {
    n.wanderT -= dt;
    if (n.wanderT <= 0) {
      n.wanderT = 2.5 + rng() * 3.5;
      n.face = rng() * Math.PI * 2;
      n.strolling = rng() < 0.65;
    }
    if (n.strolling) {
      const nx = n.x + Math.cos(n.face) * 34 * dt;
      const ny = n.y + Math.sin(n.face) * 34 * dt;
      if (Math.hypot(nx - n.homeX, ny - n.homeY) < 120 && !groundAt(nx, ny, false).blocked) {
        n.x = nx; n.y = ny; n.walk += dt * 7;
      } else n.face += Math.PI;
    }
  });
}

function updateSlimes(dt) {
  const p = state.player;
  state.world.slimes.forEach((s) => {
    if (s.dead > 0) {
      s.dead -= dt;
      if (s.dead <= 0) { s.hp = 3; s.x = s.homeX; s.y = s.homeY; }
      return;
    }
    s.flash = Math.max(0, s.flash - dt);
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    let ax = 0, ay = 0;
    if (d < 300 && d > 46) {
      ax = ((p.x - s.x) / d) * 390;
      ay = ((p.y - s.y) / d) * 390;
    } else if (Math.hypot(s.homeX - s.x, s.homeY - s.y) > 60) {
      const hd = Math.hypot(s.homeX - s.x, s.homeY - s.y);
      ax = ((s.homeX - s.x) / hd) * 52;
      ay = ((s.homeY - s.y) / hd) * 52;
    }
    s.vx = (s.vx + ax * dt) * Math.max(0, 1 - 3.2 * dt);
    s.vy = (s.vy + ay * dt) * Math.max(0, 1 - 3.2 * dt);
    const nx = s.x + s.vx * dt, ny = s.y + s.vy * dt;
    if (!groundAt(nx, ny, false).blocked) { s.x = nx; s.y = ny; }
    s.hop += dt * (d < 300 ? 9 : 4);
    if (d < 48 && p.hurtT <= 0 && !p.mounted) {
      p.hp -= 1;
      p.hurtT = 1.1;
      p.vx += ((p.x - s.x) / (d || 1)) * 300;
      p.vy += ((p.y - s.y) / (d || 1)) * 300;
      audio.hurt();
      burst(p.x, p.y - 16, '#ff8fab', 16);
      if (p.hp <= 0) {
        p.hp = p.maxHp;
        p.x = 620; p.y = 1600; p.vx = 0; p.vy = 0;
        state.toast = { text: 'Mira drags you home. The vale forgives.', t: 3.4 };
      }
    }
  });
}

function updatePickups() {
  const p = state.player;
  const reach = p.mounted ? 62 : 52;
  state.world.shards.forEach((s) => {
    if (s.taken || Math.hypot(p.x - s.x, p.y - s.y) > reach) return;
    s.taken = true;
    state.shards += 1;
    if (Math.hypot(s.x - 1080, s.y - 920) < 300) state.shardsNearWindmill += 1;
    floater(s.x, s.y - 44, 'Sun shard ◆', '#ffd166');
    burst(s.x, s.y, '#ffd166', 24);
    audio.shard();
  });
  state.world.herbs.forEach((h) => {
    if (h.taken || Math.hypot(p.x - h.x, p.y - h.y) > reach) return;
    h.taken = true;
    state.herbs += 1;
    if (p.hp < p.maxHp) p.hp += 1;
    floater(h.x, h.y - 40, 'Dawn herb ❀ +1 ♥', '#9fe8b0');
    burst(h.x, h.y - 8, '#9fe8b0', 18);
    audio.herb();
  });
}

function update(dt, staging = false) {
  state.time += dt;
  if (state.screen === 'title') {
    state.cam.x = 900 + Math.sin(state.time * 0.11) * 260;
    state.cam.y = 1280 + Math.cos(state.time * 0.09) * 170;
    state.cam.zoom = 0.86;
    updateNpcs(dt);
    return;
  }
  if (state.paused || state.showMap || state.showHelp) return;
  if (state.screen === 'play' || state.screen === 'win') state.elapsed += dt;
  state.dayT = (state.dayT + dt / 420) % 1;
  updatePlayer(dt);
  updateNpcs(dt);
  updateSlimes(dt);
  updatePickups();
  const action = interactionFor(state);
  // Hands-on deeds — talking, lighting, ringing, opening — need feet on
  // the ground, so the cart is for crossing the vale, not for skipping it.
  state.prompt = state.player.mounted
    ? 'F — hop off the cart'
    : (action ? action.label : null);
  if (!staging) {
    if (input.take('KeyE') && action && action.kind !== 'cart') {
      if (state.player.mounted) {
        state.toast = { text: 'Hop off first (F) — this needs hands', t: 1.8 };
      } else {
        performInteraction(state, action, fx);
      }
    }
    if (input.take('KeyF')) {
      const p = state.player;
      if (p.mounted) {
        p.mounted = false;
        // Step off onto solid ground: try both sides, then fore and aft,
        // so hopping off at the coast never strands the hero in the sea.
        for (const turn of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
          const nx = p.x + Math.cos(p.face + turn) * 58;
          const ny = p.y + Math.sin(p.face + turn) * 58;
          if (!groundAt(nx, ny, false).blocked) { p.x = nx; p.y = ny; break; }
        }
        clampToWorld(p);
        state.toast = { text: 'On foot again', t: 1.6 };
      } else if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 140) {
        p.mounted = true;
        p.x = state.cart.x; p.y = state.cart.y; p.face = state.cart.angle;
        state.toast = { text: 'The dawncart rolls! Roads are fastest.', t: 2.4 };
        audio.cart();
      }
    }
    if (input.take('Space') || input.takeClick()) {
      audio.unlock();
      if (state.screen === 'play') swingSword();
    }
  }
  checkQuest(state, fx);
  if (state.dialogue) {
    state.dialogue.t -= dt;
    if (state.dialogue.t <= 0) state.dialogue = null;
  }
  if (state.toast) {
    state.toast.t -= dt;
    if (state.toast.t <= 0) state.toast = null;
  }
  state.particles = state.particles.filter((pt) => {
    pt.life -= dt;
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vy += 130 * dt;
    return pt.life > 0;
  });
  state.floaters = state.floaters.filter((f) => {
    f.life -= dt; f.y -= 34 * dt;
    return f.life > 0;
  });
  // Camera: lead the hero a little toward where they are heading.
  const p = state.player;
  const lookX = p.x + Math.cos(p.face) * Math.min(120, p.speed * 0.32);
  const lookY = p.y + Math.sin(p.face) * Math.min(80, p.speed * 0.22) - 24;
  if (!shotName) {
    state.cam.x += (lookX - state.cam.x) * Math.min(1, 4.4 * dt);
    state.cam.y += (lookY - state.cam.y) * Math.min(1, 4.4 * dt);
  }
  if (input.mouse.wheel) {
    state.cam.zoom = Math.max(0.62, Math.min(1.45, state.cam.zoom - input.mouse.wheel * 0.09));
  }
  // Mouse aim turns the hero when standing still, so clicks feel directed.
  if (!p.mounted && p.speed < 26 && !staging) {
    const wx = state.cam.x + (input.mouse.x - VIEW.w / 2) / state.cam.zoom;
    const wy = state.cam.y + (input.mouse.y - VIEW.h / 2) / state.cam.zoom;
    if (Math.hypot(wx - p.x, wy - p.y) > 60) p.face = Math.atan2(wy - p.y, wx - p.x);
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - frame.last) / 1000 || 0.016);
  frame.last = now;
  if (input.take('Enter') || (state.screen !== 'play' && input.takeClick())) {
    audio.unlock();
    if (state.screen === 'title') {
      state.screen = 'play';
      state.cam.x = state.player.x; state.cam.y = state.player.y; state.cam.zoom = 1;
      state.toast = { text: 'Ember Village — follow the golden route', t: 3.2 };
    } else if (state.screen === 'win') {
      state.screen = 'play';
    }
  }
  if (input.take('KeyM') || input.take('Tab')) {
    if (state.screen === 'play') state.showMap = !state.showMap;
  }
  if (input.take('KeyH')) state.showHelp = !state.showHelp;
  if (input.take('KeyP')) state.paused = !state.paused;
  if (input.take('Escape')) { state.showMap = false; state.showHelp = false; state.paused = false; }
  if (input.take('KeyN')) {
    state.toast = { text: audio.toggleMute() ? 'Sound off' : 'Sound on', t: 1.4 };
  }
  update(dt);
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'win') drawWin(ctx, state);
  else {
    drawWorld(ctx, state);
    drawHud(ctx, state);
  }
  if (state.showMap) drawMapOverlay(ctx, state);
  if (state.showHelp) drawHelp(ctx, state);
  if (state.paused) {
    ctx.fillStyle = 'rgba(12,20,26,0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    ctx.font = '700 44px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe28a';
    ctx.fillText('Paused — P to roam on', 640, 372);
  }
  input.endFrame();
  if (shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}
frame.last = performance.now();
window.__aurelia = state;
requestAnimationFrame(frame);
