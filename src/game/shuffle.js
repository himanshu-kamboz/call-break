/**
 * Returns a shuffled copy of the deck using the Fisher-Yates algorithm.
 * Does not mutate the original array.
 *
 * @param {Array} deck
 * @param {() => number} rng - Random generator returning [0, 1)
 * @returns {Array}
 */
export function shuffleDeck(deck, rng = Math.random) {
  const copy = [...deck];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
