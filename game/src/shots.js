// Deterministic screenshot scenes (?shot=cover|bridge|map|shrine): each one
// stages the real game — same world, same rendering — at a moment that shows
// the map, the character, the route, landmarks and the current task.
export function applyShot(state, name) {
  const p = state.player;
  state.screen = 'play';
  state.showMap = false;
  state.dialogue = null;
  if (name === 'cover') {
    // On the road above Ember Village, cart hitched, windmill ahead.
    p.x = 862; p.y = 1288; p.face = -0.62; p.mounted = false; p.speed = 0;
    state.cart.x = 762; state.cart.y = 1372; state.cart.angle = -0.62;
    state.cam.x = 880; state.cam.y = 1120; state.cam.zoom = 0.72;
    state.questIndex = 0; state.shards = 1; state.shardsNearWindmill = 1; state.questCount = 1;
    state.herbs = 2; state.gold = 35; state.dayT = 0.36;
    state.toast = null;
  } else if (name === 'bridge') {
    // Riding the dawncart across Stonebridge toward the chapel.
    p.mounted = true; p.face = -0.18; p.speed = 320;
    state.cart.x = 1618; state.cart.y = 1268; state.cart.angle = -0.18;
    p.x = state.cart.x; p.y = state.cart.y;
    state.cam.x = 1720; state.cam.y = 1155; state.cam.zoom = 0.95;
    state.questIndex = 1; state.shards = 4; state.shardsNearWindmill = 3;
    state.herbs = 3; state.gold = 80; state.dayT = 0.42;
    state.toast = { text: 'Crossing Stonebridge', t: 3 };
  } else if (name === 'map') {
    p.x = 1680; p.y = 1260; p.face = -0.5; p.mounted = true;
    state.cart.x = 1680; state.cart.y = 1260; state.cart.angle = -0.5;
    state.cam.x = 1680; state.cam.y = 1260; state.cam.zoom = 1;
    state.questIndex = 2; state.shards = 7; state.herbs = 5; state.gold = 140;
    state.world.braziers[0].lit = true; state.questCount = 1;
    state.showMap = true; state.dayT = 0.45;
  } else if (name === 'shrine') {
    // Sunset at the Sky Shrine, bell just rung, beacon quest ahead.
    p.x = 2520; p.y = 505; p.face = -Math.PI / 2; p.mounted = false; p.speed = 0;
    state.cart.x = 2380; state.cart.y = 610; state.cart.angle = -0.9;
    state.cam.x = 2520; state.cam.y = 438; state.cam.zoom = 0.98;
    state.questIndex = 4; state.shards = 13; state.herbs = 8; state.gold = 265;
    state.world.braziers.forEach((b) => { b.lit = true; });
    state.bellRung = true; state.dayT = 0.68;
    state.toast = { text: 'The sky bell rings over the vale', t: 3 };
    for (let i = 0; i < 46; i++) {
      state.particles.push({
        x: 2520 + (Math.sin(i * 37.3) * 150),
        y: 350 + (Math.cos(i * 21.7) * 90),
        vx: Math.sin(i) * 18, vy: -24 - (i % 5) * 8,
        life: 1.6, maxLife: 1.6, size: 3.2,
        color: i % 3 ? '#ffe28a' : '#ffb45e',
      });
    }
  }
  state.prompt = null;
  return name;
}
