import { describe, expect, it } from 'vitest';
import { createFinalBiddingState, submitFinalBid } from '../bidding.js';
import { RANK_VALUES } from '../constants.js';
import { getValidCards, isValidCardPlay } from '../gameRules.js';
import {
  calculatePlayerRoundScore,
  calculateRoundScores,
  updateCumulativeScores,
} from '../scoring.js';
import { determineTrickWinner } from '../trickManager.js';

function card(suit, rank) {
  return { id: `${suit}-${rank}`, suit, rank, value: RANK_VALUES[rank] };
}

describe('Final Bidding', () => {
  it('enforces bids between 2 and 13 and locks once all 4 players bid', () => {
    let bidding = createFinalBiddingState(0);
    expect(() => submitFinalBid(bidding, 0, 1)).toThrow();
    expect(() => submitFinalBid(bidding, 0, 14)).toThrow();

    bidding = submitFinalBid(bidding, 0, 2);
    bidding = submitFinalBid(bidding, 1, 4);
    bidding = submitFinalBid(bidding, 2, 5);
    expect(bidding.locked).toBe(false);

    bidding = submitFinalBid(bidding, 3, 3);
    expect(bidding.locked).toBe(true);
    expect(bidding.bids).toEqual([2, 4, 5, 3]);
  });
});

describe('Game Rules & Trick Winner', () => {
  it('enforces follow-suit when player holds the leading suit', () => {
    const hand = [card('hearts', '5'), card('hearts', 'K'), card('spades', 'A')];
    const trick = [{ playerIndex: 0, card: card('hearts', '9') }];

    const valid = getValidCards(hand, trick);
    expect(valid.map((c) => c.id)).toEqual(['hearts-5', 'hearts-K']);
    expect(isValidCardPlay(card('spades', 'A'), hand, trick).valid).toBe(false);
    expect(isValidCardPlay(card('hearts', 'K'), hand, trick).valid).toBe(true);
  });

  it('allows any card including trump when void in the leading suit', () => {
    const hand = [card('clubs', '7'), card('spades', '3')];
    const trick = [{ playerIndex: 0, card: card('hearts', '9') }];

    const valid = getValidCards(hand, trick);
    expect(valid).toHaveLength(2);
    expect(isValidCardPlay(card('spades', '3'), hand, trick).valid).toBe(true);
  });

  it('awards trick to highest leading suit when no trump is played', () => {
    const trick = [
      { playerIndex: 0, card: card('hearts', '9') },
      { playerIndex: 1, card: card('hearts', 'K') },
      { playerIndex: 2, card: card('diamonds', 'A') },
      { playerIndex: 3, card: card('hearts', '10') },
    ];
    expect(determineTrickWinner(trick, 'spades')).toBe(1);
  });

  it('awards trick to highest trump card when trump is played', () => {
    const trick = [
      { playerIndex: 0, card: card('hearts', 'A') },
      { playerIndex: 1, card: card('spades', '2') },
      { playerIndex: 2, card: card('spades', '9') },
      { playerIndex: 3, card: card('hearts', 'K') },
    ];
    expect(determineTrickWinner(trick, 'spades')).toBe(2);
  });
});

describe('Scoring System', () => {
  it('computes exact bid, extra tricks (+0.1 each), and failed bid (-bid)', () => {
    expect(calculatePlayerRoundScore(3, 3)).toBe(3.0);
    expect(calculatePlayerRoundScore(3, 4)).toBe(3.1);
    expect(calculatePlayerRoundScore(3, 5)).toBe(3.2);
    expect(calculatePlayerRoundScore(3, 2)).toBe(-3);
  });

  it('maintains accurate cumulative scores across multiple rounds', () => {
    const r1 = calculateRoundScores([3, 4, 2, 4], [3, 5, 2, 3]);
    expect(r1).toEqual([3.0, 4.1, 2.0, -4]);

    let cumulative = updateCumulativeScores([0, 0, 0, 0], r1);
    expect(cumulative).toEqual([3.0, 4.1, 2.0, -4]);

    const r2 = calculateRoundScores([4, 3, 3, 3], [5, 2, 3, 3]);
    expect(r2).toEqual([4.1, -3, 3.0, 3.0]);

    cumulative = updateCumulativeScores(cumulative, r2);
    expect(cumulative).toEqual([7.1, 1.1, 5.0, -1]);
  });
});
