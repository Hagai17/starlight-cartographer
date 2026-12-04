// Starlight Cartographer — configuration: the fiction, the palette, the map.
// Every number here is a design decision: fuel that makes a route a decision,
// survey times that reward going further, a clock that keeps score honest.
export const GAME_TITLE = 'STARLIGHT CARTOGRAPHER';
export const GAME_SUBTITLE = 'Chart the Veyl Reach';
export const WORLD = { width: 5200, height: 3800 };
export const VIEW = { width: 1280, height: 720 };

// Ship handling: thrust you can feel, drift you must respect.
export const SHIP = {
  radius: 14,
  accel: 260,
  turnRate: 3.4,
  maxSpeed: 320,
  drag: 0.12,
  brake: 220,
  thrustFuelPerSecond: 2.2,
  surveyFuelPerSecond: 0,
  hullMax: 100,
  fuelMax: 100,
};

// A survey is a commitment: hold close and slow while the ring fills.
export const SURVEY = {
  range: 110,
  maxSpeed: 55,
  secondsPerSite: 4,
  refuelRate: 9,
  dockRange: 130,
};

export const SCORE = { dataPerSite: 100, bonusAnomaly: 150, orePerSite: 12, timeBonusPerSecond: 2 };

// The Reach, in the order the checklist shows it. required: true counts toward the win.
export const SITE_DEFS = [
  { id: 'kestrel', kind: 'station', name: 'Waystation Kestrel', x: 620, y: 640, radius: 46, color: '#8fd3ff', required: true, blurb: 'Last friendly light before the dark. Fuel and repairs here are free, courtesy of the Cartographers\u2019 Guild.' },
  { id: 'emberdeep', kind: 'gas', name: 'Emberdeep', x: 2450, y: 880, radius: 120, color: '#ff9a3d', required: true, blurb: 'A bruised-orange gas giant. Skim its upper clouds to refill the tanks — the Guild pays in fuel, not questions.' },
  { id: 'veyl', kind: 'terra', name: 'Veyl Prime', x: 3750, y: 700, radius: 88, color: '#4ecb7d', required: true, blurb: 'Blue-green and breathing. Rivers like veins, one continent shaped suspiciously like a hand waving.' },
  { id: 'cindral', kind: 'volcanic', name: 'Cindral', x: 1250, y: 1850, radius: 72, color: '#ff5a3c', required: true, blurb: 'A world mid-eruption, forever. Its lava rivers spell out nothing, but the surveyor swears they rhyme.' },
  { id: 'glaciem', kind: 'ice', name: 'Glaciem', x: 3950, y: 2250, radius: 80, color: '#bfe9ff', required: true, blurb: 'A frozen ocean with a city of pressure ridges. Something under the ice keeps a slow, patient rhythm.' },
  { id: 'thistledown', kind: 'jungle', name: 'Thistledown', x: 950, y: 2950, radius: 84, color: '#7ee081', required: true, blurb: 'A jungle world where the trees grow in spirals and the spores glow amber at dusk. Breathe through the filters.' },
  { id: 'ferrum', kind: 'desert', name: 'Ferrum', x: 2650, y: 2850, radius: 76, color: '#d8a35a', required: true, blurb: 'A desert of iron sand and one impossible thing: a perfect glass crater, a kilometre wide, with no impactor.' },
  { id: 'marrow', kind: 'moon', name: 'Marrow', x: 4350, y: 1500, radius: 58, color: '#c9c2b4', required: true, blurb: 'A hollow moon. The survey ping comes back a half-second late, as if the rock were listening first.' },
  { id: 'longlight', kind: 'wreck', name: 'SS Longlight', x: 3050, y: 3300, radius: 52, color: '#e8b64c', required: true, blurb: 'A generation ship, dark for ninety years. Her log ends mid-sentence: "the stars here are not—".' },
  { id: 'choir', kind: 'anomaly', name: 'The Choir Beacon', x: 1850, y: 2500, radius: 40, color: '#c58cff', required: true, blurb: 'A beacon singing in twelve voices at once, in a key no instrument on the ship can name.' },
  { id: 'whale', kind: 'anomaly', name: 'The Void Whale', x: 760, y: 1250, radius: 44, color: '#6ee7ff', required: false, blurb: 'BONUS — a creature the size of a city, drifting between stars, humming the oldest song in the Reach.' },
];

export const ASTEROID_BELTS = [
  { x: 1900, y: 1400, radius: 420, count: 26 },
  { x: 3400, y: 2700, radius: 380, count: 22 },
  { x: 4600, y: 2600, radius: 300, count: 14 },
];

export const PALETTE = {
  bgTop: '#070a18',
  bgBottom: '#02030a',
  star: '#ffffff',
  hudPanel: 'rgba(5, 10, 22, 0.92)',
  hudBorder: 'rgba(110, 231, 255, 0.35)',
  amber: '#ffb454',
  cyan: '#6ee7ff',
  green: '#7ee081',
  red: '#ff6b5e',
  text: '#dfe9ff',
  dim: '#8fa3c8',
};

export const CONTROLS = [
  ['W / \u2191', 'Thrust'],
  ['A D / \u2190 \u2192', 'Steer'],
  ['S / \u2193', 'Brake'],
  ['E', 'Survey (hold near a site, slow)'],
  ['T', 'Autopilot to target'],
  ['Click', 'Set target site'],
  ['P', 'Pause'],
  ['M', 'Sound on/off'],
  ['R', 'Restart'],
];
