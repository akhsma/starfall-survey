// The screenshot scenes behind ?shot=map|planet|end. Each one plays the real
// rules forward from a fresh world — flying real courses, docking, surveying —
// so the frame is what a real game looks like, and the same seed always gives
// the same frame. No state is faked: every log line and resource figure in a
// shot was produced by the game's own functions.

import { STEP, SITES } from './config.js';
import { answerHazard, digDocked, refit, setCourse, stepWorld, surveyDocked, siteById } from './world.js';

/** Keep the tanks workable on a long staged flight, using the real refit trade. */
function topUp(state) {
  while (state.fuel < 45 && refit(state)) { /* rendered salvage becomes fuel */ }
}

/** Fly to a site on a plotted course, stepping the world until the ship docks. */
function flyTo(state, id, seconds = 40) {
  const site = siteById(id);
  if (state.docked !== id) setCourse(state, site);
  const limit = Math.round(seconds / STEP);
  for (let i = 0; i < limit && state.docked !== id && !state.over; i += 1) {
    stepWorld(state, STEP, { x: 0, y: 0 });
  }
}

function survey(state) {
  surveyDocked(state);
  if (state.hazard) answerHazard(state, 1); // burn clear at Pyrath, cut the band at Nyx
}

export function stageShot(name, world) {
  const state = world.state;
  if (name === 'planet') {
    // A rich mid-game moment: four sites surveyed, the ship docked at Lumenfall
    // with its detail card open and the log full of real discoveries.
    flyTo(state, 'miren-hollow'); survey(state); digDocked(state);
    flyTo(state, 'caltha-verde'); survey(state);
    flyTo(state, 'lumenfall'); survey(state); digDocked(state);
    return 'play';
  }
  if (name === 'end') {
    // The whole survey flown for real: every beacon recovered, the win screen.
    survey(state); // Port Sable first: its harbour reserve fills the tanks
    for (const s of SITES) {
      if (s.id === 'port-sable') continue;
      flyTo(state, s.id);
      survey(state);
      digDocked(state);
      topUp(state);
      if (state.over) break;
    }
    return 'end';
  }
  // map (default): two sites charted, the ship mid-course toward the Nyx
  // Observatory with the route line drawn, resources already changed by
  // real surveys.
  flyTo(state, 'miren-hollow'); survey(state);
  flyTo(state, 'threnody-shoals'); survey(state); digDocked(state);
  setCourse(state, siteById('nyx-observatory'));
  for (let i = 0; i < Math.round(1.3 / STEP); i += 1) stepWorld(state, STEP, { x: 0, y: 0 });
  return 'play';
}
