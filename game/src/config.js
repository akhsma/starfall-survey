// Orison Drift — every tuning number, colour and site in one place.
// The star map is a fixed 1280x720 logical area; the renderer scales it to the
// stage, so no rule below depends on the screen size. All names, places and
// writing in this file are original to this game.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second at any display rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 11,
  cruiseSpeed: 235,      // units per second on an autopilot course
  thrustSpeed: 265,      // top speed under manual thrust
  arriveRadius: 30,      // within this of a site, the ship docks
  courseFuelPerUnit: 0.045,
  thrustFuelPerSecond: 5.2,
};

export const START = { fuel: 100, fuelMax: 120, hull: 100, hullMax: 100, salvage: 6, data: 0 };

/** Salvage trades, offered anywhere (keys F and G, and buttons on the site card). */
export const TRADE = {
  refit: { salvage: 10, fuel: 25 },
  patch: { salvage: 15, hull: 20 },
};

export const SURVEY_FUEL_COST = 4;

/** One sol of story time passes every this many seconds of travel. */
export const SOL_SECONDS = 9;

/** Site kinds, with the colour each is drawn in. */
export const KIND_STYLE = {
  station:  { color: '#5fd4e6', label: 'STATION' },
  ice:      { color: '#a8dcff', label: 'ICE WORLD' },
  jungle:   { color: '#7fe0a8', label: 'JUNGLE WORLD' },
  shoals:   { color: '#c9ced9', label: 'ASTEROID SHOALS' },
  ocean:    { color: '#6ea8ff', label: 'OCEAN WORLD' },
  forge:    { color: '#f2837a', label: 'FORGE WORLD' },
  ruins:    { color: '#f4b95d', label: 'RUINED ARCHIVE' },
  gas:      { color: '#b79bf0', label: 'GAS GIANT' },
  dark:     { color: '#8f7fe8', label: 'DARK WORLD' },
  far:      { color: '#ffd98a', label: 'FAR WORLD' },
};

/**
 * The ten sites of the Veyra Expanse. Seven hold a Dawn Beacon.
 * yield: what a survey gains. dig: the one-off second action at the site.
 * hazard: a choice offered once, when the site is first surveyed.
 */
