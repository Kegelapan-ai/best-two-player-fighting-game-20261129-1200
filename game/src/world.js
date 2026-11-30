// The fight simulation: two fighters, fixed 1/60 s steps, seeded RNG only.
// No Date.now / Math.random in here — the same seed and inputs always give
// the same fight, which is what makes the screenshot scenes repeatable.

import { FIELD, FIGHTER, MOVES, ROUND_TIME } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_SPECIAL = 4;
export const EVENT_KO = 8;
export const EVENT_ROUND = 16;
export const EVENT_JUMP = 32;

const GROUND = FIELD.groundY;
const MIN_X = 56;
const MAX_X = FIELD.width - 56;

function makeFighter(index, x, facing) {
  return {
    index, x, y: GROUND, vx: 0, vy: 0, facing,
    hp: FIGHTER.maxHp, meter: 0, wins: 0,
    state: 'idle', stateT: 0, attack: null, blocking: false,
    onGround: true, hitstun: 0, combo: 0, comboT: 0,
    aiT: 0, aiPlan: 'approach', aiDir: 0,
  };
}

export function createWorld(random) {
  const state = {
    fighters: [makeFighter(0, 430, 1), makeFighter(1, 850, -1)],
    projectiles: [],
    particles: [],
    floats: [],
    embers: [],
    timer: ROUND_TIME,
    round: 1,
    phase: 'intro', // intro | fight | roundEnd | matchEnd
    phaseT: 0,
    winner: -1,
    roundWinner: -1,
    banner: 'RONDE 1',
    subBanner: 'Siap... BERTARUNG!',
    shake: 0,
    time: 0,
    mode: '2p', // '2p' | 'cpu'
    rng: random,
  };
  for (let i = 0; i < 26; i += 1) {
    state.embers.push({
      x: random() * FIELD.width, y: random() * FIELD.height,
      s: 1 + random() * 2.5, v: 12 + random() * 26, drift: (random() - 0.5) * 14,
    });
  }

  function spark(x, y, color, n, speed) {
    for (let i = 0; i < n; i += 1) {
      const a = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.35 + random() * 0.25, max: 0.6, color, size: 2 + random() * 3 });
    }
  }

  function floatText(x, y, text, color) {
    state.floats.push({ x, y, text, color, life: 0.9 });
  }

  function resetPositions() {
    const [a, b] = state.fighters;
    a.x = 430; a.y = GROUND; a.vx = 0; a.vy = 0; a.facing = 1;
    b.x = 850; b.y = GROUND; b.vx = 0; b.vy = 0; b.facing = -1;
    for (const f of state.fighters) {
      f.hp = FIGHTER.maxHp; f.meter = Math.min(f.meter, FIGHTER.maxMeter);
      f.state = 'idle'; f.stateT = 0; f.attack = null; f.hitstun = 0; f.blocking = false; f.onGround = true;
    }
    state.projectiles.length = 0;
    state.particles.length = 0;
    state.floats.length = 0;
    state.timer = ROUND_TIME;
  }

  function startRound() {
    resetPositions();
    state.phase = 'intro';
    state.phaseT = 1.1;
    state.banner = `RONDE ${state.round}`;
    state.subBanner = 'Siap... BERTARUNG!';
  }

  function endRound(winnerIdx, reason) {
    const loser = state.fighters[1 - winnerIdx];
    loser.state = 'ko';
    loser.hp = Math.max(0, loser.hp);
    state.fighters[winnerIdx].wins += 1;
    state.roundWinner = winnerIdx;
    state.winner = winnerIdx;
    state.phase = 'roundEnd';
    state.phaseT = 2.4;
    state.shake = 10;
    spark(loser.x, loser.y - 90, '#ffd166', 26, 320);
    if (state.fighters[winnerIdx].wins >= FIGHTER.winsNeeded) {
      state.banner = `${winnerIdx === 0 ? 'KALA' : 'BAYU'} MENANG!`;
      state.subBanner = reason === 'timeout' ? 'Waktu habis — pemenang ronde terakhir' : 'K.O.! Pertandingan selesai';
    } else {
      state.banner = `${winnerIdx === 0 ? 'KALA' : 'BAYU'} MENANG RONDE ${state.round}`;
      state.subBanner = reason === 'timeout' ? 'Waktu habis' : 'K.O.!';
    }
  }

  function applyHit(att, def, move, isProjectile) {
    const defFacingAttacker = (def.x - att.x) * def.facing < 0 || def.x === att.x;
    const blocked = def.blocking && def.onGround && def.state !== 'hit' && defFacingAttacker;
    const hx = def.x - def.facing * 10;
    const hy = def.y - 100;
    if (blocked) {
      def.hp = Math.max(0, def.hp - 1);
      def.vx = att.facing * 90;
      def.meter = Math.min(FIGHTER.maxMeter, def.meter + 5);
      spark(hx, hy, '#9fd8ff', 8, 180);
      floatText(def.x, def.y - 165, 'BLOK', '#9fd8ff');
      return EVENT_BLOCK;
    }
    def.hp = Math.max(0, def.hp - move.dmg);
    def.hitstun = move.hitstun;
    def.state = 'hit';
    def.stateT = 0;
    def.vx = att.facing * move.knock;
    def.attack = null;
    att.meter = Math.min(FIGHTER.maxMeter, att.meter + move.meter + 6);
    att.combo += 1;
    att.comboT = 1.2;
    state.shake = Math.max(state.shake, move.dmg >= 14 ? 9 : 5);
    spark(hx, hy, move.dmg >= 14 ? '#ff7b24' : '#ffd166', move.dmg >= 14 ? 20 : 12, 300);
    floatText(def.x, def.y - 165, `-${move.dmg}`, '#ffffff');
    if (att.combo >= 2) floatText(att.x, att.y - 190, `${att.combo}x KOMBO!`, '#f1c40f');
    if (def.hp <= 0) {
      endRound(att.index, isProjectile ? 'projectile' : 'hit');
      return EVENT_HIT | EVENT_KO;
    }
    return EVENT_HIT;
  }

  function tryAttack(f, kind) {
    const move = MOVES[kind];
    if (kind === 'special') {
      if (f.meter < FIGHTER.specialCost) return false;
      f.meter -= FIGHTER.specialCost;
    }
    f.state = 'attack';
    f.stateT = 0;
    f.attack = { kind, hasHit: false };
    f.vx = 0;
    return true;
  }

  function updateFighter(f, foe, input, dt) {
    const move = f.attack ? MOVES[f.attack.kind] : null;
    if (f.state === 'ko') {
      f.vx *= 0.9;
      f.x += f.vx * dt;
      return;
    }
    if (f.hitstun > 0) {
      f.hitstun -= dt;
      if (f.hitstun <= 0) { f.state = 'idle'; f.stateT = 0; }
    } else if (f.state === 'attack' && move) {
      f.stateT += dt;
      const t = f.stateT;
      if (f.attack.kind === 'special') {
        if (t >= move.startup && !f.attack.hasHit) {
          f.attack.hasHit = true;
          state.projectiles.push({
            x: f.x + f.facing * 52, y: f.y - 105, vx: f.facing * move.speed,
            owner: f.index, dmg: move.dmg, color: f.index === 0 ? '#ff7b24' : '#5dade2', life: 1.6,
          });
          spark(f.x + f.facing * 60, f.y - 105, f.index === 0 ? '#ff7b24' : '#5dade2', 10, 200);
        }
      } else if (t >= move.startup && t <= move.startup + move.active && !f.attack.hasHit) {
        const hx0 = f.facing > 0 ? f.x : f.x - move.range;
        const hx1 = f.facing > 0 ? f.x + move.range : f.x;
        const inX = foe.x + 26 > hx0 && foe.x - 26 < hx1;
        const inY = foe.y > f.y - 170 && foe.y - 150 < f.y;
        if (inX && inY && foe.state !== 'ko') {
          f.attack.hasHit = true;
          f._lastEvent = applyHit(f, foe, move, false);
        }
      }
      if (t >= move.startup + move.active + move.recover) {
        f.state = 'idle'; f.stateT = 0; f.attack = null;
      }
      f.vx = 0;
    } else {
      // Control.
      const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      f.blocking = !!input.block && f.onGround;
      f.state = f.blocking ? 'block' : (dir !== 0 ? 'walk' : 'idle');
      f.stateT += dt;
      f.vx = f.blocking ? 0 : dir * FIGHTER.speed;
      if (input.jump && f.onGround) {
        f.vy = FIGHTER.jumpVel;
        f.onGround = false;
        f.state = 'jump';
        f._lastEvent = EVENT_JUMP;
      }
      if (f.onGround) {
        if (input.jab) tryAttack(f, 'jab');
        else if (input.kick) tryAttack(f, 'kick');
        else if (input.special) {
          if (f.meter >= FIGHTER.specialCost && tryAttack(f, 'special')) f._lastEvent = EVENT_SPECIAL;
        }
      }
      if (dir !== 0 && f.onGround) f.facing = foe.x > f.x ? 1 : -1;
      else if (f.onGround && f.state !== 'attack') f.facing = foe.x > f.x ? 1 : -1;
    }
    // Vertical motion.
    if (!f.onGround || f.vy !== 0) {
      f.vy += FIGHTER.gravity * dt;
      f.y += f.vy * dt;
      if (f.y >= GROUND) { f.y = GROUND; f.vy = 0; f.onGround = true; if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; } }
    }
    f.x += f.vx * dt;
    f.x = Math.max(MIN_X, Math.min(MAX_X, f.x));
    if (f.comboT > 0) {
      f.comboT -= dt;
      if (f.comboT <= 0) f.combo = 0;
    }
  }

  function cpuInput(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    me.aiT -= 1 / 60;
    if (me.aiT <= 0) {
      me.aiT = 0.22 + random() * 0.25;
      const r = random();
      if (dist > 340 && me.meter >= FIGHTER.specialCost && r < 0.45) me.aiPlan = 'special';
      else if (dist > 130) me.aiPlan = 'approach';
      else if (r < 0.16) me.aiPlan = 'block';
      else if (r < 0.55) me.aiPlan = 'kick';
      else me.aiPlan = 'jab';
      if (random() < 0.08) me.aiPlan = 'jump';
    }
    const towardRight = foe.x > me.x;
    if (me.aiPlan === 'approach') { if (towardRight) input.right = true; else input.left = true; }
    else if (me.aiPlan === 'block') input.block = true;
    else if (me.aiPlan === 'jab') { input.jab = me.aiT > 0.35; if (towardRight) input.right = true; else input.left = true; }
    else if (me.aiPlan === 'kick') { input.kick = me.aiT > 0.35; if (towardRight) input.right = true; else input.left = true; }
    else if (me.aiPlan === 'special') { input.special = me.aiT > 0.35; }
    else if (me.aiPlan === 'jump') { input.jump = me.aiT > 0.4; if (towardRight) input.right = true; else input.left = true; }
    return input;
  }

  function step(dt, in1, in2) {
    let events = 0;
    state.time += dt;
    state.shake = Math.max(0, state.shake - dt * 26);
    // Ambient embers drift up, always (seeded).
    for (const e of state.embers) {
      e.y -= e.v * dt;
      e.x += e.drift * dt;
      if (e.y < -4) { e.y = FIELD.height + 4; e.x = random() * FIELD.width; }
    }
    for (const p of state.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floats) { f.life -= dt; f.y -= 42 * dt; }
    state.floats = state.floats.filter((f) => f.life > 0);

    if (state.phase === 'intro') {
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        state.phase = 'fight';
        state.banner = 'BERTARUNG!';
        events |= EVENT_ROUND;
      }
      return events;
    }
    if (state.phase === 'roundEnd') {
      state.phaseT -= dt;
      if (state.phaseT <= 0) {
        if (state.fighters[state.roundWinner].wins >= FIGHTER.winsNeeded) {
          state.phase = 'matchEnd';
          state.banner = `${state.roundWinner === 0 ? 'KALA' : 'BAYU'} MENANG!`;
          state.subBanner = 'Tekan R atau klik untuk tanding ulang';
          events |= EVENT_KO;
        } else {
          state.round += 1;
          startRound();
        }
      }
      return events;
    }
    if (state.phase === 'matchEnd') return events;

    // Fight.
    state.timer -= dt;
    const [a, b] = state.fighters;
    const input1 = in1;
    const input2 = state.mode === 'cpu' ? cpuInput(b, a) : in2;
    a._lastEvent = 0;
    b._lastEvent = 0;
    updateFighter(a, b, input1, dt);
    updateFighter(b, a, input2, dt);
    // Keep fighters from overlapping: push apart.
    const overlap = (FIGHTER.width - 6) - Math.abs(a.x - b.x);
    if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
      const push = overlap / 2;
      if (a.x < b.x) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
      a.x = Math.max(MIN_X, Math.min(MAX_X, a.x));
      b.x = Math.max(MIN_X, Math.min(MAX_X, b.x));
    }
    events |= a._lastEvent || 0;
    events |= b._lastEvent || 0;

    // Projectiles.
    for (const p of state.projectiles) {
      p.x += p.vx * dt;
      p.life -= dt;
      const foe = state.fighters[1 - p.owner];
      const att = state.fighters[p.owner];
      if (foe.state !== 'ko' && Math.abs(p.x - foe.x) < 34 && p.y > foe.y - 155 && p.y < foe.y + 4) {
        p.life = 0;
        events |= applyHit(att, foe, MOVES.special, true);
      }
    }
    // Projectile vs projectile: cancel each other with a burst.
    for (let i = 0; i < state.projectiles.length; i += 1) {
      for (let j = i + 1; j < state.projectiles.length; j += 1) {
        const p = state.projectiles[i];
        const q = state.projectiles[j];
        if (p.owner !== q.owner && Math.abs(p.x - q.x) < 30 && Math.abs(p.y - q.y) < 40) {
          p.life = 0; q.life = 0;
          spark((p.x + q.x) / 2, (p.y + q.y) / 2, '#ffffff', 22, 320);
          state.shake = Math.max(state.shake, 6);
          events |= EVENT_BLOCK;
        }
      }
    }
    state.projectiles = state.projectiles.filter((p) => p.life > 0 && p.x > -40 && p.x < FIELD.width + 40);

    if (state.phase !== 'fight') return events; // a KO may have ended the round
    if (state.timer <= 0) {
      state.timer = 0;
      const w = a.hp === b.hp ? (a.x < b.x ? 0 : 1) : (a.hp > b.hp ? 0 : 1);
      endRound(w, 'timeout');
      events |= EVENT_KO;
    }
    return events;
  }

  function reset() {
    state.fighters[0].wins = 0;
    state.fighters[1].wins = 0;
    state.round = 1;
    state.winner = -1;
    state.roundWinner = -1;
    startRound();
  }

  return {
    state,
    step,
    reset,
    startRound,
    cpuInput,
    /** Begin a fresh match in the given mode. */
    startMatch(mode) {
      state.mode = mode;
      reset();
    },
    /** Back to the title screen state (fighters idle, full health). */
    toTitle() {
      state.fighters[0].wins = 0;
      state.fighters[1].wins = 0;
      state.round = 1;
      state.phase = 'intro';
      state.phaseT = 999;
      resetPositions();
      state.banner = 'EMBER CLASH';
      state.subBanner = '';
    },
  };
}
