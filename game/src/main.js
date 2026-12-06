// Orison Drift — boot and the one loop. The world advances in fixed 1/60 s
// steps; the renderer paints the canvas; this file owns the DOM around it:
// the resource bar, the mission and site cards, the discovery log, and the
// title, hazard and end overlays.
//
// ?seed=N fixes the starfield. ?shot=map|planet|end (with &seed=N) stages
// that scene from the real rules instead of running the loop, paints it and
// sets window.__shotReady for a screenshot.

import { BEACON_TOTAL, KIND_STYLE, SITES, START, STEP, TRADE } from './config.js';
import { createWorld, siteById, setCourse, setCoursePoint, stepWorld, surveyDocked, digDocked, refit, patch, scanPulse, answerHazard, EV_ARRIVE, EV_END } from './world.js';
import { createRenderer } from './render.js';
import { createInput, ACT_SURVEY, ACT_REFIT, ACT_PATCH, ACT_SCAN, ACT_PAUSE, ACT_SOUND, ACT_CONFIRM } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const $ = (id) => document.getElementById(id);
const canvas = $('game');
const status = $('status');
const world = createWorld();
const state = world.state;
window.__orison = { state }; // a handle for play-test scripts and curious players
const renderer = createRenderer(canvas);
const audio = createAudio();

let screen = 'title'; // title | play | paused | end
let lastHud = '';
let lastLogCount = -1;
let lastDocked = undefined;
let lastHazard = undefined;

function announce(msg) { status.textContent = msg; }

/* ---------------- HUD ---------------- */

function syncHud() {
  const key = [state.fuel, state.hull, state.salvage, state.data, state.beacons, state.sol, screen].join('|');
  if (key === lastHud) return;
  lastHud = key;
  $('fuel').textContent = String(Math.ceil(state.fuel));
  $('hull').textContent = String(Math.ceil(state.hull));
  $('salvage').textContent = String(state.salvage);
  $('data').textContent = String(state.data);
  $('beacons').textContent = `${state.beacons} / ${BEACON_TOTAL}`;
  $('sol').textContent = String(state.sol);
  $('fuelbar').firstElementChild.style.width = `${(state.fuel / START.fuelMax) * 100}%`;
  $('hullbar').firstElementChild.style.width = `${(state.hull / START.hullMax) * 100}%`;
  $('fuelbar').classList.toggle('low', state.fuel < 25);
  $('hullbar').classList.toggle('low', state.hull < 30);
  const row = $('beaconrow');
  if (row.childElementCount !== BEACON_TOTAL) {
    row.innerHTML = '';
    for (let i = 0; i < BEACON_TOTAL; i += 1) {
      const d = document.createElement('div');
      d.className = 'pip';
      d.textContent = '◆';
      row.appendChild(d);
    }
  }
  [...row.children].forEach((el, i) => el.classList.toggle('on', i < state.beacons));
}

function syncLog() {
  if (state.log.length === lastLogCount) return;
  lastLogCount = state.log.length;
  const box = $('log');
  box.innerHTML = '';
  for (const e of [...state.log].reverse()) {
    const div = document.createElement('div');
    div.className = `entry ${e.kind === 'note' ? '' : e.kind}`;
    const t = document.createElement('div');
    t.className = 't';
    t.textContent = e.text;
    const m = document.createElement('div');
    m.className = 'm';
    m.textContent = `SOL ${e.sol}`;
    div.append(t, m);
    box.appendChild(div);
  }
  box.scrollTop = 0;
}

/* ---------------- site card ---------------- */

function actionButton(label, fn, opts = {}) {
  const b = document.createElement('button');
  b.className = `btn${opts.primary ? ' primary' : ''}`;
  b.textContent = label;
  b.disabled = !!opts.disabled;
  b.addEventListener('click', () => { audio.unlock(); fn(); syncAll(true); });
  return b;
}

