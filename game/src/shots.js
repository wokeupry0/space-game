// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
//
// The autopilot steers toward the nearest unscanned site, scans when it is in
// range, and veers away from an asteroid straight ahead. The play scene's
// pilot looks well ahead and survives; the end scene's pilot thrusts flat out
// and never scans, so its fuel runs dry (or an asteroid finds it), as a
// hurried player runs out of road.
import { PLAY, STEP } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 20;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

function steerToward(state, targetX, targetY) {
  const dx = targetX - state.ship.x;
  const dy = targetY - state.ship.y;
  const distance = Math.hypot(dx, dy);
  if (distance < 24) return { x: 0, y: 0 };
  const wantX = dx / distance;
  const wantY = dy / distance;
  const speedAlong = state.ship.vx * wantX + state.ship.vy * wantY;
  const throttle = speedAlong > 260 ? 0.25 : 1;
  return { x: wantX * throttle, y: wantY * throttle };
}

function autopilot(state, reckless) {
  const ship = state.ship;
  let target = null;
  let bestDistance = Infinity;
  for (const site of state.sites) {
    if (site.scanned) continue;
    const distance = Math.hypot(site.x - ship.x, site.y - ship.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      target = site;
    }
  }
  if (reckless || target === null) return { x: 1, y: 0.35 };
  let thrust = steerToward(state, target.x, target.y);
  if (!reckless) {
    for (const rock of state.asteroids) {
      const dx = rock.x - ship.x;
      const dy = rock.y - ship.y;
      const distance = Math.hypot(dx, dy);
      const ahead = (dx * ship.vx + dy * ship.vy) / Math.max(1, Math.hypot(ship.vx, ship.vy));
      if (distance < 110 && ahead > 0) {
        const away = Math.hypot(dx, dy) || 1;
        thrust = { x: thrust.x - (dx / away) * 1.2, y: thrust.y - (dy / away) * 1.2 };
      }
    }
  }
  return thrust;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / SAMPLE; index += 1) {
      // Drift only: the title backdrop should not burn fuel before launch.
      world.step(SAMPLE, { x: 0, y: 0 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const reckless = name === 'end';
  const limit = reckless ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / SAMPLE; index += 1) {
    const thrust = autopilot(world.state, reckless);
    const events = world.step(SAMPLE, thrust, !reckless, false);
    if (events & (EVENT_OVER | EVENT_WIN)) break;
    // The play scene stops mid-survey (3 of 6 sites), so the frame shows a
    // game in progress, not the mission-complete screen.
    if (!reckless && world.state.scans >= 3) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
