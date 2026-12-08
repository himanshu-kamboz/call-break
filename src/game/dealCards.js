import {
  CARDS_PER_PLAYER,
  FIRST_DEAL_COUNT,
  PLAYER_COUNT,
  SECOND_DEAL_COUNT,
} from './constants.js';
import { validateUniqueCards } from './deck.js';

/**
 * Deals the initial 5 cards to each of the 4 players from a 52-card deck.
 * Keeps the remaining 32 cards intact in the deck.
 *
 * @param {Array} deck
 * @param {number} playerCount
 * @returns {{ hands: Array<Array>, remainingDeck: Array }}
 */
export function dealFirstFive(deck, playerCount = PLAYER_COUNT) {
  if (!Array.isArray(deck) || deck.length !== 52) {
    throw new Error(`Expected a 52-card deck, received ${deck?.length ?? 0} cards.`);
  }

  const hands = Array.from({ length: playerCount }, () => []);
  let cursor = 0;

  // Deal round-robin one card at a time for realistic dealing
  for (let round = 0; round < FIRST_DEAL_COUNT; round += 1) {
    for (let p = 0; p < playerCount; p += 1) {
      hands[p].push(deck[cursor]);
      cursor += 1;
    }
  }

  const remainingDeck = deck.slice(cursor);
  const check = validateUniqueCards([...hands, remainingDeck]);
  if (!check.valid || check.totalCards !== 52) {
    throw new Error('Card uniqueness validation failed during first deal.');
  }

  return { hands, remainingDeck };
}

/**
 * Deals the remaining 8 cards to each player without reshuffling or altering
 * the first 5 cards. Validates that all 4 players end up with 13 unique cards.
 *
 * @param {Array<Array>} existingHands
 * @param {Array} remainingDeck
 * @returns {{ hands: Array<Array>, remainingDeck: Array }}
 */
export function dealRemainingEight(existingHands, remainingDeck) {
  if (!Array.isArray(existingHands) || existingHands.length !== PLAYER_COUNT) {
    throw new Error(`Expected ${PLAYER_COUNT} existing player hands.`);
  }

  for (let p = 0; p < PLAYER_COUNT; p += 1) {
    if (!Array.isArray(existingHands[p]) || existingHands[p].length !== FIRST_DEAL_COUNT) {
      throw new Error(`Player ${p} must have exactly ${FIRST_DEAL_COUNT} cards before second deal.`);
    }
  }

  const expectedRemaining = PLAYER_COUNT * SECOND_DEAL_COUNT;
  if (!Array.isArray(remainingDeck) || remainingDeck.length !== expectedRemaining) {
    throw new Error(`Expected ${expectedRemaining} remaining cards, received ${remainingDeck?.length ?? 0}.`);
  }

  const hands = existingHands.map((hand) => [...hand]);
  let cursor = 0;

  for (let round = 0; round < SECOND_DEAL_COUNT; round += 1) {
    for (let p = 0; p < PLAYER_COUNT; p += 1) {
      hands[p].push(remainingDeck[cursor]);
      cursor += 1;
    }
  }

  for (let p = 0; p < PLAYER_COUNT; p += 1) {
    if (hands[p].length !== CARDS_PER_PLAYER) {
      throw new Error(`Player ${p} ended with ${hands[p].length} cards instead of ${CARDS_PER_PLAYER}.`);
    }
  }

  const check = validateUniqueCards(hands);
  if (!check.valid || check.totalCards !== 52) {
    throw new Error('Duplicate or missing cards detected after dealing remaining cards.');
  }

  return { hands, remainingDeck: [] };
}
