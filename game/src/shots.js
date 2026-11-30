// Staged scenes for the entry screenshots. Every scene runs the real
// simulation with scripted inputs (never a still image): the same seed
// always stages the same scene.
//
//   start  — title screen, both fighters facing off, full health.
//   play   — mid-fight: P1 mid-kick, both fighters hurt, meters building.
//   clash  — both specials fired at once, projectiles meeting mid-screen.
//   result — match over: BAYU down, KALA wins the match.

import { FIGHTER, STEP } from './config.js';
import { SCREEN_FIGHT, SCREEN_TITLE } from './render.js';

const IDLE = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
const toward = (me, foe) => (foe.x > me.x ? { ...IDLE, right: true } : { ...IDLE, left: true });

function stepN(world, n, fn) {
  for (let i = 0; i < n; i += 1) {
    const [a, b] = world.state.fighters;
    const [ia, ib] = fn(i, a, b);
    world.step(STEP, ia, ib);
  }
}

/** Drive both fighters together, then trade blows for `seconds`. */
function brawl(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  stepN(world, steps, (i, a, b) => {
    const dist = Math.abs(a.x - b.x);
    if (world.state.phase !== 'fight') return [IDLE, IDLE];
    const cycle = Math.floor(i / 30) % 4;
    let ia = IDLE;
    let ib = IDLE;
    if (dist > 130) { ia = toward(a, b); ib = toward(b, a); }
    else if (cycle === 0) { ia = { ...IDLE, jab: i % 30 === 0 }; ib = { ...IDLE, block: true }; }
    else if (cycle === 1) { ib = { ...IDLE, kick: i % 30 === 0 }; ia = { ...IDLE, block: true }; }
    else if (cycle === 2) { ia = { ...IDLE, kick: i % 30 === 0 }; }
    else { ib = { ...IDLE, jab: i % 30 === 0 }; ia = { ...IDLE, jab: i % 30 === 15 }; }
    return [ia, ib];
  });
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    world.toTitle();
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    world.startMatch('2p');
    brawl(world, 5.5);
    // Freeze the moment on a P1 kick: step until P1 is mid-kick, or force one.
    const [a, b] = s.fighters;
    if (a.state !== 'attack') {
      for (let i = 0; i < 90 && a.state !== 'attack'; i += 1) {
        world.step(STEP, { ...IDLE, kick: true }, IDLE);
        if (s.phase !== 'fight') break;
      }
    }
    // Step a few frames into the kick's active window so the leg is out.
    for (let i = 0; i < 9 && a.state === 'attack'; i += 1) world.step(STEP, IDLE, IDLE);
    return { screen: SCREEN_FIGHT, best: 0 };
  }
  if (name === 'clash') {
    world.startMatch('2p');
    brawl(world, 2.5);
    const [a, b] = s.fighters;
    a.hp = 52; b.hp = 47;
    // Space the fighters out so both projectiles are clearly visible
    // mid-screen (at brawl distance they would already be touching).
    a.x = 480; b.x = 800;
    a.facing = 1; b.facing = -1;
    a.meter = 100; b.meter = 100;
    // Both fire their special at the same moment: wait until both are idle
    // on the ground, fire once, then let the projectiles fly ~0.3 s so they
    // are close together mid-screen (they cancel ~0.1 s later).
    for (let i = 0; i < 90 && (a.state !== 'idle' || b.state !== 'idle'); i += 1) {
      world.step(STEP, IDLE, IDLE);
    }
    a.meter = 100; b.meter = 100;
    world.step(STEP, { ...IDLE, special: true }, { ...IDLE, special: true });
    stepN(world, 19, () => [IDLE, IDLE]);
    return { screen: SCREEN_FIGHT, best: 0 };
  }
  // result: KALA takes the match — P1 already won round 1, this KO wins round 2.
  world.startMatch('2p');
  const [a, b] = s.fighters;
  a.wins = 1;
  b.wins = 0;
  s.round = 2;
  s.banner = 'RONDE 2';
  // Step through the intro first (the loop below only runs in 'fight').
  for (let i = 0; i < 80 && s.phase === 'intro'; i += 1) world.step(STEP, IDLE, IDLE);
  // Relentless P1 kicks against a passive P2 until the KO lands.
  let guard = 0;
  while (s.phase === 'fight' && b.hp > 0 && guard < 60 * 40) {
    guard += 1;
    const dist = Math.abs(a.x - b.x);
    let ia = IDLE;
    if (s.phase === 'fight') {
      if (dist > 120) ia = toward(a, b);
      else ia = { ...IDLE, kick: true };
    }
    world.step(STEP, ia, IDLE);
    if (s.phase === 'roundEnd') break;
  }
  // Let the round-end banner settle into the match-end screen.
  for (let i = 0; i < 60 * 3 && s.phase === 'roundEnd'; i += 1) world.step(STEP, IDLE, IDLE);
  return { screen: SCREEN_FIGHT, best: 0 };
}
