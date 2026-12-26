function unsignedSeed(value) {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new RangeError("Seed must be an unsigned 32-bit integer");
  }
  return value >>> 0;
}

/** Deterministic 32-bit seed derivation for independent effect instances. */
export function deriveSeed(seed, salt) {
  let state = unsignedSeed(seed) ^ 2166136261;
  const text = String(salt);
  for (let i = 0; i < text.length; i++) {
    state ^= text.charCodeAt(i);
    state = Math.imul(state, 16777619) >>> 0;
  }
  return state >>> 0;
}

/** Mulberry32 generator; each instance owns its state and has no global effects. */
export function createSeededRandom(seed) {
  let state = unsignedSeed(seed);
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
