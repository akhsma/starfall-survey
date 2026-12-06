// Orison Drift — the world: ship, resources, sites, the discovery log, and
// every rule that changes them. No drawing and no DOM live here; the renderer
// reads the state and the controls write to it through these functions.

import { FIELD, SHIP, SITES, START, SURVEY_FUEL_COST, TRADE, SOL_SECONDS } from './config.js';

export const EV_NONE = 0;
export const EV_ARRIVE = 1;
export const EV_END = 2;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function siteById(id) {
  return SITES.find((s) => s.id === id);
}

export function createWorld() {
  const start = siteById('port-sable');
  const state = {
    ship: { x: start.x, y: start.y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    course: null,            // { siteId | null, x, y } autopilot target
    docked: start.id,        // site id the ship is docked at, or null in flight
    fuel: START.fuel,
    hull: START.hull,
    salvage: START.salvage,
    data: START.data,
    beacons: 0,
    sol: 1,
    travelTime: 0,
    distance: 0,
    over: false,
    won: false,
    endReason: '',
    hazard: null,            // { site, hazard } a choice waiting on the player
    scanPulse: 0,            // seconds left of the survey pulse visual
    sites: {},               // id -> { charted, surveyed, dug, hazardDone }
    log: [],                 // { text, kind, sol } newest last
  };
  for (const s of SITES) state.sites[s.id] = { charted: s.id === start.id, surveyed: false, dug: false, hazardDone: false };
  log(state, 'Departed Port Sable under a chalked course and a harbourmaster\u2019s blessing.', 'note');
  log(state, 'Seven Dawn Beacons are dark in the Expanse. The Orison carries the only chart that still admits it.', 'note');
  return { state };
}

export function log(state, text, kind = 'note') {
  state.log.push({ text, kind, sol: state.sol });
  if (state.log.length > 60) state.log.shift();
}

function gainText(gain) {
  const parts = [];
  if (gain.salvage) parts.push(`+${gain.salvage} salvage`);
  if (gain.data) parts.push(`+${gain.data} data`);
  if (gain.fuel) parts.push(`+${gain.fuel} fuel`);
  return parts.join(', ');
}

function applyGain(state, gain) {
  if (gain.salvage) state.salvage += gain.salvage;
  if (gain.data) state.data += gain.data;
  if (gain.fuel) state.fuel = clamp(state.fuel + gain.fuel, 0, START.fuelMax);
  if (gain.hull) state.hull = clamp(state.hull + gain.hull, 0, START.hullMax);
}

/** Set an autopilot course to a site (or a bare point). Returns false if the ship cannot move. */
export function setCourse(state, site) {
  if (state.over || state.hazard) return false;
  if (state.docked === site.id) return false;
  state.course = { siteId: site.id, x: site.x, y: site.y };
  state.docked = null;
  log(state, `Course laid for ${site.name}.`, 'note');
  return true;
}

export function setCoursePoint(state, x, y) {
  if (state.over || state.hazard) return false;
  state.course = { siteId: null, x: clamp(x, 20, FIELD.width - 20), y: clamp(y, 20, FIELD.height - 20) };
  state.docked = null;
  return true;
}

function endGame(state, won, reason) {
  state.over = true;
  state.won = won;
  state.endReason = reason;
  state.course = null;
}

function checkEnd(state) {
  if (state.over) return;
  if (state.hull <= 0) {
    endGame(state, false, 'The Orison came apart under her own ringing hull. The Expanse keeps her chart, and — in time — gives it to someone else.');
  } else if (state.fuel <= 0) {
    const atSupply = state.docked && (siteById(state.docked).freeRefuel || siteById(state.docked).scoop);
    if (!atSupply && state.salvage < TRADE.refit.salvage) {
      endGame(state, false, 'Out of fuel, out of trade. The Orison drifts, lit and patient, on a course no one set. The beacons wait for a better-funded century.');
    }
  }
}

/** Survey the docked site. Returns a sound key ('beacon' | 'survey' | 'hazard' | null). */
export function surveyDocked(state) {
  if (state.over || state.hazard || !state.docked) return null;
  const site = siteById(state.docked);
  const rec = state.sites[site.id];
  if (rec.surveyed) return null;
  if (state.fuel < SURVEY_FUEL_COST) {
    log(state, `Not enough fuel to run the survey rig at ${site.name} (needs ${SURVEY_FUEL_COST}). Refit first.`, 'bad');
    return null;
  }
  state.fuel -= SURVEY_FUEL_COST;
  rec.surveyed = true;
  rec.charted = true;
  applyGain(state, site.yield || {});
  const gained = gainText(site.yield || {});
  log(state, `${site.name}: ${site.discovery}`, site.beacon ? 'beacon' : 'good');
  if (gained) log(state, `Survey yield — ${gained}.`, 'note');
  if (site.beacon) {
    state.beacons += 1;
    log(state, `Dawn Beacon recovered — ${state.beacons} of 7 alight.`, 'beacon');
  }
  let sound = site.beacon ? 'beacon' : 'survey';
  if (site.hazard && !rec.hazardDone) {
    state.hazard = { site, hazard: site.hazard };
    sound = 'hazard';
  }
  if (site.freeRefuel) {
    state.fuel = START.fuelMax;
    log(state, 'Port Sable\u2019s harbour crew topped the tanks from the harbour reserve — fuel full.', 'good');
  }
  if (state.beacons >= 7) {
    endGame(state, true, 'All seven Dawn Beacons burn again, and the Veyra Expanse is a place on the chart once more — with your name in its margin, in chalk that will not wash off.');
  }
  checkEnd(state);
  return sound;
}

/** The one-off second action at a site (dig / scoop), if it has one and it is unused. */
export function digDocked(state) {
  if (state.over || state.hazard || !state.docked) return false;
  const site = siteById(state.docked);
  const rec = state.sites[site.id];
  if (!site.dig || rec.dug || !rec.surveyed) return false;
  rec.dug = true;
  applyGain(state, site.dig.gain);
  log(state, `${site.name}: ${site.dig.text} (${gainText(site.dig.gain)})`, 'good');
  return true;
}

/** Answer the waiting hazard choice by index. */
export function answerHazard(state, index) {
  if (!state.hazard) return;
  const { site, hazard } = state.hazard;
  const choice = hazard.choices[index];
  state.hazard = null;
  state.sites[site.id].hazardDone = true;
  if (choice.effect.hull) state.hull = clamp(state.hull + choice.effect.hull, 0, START.hullMax);
  if (choice.effect.fuel) state.fuel = clamp(state.fuel + choice.effect.fuel, 0, START.fuelMax);
  if (choice.effect.data) state.data += choice.effect.data;
  log(state, `${site.name}: ${choice.outcome}`, choice.effect.hull < 0 ? 'bad' : 'note');
  checkEnd(state);
}

/** Trade salvage for fuel, anywhere. */
export function refit(state) {
  if (state.over || state.salvage < TRADE.refit.salvage || state.fuel >= START.fuelMax) return false;
  state.salvage -= TRADE.refit.salvage;
  state.fuel = clamp(state.fuel + TRADE.refit.fuel, 0, START.fuelMax);
  log(state, `Refit in the drift: ${TRADE.refit.salvage} salvage rendered down to ${TRADE.refit.fuel} fuel.`, 'note');
  return true;
}

/** Trade salvage for hull plating, anywhere. */
export function patch(state) {
  if (state.over || state.salvage < TRADE.patch.salvage || state.hull >= START.hullMax) return false;
  state.salvage -= TRADE.patch.salvage;
  state.hull = clamp(state.hull + TRADE.patch.hull, 0, START.hullMax);
  log(state, `Hull patched with ${TRADE.patch.salvage} salvage of good plate. She rings a little less.`, 'note');
  return true;
}

/**
 * Advance the world one fixed step. `thrust` is {x, y} in -1..1 from the keys.
 * Returns EV_* flags for the shell (arrival chime, end screen).
 */
export function stepWorld(state, dt, thrust) {
  if (state.over || state.hazard) return EV_NONE;
  let events = EV_NONE;
  const ship = state.ship;
  ship.thrusting = false;

  if (thrust.x !== 0 || thrust.y !== 0) {
    // Manual flight cancels the plotted course.
    state.course = null;
    state.docked = null;
    const len = Math.hypot(thrust.x, thrust.y) || 1;
    ship.vx = (thrust.x / len) * SHIP.thrustSpeed;
    ship.vy = (thrust.y / len) * SHIP.thrustSpeed;
    ship.thrusting = state.fuel > 0;
    if (ship.thrusting) state.fuel = Math.max(0, state.fuel - SHIP.thrustFuelPerSecond * dt);
  } else if (state.course) {
    const dx = state.course.x - ship.x;
    const dy = state.course.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const target = state.course.siteId ? siteById(state.course.siteId) : null;
    const arriveAt = target ? SHIP.arriveRadius + target.r * 0.4 : 8;
    if (dist <= arriveAt || state.fuel <= 0) {
      ship.vx = 0; ship.vy = 0;
      if (target && dist <= arriveAt + 40 && state.fuel > 0) {
        ship.x = target.x; ship.y = target.y;
        state.docked = target.id;
        state.sites[target.id].charted = true;
        log(state, `Docked at ${target.name}.`, 'note');
        events |= EV_ARRIVE;
      }
      state.course = null;
    } else {
      ship.vx = (dx / dist) * SHIP.cruiseSpeed;
      ship.vy = (dy / dist) * SHIP.cruiseSpeed;
      ship.thrusting = true;
      state.fuel = Math.max(0, state.fuel - SHIP.courseFuelPerUnit * SHIP.cruiseSpeed * dt);
    }
  } else {
    ship.vx = 0; ship.vy = 0;
  }

  if (ship.vx !== 0 || ship.vy !== 0) {
    const mx = ship.vx * dt;
    const my = ship.vy * dt;
    ship.x = clamp(ship.x + mx, 16, FIELD.width - 16);
    ship.y = clamp(ship.y + my, 16, FIELD.height - 16);
    ship.angle = Math.atan2(ship.vy, ship.vx);
    state.distance += Math.hypot(mx, my);
    state.travelTime += dt;
    const newSol = 1 + Math.floor(state.travelTime / SOL_SECONDS);
    if (newSol !== state.sol) state.sol = newSol;
    // Flying close past a site charts it (name and kind known on the map).
    for (const s of SITES) {
      if (!state.sites[s.id].charted && Math.hypot(s.x - ship.x, s.y - ship.y) < 120) {
        state.sites[s.id].charted = true;
        log(state, `Close pass: ${s.name} charted by eye and instrument.`, 'note');
      }
    }
  }

  if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt);
  checkEnd(state);
  if (state.over) events |= EV_END;
  return events;
}

/** A survey pulse from the ship: a visual sweep that also charts sites in a wide ring. */
export function scanPulse(state) {
  if (state.over || state.hazard || state.fuel < 3) return false;
  state.fuel -= 3;
  state.scanPulse = 1.1;
  let found = 0;
  for (const s of SITES) {
    if (!state.sites[s.id].charted && Math.hypot(s.x - state.ship.x, s.y - state.ship.y) < 300) {
      state.sites[s.id].charted = true;
      found += 1;
    }
  }
  log(state, found > 0 ? `Long-range pulse (3 fuel): ${found} new site${found > 1 ? 's' : ''} charted.` : 'Long-range pulse (3 fuel): nothing new within reach.', 'note');
  return true;
}
