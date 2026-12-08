import { RANKS, RANK_VALUES, SUITS, SUIT_ORDER } from './constants.js';

/**
 * Creates a standard 52-card deck without mutating any external state.
 * @returns {Array<{id: string, suit: string, rank: string, value: number}>}
 */
export function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        value: RANK_VALUES[rank],
      });
    }
  }
  return deck;
}

/**
 * Sorts a hand of cards by suit (with optional trump suit placed first) and ascending rank.
 * @param {Array} hand
 * @param {string|null} trumpSuit
 * @returns {Array}
 */
export function sortHand(hand, trumpSuit = null) {
  return [...hand].sort((a, b) => {
    if (trumpSuit) {
      if (a.suit === trumpSuit && b.suit !== trumpSuit) return -1;
      if (b.suit === trumpSuit && a.suit !== trumpSuit) return 1;
    }
    if (a.suit !== b.suit) {
      return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    }
    return a.value - b.value;
  });
}

/**
 * Validates that a set of card collections contains no duplicate card IDs.
 * @param {Array<Array>} cardGroups
 * @returns {{ valid: boolean, totalCards: number, uniqueCount: number }}
 */
export function validateUniqueCards(cardGroups) {
  const seen = new Set();
  let totalCards = 0;

  for (const group of cardGroups) {
    for (const card of group) {
      totalCards += 1;
      seen.add(card.id);
    }
  }

  return {
    valid: seen.size === totalCards,
    totalCards,
    uniqueCount: seen.size,
  };
}
