import { FINAL_BID_MIN, MAX_BID, PLAYER_COUNT } from './constants.js';

/**
 * Creates the initial state for the Final Bidding phase.
 * @param {number} startingPlayer
 */
export function createFinalBiddingState(startingPlayer = 0) {
  return {
    bids: Array(PLAYER_COUNT).fill(null),
    currentBidder: startingPlayer,
    locked: false,
  };
}

/**
 * Validates that a final playing bid is an integer between 2 and 13.
 * @param {number} bid
 * @returns {boolean}
 */
export function isValidFinalBid(bid) {
  return Number.isInteger(bid) && bid >= FINAL_BID_MIN && bid <= MAX_BID;
}

/**
 * Records a player's final bid and advances to the next bidder.
 * Locks bidding once all four players have submitted valid bids.
 *
 * @param {Object} biddingState
 * @param {number} playerIndex
 * @param {number} bid
 * @returns {Object}
 */
export function submitFinalBid(biddingState, playerIndex, bid) {
  if (biddingState.locked) {
    throw new Error('Final bids are already locked.');
  }
  if (playerIndex !== biddingState.currentBidder) {
    throw new Error(`It is player ${biddingState.currentBidder}'s turn to bid.`);
  }
  if (biddingState.bids[playerIndex] !== null) {
    throw new Error(`Player ${playerIndex} has already submitted a final bid.`);
  }
  if (!isValidFinalBid(bid)) {
    throw new Error(`Final bid must be an integer between ${FINAL_BID_MIN} and ${MAX_BID}.`);
  }

  const nextBids = biddingState.bids.map((existing, idx) =>
    idx === playerIndex ? bid : existing
  );

  const allSubmitted = nextBids.every((b) => b !== null);

  return {
    bids: nextBids,
    currentBidder: allSubmitted ? null : (playerIndex + 1) % PLAYER_COUNT,
    locked: allSubmitted,
  };
}
