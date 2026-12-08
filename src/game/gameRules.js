import { SUITS } from './constants.js';

/**
 * Checks whether a suit name is one of the four standard suits.
 * @param {string} suit
 * @returns {boolean}
 */
export function isValidSuit(suit) {
  return SUITS.includes(suit);
}

/**
 * Returns the subset of cards from `hand` that are legal to play given `currentTrick`.
 * - If leading the trick (currentTrick is empty), any card in hand is legal.
 * - Otherwise, the player must follow the leading suit if they hold at least one card of it.
 * - If void in the leading suit, any card in hand (including trump) is legal.
 *
 * @param {Array} hand
 * @param {Array<{playerIndex: number, card: Object}>} currentTrick
 * @returns {Array}
 */
export function getValidCards(hand, currentTrick = []) {
  if (!Array.isArray(hand) || hand.length === 0) {
    return [];
  }

  if (!Array.isArray(currentTrick) || currentTrick.length === 0) {
    return [...hand];
  }

  const leadSuit = currentTrick[0].card.suit;
  const matchingSuitCards = hand.filter((card) => card.suit === leadSuit);

  return matchingSuitCards.length > 0 ? matchingSuitCards : [...hand];
}

/**
 * Validates whether playing `card` from `hand` in `currentTrick` is legal.
 *
 * @param {Object} card
 * @param {Array} hand
 * @param {Array} currentTrick
 * @returns {{ valid: boolean, reason?: string }}
 */
export function isValidCardPlay(card, hand, currentTrick = []) {
  if (!card || !card.id) {
    return { valid: false, reason: 'No card specified.' };
  }

  const cardInHand = hand.find((c) => c.id === card.id);
  if (!cardInHand) {
    return { valid: false, reason: 'Card is not in player hand.' };
  }

  const validCards = getValidCards(hand, currentTrick);
  const isLegal = validCards.some((c) => c.id === card.id);

  if (!isLegal) {
    const leadSuit = currentTrick[0]?.card?.suit;
    return {
      valid: false,
      reason: `Must follow leading suit (${leadSuit}).`,
    };
  }

  return { valid: true };
}

/**
 * Compares two cards in the context of a trick's leading suit and trump suit.
 * Returns > 0 if cardA beats cardB, < 0 if cardB beats cardA, 0 if tied/neither relevant.
 *
 * @param {Object} cardA
 * @param {Object} cardB
 * @param {string} leadSuit
 * @param {string} trumpSuit
 * @returns {number}
 */
export function compareCards(cardA, cardB, leadSuit, trumpSuit) {
  const aIsTrump = cardA.suit === trumpSuit;
  const bIsTrump = cardB.suit === trumpSuit;

  if (aIsTrump && !bIsTrump) return 1;
  if (!aIsTrump && bIsTrump) return -1;
  if (aIsTrump && bIsTrump) return cardA.value - cardB.value;

  const aIsLead = cardA.suit === leadSuit;
  const bIsLead = cardB.suit === leadSuit;

  if (aIsLead && !bIsLead) return 1;
  if (!aIsLead && bIsLead) return -1;
  if (aIsLead && bIsLead) return cardA.value - cardB.value;

  return 0;
}