export const SITES = [
  {
    id: 'port-sable', name: 'Port Sable', kind: 'station', x: 148, y: 386, r: 20, beacon: false,
    blurb: 'A lantern-lit harbour bolted to a hollowed rock — the last roof in the Expanse, and your berth.',
    discovery: 'The harbourmaster chalked your course on the dock wall and wished the chalk luck.',
    yield: { salvage: 0, data: 1 }, freeRefuel: true,
  },
  {
    id: 'miren-hollow', name: 'Miren Hollow', kind: 'ice', x: 306, y: 148, r: 24, beacon: true,
    blurb: 'A cavern world of glass ice that rings, faintly, when the wind crosses its mouths.',
    discovery: 'Under the ice, a choir of frozen bells — each one a ship that sang its name before it froze. The beacon hangs in the largest bell, still warm.',
    yield: { salvage: 8, data: 3 },
    dig: { label: 'Cut ice cores', gain: { salvage: 5, data: 2 }, text: 'Ice cores drilled: nine thousand winters of weather, stacked like pages.' },
  },
  {
    id: 'caltha-verde', name: 'Caltha Verde', kind: 'jungle', x: 566, y: 226, r: 27, beacon: true,
    blurb: 'A jungle world where the trees grow toward the sound of rain, and lean when it lies.',
    discovery: 'The canopy parted around a clearing it had been guarding for a century: the beacon, planted like a seed, had grown a root system of light.',
    yield: { salvage: 6, data: 4 },
    dig: { label: 'Gather rainfruit', gain: { salvage: 7 }, text: 'Rainfruit harvested — it tastes of thunderstorms and keeps for a year.' },
  },
  {
    id: 'threnody-shoals', name: 'Threnody Shoals', kind: 'shoals', x: 428, y: 566, r: 22, beacon: false,
    blurb: 'A slow river of asteroids, each one humming a note a half-tone below its neighbour.',
    discovery: 'No beacon here — but the shoals are paved with the dead: stripped hulls, cold reactors, and salvage beyond counting.',
    yield: { salvage: 14, data: 1 },
    dig: { label: 'Strip the wrecks', gain: { salvage: 11 }, text: 'Wreck-stripping done. Every plate you took had a name etched inside it. You logged them all.' },
  },
  {
    id: 'ossun-deep', name: 'Ossun Deep', kind: 'ocean', x: 652, y: 618, r: 26, beacon: true,
    blurb: 'An ocean world with no floor anyone has found. Things surface here to look at the sky.',
    discovery: 'Something vast rose under the ship and held the beacon up to you in a fin the size of a sail — then waited, politely, to be thanked.',
    yield: { salvage: 7, data: 5 },
    dig: { label: 'Sound the deep', gain: { data: 6 }, text: 'Soundings returned from below the last echo. The deep answered in your own call sign, a day early.' },
  },
  {
    id: 'pyrath-forge', name: 'Pyrath Forge', kind: 'forge', x: 838, y: 452, r: 25, beacon: true,
    blurb: 'A volcanic world that builds mountains the way other worlds build weather: daily, and without asking.',
    discovery: 'The beacon stood in a forge-hall of black glass, mid-casting, as if the world itself had been trying to finish it.',
    yield: { salvage: 9, data: 2 },
    hazard: {
      title: 'The Mountain Clears Its Throat',
      text: 'A vent under the forge-hall lets go. You can ride the blast out on the hull, or burn hard and clear the plume.',
      choices: [
        { label: 'Ride it out (hull −18)', effect: { hull: -18 }, outcome: 'You rode the blast on the hull. The Orison rings like a struck pan — but she holds.' },
        { label: 'Burn clear (fuel −14)', effect: { fuel: -14 }, outcome: 'You burned clear of the plume, watching a new mountain stand up behind you.' },
      ],
    },
  },
  {
    id: 'lumenfall', name: 'Lumenfall', kind: 'ruins', x: 742, y: 148, r: 24, beacon: true,
    blurb: 'The Expanse\u2019s old archive world, ruined politely: every shelf labelled, every light out.',
    discovery: 'In the last lit room, the beacon was keeping the catalogue warm. It had been read to, nightly, for ninety years, by a machine that missed people.',
    yield: { salvage: 5, data: 9 },
    dig: { label: 'Read the catalogue', gain: { data: 7 }, text: 'Catalogue copied: charts of three hundred worlds the Expanse has since misplaced.' },
  },
  {
    id: 'auralis-reach', name: 'Auralis Reach', kind: 'gas', x: 986, y: 566, r: 30, beacon: false,
    blurb: 'A gas giant wearing its storms like slow jewellery. Scoop ships used to queue here for fuel.',
    discovery: 'No beacon — but the upper winds are rich, and the old scoop lanes are still swept clean.',
    yield: { salvage: 3, data: 2 }, scoop: true,
    dig: { label: 'Scoop the winds', gain: { fuel: 30 }, text: 'Tanks topped from the scoop lanes: clean burn, smelling faintly of cinnamon.' },
  },
  {
    id: 'nyx-observatory', name: 'Nyx Observatory', kind: 'dark', x: 1012, y: 318, r: 23, beacon: true,
    blurb: 'A dark world that faces away from every star it owns. Its observatory watches something else.',
    discovery: 'The great telescope was aimed at your ship before you arrived. Under it, the beacon — and a log of your approach, written years ago, in your hand.',
    yield: { salvage: 6, data: 8 },
    hazard: {
      title: 'A Voice on the Survey Band',
      text: 'Something on Nyx is reading your own log back to you, one entry ahead of where you have written. Listen, or cut the band.',
      choices: [
        { label: 'Listen (data +6, hull −6)', effect: { data: 6, hull: -6 }, outcome: 'You listened. It knew the shoals, the deep, the forge. The listening cost the hull a shiver of plating — and taught you plenty.' },
        { label: 'Cut the band (nothing gained)', effect: {}, outcome: 'You cut the band. The silence afterwards had a shape, and the shape was patient.' },
      ],
    },
  },
  {
    id: 'solace-end', name: 'Solace End', kind: 'far', x: 1130, y: 128, r: 24, beacon: true,
    blurb: 'The far shore of the Expanse: a quiet world at the end of every chart, holding the last light.',
    discovery: 'The last beacon stood in a field of white stones, lit, as if it had only just been left — and the field, you counted, holds one stone for every ship that ever came looking.',
    yield: { salvage: 8, data: 6 },
  },
];

export const BEACON_TOTAL = SITES.filter((s) => s.beacon).length;

export const PALETTE = {
  space: '#04070f',
  nebulaA: 'rgba(46,80,140,0.20)',
  nebulaB: 'rgba(94,52,140,0.16)',
  nebulaC: 'rgba(16,90,96,0.15)',
  star: '#dfe9f7',
  route: 'rgba(95,212,230,0.65)',
  ship: '#ffd98a',
  shipBody: '#f4f6fb',
  text: '#e8eef7',
  muted: '#93a3bb',
};

export const FONT = '"Avenir Next","Segoe UI",system-ui,-apple-system,sans-serif';