function syncSiteCard(force = false) {
  if (!force && state.docked === lastDocked && state.hazard === lastHazard) return;
  lastDocked = state.docked;
  lastHazard = state.hazard;
  const actions = $('siteactions');
  actions.innerHTML = '';
  if (!state.docked) {
    const target = state.course ? (state.course.siteId ? siteById(state.course.siteId).name : 'open drift') : null;
    $('sitekind').textContent = 'IN FLIGHT';
    $('sitename').textContent = target ? `Bound for ${target}` : 'Drifting';
    $('sitesub').textContent = state.course ? 'Autopilot engaged — fuel burning by the league.' : 'No course laid. Click a site on the chart.';
    $('sitebody').textContent = 'The Orison holds her heading. Survey, refit and patch from here, or click the chart to change course.';
    $('sitetags').innerHTML = '';
  } else {
    const site = siteById(state.docked);
    const rec = state.sites[site.id];
    $('sitekind').textContent = 'NOW DOCKED';
    $('sitename').textContent = site.name;
    $('sitesub').textContent = `${KIND_STYLE[site.kind].label} · ${rec.surveyed ? 'surveyed' : 'awaiting survey'}`;
    $('sitebody').textContent = rec.surveyed ? site.discovery : site.blurb;
    const tags = [];
    if (site.beacon) tags.push(`<span class="tag ${rec.surveyed ? 'done' : 'beacon'}">${rec.surveyed ? 'BEACON RECOVERED' : 'DAWN BEACON HERE'}</span>`);
    if (rec.surveyed) tags.push('<span class="tag done">CHARTED</span>');
    if (site.freeRefuel) tags.push('<span class="tag">FREE REFUEL</span>');
    if (site.scoop) tags.push('<span class="tag">FUEL SCOOP</span>');
    $('sitetags').innerHTML = tags.join('');
    if (!rec.surveyed) {
      actions.appendChild(actionButton(`Survey ${site.name} (E) · 4 fuel`, () => doSurvey(), { primary: true, disabled: state.fuel < 4 }));
    }
    if (site.dig && rec.surveyed && !rec.dug) {
      actions.appendChild(actionButton(site.dig.label, () => { if (digDocked(state)) audio.survey(); }));
    }
  }
  actions.appendChild(actionButton(`Refit fuel (F) · ${TRADE.refit.salvage} salvage`, () => doRefit(), { disabled: state.salvage < TRADE.refit.salvage || state.fuel >= START.fuelMax }));
  actions.appendChild(actionButton(`Patch hull (G) · ${TRADE.patch.salvage} salvage`, () => doPatch(), { disabled: state.salvage < TRADE.patch.salvage || state.hull >= START.hullMax }));
  actions.appendChild(actionButton('Survey pulse (Q) · 3 fuel', () => { if (scanPulse(state)) audio.course(); }, { disabled: state.fuel < 3 }));
}

function syncHazard() {
  const hz = $('hazard');
  if (!state.hazard) { hz.classList.add('hidden'); return; }
  hz.classList.remove('hidden');
  $('hazardtitle').textContent = state.hazard.hazard.title;
  $('hazardtext').textContent = state.hazard.hazard.text;
  const btns = $('hazardbtns');
  btns.innerHTML = '';
  state.hazard.hazard.choices.forEach((c, i) => {
    btns.appendChild(actionButton(c.label, () => { answerHazard(state, i); audio.survey(); syncAll(true); }, { primary: i === 0 }));
  });
}

function syncAll(force = false) {
  syncHud();
  syncLog();
  syncSiteCard(force);
  syncHazard();
}

/* ---------------- actions with sound ---------------- */

function doSurvey() {
  const s = surveyDocked(state);
  if (s === 'beacon') audio.beacon();
  else if (s === 'survey') audio.survey();
  else if (s === 'hazard') audio.hazard();
}
function doRefit() { if (refit(state)) audio.trade(); }
function doPatch() { if (patch(state)) audio.trade(); }

/* ---------------- screens ---------------- */

