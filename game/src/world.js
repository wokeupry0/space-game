// The game's rules and state, with no drawing and no browser in it: the survey
// ship, the six sites worth reaching, drifting asteroids, star-crystals and fuel
// pods, fuel and hull, the discovery log, and the score. step() advances one
// fixed step and returns what happened as bit flags, so the caller can react
// without the world knowing about screens or sound. Nothing here allocates
// after createWorld returns, except the log's short strings.
import {
  ASTEROIDS, CRYSTAL, FUEL, HULL, PLAY, POD, SCAN, SHIP, SITES,
} from './config.js';

export const EVENT_SCAN = 1;
export const EVENT_PICKUP = 2;
export const EVENT_POD = 4;
export const EVENT_HIT = 8;
export const EVENT_OVER = 16;
export const EVENT_WIN = 32;
export const EVENT_FUEL_LOW = 64;

function dist(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

/** A short mission-clock stamp, mm:ss, for log lines. */
export function clock(elapsed) {
  const total = Math.max(0, Math.floor(elapsed));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `T+${mm}:${ss}`;
}

export function createWorld(random) {
  const ship = {
    x: SHIP.startX, y: SHIP.startY, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
  };
  const sites = SITES.map((site) => ({ ...site, scanned: false, flash: 0 }));
  const asteroids = ASTEROIDS.map((rock) => ({ ...rock, angle: random() * Math.PI * 2, spin: (random() - 0.5) * 0.6 }));
  const crystals = [];
  for (let index = 0; index < CRYSTAL.count; index += 1) {
    crystals.push({
      x: PLAY.x + 40 + random() * (PLAY.width - 80),
      y: PLAY.y + 40 + random() * (PLAY.height - 80),
      taken: false, phase: random() * Math.PI * 2,
    });
  }
  const pods = [];
  for (let index = 0; index < POD.count; index += 1) {
    pods.push({
      x: PLAY.x + 60 + random() * (PLAY.width - 120),
      y: PLAY.y + 60 + random() * (PLAY.height - 120),
      taken: false, phase: random() * Math.PI * 2,
    });
  }
  const stars = [];
  for (let index = 0; index < 140; index += 1) {
    stars.push({
      x: PLAY.x + random() * PLAY.width,
      y: PLAY.y + random() * PLAY.height,
      size: 0.6 + random() * 1.6,
      twinkle: random() * Math.PI * 2,
    });
  }

  const state = {
    ship, sites, asteroids, crystals, pods, stars,
    fuel: FUEL.start, hull: HULL.start, crystalsHeld: 0, score: 0, scans: 0,
    elapsed: 0, scanCooldown: 0, invulnerable: 0, over: false, overReason: '',
    won: false, fuelLowAnnounced: false, log: [],
  };

  function log(text) {
    state.log.push({ t: clock(state.elapsed), text });
    if (state.log.length > 12) state.log.shift();
  }

  function reset() {
    ship.x = SHIP.startX;
    ship.y = SHIP.startY;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.thrusting = false;
    for (const site of sites) {
      site.scanned = false;
      site.flash = 0;
    }
    for (let index = 0; index < asteroids.length; index += 1) {
      asteroids[index].x = ASTEROIDS[index].x;
      asteroids[index].y = ASTEROIDS[index].y;
      asteroids[index].vx = ASTEROIDS[index].vx;
      asteroids[index].vy = ASTEROIDS[index].vy;
    }
    for (const crystal of crystals) crystal.taken = false;
    for (const pod of pods) pod.taken = false;
    state.fuel = FUEL.start;
    state.hull = HULL.start;
    state.crystalsHeld = 0;
    state.score = 0;
    state.scans = 0;
    state.elapsed = 0;
    state.scanCooldown = 0;
    state.invulnerable = 0;
    state.over = false;
    state.overReason = '';
    state.won = false;
    state.fuelLowAnnounced = false;
    state.log = [];
    log('Survey launch — 6 sites on the chart. Fly close and scan.');
  }

  /** The nearest site the ship can scan right now, or null. */
  function scanTarget() {
    for (const site of sites) {
      if (site.scanned) continue;
      if (dist(ship.x, ship.y, site.x, site.y) <= site.radius + SCAN.rangeBonus) return site;
    }
    return null;
  }

  function scan() {
    const site = scanTarget();
    if (site === null || state.scanCooldown > 0) return 0;
    site.scanned = true;
    site.flash = 1;
    state.scanCooldown = SCAN.cooldown;
    state.scans += 1;
    state.crystalsHeld += site.crystals;
    state.score += SCAN.points;
    if (site.fuel > 0) state.fuel = Math.min(FUEL.max, state.fuel + site.fuel);
    log(`Scanned ${site.name}: ${site.fact}  +${SCAN.points} pts, +${site.crystals} ◆`);
    if (state.scans === sites.length) {
      state.won = true;
      state.over = true;
      state.overReason = 'All 6 sites surveyed.';
      state.score += Math.max(0, Math.round(500 - state.elapsed * 2));
      log(`Mission complete! Final score ${state.score}.`);
      return EVENT_SCAN | EVENT_WIN;
    }
    return EVENT_SCAN;
  }

  /**
   * One fixed step. `thrust` is {x, y} in -1..1 (keyboard or click-to-fly);
   * `doScan` asks for a scan this step. With `harmless` set (the title
   * screen's backdrop) the ship drifts, asteroids drift, but nothing is
   * collected, nothing hits and nothing ends.
   */
  function step(dt, thrust, doScan, harmless) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.scanCooldown > 0) state.scanCooldown = Math.max(0, state.scanCooldown - dt);
    if (state.invulnerable > 0) state.invulnerable = Math.max(0, state.invulnerable - dt);
    for (const site of sites) if (site.flash > 0) site.flash = Math.max(0, site.flash - dt);

    const magnitude = Math.hypot(thrust.x, thrust.y);
    const thrusting = magnitude > 0.05;
    ship.thrusting = thrusting;
    if (thrusting) {
      const nx = thrust.x / Math.max(1, magnitude);
      const ny = thrust.y / Math.max(1, magnitude);
      ship.vx += nx * SHIP.thrust * dt;
      ship.vy += ny * SHIP.thrust * dt;
      ship.angle = Math.atan2(ny, nx);
      state.fuel -= FUEL.thrustDrain * dt;
    } else {
      state.fuel -= FUEL.idleDrain * dt;
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < PLAY.x + SHIP.radius) { ship.x = PLAY.x + SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > PLAY.x + PLAY.width - SHIP.radius) { ship.x = PLAY.x + PLAY.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < PLAY.y + SHIP.radius) { ship.y = PLAY.y + SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > PLAY.y + PLAY.height - SHIP.radius) { ship.y = PLAY.y + PLAY.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }

    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < PLAY.x + rock.radius) { rock.x = PLAY.x + rock.radius; rock.vx = Math.abs(rock.vx); }
      if (rock.x > PLAY.x + PLAY.width - rock.radius) { rock.x = PLAY.x + PLAY.width - rock.radius; rock.vx = -Math.abs(rock.vx); }
      if (rock.y < PLAY.y + rock.radius) { rock.y = PLAY.y + rock.radius; rock.vy = Math.abs(rock.vy); }
      if (rock.y > PLAY.y + PLAY.height - rock.radius) { rock.y = PLAY.y + PLAY.height - rock.radius; rock.vy = -Math.abs(rock.vy); }
    }

    if (state.fuel <= FUEL.lowAt && !state.fuelLowAnnounced && !harmless) {
      state.fuelLowAnnounced = true;
      log('Warning: fuel low — find a fuel pod or scan Kestrel Relay.');
      events |= EVENT_FUEL_LOW;
    }
    if (state.fuel <= 0) {
      state.fuel = 0;
      if (!harmless) {
        state.over = true;
        state.overReason = 'Out of fuel.';
        log('Out of fuel.');
        return events | EVENT_OVER;
      }
    }

    if (!harmless) {
      if (doScan) events |= scan();
      if (state.over) return events;

      for (const crystal of crystals) {
        if (crystal.taken) continue;
        if (dist(ship.x, ship.y, crystal.x, crystal.y) <= SHIP.radius + CRYSTAL.radius + 6) {
          crystal.taken = true;
          state.crystalsHeld += 1;
          state.score += CRYSTAL.points;
          state.fuel = Math.min(FUEL.max, state.fuel + CRYSTAL.fuel);
          events |= EVENT_PICKUP;
        }
      }
      for (const pod of pods) {
        if (pod.taken) continue;
        if (dist(ship.x, ship.y, pod.x, pod.y) <= SHIP.radius + POD.radius + 6) {
          pod.taken = true;
          state.fuel = Math.min(FUEL.max, state.fuel + FUEL.podRefill);
          state.score += 25;
          log(`Fuel pod collected: +${FUEL.podRefill} fuel.`);
          events |= EVENT_POD;
        }
      }

      if (state.invulnerable === 0) {
        for (const rock of asteroids) {
          if (dist(ship.x, ship.y, rock.x, rock.y) <= SHIP.radius + rock.radius - 4) {
            state.hull -= HULL.hitDamage;
            state.invulnerable = HULL.invulnerable;
            ship.vx = -ship.vx * 0.6;
            ship.vy = -ship.vy * 0.6;
            log(`Asteroid strike! Hull ${Math.max(0, state.hull)}.`);
            events |= EVENT_HIT;
            if (state.hull <= 0) {
              state.hull = 0;
              state.over = true;
              state.overReason = 'Hull breached.';
              log('Hull breached.');
              return events | EVENT_OVER;
            }
            break;
          }
        }
      }
    }
    return events;
  }

  reset();
  return { state, reset, step, scanTarget };
}
