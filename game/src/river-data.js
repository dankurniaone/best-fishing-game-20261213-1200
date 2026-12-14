// The river on paper: five pools, the day's hatches, the fly box, the fish.

export const DAY_START = 6;      // 06:00, first light on the water
export const DAY_END = 20;       // 20:00, last spinner fall
export const RIVER_GOAL = 900;   // coins of fish + stamps for a full passport

// Each pool fishes differently. `seams` are the three current lanes the fly
// drifts through, fastest first; the eddy lane runs back upstream.
export const POOLS = [
  {
    id: 'heron', name: 'Heron Riffle', travelMin: 0, mood: 'shallow, honest water',
    seams: [1.15, 0.7, -0.25], clarity: 0.9, sky: ['#ffe3ae', '#9fd8d2'],
    hill: '#3f7d5c', far: '#7fb08a', water: ['#63c2b8', '#17616e'],
    fish: ['rainbow', 'grayling', 'rainbow', 'brown'],
  },
  {
    id: 'mill', name: 'Mill Pool', travelMin: 35, mood: 'slow, deep, old fish',
    seams: [0.65, 0.4, -0.45], clarity: 0.7, sky: ['#ffd9a0', '#8fc9cf'],
    hill: '#356b52', far: '#6f9e7d', water: ['#4fb0ac', '#124f5e'],
    fish: ['brown', 'brown', 'pike', 'rainbow'],
  },
  {
    id: 'alder', name: 'Alder Bend', travelMin: 50, mood: 'shade and falling beetles',
    seams: [0.9, 0.55, -0.35], clarity: 0.8, sky: ['#ffe9bb', '#a5d6c8'],
    hill: '#2e6b4a', far: '#7cab84', water: ['#57b8a6', '#155a5c'],
    fish: ['grayling', 'brown', 'char', 'grayling'],
  },
  {
    id: 'black', name: 'Blackwater', travelMin: 70, mood: 'peat-dark, fish you hear first',
    seams: [0.8, 0.5, -0.6], clarity: 0.45, sky: ['#f7cf9b', '#7fb6bd'],
    hill: '#274f43', far: '#5d8a74', water: ['#2f7d78', '#0b3d47'],
    fish: ['char', 'brown', 'pike', 'char'],
  },
  {
    id: 'stairs', name: 'Salmon Stairs', travelMin: 90, mood: 'white water, running fish',
    seams: [1.45, 0.95, -0.2], clarity: 0.95, sky: ['#ffe7b3', '#93d2d8'],
    hill: '#447c60', far: '#88b28c', water: ['#6cc7bd', '#1a6873'],
    fish: ['salmon', 'rainbow', 'salmon', 'brown'],
  },
];

// What is hatching decides what the fish will look at. `fly` is the match.
export const HATCHES = [
  { from: 6,  to: 9,    name: 'Midge hatch',    fly: 'midge',   note: 'tiny sips in the foam line' },
  { from: 9,  to: 12.5, name: 'Mayfly hatch',   fly: 'mayfly',  note: 'sails up, fish cruising' },
  { from: 12.5, to: 15, name: 'Stonefly crawl', fly: 'stone',   note: 'big bugs off the rocks' },
  { from: 15, to: 18,   name: 'Sedge flutter',  fly: 'sedge',   note: 'skating adults, splashy takes' },
  { from: 18, to: 20.01, name: 'Spinner fall',  fly: 'spinner', note: 'spent wings flat on the film' },
];

export const FLIES = [
  { id: 'midge',   name: 'Black Midge',   size: 20, body: '#2b2b30', wing: '#cfd8dc', price: 0 },
  { id: 'mayfly',  name: 'Olive Mayfly',  size: 14, body: '#7a8c3f', wing: '#e8e4c8', price: 0 },
  { id: 'stone',   name: 'Stonefly Nymph', size: 10, body: '#5a4632', wing: '#a98f68', price: 0 },
  { id: 'sedge',   name: 'Tan Sedge',     size: 12, body: '#b08a4f', wing: '#d9c49a', price: 0 },
  { id: 'spinner', name: 'Rusty Spinner', size: 16, body: '#9c4a2f', wing: '#f2e7d5', price: 0 },
  { id: 'beetle',  name: 'Foam Beetle',   size: 12, body: '#20242a', wing: '#3c4652', price: 45 },
];

export const SPECIES = {
  rainbow: {
    name: 'Rainbow Trout', latin: 'Oncorhynchus mykiss', len: [26, 52], fight: 0.75,
    back: '#4d7d6b', belly: '#f2e8d8', stripe: '#e2607e', spot: '#33503f',
    fin: '#d98a7a', shape: 'trout', priceKg: 34, jumps: 0.8,
  },
  brown: {
    name: 'Brown Trout', latin: 'Salmo trutta', len: [28, 58], fight: 0.85,
    back: '#6b4e2a', belly: '#f4e3bb', stripe: '#b98d4e', spot: '#4a2f1c',
    fin: '#8a5f30', shape: 'trout', priceKg: 42, jumps: 0.35,
  },
  grayling: {
    name: 'Arctic Grayling', latin: 'Thymallus arcticus', len: [24, 44], fight: 0.55,
    back: '#6b7f9e', belly: '#e8eef2', stripe: '#9a6bb5', spot: '#46586e',
    fin: '#c86b8a', shape: 'sail', priceKg: 30, jumps: 0.5,
  },
  char: {
    name: 'Arctic Char', latin: 'Salvelinus alpinus', len: [30, 62], fight: 0.95,
    back: '#3d5a63', belly: '#f6c177', stripe: '#e88a4f', spot: '#f2d8b8',
    fin: '#e2703a', shape: 'trout', priceKg: 52, jumps: 0.45,
  },
  salmon: {
    name: 'Atlantic Salmon', latin: 'Salmo salar', len: [45, 82], fight: 1.25,
    back: '#5d7d8c', belly: '#f4f1e6', stripe: '#b8cdd4', spot: '#33454e',
    fin: '#7d99a6', shape: 'salmon', priceKg: 68, jumps: 0.9,
  },
  pike: {
    name: 'Northern Pike', latin: 'Esox lucius', len: [42, 88], fight: 1.05,
    back: '#5c6e3a', belly: '#e9e4c4', stripe: '#a9b86b', spot: '#e6e2b8',
    fin: '#8a9a4f', shape: 'pike', priceKg: 26, jumps: 0.25,
  },
};

export const GEAR = [
  { id: 'rod',    name: 'Long rod 10 ft',   price: 140, note: 'casts reach the far seam, mends bite harder' },
  { id: 'waders', name: 'Chest waders',     price: 110, note: 'stand deeper: drift runs longer before drag' },
  { id: 'net',    name: 'Wide landing net', price: 90,  note: 'net window nearly doubles' },
  { id: 'box',    name: 'Foam Beetle x6',   price: 45,  note: 'the fly for Alder Bend shade' },
];

export function hatchAt(hour) {
  for (const h of HATCHES) if (hour >= h.from && hour < h.to) return h;
  return HATCHES[HATCHES.length - 1];
}

export function clockLabel(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
