// Canvas renderer: volcanic temple arena, two code-drawn fighters, HUD with
// health bars, timer, round pips, meters, and the title / pause / winner
// screens. The playfield is a fixed 1280x720 logical area scaled to fit.

import { FIELD, FIGHTERS, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';

export const BUTTONS = {
  mode2p: { x: 340, y: 520, w: 280, h: 64 },
  modeCpu: { x: 660, y: 520, w: 280, h: 64 },
  rematch: { x: 490, y: 520, w: 300, h: 64 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = PALETTE.barBack;
  rr(ctx, x, y, w, h, 6);
  ctx.fill();
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = color;
  if (fw > 2) {
    rr(ctx, flip ? x + w - fw : x, y + 1, fw, h - 2, 5);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 6);
  ctx.stroke();
}

function hpColor(frac) {
  return frac > 0.5 ? PALETTE.hpHigh : frac > 0.25 ? PALETTE.hpMid : PALETTE.hpLow;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawArena(s, t) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(0.82, PALETTE.skyLow);
    g.addColorStop(1, '#3a1c33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(640, 300, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,209,102,0.25)';
    ctx.beginPath();
    ctx.arc(640, 300, 84, 0, Math.PI * 2);
    ctx.fill();
    // Mountains.
    ctx.fillStyle = PALETTE.mountain;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(180, 380); ctx.lineTo(330, 520);
    ctx.lineTo(520, 400); ctx.lineTo(700, 520);
    ctx.lineTo(900, 390); ctx.lineTo(1080, 520);
    ctx.lineTo(1280, 430); ctx.lineTo(1280, 520);
    ctx.closePath();
    ctx.fill();
    // Temple pillars.
    for (const px of [70, 1150]) {
      ctx.fillStyle = PALETTE.pillarDark;
      ctx.fillRect(px, 180, 60, 440);
      ctx.fillStyle = PALETTE.pillar;
      ctx.fillRect(px + 8, 180, 44, 440);
      ctx.fillStyle = PALETTE.pillarDark;
      ctx.fillRect(px - 8, 168, 76, 22);
      ctx.fillRect(px - 8, 600, 76, 20);
    }
    // Floor.
    ctx.fillStyle = PALETTE.floor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.floorLine;
    for (let x = 0; x < FIELD.width; x += 90) ctx.fillRect(x, FIELD.groundY, 2, FIELD.height - FIELD.groundY);
    // Lava glow strip along the floor front edge.
    const lg = ctx.createLinearGradient(0, FIELD.groundY + 78, 0, FIELD.height);
    lg.addColorStop(0, 'rgba(255,90,31,0)');
    lg.addColorStop(1, 'rgba(255,90,31,0.55)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, FIELD.groundY + 78, FIELD.width, 22);
    ctx.fillStyle = PALETTE.lava;
    ctx.fillRect(0, FIELD.height - 6, FIELD.width, 6);
    // Torches on the pillars.
    for (const px of [100, 1180]) {
      const flick = Math.sin(t * 9 + px) * 3;
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(px - 3, 150, 6, 26);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.ellipse(px, 142 + flick * 0.4, 9, 13 + flick, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5a1f';
      ctx.beginPath();
      ctx.ellipse(px, 146, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Drifting embers.
    for (const e of s.embers) {
      ctx.fillStyle = `rgba(255,${140 + Math.floor(e.s * 20)},60,${0.35 + e.s * 0.15})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawFighter(s, f, cfg) {
    const x = f.x;
    const y = f.y;
    const dir = f.facing;
    const t = f.stateT;
    ctx.save();
    ctx.translate(x, y);
    // Fighters read small at 720p, so draw them 18% larger than the sim body.
    ctx.scale(1.18, 1.18);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 44, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    if (f.state === 'ko') {
      // Lying flat, knocked out.
      ctx.rotate(dir * Math.PI / 2 * 0.94);
      ctx.translate(0, -6);
      drawBody(0, 0, cfg, 'ko', dir, 0);
      ctx.restore();
      return;
    }
    const bob = f.state === 'idle' ? Math.sin(s.time * 3 + f.index * 2) * 2 : 0;
    const jumpLift = f.onGround ? 0 : 0;
    ctx.translate(0, bob + jumpLift);
    const pose = f.state === 'attack' ? f.attack.kind : f.state;
    drawBody(0, 0, cfg, pose, dir, t);
    // Blocking guard shimmer.
    if (f.state === 'block') {
      ctx.strokeStyle = 'rgba(159,216,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dir * 26, -95, 34, -1.2, 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Draws one fighter centred at (0,0) = feet. Height ~150 px.
  function drawBody(x, y, cfg, pose, dir, t) {
    const legSpread = pose === 'walk' ? 14 : 8;
    const lean = pose === 'hit' ? -0.22 * dir : pose === 'attack' ? 0.12 * dir : 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean * 0.4);
    // Back leg.
    ctx.strokeStyle = cfg.dark;
    ctx.lineWidth = 13;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -72);
    ctx.lineTo(-legSpread, 0);
    ctx.stroke();
    // Front leg (extended for a kick).
    if (pose === 'kick') {
      ctx.strokeStyle = cfg.body;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(dir * 62, -58);
      ctx.stroke();
      ctx.fillStyle = cfg.trim;
      ctx.beginPath();
      ctx.arc(dir * 66, -58, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = cfg.body;
      ctx.beginPath();
      ctx.moveTo(0, -72);
      ctx.lineTo(legSpread, 0);
      ctx.stroke();
    }
    // Torso.
    ctx.fillStyle = cfg.body;
    rr(ctx, -24, -138, 48, 70, 10);
    ctx.fill();
    ctx.fillStyle = cfg.trim;
    ctx.fillRect(-24, -78, 48, 8);
    // Belt / sash.
    ctx.fillStyle = cfg.dark;
    ctx.fillRect(-24, -84, 48, 6);
    // Back arm.
    ctx.strokeStyle = cfg.dark;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(-6, -128);
    ctx.lineTo(-dir * 18, -92);
    ctx.stroke();
    // Front arm: jab punches forward, special raises a glowing palm.
    ctx.strokeStyle = cfg.body;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(6, -128);
    if (pose === 'jab') {
      ctx.lineTo(dir * 58, -112);
      ctx.stroke();
      ctx.fillStyle = cfg.glow;
      ctx.beginPath();
      ctx.arc(dir * 62, -112, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'special') {
      ctx.lineTo(dir * 30, -150);
      ctx.stroke();
      ctx.fillStyle = cfg.glow;
      ctx.beginPath();
      ctx.arc(dir * 32, -156, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (pose === 'block') {
      ctx.lineTo(dir * 26, -108);
      ctx.stroke();
    } else {
      ctx.lineTo(dir * 20, -96);
      ctx.stroke();
    }
    // Head.
    ctx.fillStyle = cfg.skin;
    ctx.beginPath();
    ctx.arc(2, -152, 15, 0, Math.PI * 2);
    ctx.fill();
    // Helmet (Kala) / headband (Bayu) — same draw, different trim colour.
    ctx.fillStyle = cfg.trim;
    ctx.beginPath();
    ctx.arc(2, -156, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-13, -160, 30, 6);
    if (t !== undefined && pose === 'jab') {
      // Flame burst on the jab fist.
      ctx.fillStyle = 'rgba(255,180,60,0.8)';
      ctx.beginPath();
      ctx.arc(dir * 62, -112, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHUD(s) {
    const [a, b] = s.fighters;
    ctx.textBaseline = 'alphabetic';
    // Names.
    ctx.font = 'bold 26px ' + FONT;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.fillText('KALA', 42, 34);
    ctx.textAlign = 'right';
    ctx.fillText('BAYU', 1238, 34);
    // Health bars.
    bar(ctx, 42, 44, 500, 26, a.hp / 100, hpColor(a.hp / 100), false);
    bar(ctx, 738, 44, 500, 26, b.hp / 100, hpColor(b.hp / 100), true);
    // Round pips.
    for (let i = 0; i < 2; i += 1) {
      ctx.fillStyle = i < a.wins ? '#f1c40f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(56 + i * 26, 86, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < b.wins ? '#f1c40f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1224 - i * 26, 86, 8, 0, Math.PI * 2); ctx.fill();
    }
    // Timer.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath(); ctx.arc(640, 62, 34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.ceil(s.timer)), 640, 72);
    ctx.font = 'bold 13px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`RONDE ${s.round}`, 640, 116);
    // Meters.
    ctx.font = 'bold 12px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('METER', 42, 112);
    bar(ctx, 42, 118, 220, 10, a.meter / 100, PALETTE.meter, false);
    ctx.textAlign = 'right';
    ctx.fillText('METER', 1238, 112);
    bar(ctx, 1018, 118, 220, 10, b.meter / 100, PALETTE.meter, true);
    // Move legend.
    ctx.font = '13px ' + FONT;
    ctx.fillStyle = 'rgba(245,239,230,0.75)';
    ctx.textAlign = 'left';
    ctx.fillText('P1  A/D gerak · W lompat · S blok · F jab · G tendang · H bola api', 42, 706);
    ctx.textAlign = 'right';
    ctx.fillText('P2  ←/→ gerak · ↑ lompat · ↓ blok · J jab · K tendang · L pisau angin', 1238, 706);
    // Combo labels.
    for (const f of s.fighters) {
      if (f.combo >= 2) {
        ctx.font = 'bold 22px ' + FONT;
        ctx.fillStyle = '#f1c40f';
        ctx.textAlign = f.index === 0 ? 'left' : 'right';
        ctx.fillText(`${f.combo}x KOMBO`, f.index === 0 ? 42 : 1238, 160);
      }
    }
  }

  function drawBanner(s) {
    ctx.fillStyle = 'rgba(10,6,18,0.45)';
    ctx.fillRect(0, 250, FIELD.width, 150);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px ' + FONT;
    ctx.fillText(s.banner, 640, 318);
    if (s.subBanner) {
      ctx.font = '24px ' + FONT;
      ctx.fillStyle = '#ffd166';
      ctx.fillText(s.subBanner, 640, 362);
    }
  }

  function drawTitle(s) {
    ctx.fillStyle = 'rgba(10,6,18,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('DUA PETARUNG · SATU ARENA · SIAPA YANG BERTAHAN?', 640, 92);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 92px ' + FONT;
    ctx.fillText('EMBER CLASH', 640, 182);
    ctx.font = '28px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Dua Petarung Api — pertarungan 2 pemain di kuil vulkanik', 640, 224);
    // Fighter cards.
    for (let i = 0; i < 2; i += 1) {
      const cfg = FIGHTERS[i];
      const x = i === 0 ? 300 : 700;
      ctx.fillStyle = PALETTE.panel;
      rr(ctx, x, 260, 280, 190, 14);
      ctx.fill();
      ctx.strokeStyle = cfg.trim;
      ctx.lineWidth = 2;
      rr(ctx, x, 260, 280, 190, 14);
      ctx.stroke();
      ctx.fillStyle = cfg.body;
      ctx.beginPath(); ctx.arc(x + 140, 330, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px ' + FONT;
      ctx.fillText(cfg.name, x + 140, 396);
      ctx.font = '18px ' + FONT;
      ctx.fillStyle = cfg.trim;
      ctx.fillText(cfg.title, x + 140, 418);
      ctx.fillStyle = '#ffffff';
      ctx.font = '15px ' + FONT;
      ctx.fillText(i === 0 ? 'Jarak dekat + Bola Api' : 'Cepat + Pisau Angin', x + 140, 442);
    }
    // Mode buttons.
    for (const [key, label] of [['mode2p', '[ 1 ]  DUA PEMAIN'], ['modeCpu', '[ 2 ]  LAWAN CPU']]) {
      const r = BUTTONS[key];
      ctx.fillStyle = '#c0392b';
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 22px ' + FONT;
      ctx.fillText(label, r.x + r.w / 2, r.y + 40);
    }
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P1: A/D gerak · W lompat · S blok · F jab · G tendang · H bola api', 640, 620);
    ctx.fillText('P2: panah gerak/lompat/blok · J jab · K tendang · L pisau angin   ·   P jeda · M bisu', 640, 646);
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('ENTER atau KLIK tombol untuk mulai — best of 3, 60 detik per ronde', 640, 678);
  }

  return {
    draw(state, screen) {
      const s = state;
      ctx.save();
      // Fit the 1280x720 field into the canvas.
      const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
      ctx.scale(scale, scale);
      if (s.shake > 0.5) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      }
      drawArena(s, s.time);
      for (const f of s.fighters) drawFighter(s, f, FIGHTERS[f.index]);
      // Projectiles.
      for (const p of s.projectiles) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = 0.5;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(p.x - Math.sign(p.vx) * 44, p.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      // Particles.
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.max);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Damage floats.
      ctx.textAlign = 'center';
      for (const f of s.floats) {
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = 'bold 24px ' + FONT;
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;
      if (screen === SCREEN_TITLE) {
        drawTitle(s);
      } else {
        drawHUD(s);
        if (s.phase === 'intro' || s.phase === 'roundEnd') drawBanner(s);
        if (s.phase === 'matchEnd') {
          drawBanner(s);
          const r = BUTTONS.rematch;
          ctx.fillStyle = '#c0392b';
          rr(ctx, r.x, r.y, r.w, r.h, 10);
          ctx.fill();
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 2;
          rr(ctx, r.x, r.y, r.w, r.h, 10);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 22px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('[ R ]  TANDING ULANG', r.x + r.w / 2, r.y + 40);
        }
        if (screen === SCREEN_PAUSED) {
          ctx.fillStyle = 'rgba(10,6,18,0.6)';
          ctx.fillRect(0, 0, FIELD.width, FIELD.height);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 56px ' + FONT;
          ctx.textAlign = 'center';
          ctx.fillText('JEDA', 640, 350);
          ctx.font = '22px ' + FONT;
          ctx.fillStyle = PALETTE.muted;
          ctx.fillText('Tekan P untuk lanjut', 640, 392);
        }
      }
      ctx.restore();
    },
  };
}
