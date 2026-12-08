import { describe, expect, it } from 'vitest';
import { RANKS, SUITS } from '../constants.js';
import { dealFirstFive, dealRemainingEight } from '../dealCards.js';
import { createDeck, validateUniqueCards } from '../deck.js';
import { shuffleDeck } from '../shuffle.js';

describe('Deck & Shuffle', () => {
  it('creates exactly 52 unique cards with all 4 suits and 13 ranks', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(52);

    const check = validateUniqueCards([deck]);
    expect(check.valid).toBe(true);
    expect(check.uniqueCount).toBe(52);

    for (const suit of SUITS) {
      const suitCards = deck.filter((c) => c.suit === suit);
      expect(suitCards).toHaveLength(13);
      expect(suitCards.map((c) => c.rank)).toEqual(RANKS);
    }
  });

  it('shuffles without mutating the original deck or losing cards', () => {
    const original = createDeck();
    const shuffled = shuffleDeck(original);

    expect(original).toHaveLength(52);
    expect(shuffled).toHaveLength(52);
    expect(validateUniqueCards([shuffled]).uniqueCount).toBe(52);
    expect(original[0].id).toBe('spades-2');
    expect(shuffled.map((c) => c.id)).not.toEqual(original.map((c) => c.id));
  });
});

describe('Two-Stage Card Distribution', () => {
  it('deals 5 cards initially per player and keeps 32 cards remaining', () => {
    const deck = shuffleDeck(createDeck());
    const { hands, remainingDeck } = dealFirstFive(deck);

    expect(hands).toHaveLength(4);
    for (const hand of hands) {
      expect(hand).toHaveLength(5);
    }
    expect(remainingDeck).toHaveLength(32);

    const check = validateUniqueCards([...hands, remainingDeck]);
    expect(check.valid).toBe(true);
    expect(check.totalCards).toBe(52);
  });

  it('deals 8 remaining cards per player without altering first 5 cards or duplicating any card', () => {
    const deck = shuffleDeck(createDeck());
    const { hands: initialHands, remainingDeck } = dealFirstFive(deck);
    const snapshotFirstFive = initialHands.map((h) => h.map((c) => c.id));

    const { hands: fullHands, remainingDeck: finalDeck } = dealRemainingEight(
      initialHands,
      remainingDeck
    );

    expect(finalDeck).toHaveLength(0);
    expect(fullHands).toHaveLength(4);

    fullHands.forEach((hand, idx) => {
      expect(hand).toHaveLength(13);
      expect(hand.slice(0, 5).map((c) => c.id)).toEqual(snapshotFirstFive[idx]);
    });

    const check = validateUniqueCards(fullHands);
    expect(check.valid).toBe(true);
    expect(check.uniqueCount).toBe(52);
  });
});
