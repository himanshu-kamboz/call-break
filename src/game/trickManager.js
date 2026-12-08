import { PLAYER_COUNT } from './constants.js';
import { compareCards, isValidCardPlay } from './gameRules.js';

/**
 * Determines the winning player index for a trick given the trump suit.
 * - Highest card of the leading suit wins unless trump is played.
 * - Highest trump card wins when one or more trump cards are played.
 *
 * @param {Array<{playerIndex: number, card: Object}>} trick
 * @param {string} trumpSuit
 * @returns {number} Winning player index
 */
export function determineTrickWinner(trick, trumpSuit) {
  if (!Array.isArray(trick) || trick.length === 0) {
    throw new Error('Cannot determine winner of an empty trick.');
  }

  const leadSuit = trick[0].card.suit;
  let winningEntry = trick[0];

  for (let i = 1; i < trick.length; i += 1) {
    const candidate = trick[i];
    if (compareCards(candidate.card, winningEntry.card, leadSuit, trumpSuit) > 0) {
      winningEntry = candidate;
    }
  }

  return winningEntry.playerIndex;
}

/**
 * Validates and plays a card from a player's hand into the current trick.
 * Returns updated hand, updated trick, and the played card without mutating inputs.
 *
 * @param {Array} hand
 * @param {Array} currentTrick
 * @param {number} playerIndex
 * @param {string} cardId
 * @returns {{ updatedHand: Array, updatedTrick: Array, playedCard: Object }}
 */
export function playCardInTrick(hand, currentTrick, playerIndex, cardId) {
  if (currentTrick.length >= PLAYER_COUNT) {
    throw new Error('Current trick already has 4 cards.');
  }

  const card = hand.find((c) => c.id === cardId);
  const validation = isValidCardPlay(card, hand, currentTrick);
  if (!validation.valid) {
    throw new Error(validation.reason || 'Illegal card play.');
  }

  const updatedHand = hand.filter((c) => c.id !== cardId);
  const updatedTrick = [...currentTrick, { playerIndex, card }];

  return {
    updatedHand,
    updatedTrick,
    playedCard: card,
  };
}
