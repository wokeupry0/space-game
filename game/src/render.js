// Everything Starfall Drift paints: the starfield and the six sites, the ship
// with its thrust flame, asteroids, crystals and fuel pods, the top HUD bar
// (fuel, hull, crystals, score, scans, clock), the discovery-log panel on the
// right, and the four screens — title, play, paused, and the end screen
// (mission complete or mission lost). The renderer scales the fixed 1280x800
// logical view to the canvas, so a screenshot is always the same frame.
//
// Presentation is the approved simplified premium look: planets are shaded
// spheres with a lit side, a dark terminator, an atmosphere glow and surface
// texture (Vesper's ring passes behind, then in front, of the planet);
// Kestrel Relay is a station with solar wings and a blinking beacon; the
// ship is a champagne-gold dart with a glass cockpit and an engine trail;
// the backdrop is nebula, a faint survey grid, layered stars and a vignette.
// The HUD and log stay plain and readable: plain labels, solid bars, a
// simple log list and three short control lines. No network, no fonts
// fetched at runtime — everything is drawn with the canvas.
import { FONT, HUD_HEIGHT, LOG_X, PALETTE, PLAY, VIEW } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

// Deterministic speckles for a planet's surface: same site, same texture.
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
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

function bar(ctx, x, y, w, h, fraction, color, label) {
  ctx.fillStyle = '#1a2038';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  const clamped = Math.max(0, Math.min(1, fraction));
  if (clamped > 0) {
    ctx.fillStyle = color;
    roundRect(ctx, x, y, w * clamped, h, 5);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let geometry = { scale: 1, offsetX: 0, offsetY: 0 };

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    geometry = {
      scale,
      offsetX: (canvas.width - VIEW.width * scale) / 2,
      offsetY: (canvas.height - VIEW.height * scale) / 2,
    };
  }

  // Soft nebula clouds, a faint survey grid and layered twinkling stars.
  function drawBackdrop(state, time) {
    const nebulae = [
      { x: 220, y: 220, r: 320, color: 'rgba(88, 70, 160, 0.16)' },
      { x: 760, y: 560, r: 360, color: 'rgba(38, 110, 130, 0.14)' },
      { x: 820, y: 150, r: 260, color: 'rgba(150, 90, 60, 0.10)' },
    ];
    for (const neb of nebulae) {
      const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
      g.addColorStop(0, neb.color);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
    }
    ctx.strokeStyle = 'rgba(140, 160, 220, 0.05)';
    ctx.lineWidth = 1;
    for (let x = PLAY.x + 80; x < PLAY.x + PLAY.width; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, PLAY.y);
      ctx.lineTo(x, PLAY.y + PLAY.height);
      ctx.stroke();
    }
    for (let y = PLAY.y + 80; y < PLAY.y + PLAY.height; y += 80) {
      ctx.beginPath();
      ctx.moveTo(PLAY.x, y);
      ctx.lineTo(PLAY.x + PLAY.width, y);
      ctx.stroke();
    }
    for (const star of state.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.twinkle);
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = star.size > 1.6 ? '#ffffff' : '#dfe6ff';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
    // Vignette: darkened edges, no corner marks.
    const vg = ctx.createRadialGradient(
      PLAY.x + PLAY.width / 2, PLAY.y + PLAY.height / 2, PLAY.height * 0.42,
      PLAY.x + PLAY.width / 2, PLAY.y + PLAY.height / 2, PLAY.height * 0.85,
    );
    vg.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vg.addColorStop(1, 'rgba(3, 5, 12, 0.45)');
    ctx.fillStyle = vg;
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.width, PLAY.height);
  }

  function drawRing(ctx2, site, front) {
    const rx = site.radius * 1.55;
    const ry = site.radius * 0.42;
    ctx2.strokeStyle = front ? 'rgba(220, 200, 255, 0.85)' : 'rgba(200, 180, 255, 0.45)';
    ctx2.lineWidth = front ? 5 : 4;
    ctx2.beginPath();
    ctx2.ellipse(site.x, site.y, rx, ry, -0.35, front ? Math.PI * 0.15 : Math.PI * 1.15, front ? Math.PI * 0.85 : Math.PI * 1.85);
    ctx2.stroke();
  }

  function drawSite(ctx2, site, inRange, time) {
    const { x, y, radius } = site;
    if (site.ring) drawRing(ctx2, site, false);
    if (site.kind === 'station') {
      // Atmosphere glow, then the station body with solar wings and beacon.
      const glow = ctx2.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.1);
      glow.addColorStop(0, 'rgba(200, 204, 212, 0.20)');
      glow.addColorStop(1, 'rgba(200, 204, 212, 0)');
      ctx2.fillStyle = glow;
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 2.1, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.fillStyle = '#3a4152';
      ctx2.fillRect(x - radius * 1.7, y - 5, radius * 1.1, 10);
      ctx2.fillRect(x + radius * 0.6, y - 5, radius * 1.1, 10);
      ctx2.strokeStyle = '#8b93a8';
      ctx2.lineWidth = 1.5;
      ctx2.strokeRect(x - radius * 1.7, y - 5, radius * 1.1, 10);
      ctx2.strokeRect(x + radius * 0.6, y - 5, radius * 1.1, 10);
      const body = ctx2.createLinearGradient(x, y - 12, x, y + 12);
      body.addColorStop(0, '#e8ebf2');
      body.addColorStop(1, '#9aa3bd');
      ctx2.fillStyle = body;
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 0.62, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.strokeStyle = '#e8ebf2';
      ctx2.lineWidth = 2;
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 0.62, 0, Math.PI * 2);
      ctx2.stroke();
      const blink = 0.5 + 0.5 * Math.sin(time * 3);
      ctx2.fillStyle = `rgba(255, 209, 102, ${0.4 + 0.6 * blink})`;
      ctx2.beginPath();
      ctx2.arc(x, y - radius * 0.62, 4, 0, Math.PI * 2);
      ctx2.fill();
    } else {
      // Atmosphere glow.
      const glow = ctx2.createRadialGradient(x, y, radius * 0.7, x, y, radius * 1.45);
      glow.addColorStop(0, site.color);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx2.globalAlpha = 0.28;
      ctx2.fillStyle = glow;
      ctx2.beginPath();
      ctx2.arc(x, y, radius * 1.45, 0, Math.PI * 2);
      ctx2.fill();
      ctx2.globalAlpha = 1;
      // Shaded sphere: lit from the top-left, dark terminator at bottom-right.
      const grad = ctx2.createRadialGradient(
        x - radius * 0.4, y - radius * 0.45, radius * 0.1, x, y, radius,
      );
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, site.color);
      grad.addColorStop(0.75, site.color);
      grad.addColorStop(1, '#0a0d1c');
      ctx2.fillStyle = grad;
      ctx2.beginPath();
      ctx2.arc(x, y, radius, 0, Math.PI * 2);
      ctx2.fill();
      // Surface texture: deterministic speckles clipped to the disc.
      ctx2.save();
      ctx2.beginPath();
      ctx2.arc(x, y, radius, 0, Math.PI * 2);
      ctx2.clip();
      for (let i = 0; i < 26; i += 1) {
        const a = hash(site.x + i * 3.1) * Math.PI * 2;
        const d = hash(site.y + i * 7.7) * radius * 0.85;
        const sx = x + Math.cos(a) * d;
        const sy = y + Math.sin(a) * d;
        const sr = 2 + hash(i * 13.3 + site.x) * radius * 0.12;
        ctx2.globalAlpha = 0.10 + 0.10 * hash(i + site.y);
        ctx2.fillStyle = hash(i * 5.9) > 0.5 ? '#ffffff' : '#0a0d1c';
        ctx2.beginPath();
        ctx2.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx2.fill();
      }
      ctx2.restore();
      ctx2.globalAlpha = 1;
    }
    if (site.ring) drawRing(ctx2, site, true);
    if (site.scanned) {
      ctx2.strokeStyle = '#7ee081';
      ctx2.lineWidth = 2.5;
      ctx2.beginPath();
      ctx2.arc(x, y, radius + 8, 0, Math.PI * 2);
      ctx2.stroke();
    } else if (inRange) {
      ctx2.strokeStyle = '#ffd166';
      ctx2.lineWidth = 2.5;
      ctx2.setLineDash([8, 6]);
      ctx2.beginPath();
      ctx2.arc(x, y, radius + 72, 0, Math.PI * 2);
      ctx2.stroke();
      ctx2.setLineDash([]);
      // Single pill prompt under the site.
      const label = 'Press E to scan';
      ctx2.font = `bold 14px ${FONT}`;
      const w = ctx2.measureText(label).width + 24;
      ctx2.fillStyle = 'rgba(5, 8, 20, 0.85)';
      roundRect(ctx2, x - w / 2, y + radius + 40, w, 26, 13);
      ctx2.fill();
      ctx2.strokeStyle = '#ffd166';
      ctx2.lineWidth = 1.5;
      roundRect(ctx2, x - w / 2, y + radius + 40, w, 26, 13);
      ctx2.stroke();
      ctx2.fillStyle = '#ffd166';
      ctx2.textAlign = 'center';
      ctx2.textBaseline = 'middle';
      ctx2.fillText(label, x, y + radius + 53.5);
      ctx2.textBaseline = 'alphabetic';
    }
    // Name only; scanned sites add one short line.
    ctx2.fillStyle = PALETTE.text;
    ctx2.font = `bold 15px ${FONT}`;
    ctx2.textAlign = 'center';
    ctx2.textBaseline = 'alphabetic';
    ctx2.fillText(site.name, x, y + radius + 22);
    if (site.scanned) {
      ctx2.fillStyle = '#7ee081';
      ctx2.font = `12px ${FONT}`;
      ctx2.fillText('✓ Scanned', x, y + radius + 38);
    }
  }

  function drawShip(state, time) {
    const ship = state.ship;
    const blink = state.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) return;
    // Engine trail: fading particles behind the ship while thrusting.
    if (ship.thrusting) {
      const bx = Math.cos(ship.angle);
      const by = Math.sin(ship.angle);
      for (let i = 0; i < 6; i += 1) {
        const t = (time * 2 + i * 0.17) % 1;
        const px = ship.x - bx * (14 + t * 34) + Math.sin(i * 9.3 + time * 6) * 3;
        const py = ship.y - by * (14 + t * 34) + Math.cos(i * 7.1 + time * 6) * 3;
        ctx.globalAlpha = (1 - t) * 0.7;
        ctx.fillStyle = i % 2 ? '#ffd166' : '#ff9f43';
        ctx.beginPath();
        ctx.arc(px, py, 3.5 * (1 - t) + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    if (ship.thrusting) {
      const flame = 16 + 8 * Math.sin(time * 30);
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(-12, 7);
      ctx.lineTo(-12 - flame, 0);
      ctx.lineTo(-12, -7);
      ctx.closePath();
      ctx.fill();
    }
    // Champagne-gold dart hull with a glass cockpit.
    const hull = ctx.createLinearGradient(0, -11, 0, 11);
    hull.addColorStop(0, '#ffe9a8');
    hull.addColorStop(0.45, '#e8c268');
    hull.addColorStop(1, '#9c7a2e');
    ctx.fillStyle = hull;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 233, 168, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = 'rgba(180, 225, 255, 0.95)';
    ctx.beginPath();
    ctx.arc(5, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1026';
    ctx.beginPath();
    ctx.arc(6, -1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAsteroid(rock) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.angle);
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    const points = 8;
    for (let i = 0; i < points; i += 1) {
      const angle = (i / points) * Math.PI * 2;
      const r = rock.radius * (0.78 + 0.22 * Math.sin(rock.seed * 3 + i * 2.4));
      if (i === 0) ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
      else ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#9aa3bd';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(state, screen) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, VIEW.width, HUD_HEIGHT);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('STARFALL DRIFT', 16, HUD_HEIGHT / 2);
    bar(ctx, 240, 20, 170, 24, state.fuel / 100, state.fuel <= 25 ? PALETTE.danger : PALETTE.fuel, `Fuel ${Math.ceil(state.fuel)}`);
    bar(ctx, 430, 20, 150, 24, state.hull / 100, PALETTE.hull, `Hull ${Math.ceil(state.hull)}`);
    ctx.fillStyle = PALETTE.crystal;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`◆ ${state.crystalsHeld}`, 610, HUD_HEIGHT / 2);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Score ${state.score}`, 700, HUD_HEIGHT / 2);
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(`Scanned ${state.scans}/6`, 850, HUD_HEIGHT / 2);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.textAlign = 'right';
    const mm = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(state.elapsed % 60)).padStart(2, '0');
    ctx.fillText(`${mm}:${ss}`, 1264, HUD_HEIGHT / 2);
    ctx.textAlign = 'left';
    if (screen === SCREEN_PLAY && state.fuel <= 25 && !state.over) {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `bold 15px ${FONT}`;
      ctx.fillText('Low fuel', 1090, HUD_HEIGHT / 2);
    }
  }

  function drawLog(state) {
    ctx.fillStyle = 'rgba(13, 18, 38, 0.92)';
    ctx.fillRect(LOG_X, HUD_HEIGHT, VIEW.width - LOG_X, VIEW.height - HUD_HEIGHT);
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('Log', LOG_X + 18, HUD_HEIGHT + 34);
    let y = HUD_HEIGHT + 66;
    const entries = state.log.slice(-9);
    for (const entry of entries) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `bold 12px ${FONT}`;
      ctx.fillText(entry.t, LOG_X + 18, y);
      ctx.fillStyle = PALETTE.logText;
      ctx.font = `14px ${FONT}`;
      const words = entry.text.split(' ');
      let line = '';
      for (const word of words) {
        const trial = line === '' ? word : `${line} ${word}`;
        if (ctx.measureText(trial).width > VIEW.width - LOG_X - 40 && line !== '') {
          ctx.fillText(line, LOG_X + 18, y + 18);
          y += 20;
          line = word;
        } else {
          line = trial;
        }
      }
      ctx.fillText(line, LOG_X + 18, y + 18);
      y += 44;
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `13px ${FONT}`;
    ctx.fillText('WASD / arrows — thrust', LOG_X + 18, VIEW.height - 70);
    ctx.fillText('Click — fly to that point', LOG_X + 18, VIEW.height - 48);
    ctx.fillText('E / Space — scan in range', LOG_X + 18, VIEW.height - 26);
  }

  function drawOverlay(title, lines, accent) {
    ctx.fillStyle = 'rgba(5, 8, 20, 0.72)';
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.width, PLAY.height);
    ctx.fillStyle = accent;
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, PLAY.x + PLAY.width / 2, PLAY.y + 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `19px ${FONT}`;
    let y = PLAY.y + 210;
    for (const line of lines) {
      ctx.fillText(line, PLAY.x + PLAY.width / 2, y);
      y += 34;
    }
  }

  function draw(state, screen, best, time) {
    resize();
    ctx.setTransform(geometry.scale, 0, 0, geometry.scale, geometry.offsetX, geometry.offsetY);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.space;
    ctx.fillRect(PLAY.x, PLAY.y, PLAY.width, PLAY.height);
    drawBackdrop(state, time);
    const target = state.sites.find((site) => !site.scanned
      && Math.hypot(state.ship.x - site.x, state.ship.y - site.y) <= site.radius + 72);
    for (const site of state.sites) drawSite(ctx, site, target === site, time);
    for (const crystal of state.crystals) {
      if (crystal.taken) continue;
      const bob = Math.sin(time * 2 + crystal.phase) * 3;
      ctx.save();
      ctx.translate(crystal.x, crystal.y + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = PALETTE.crystal;
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
    for (const pod of state.pods) {
      if (pod.taken) continue;
      const bob = Math.sin(time * 2 + pod.phase) * 2;
      ctx.fillStyle = '#4fc3f7';
      ctx.beginPath();
      ctx.arc(pod.x, pod.y + bob, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b1026';
      ctx.font = `bold 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('F', pod.x, pod.y + bob + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
    for (const rock of state.asteroids) drawAsteroid(rock);
    if (screen !== SCREEN_TITLE) drawShip(state, time);
    else {
      ctx.save();
      ctx.translate(480, 420);
      ctx.rotate(-Math.PI / 2);
      const hull = ctx.createLinearGradient(0, -16, 0, 16);
      hull.addColorStop(0, '#ffe9a8');
      hull.addColorStop(0.45, '#e8c268');
      hull.addColorStop(1, '#9c7a2e');
      ctx.fillStyle = hull;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(-18, 16);
      ctx.lineTo(-9, 0);
      ctx.lineTo(-18, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(180, 225, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(7, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawHud(state, screen);
    drawLog(state);

    if (screen === SCREEN_TITLE) {
      drawOverlay('STARFALL DRIFT', [
        'Fly to 6 sites and scan them all before your fuel runs out.',
        '',
        'WASD / arrows — thrust    •    Click — fly there',
        'E / Space — scan in range    •    P — pause',
        '',
        'Press Space or click to launch.',
      ], PALETTE.accent);
    } else if (screen === SCREEN_PAUSED) {
      drawOverlay('Paused', ['Press P or Space to fly on.'], PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      const won = state.won;
      drawOverlay(won ? 'You win!' : 'Game over', [
        state.overReason,
        `Score ${state.score}   •   Best ${Math.max(best, state.score)}`,
        `Scanned ${state.scans}/6   •   Crystals ◆ ${state.crystalsHeld}`,
        '',
        'Press Space or click to fly again.',
      ], won ? '#7ee081' : PALETTE.danger);
    }
  }

  return { draw, geometry: () => geometry };
}
