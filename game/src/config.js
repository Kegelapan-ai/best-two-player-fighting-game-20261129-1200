// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const FIGHTER = {
  width: 56,
  height: 150,
  speed: 340,
  jumpVel: -820,
  gravity: 2300,
  maxHp: 100,
  maxMeter: 100,
  specialCost: 50,
  winsNeeded: 2,
};

export const ROUND_TIME = 60;

/** Moves: range is the reach in front of the fighter, in pixels. */
export const MOVES = {
  jab: { range: 82, dmg: 6, startup: 0.07, active: 0.08, recover: 0.12, meter: 8, knock: 130, hitstun: 0.22, label: 'JAB' },
  kick: { range: 122, dmg: 10, startup: 0.13, active: 0.09, recover: 0.18, meter: 12, knock: 280, hitstun: 0.3, label: 'TENDANG' },
  special: { range: 0, dmg: 14, startup: 0.18, active: 0.05, recover: 0.25, meter: 0, knock: 320, hitstun: 0.34, label: 'BOLA API', speed: 560 },
};

export const FIGHTERS = [
  {
    name: 'KALA',
    title: 'Ksatria Bara',
    body: '#c0392b',
    dark: '#7b241c',
    trim: '#f39c12',
    glow: '#ff6b35',
    skin: '#f0c8a0',
    special: 'Bola Api',
    specialColor: '#ff7b24',
  },
  {
    name: 'BAYU',
    title: 'Pendekar Angin',
    body: '#148f77',
    dark: '#0b5345',
    trim: '#5dade2',
    glow: '#48c9b0',
    skin: '#e8b88a',
    special: 'Pisau Angin',
    specialColor: '#5dade2',
  },
];

export const PALETTE = {
  skyTop: '#2c1a4d',
  skyMid: '#7d2a4d',
  skyLow: '#e2703a',
  sun: '#ffd166',
  mountain: '#3a2350',
  pillar: '#4a3a5e',
  pillarDark: '#332741',
  floor: '#241a2e',
  floorLine: '#3d2c4d',
  lava: '#ff5a1f',
  lavaGlow: '#ffb347',
  panel: 'rgba(20, 12, 32, 0.82)',
  text: '#f5efe6',
  muted: '#c9b8d6',
  hpHigh: '#58d68d',
  hpMid: '#f4d03f',
  hpLow: '#e74c3c',
  meter: '#f1c40f',
  barBack: '#1a1226',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'ember-clash.best';
