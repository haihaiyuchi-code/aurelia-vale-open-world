// Quest progression for Aurelia Vale: each stage checks one clear deed —
// shards gathered, a bridge crossed, braziers lit, a bell, a beacon.
import { QUESTS, LANDMARKS } from './config.js';

export function landmark(id) { return LANDMARKS.find((l) => l.id === id); }

export function distanceTo(state, point) {
  return Math.hypot(state.player.x - point.x, state.player.y - point.y);
}

// Returns true when the current stage just completed.
export function checkQuest(state, fx) {
  const quest = QUESTS[state.questIndex];
  if (!quest || quest.need === 0) return false;
  let done = false;
  if (state.questIndex === 0) {
    state.questCount = Math.min(quest.need, state.shardsNearWindmill);
    done = state.shardsNearWindmill >= quest.need;
  } else if (state.questIndex === 1) {
    const bridge = landmark('bridge');
    state.questCount = distanceTo(state, bridge) < 150 ? 1 : 0;
    done = state.questCount >= 1 && state.player.x > bridge.x + 130;
  } else if (state.questIndex === 2) {
    state.questCount = state.world.braziers.filter((b) => b.lit).length;
    done = state.questCount >= quest.need;
  } else if (state.questIndex === 3) {
    state.questCount = state.bellRung ? 1 : 0;
    done = state.bellRung;
  } else if (state.questIndex === 4) {
    state.questCount = state.beaconLit ? 1 : 0;
    done = state.beaconLit;
  }
  if (!done) return false;
  state.questIndex += 1;
  state.questCount = 0;
  fx.questDone(QUESTS[state.questIndex]);
  if (state.questIndex >= QUESTS.length - 1 && state.beaconLit) {
    state.screen = 'win';
  }
  return true;
}

export function interactionFor(state) {
  const p = state.player;
  // Quest deeds outrank conversation, so a wandering villager beside a
  // brazier never steals the E press meant for the flame.
  for (const b of state.world.braziers) {
    if (!b.lit && Math.hypot(p.x - b.x, p.y - b.y) < 86) {
      return { kind: 'brazier', label: 'E — light the brazier', brazier: b };
    }
  }
  const shrine = landmark('shrine');
  if (!state.bellRung && distanceTo(state, shrine) < 130) {
    return { kind: 'bell', label: 'E — ring the sky bell' };
  }
  const lighthouse = landmark('lighthouse');
  if (!state.beaconLit && distanceTo(state, lighthouse) < 140) {
    return { kind: 'beacon', label: 'E — light the dawn beacon' };
  }
  for (const chest of state.world.chests) {
    if (!chest.opened && Math.hypot(p.x - chest.x, p.y - chest.y) < 80) {
      return { kind: 'chest', label: 'E — open the chest', chest };
    }
  }
  for (const npc of state.npcs) {
    if (Math.hypot(p.x - npc.x, p.y - npc.y) < 84) {
      return { kind: 'talk', label: `E — talk to ${npc.name}`, npc };
    }
  }
  if (!p.mounted && Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 120) {
    return { kind: 'cart', label: 'F — hitch up the dawncart' };
  }
  return null;
}

export function performInteraction(state, action, fx) {
  if (!action) return;
  if (action.kind === 'talk') {
    state.dialogue = { name: action.npc.name, line: action.npc.line, t: 5 };
    fx.sound('talk');
  } else if (action.kind === 'brazier') {
    action.brazier.lit = true;
    fx.burst(action.brazier.x, action.brazier.y - 20, '#ffb45e', 26);
    fx.floater(action.brazier.x, action.brazier.y - 70, 'Brazier lit!', '#ffd166');
    fx.sound('fire');
  } else if (action.kind === 'bell') {
    state.bellRung = true;
    fx.burst(2520, 340, '#ffe28a', 60);
    fx.floater(2520, 300, 'The sky bell rings!', '#ffe28a');
    fx.sound('bell');
  } else if (action.kind === 'beacon') {
    state.beaconLit = true;
    fx.burst(3260, 930, '#ffe98a', 80);
    fx.floater(3260, 880, 'The beacon burns!', '#ffe98a');
    fx.sound('quest');
  } else if (action.kind === 'chest') {
    action.chest.opened = true;
    const gold = 40 + action.chest.id * 25;
    state.gold += gold;
    if (state.player.hp < state.player.maxHp) state.player.hp += 1;
    fx.burst(action.chest.x, action.chest.y - 16, '#ffd166', 34);
    fx.floater(action.chest.x, action.chest.y - 60, `+${gold} gold`, '#ffd166');
    fx.sound('chest');
  }
}
