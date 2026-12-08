import { describe, expect, it } from 'vitest';
import {
  challengeTrump,
  createFirstAuctionState,
  createSecondAuctionState,
  passFirstAuction,
  passSecondAuction,
  raiseTrumpBid,
  selectTrump,
} from '../trumpAuction.js';

describe('First Trump Auction', () => {
  it('requires first bid to be at least 5 and at most 13', () => {
    const auction = createFirstAuctionState(0);
    expect(() => selectTrump(auction, 0, 'hearts', 4)).toThrow();
    expect(() => selectTrump(auction, 0, 'hearts', 14)).toThrow();

    const updated = selectTrump(auction, 0, 'hearts', 5);
    expect(updated.highestBid).toBe(5);
    expect(updated.highestBidder).toBe(0);
    expect(updated.selectedSuit).toBe('hearts');
    expect(updated.currentBidder).toBe(1);
  });

  it('requires subsequent bids to exceed the current highest bid', () => {
    let auction = createFirstAuctionState(0);
    auction = selectTrump(auction, 0, 'hearts', 6);
    expect(() => selectTrump(auction, 1, 'clubs', 6)).toThrow();

    auction = selectTrump(auction, 1, 'clubs', 7);
    expect(auction.highestBid).toBe(7);
    expect(auction.highestBidder).toBe(1);
    expect(auction.selectedSuit).toBe('clubs');
  });

  it('prevents a passed player from re-entering and skips them', () => {
    let auction = createFirstAuctionState(0);
    auction = selectTrump(auction, 0, 'hearts', 5);
    auction = passFirstAuction(auction, 1);
    expect(auction.playerStatus[1].passed).toBe(true);
    expect(auction.currentBidder).toBe(2);

    expect(() => selectTrump(auction, 1, 'clubs', 6)).toThrow();
  });

  it('allows a previous selector to raise their bid while keeping their original suit', () => {
    let auction = createFirstAuctionState(0);
    auction = selectTrump(auction, 0, 'diamonds', 5);
    auction = selectTrump(auction, 1, 'clubs', 6);
    auction = passFirstAuction(auction, 2);
    auction = passFirstAuction(auction, 3);

    expect(auction.currentBidder).toBe(0);
    // Cannot decrease or match current highest
    expect(() => raiseTrumpBid(auction, 0, 6)).toThrow();
    // Cannot re-select a different suit
    expect(() => selectTrump(auction, 0, 'hearts', 7)).toThrow();

    auction = raiseTrumpBid(auction, 0, 7);
    expect(auction.highestBid).toBe(7);
    expect(auction.highestBidder).toBe(0);
    expect(auction.selectedSuit).toBe('diamonds');

    // Player 1 passes -> Player 0 wins
    auction = passFirstAuction(auction, 1);
    expect(auction.status).toBe('completed');
    expect(auction.winner).toBe(0);
    expect(auction.winningSuit).toBe('diamonds');
  });

  it('completes immediately on maximum bid of 13', () => {
    let auction = createFirstAuctionState(0);
    auction = selectTrump(auction, 0, 'hearts', 13);
    expect(auction.status).toBe('completed');
    expect(auction.winner).toBe(0);
    expect(auction.winningSuit).toBe('hearts');
  });

  it('falls back to Spades automatically when all players pass', () => {
    let auction = createFirstAuctionState(0);
    auction = passFirstAuction(auction, 0);
    auction = passFirstAuction(auction, 1);
    auction = passFirstAuction(auction, 2);
    auction = passFirstAuction(auction, 3);

    expect(auction.status).toBe('completed');
    expect(auction.winner).toBeNull();
    expect(auction.winningSuit).toBe('spades');
  });
});

describe('Second Trump Auction', () => {
  it('retains original trump if nobody challenges', () => {
    const first = { status: 'completed', winner: 0, winningSuit: 'hearts', highestBid: 6 };
    let second = createSecondAuctionState(first, 0);

    expect(second.currentBidder).toBe(1);
    second = passSecondAuction(second, 1);
    second = passSecondAuction(second, 2);
    second = passSecondAuction(second, 3);

    expect(second.status).toBe('completed');
    expect(second.winningSuit).toBe('hearts');
    expect(second.winner).toBe(0);
  });

  it('requires minimum bid of 10, max 13, and a new trump suit', () => {
    const first = { status: 'completed', winner: 0, winningSuit: 'hearts', highestBid: 6 };
    let second = createSecondAuctionState(first, 0);

    expect(() => challengeTrump(second, 1, 'clubs', 9)).toThrow();
    expect(() => challengeTrump(second, 1, 'clubs', 14)).toThrow();
    expect(() => challengeTrump(second, 1, 'hearts', 10)).toThrow();

    second = challengeTrump(second, 1, 'clubs', 10);
    expect(second.currentSuit).toBe('clubs');
    expect(second.currentHolder).toBe(1);
    expect(second.highestBid).toBe(10);

    // Next challenger must bid >= 11 and choose a suit other than clubs
    expect(() => challengeTrump(second, 2, 'spades', 10)).toThrow();
    second = challengeTrump(second, 2, 'spades', 11);
    second = passSecondAuction(second, 3);
    second = passSecondAuction(second, 0);
    second = passSecondAuction(second, 1);

    expect(second.status).toBe('completed');
    expect(second.winningSuit).toBe('spades');
    expect(second.winner).toBe(2);
    expect(second.highestBid).toBe(11);
  });
});
