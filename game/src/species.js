// Lantern Tide species table. Four depth bands, three fish in each.
// Every species carries its own silhouette numbers so fishart.js can draw
// a fish that looks like itself: body depth, tail fork, fin, pattern, glow.

export const BANDS = [
  { id: 'surface', name: 'Surface', top: 0.30, bottom: 0.47, tint: 'rgba(64,180,200,0.10)' },
  { id: 'midwater', name: 'Midwater', top: 0.47, bottom: 0.64, tint: 'rgba(40,120,190,0.10)' },
  { id: 'deep', name: 'The Deep', top: 0.64, bottom: 0.81, tint: 'rgba(30,70,160,0.12)' },
  { id: 'abyss', name: 'Abyss', top: 0.81, bottom: 0.97, tint: 'rgba(20,30,110,0.14)' },
];

export const SPECIES = [
  // Surface: small, quick, cheap. Good for filling a ticket fast.
  { id: 'lantern-sardine', name: 'Lantern Sardine', band: 0, kg: [0.2, 0.6], coins: 9,
    body: '#c8d8e2', belly: '#f2f6f4', fin: '#7fa8b8', pattern: 'stripe', depth: 0.20, tail: 0.5, glow: '#ffe9a3', fight: 0.5 },
  { id: 'moon-mackerel', name: 'Moon Mackerel', band: 0, kg: [0.5, 1.4], coins: 16,
    body: '#5f8fae', belly: '#dfe9ea', fin: '#33566e', pattern: 'bars', depth: 0.24, tail: 0.7, glow: null, fight: 0.8 },
  { id: 'ribbon-gar', name: 'Ribbon Gar', band: 0, kg: [0.8, 2.2], coins: 24,
    body: '#8fb573', belly: '#e6efce', fin: '#4d7038', pattern: 'spots', depth: 0.13, tail: 0.4, glow: null, fight: 1.0, beak: true },
  // Midwater: the working fish of the night market.
  { id: 'copper-bream', name: 'Copper Bream', band: 1, kg: [1.0, 3.0], coins: 30,
    body: '#c47b4a', belly: '#f0d3ae', fin: '#8a4f28', pattern: 'scales', depth: 0.42, tail: 0.5, glow: null, fight: 1.1 },
  { id: 'velvet-bass', name: 'Velvet Bass', band: 1, kg: [1.6, 4.5], coins: 44,
    body: '#4a5d8a', belly: '#c9d4e8', fin: '#2c3a5c', pattern: 'stripe', depth: 0.34, tail: 0.6, glow: null, fight: 1.4 },
  { id: 'glass-eel', name: 'Glass Eel', band: 1, kg: [0.6, 1.8], coins: 52,
    body: '#b9d9d2', belly: '#eef7f2', fin: '#6fa393', pattern: 'plain', depth: 0.10, tail: 0.2, glow: '#b8fff0', fight: 1.2, eel: true },
  // The Deep: heavy, stubborn, worth the line risk.
  { id: 'ember-snapper', name: 'Ember Snapper', band: 2, kg: [2.5, 6.5], coins: 68,
    body: '#b84a3c', belly: '#f2c4a0', fin: '#7c2c22', pattern: 'bars', depth: 0.38, tail: 0.6, glow: null, fight: 1.8 },
  { id: 'ink-squid', name: 'Ink Squid', band: 2, kg: [1.8, 5.0], coins: 74,
    body: '#6e4a7e', belly: '#cbb3d9', fin: '#452a52', pattern: 'spots', depth: 0.30, tail: 0.3, glow: '#d9a3ff', fight: 1.7, squid: true },
  { id: 'gilded-grouper', name: 'Gilded Grouper', band: 2, kg: [4.0, 9.0], coins: 96,
    body: '#a8842c', belly: '#eed9a3', fin: '#6e5518', pattern: 'scales', depth: 0.46, tail: 0.5, glow: null, fight: 2.1 },
  // Abyss: the fish the chefs whisper about.
  { id: 'abyss-lanternfish', name: 'Abyss Lanternfish', band: 3, kg: [0.9, 2.4], coins: 120,
    body: '#2c3e63', belly: '#5d74a3', fin: '#18263f', pattern: 'plain', depth: 0.36, tail: 0.6, glow: '#8ef2ff', fight: 1.9, lure: true },
  { id: 'pale-oarfish', name: 'Pale Oarfish', band: 3, kg: [5.0, 12.0], coins: 150,
    body: '#d8dde2', belly: '#f4f6f8', fin: '#c46a5a', pattern: 'bars', depth: 0.14, tail: 0.3, glow: null, fight: 2.4, eel: true },
  { id: 'old-mother', name: 'The Old Mother', band: 3, kg: [9.0, 18.0], coins: 260,
    body: '#3d4a42', belly: '#93a894', fin: '#232e28', pattern: 'scales', depth: 0.50, tail: 0.5, glow: '#ffe9a3', fight: 3.0, rare: true },
];

export function speciesInBand(band) {
  return SPECIES.filter((s) => s.band === band);
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
