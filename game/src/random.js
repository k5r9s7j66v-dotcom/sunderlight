// A seeded generator, so a duel (and a screenshot of one) can be replayed exactly.
export function createRandom(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** A whole number from 0 to count - 1. */
    below: (count) => Math.floor(next() * count),
    /** The list, shuffled in place, Fisher-Yates. */
    shuffle(list) {
      for (let index = list.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(next() * (index + 1));
        const held = list[index];
        list[index] = list[swap];
        list[swap] = held;
      }
      return list;
    },
  };
}

/** A stable small number for a string, used to give each card its own emblem. */
export function hashText(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
