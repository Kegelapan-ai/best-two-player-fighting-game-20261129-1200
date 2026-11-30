// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, fight and paused screens; inside a fight the world runs
// intro -> fight -> roundEnd -> matchEnd.
//
// ?seed=N fixes the random pattern. ?shot=start|play|clash|result (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_JUMP, EVENT_KO, EVENT_ROUND, EVENT_SPECIAL } from './world.js';
import { ACTION_CONFIRM, ACTION_MODE_2P, ACTION_MODE_CPU, ACTION_MUTE, ACTION_PAUSE, ACTION_REMATCH, createInput } from './input.js';
import { createRenderer, BUTTONS, SCREEN_FIGHT, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function inRect(p, r) {
  return p && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function gameState(screen) {
  const s = world.state;
  return {
    screen, phase: s.phase, mode: s.mode,
    p1hp: Math.round(s.fighters[0].hp), p2hp: Math.round(s.fighters[1].hp),
    p1meter: Math.round(s.fighters[0].meter), p2meter: Math.round(s.fighters[1].meter),
    round: s.round, wins: [s.fighters[0].wins, s.fighters[1].wins],
    timer: Math.round(s.timer), winner: s.winner,
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen);
    window.__game = gameState(scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let best = 0;
  try { best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { best = 0; }

  function announce(message) {
    status.textContent = message;
  }

  function startMatch(mode) {
    audio.unlock();
    audio.play('select');
    world.startMatch(mode);
    screen = SCREEN_FIGHT;
    announce(mode === 'cpu' ? 'Melawan CPU. KALA lawan BAYU.' : 'Dua pemain. KALA lawan BAYU.');
  }

  function rematch() {
    audio.unlock();
    world.startMatch(world.state.mode);
    screen = SCREEN_FIGHT;
    announce('Tanding ulang.');
  }

  function playEvents(events) {
    if (events & EVENT_KO) audio.play('ko');
    else if (events & EVENT_HIT) audio.play('hit');
    if (events & EVENT_BLOCK) audio.play('block');
    if (events & EVENT_SPECIAL) audio.play('special');
    if (events & EVENT_JUMP) audio.play('jump');
    if (events & EVENT_ROUND) audio.play('round');
  }

  function handleFrame(frame) {
    if (frame.actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
    if (screen === SCREEN_TITLE) {
      if (frame.actions & ACTION_MODE_2P) startMatch('2p');
      else if (frame.actions & ACTION_MODE_CPU) startMatch('cpu');
      else if (frame.actions & ACTION_CONFIRM) {
        const click = frame.clicks[0];
        if (click && inRect(click, BUTTONS.modeCpu)) startMatch('cpu');
        else startMatch('2p');
      }
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (frame.actions & ACTION_PAUSE || frame.actions & ACTION_CONFIRM) {
        screen = SCREEN_FIGHT;
        announce('Lanjut.');
      }
      return;
    }
    // Fight screen.
    if (frame.actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
      return;
    }
    if (world.state.phase === 'matchEnd') {
      if (frame.actions & ACTION_REMATCH) { rematch(); return; }
      const click = frame.clicks[0];
      if (click && inRect(click, BUTTONS.rematch)) { rematch(); return; }
    }
    const events = world.step(STEP, frame.p1, frame.p2);
    playEvents(events);
    if (world.state.phase === 'matchEnd') {
      const w = world.state.winner === 0 ? 'KALA' : 'BAYU';
      announce(`${w} menang! Tekan R untuk tanding ulang.`);
    }
    window.__game = gameState(screen);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const frameInput = input.frame();
    // Title screen: keep embers drifting behind the title.
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false }, { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false });
    }
    handleFrame(frameInput);
    if (screen === SCREEN_FIGHT && world.state.phase === 'fight') {
      // Fixed-step catch-up already handled by the single step in handleFrame;
      // extra accumulated time is dropped to keep input edges frame-exact.
      accumulator = 0;
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen);
    window.__game = gameState(screen);
  }

  world.toTitle();
  announce('Ember Clash. Tekan Enter atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
