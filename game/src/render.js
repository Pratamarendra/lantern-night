// Paints the rainy garden: day sky, night sky, rain, firelight, the wolves,
// Mira with her lantern, and the survival HUD. Screens: title, play,
// paused, game over, win.
import { DAY_LENGTH, DAYS_TO_WIN, FIRE_RADIUS, NIGHT_START, PLAYER, VIEW } from './config.js';
import { KIND_BUSH, KIND_FIRE, KIND_ROCK, KIND_TREE, KIND_WOLF } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#222';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const rain = Array.from({ length: 90 }, (_, i) => ({
    x: (i * 137) % VIEW.width,
    y: (i * 89) % VIEW.height,
    speed: 520 + (i % 5) * 60,
  }));

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawWorld(state, night, time) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    // Sky and garden ground.
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    if (night) { sky.addColorStop(0, '#0b1026'); sky.addColorStop(1, '#1a2340'); }
    else { sky.addColorStop(0, '#f7c9a0'); sky.addColorStop(0.55, '#e8a06a'); sky.addColorStop(1, '#7d5a3c'); }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Distant Seoul rooftops.
    ctx.fillStyle = night ? '#141b33' : '#8a5f45';
    for (let i = 0; i < 9; i += 1) {
      const x = i * 150 + 20;
      ctx.fillRect(x, 96, 110, 44);
      ctx.beginPath();
      ctx.moveTo(x - 6, 98); ctx.lineTo(x + 55, 66); ctx.lineTo(x + 116, 98);
      ctx.closePath(); ctx.fill();
      if (night) {
        ctx.fillStyle = '#ffd27d';
        ctx.fillRect(x + 18, 110, 10, 12);
        ctx.fillRect(x + 70, 110, 10, 12);
        ctx.fillStyle = '#141b33';
      }
    }
    // Ground: wet garden path and grass.
    ctx.fillStyle = night ? '#1d3320' : '#4a7a3a';
    ctx.fillRect(0, 140, VIEW.width, VIEW.height - 140);
    ctx.fillStyle = night ? '#2c4630' : '#5d8f47';
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 173) % VIEW.width;
      const gy = 170 + ((i * 97) % 520);
      ctx.beginPath(); ctx.ellipse(gx, gy, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = night ? '#3a3f4d' : '#8a7a66';
    ctx.fillRect(0, 360, VIEW.width, 46);
    // Nodes: trees, berry bushes, stones.
    for (const n of state.nodes) {
      if (!n.active) continue;
      if (n.kind === KIND_TREE) {
        ctx.fillStyle = '#5a3a22';
        ctx.fillRect(n.x - 5, n.y - 6, 10, 34);
        ctx.fillStyle = night ? '#1e4d2a' : '#2f7a35';
        ctx.beginPath(); ctx.arc(n.x, n.y - 22, 30, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(n.x - 18, n.y - 8, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(n.x + 18, n.y - 8, 18, 0, Math.PI * 2); ctx.fill();
      } else if (n.kind === KIND_BUSH) {
        ctx.fillStyle = night ? '#274d2e' : '#3d8a44';
        ctx.beginPath(); ctx.arc(n.x, n.y, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff5a7a';
        for (let b = 0; b < Math.min(3, n.amount); b += 1) {
          ctx.beginPath(); ctx.arc(n.x - 10 + b * 10, n.y - 6 + (b % 2) * 10, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (n.kind === KIND_ROCK) {
        ctx.fillStyle = night ? '#4a4f5c' : '#8d8d94';
        ctx.beginPath(); ctx.ellipse(n.x, n.y, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = night ? '#5c6270' : '#a9a9b0';
        ctx.beginPath(); ctx.ellipse(n.x - 6, n.y - 4, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Campfires with light.
    for (const f of state.fires) {
      const glow = ctx.createRadialGradient(f.x, f.y, 6, f.x, f.y, FIRE_RADIUS);
      glow.addColorStop(0, 'rgba(255,180,60,0.5)');
      glow.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(f.x, f.y, FIRE_RADIUS, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6b4a2a';
      ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 26, 10, 0, 0, Math.PI * 2); ctx.fill();
      const flick = 8 + Math.sin(time * 9 + f.x) * 3;
      ctx.fillStyle = '#ff8c1a';
      ctx.beginPath(); ctx.moveTo(f.x - 10, f.y + 6); ctx.quadraticCurveTo(f.x - 12, f.y - flick - 8, f.x, f.y - flick - 16); ctx.quadraticCurveTo(f.x + 12, f.y - flick - 8, f.x + 10, f.y + 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffe27d';
      ctx.beginPath(); ctx.arc(f.x, f.y - 4, 5, 0, Math.PI * 2); ctx.fill();
    }
    // Wolves: grey, low, red eyes at night.
    for (const w of state.wolves) {
      ctx.fillStyle = '#6d7278';
      ctx.beginPath(); ctx.ellipse(w.x, w.y, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(w.x + 22, w.y - 8, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w.x + 16, w.y - 16); ctx.lineTo(w.x + 20, w.y - 26); ctx.lineTo(w.x + 24, w.y - 16); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w.x - 22, w.y - 4); ctx.lineTo(w.x - 36, w.y - 12); ctx.lineTo(w.x - 34, w.y + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = night ? '#ff4040' : '#222';
      ctx.beginPath(); ctx.arc(w.x + 25, w.y - 9, 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // Mira: a girl with a glowing paper lantern.
    const p = state.player;
    const bob = Math.sin(p.walk) * 2;
    const lanternGlow = ctx.createRadialGradient(p.x + 22 * p.facing, p.y - 6, 4, p.x + 22 * p.facing, p.y - 6, 60);
    lanternGlow.addColorStop(0, 'rgba(255,200,90,0.55)');
    lanternGlow.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = lanternGlow;
    ctx.beginPath(); ctx.arc(p.x + 22 * p.facing, p.y - 6, 60, 0, Math.PI * 2); ctx.fill();
    if (p.hurt > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#c94f6d';
    ctx.beginPath(); ctx.moveTo(p.x - 12, p.y + 16); ctx.lineTo(p.x, p.y - 14 + bob); ctx.lineTo(p.x + 12, p.y + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(p.x, p.y - 20 + bob, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2a1a12';
    ctx.beginPath(); ctx.arc(p.x, p.y - 24 + bob, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(p.x - 10, p.y - 22 + bob, 4, 16);
    ctx.fillRect(p.x + 6, p.y - 22 + bob, 4, 16);
    // Lantern in her hand.
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath(); ctx.ellipse(p.x + 22 * p.facing, p.y - 4, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd27d';
    ctx.beginPath(); ctx.ellipse(p.x + 22 * p.facing, p.y - 4, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // Rain.
    if (state.raining) {
      ctx.strokeStyle = 'rgba(180,200,255,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const r of rain) {
        const y = (r.y + time * r.speed) % VIEW.height;
        ctx.moveTo(r.x, y);
        ctx.lineTo(r.x - 6, y + 16);
      }
      ctx.stroke();
    }
    // Night darkens everything except the lantern light.
    if (night) {
      ctx.fillStyle = 'rgba(6,10,30,0.35)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  function drawHud(state, night) {
    const inv = state.inventory;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, VIEW.width, 64);
    bar(ctx, 20, 14, 220, 18, state.health / PLAYER.maxHealth, '#e5484d', `HEALTH ${Math.ceil(state.health)}`);
    bar(ctx, 20, 38, 220, 18, state.hunger / PLAYER.maxHunger, '#f5a623', `HUNGER ${Math.ceil(state.hunger)}`);
    // Day / night dial.
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    const clock = night ? 'NIGHT' : 'DAY';
    ctx.fillText(`${clock}  •  DAY ${Math.min(state.day, DAYS_TO_WIN)} / ${DAYS_TO_WIN}`, VIEW.width / 2, 24);
    const dayFrac = Math.min(1, state.time / DAY_LENGTH);
    ctx.fillStyle = '#333';
    ctx.fillRect(VIEW.width / 2 - 130, 38, 260, 8);
    ctx.fillStyle = night ? '#7d8cff' : '#ffd27d';
    ctx.fillRect(VIEW.width / 2 - 130, 38, 260 * dayFrac, 8);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${state.score}`, VIEW.width - 20, 24);
    ctx.font = '14px sans-serif';
    ctx.fillText(state.raining ? 'RAIN — find fire!' : 'Survive until dawn of Day 4', VIEW.width - 20, 46);
    // Inventory bar (bottom left).
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(20, VIEW.height - 58, 560, 44);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`Wood ${inv.wood}    Berries ${inv.berries}    Stone ${inv.stone}    Meals ${inv.meals}`, 34, VIEW.height - 32);
    ctx.font = '13px sans-serif';
    ctx.fillStyle = '#ffd27d';
    ctx.fillText('E gather  •  B build fire (3 wood + 2 stone)  •  C cook (2 berries)  •  1 eat berry  •  2 eat meal', 620, VIEW.height - 32);
    if (state.messageTimer > 0) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, VIEW.height - 80);
    }
    if (state.wolves.length > 0) {
      ctx.fillStyle = '#ff6b6b';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`! ${state.wolves.length} WOLF${state.wolves.length > 1 ? 'VES' : ''} — stay by the fire!`, VIEW.width / 2, 92);
    }
  }

  function panel(title, lines, hint) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    const ox = (canvas.width - VIEW.width * scale) / 2;
    const oy = (canvas.height - VIEW.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
    ctx.fillStyle = 'rgba(5,8,20,0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, VIEW.width / 2, 240);
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 300 + i * 32));
    ctx.fillStyle = '#ffd27d';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(hint, VIEW.width / 2, 300 + lines.length * 32 + 30);
  }

  return {
    draw(state, screen, best) {
      const night = state.time >= NIGHT_START;
      const time = state.elapsed;
      drawWorld(state, night, time);
      if (screen === SCREEN_TITLE) {
        drawHud(state, night);
        panel('LANTERN NIGHT', [
          'Mira is lost in a rainy Seoul garden. Survive 3 days until dawn.',
          'Gather wood, berries and stone. Build a campfire — wolves fear its light.',
          'Eat to keep hunger up. Rain and wolves drain your health.',
          'Move: WASD / arrows / click. E gather, B build fire, C cook, 1 / 2 eat.',
        ], 'Press SPACE or click to start');
      } else if (screen === SCREEN_PAUSED) {
        drawHud(state, night);
        panel('PAUSED', [`Day ${state.day} — score ${state.score}`], 'Press P or SPACE to keep surviving');
      } else if (screen === SCREEN_OVER) {
        drawHud(state, night);
        panel('YOU DID NOT SURVIVE', [state.deathReason, `You reached Day ${state.day} with score ${state.score}.`, `Best score: ${best}`], 'Press SPACE to try again');
      } else if (screen === SCREEN_WIN) {
        drawHud(state, false);
        panel('DAWN — YOU SURVIVED!', [`Three nights in the rain, and Mira walks home at sunrise.`, `Score ${state.score}  •  gathered ${state.gathered}  •  fires built ${state.built}`, `Best score: ${best}`], 'Press SPACE to play again');
      } else {
        drawHud(state, night);
      }
    },
  };
}