function showEnd() {
  screen = 'end';
  $('endscreen').classList.remove('hidden');
  $('endkicker').textContent = state.won ? 'SURVEY COMPLETE' : 'THE ORISON IS LOST';
  $('endtitle').innerHTML = state.won ? 'THE EXPANSE, <span>CHARTED</span>' : 'ADRIFT IN <span>THE DARK</span>';
  $('endstory').textContent = state.endReason;
  const charted = SITES.filter((s) => state.sites[s.id].charted).length;
  $('endstats').innerHTML = [
    ['BEACONS', `${state.beacons} / ${BEACON_TOTAL}`],
    ['SITES CHARTED', `${charted} / ${SITES.length}`],
    ['SOLS FLOWN', String(state.sol)],
    ['SALVAGE BANKED', String(state.salvage)],
    ['DATA RECOVERED', String(state.data)],
    ['HULL', `${Math.ceil(state.hull)} / ${START.hullMax}`],
  ].map(([k, v]) => `<div class="col"><b>${k}</b>${v}</div>`).join('');
  audio.end(state.won);
  announce(state.won ? 'Survey complete. All seven beacons recovered.' : 'The Orison is lost.');
}

function startPlay() {
  $('title').classList.add('hidden');
  $('endscreen').classList.add('hidden');
  screen = 'play';
  audio.unlock();
  announce('The survey begins. Seven beacons to recover.');
}

$('startbtn').addEventListener('click', startPlay);
$('againbtn').addEventListener('click', () => window.location.reload());
$('soundbtn').addEventListener('click', () => {
  const on = audio.toggle();
  $('soundbtn').textContent = on ? '♪ Sound on' : '♪ Sound off';
});
$('pausebtn').addEventListener('click', () => togglePause());

function togglePause() {
  if (screen === 'play') { screen = 'paused'; $('pausebtn').textContent = '▶ Resume'; announce('Paused.'); }
  else if (screen === 'paused') { screen = 'play'; $('pausebtn').textContent = '❚❚ Pause'; announce('Flying again.'); }
}

/* ---------------- click to fly ---------------- */

function onMapClick(px, py) {
  if (screen !== 'play') return;
  audio.unlock();
  const p = renderer.toLogical(px, py);
  let best = null;
  let bestDist = 46;
  for (const s of SITES) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < bestDist) { best = s; bestDist = d; }
  }
  if (best) {
    if (setCourse(state, best)) { audio.course(); announce(`Course laid for ${best.name}.`); }
    else if (state.docked === best.id) announce(`Already docked at ${best.name}.`);
  } else if (setCoursePoint(state, p.x, p.y)) {
    audio.course();
    announce('Course laid for open drift.');
  }
  syncAll(true);
}

/* ---------------- shot mode ---------------- */

if (shot) {
  const staged = stageShot(shot, world);
  $('title').classList.add('hidden');
  if (staged === 'end' && state.over) showEnd();
  else screen = 'play';
  syncAll(true);
  let painted = 0;
  const paint = (now) => {
    renderer.draw(state, now || 0);
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  };
  requestAnimationFrame(paint);
} else {
  /* ---------------- live loop ---------------- */
  const input = createInput(canvas, onMapClick);
  let acc = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min((now - last) / 1000, 0.25);
    last = now;

    const acts = input.takeActions();
    if (acts & ACT_SOUND) $('soundbtn').click();
    if (screen === 'title' && (acts & ACT_CONFIRM)) startPlay();
    else if (screen === 'end' && (acts & ACT_CONFIRM)) window.location.reload();
    else if (acts & ACT_PAUSE && (screen === 'play' || screen === 'paused')) togglePause();

    if (screen === 'play' && !state.hazard) {
      if (acts & ACT_SURVEY) doSurvey();
      if (acts & ACT_REFIT) doRefit();
      if (acts & ACT_PATCH) doPatch();
      if (acts & ACT_SCAN && scanPulse(state)) audio.course();
      while (acc >= STEP) {
        const ev = stepWorld(state, STEP, input.thrust());
        if (ev & EV_ARRIVE) audio.arrive();
        if (ev & EV_END) { showEnd(); break; }
        acc -= STEP;
      }
    } else {
      acc = 0;
    }
    syncAll();
    renderer.draw(state, now);
  }
  announce('Orison Drift. Press Space or choose Begin the Survey to start.');
  requestAnimationFrame(frame);
}
