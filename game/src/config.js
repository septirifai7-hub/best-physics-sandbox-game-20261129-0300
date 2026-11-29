// Gravity Workshop — configuration: world size, gravity presets, materials.
// All lengths are pixels, all masses are kilograms-ish, time is seconds.
// One metre is 50 px, so Earth gravity 9.8 m/s^2 is 490 px/s^2.

export const WORLD = {
  width: 1280,
  height: 720,
  groundTop: 648,          // y of the ground surface
  wallThickness: 60,       // invisible side walls sit this far outside the view
  targetLineY: 300,        // build above this line to beat the height challenge
  stepHz: 120,             // fixed physics timestep
  maxSubSteps: 5,          // solver passes per step
  velocityIterations: 6,  // impulse solver passes per step
  positionIterations: 2,  // positional correction passes per step
};

export const GRAVITY = {
  moon:    { name: 'Moon',    g: 1.62 * 50,  label: '1.62 m/s²' },
  earth:   { name: 'Earth',   g: 9.8 * 50,   label: '9.8 m/s²' },
  jupiter: { name: 'Jupiter', g: 24.79 * 50, label: '24.79 m/s²' },
};

export const GRAVITY_ORDER = ['moon', 'earth', 'jupiter'];

export const MATERIALS = {
  wood:   { density: 0.0016, restitution: 0.05, friction: 0.55 },
  crate:  { density: 0.0012, restitution: 0.08, friction: 0.5 },
  ball:   { density: 0.0018, restitution: 0.62, friction: 0.35 },
  wheel:  { density: 0.0022, restitution: 0.25, friction: 0.9 },
  steel:  { density: 0.0032, restitution: 0.12, friction: 0.4 },
  rubber: { density: 0.0014, restitution: 0.45, friction: 0.95 },
};

export const PALETTE = {
  skyTop: '#7ec8ee',
  skyMid: '#bfe6f7',
  skyBottom: '#eef7e0',
  ground: '#8a6b46',
  groundTop: '#5d8a3c',
  groundEdge: '#6e5233',
  targetLine: '#e33d2e',
  toolbarBg: 'rgba(20, 28, 38, 0.88)',
  toolbarText: '#f2f6fa',
  accent: '#ffb020',
};

export const TOOL_DEFS = [
  { id: 'crate',  key: '1', name: 'Crate',  hint: 'drop a wooden crate' },
  { id: 'ball',   key: '2', name: 'Ball',   hint: 'drop a bouncy ball' },
  { id: 'plank',  key: '3', name: 'Plank',  hint: 'drop a long plank' },
  { id: 'wheel',  key: '4', name: 'Wheel',  hint: 'drop a rolling wheel' },
  { id: 'car',    key: '5', name: 'Car',    hint: 'spawn a drivable car' },
  { id: 'tower',  key: '6', name: 'Tower',  hint: 'stack a crate tower' },
  { id: 'bomb',   key: '7', name: 'Bomb',   hint: 'blast everything nearby' },
  { id: 'grab',   key: '8', name: 'Grab',   hint: 'drag bodies around' },
  { id: 'erase',  key: '9', name: 'Erase',  hint: 'remove a body' },
];
