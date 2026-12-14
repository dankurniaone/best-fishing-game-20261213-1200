// MOONWELL data: the flooded clock tower, layer by layer.

export const SHAFT = { left: 330, right: 950, surface: 148, floor: 742, maxDepth: 60 };

export const LAYERS = [
  { name: 'Sunlit Steps', from: 0, to: 12, tint: '#1d6f7a', murk: 0.0 },
  { name: 'Bell Gallery', from: 12, to: 26, tint: '#175a74', murk: 0.18 },
  { name: 'The Gearworks', from: 26, to: 42, tint: '#123f63', murk: 0.42 },
  { name: 'Moonwell Deep', from: 42, to: 60, tint: '#0b2447', murk: 0.72 },
];

// One signature fish per layer, plus a rare visitor in the deep.
// value: coins. pull: how hard it fights on the way up (0..1).
export const SPECIES = [
  { id: 'dace', name: 'Stair Dace', layer: 0, size: [18, 30], value: 6, speed: 46, pull: 0.25, color: '#ffd97a', belly: '#fff3cf', shape: 'sleek' },
  { id: 'bell', name: 'Bell Perch', layer: 1, size: [30, 46], value: 16, speed: 38, pull: 0.45, color: '#f2a65a', belly: '#ffe3bd', shape: 'round' },
  { id: 'gear', name: 'Gear Pike', layer: 2, size: [44, 66], value: 34, speed: 52, pull: 0.68, color: '#7fd1a8', belly: '#dff7e8', shape: 'long' },
  { id: 'moon', name: 'Moonwell Eel', layer: 3, size: [58, 88], value: 70, speed: 34, pull: 0.85, color: '#b7a6ff', belly: '#ece7ff', shape: 'eel' },
  { id: 'koi', name: 'Clockwork Koi', layer: 3, size: [40, 54], value: 120, speed: 58, pull: 0.6, color: '#ff8fa3', belly: '#ffe8ec', shape: 'round', rare: true },
];

// Rotating hazards the line must thread past, going down and coming up.
export const GEARS = [
  { x: 470, depth: 19, r: 34, spin: 0.7 },
  { x: 820, depth: 24, r: 28, spin: -0.9 },
  { x: 620, depth: 33, r: 42, spin: 0.55 },
  { x: 420, depth: 45, r: 30, spin: -0.8 },
  { x: 860, depth: 50, r: 36, spin: 0.65 },
];

export const UPGRADES = [
  { id: 'line', key: '1', name: 'Braided Line', cost: 40, blurb: 'tension limit +35%' },
  { id: 'glow', key: '2', name: 'Glow Lure', cost: 35, blurb: 'bite ring +60% wider' },
  { id: 'winch', key: '3', name: 'Brass Winch', cost: 45, blurb: 'reel 40% faster' },
];

export const DAY_SECONDS = 150;
export const QUOTA = 260;

export function depthToY(depth) {
  return SHAFT.surface + (depth / SHAFT.maxDepth) * (SHAFT.floor - SHAFT.surface);
}
export function yToDepth(y) {
  return ((y - SHAFT.surface) / (SHAFT.floor - SHAFT.surface)) * SHAFT.maxDepth;
}
export function layerAt(depth) {
  return LAYERS.find((l) => depth >= l.from && depth < l.to) || LAYERS[LAYERS.length - 1];
}
