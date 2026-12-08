import {
  DEFAULT_TRUMP_SUIT,
  FIRST_AUCTION_MIN_BID,
  MAX_BID,
  PLAYER_COUNT,
  SECOND_AUCTION_MIN_BID,
} from './constants.js';
import { isValidSuit } from './gameRules.js';

function findNextActivePlayer(playerStatus, fromIndex) {
  for (let offset = 1; offset <= PLAYER_COUNT; offset += 1) {
    const idx = (fromIndex + offset) % PLAYER_COUNT;
    if (!playerStatus[idx].passed) {
      return idx;
    }
  }
  return null;
}

function findNextSecondAuctionChallenger(playerPassed, currentHolder, fromIndex) {
  for (let offset = 1; offset <= PLAYER_COUNT; offset += 1) {
    const idx = (fromIndex + offset) % PLAYER_COUNT;
    if (idx !== currentHolder && !playerPassed[idx]) {
      return idx;
    }
  }
  return null;
}

/**
 * Creates the initial state for the First Trump Auction (5-card phase).
 * @param {number} startingPlayer
 */
export function createFirstAuctionState(startingPlayer = 0) {
  return {
    status: 'in_progress',
    highestBid: 0,
    highestBidder: null,
    selectedSuit: null,
    winningSuit: DEFAULT_TRUMP_SUIT,
    winner: null,
    currentBidder: startingPlayer,
    playerStatus: Array.from({ length: PLAYER_COUNT }, () => ({
      passed: false,
      hasBid: false,
      suit: null,
      bid: 0,
    })),
    history: [],
  };
}

/**
 * Returns the minimum legal bid for the first auction given its current state.
 * @param {Object} auction
 * @returns {number}
 */
export function getFirstAuctionMinBid(auction) {
  return auction.highestBid === 0
    ? FIRST_AUCTION_MIN_BID
    : auction.highestBid + 1;
}

function finalizeFirstAuction(auction) {
  const hasWinner = auction.highestBidder !== null;
  return {
    ...auction,
    status: 'completed',
    winner: hasWinner ? auction.highestBidder : null,
    winningSuit: hasWinner ? auction.selectedSuit : DEFAULT_TRUMP_SUIT,
    currentBidder: null,
  };
}

/**
 * Processes a player selecting a trump suit for the first time in the first auction.
 */
export function selectTrump(auction, playerIndex, suit, bid) {
  if (auction.status !== 'in_progress') {
    throw new Error('First trump auction is already completed.');
  }
  if (playerIndex !== auction.currentBidder) {
    throw new Error(`It is player ${auction.currentBidder}'s turn, not player ${playerIndex}.`);
  }

  const player = auction.playerStatus[playerIndex];
  if (!player || player.passed) {
    throw new Error('A player who has passed cannot re-enter the first auction.');
  }
  if (player.hasBid) {
    throw new Error('Player has already selected a suit; use raiseTrumpBid to raise.');
  }
  if (!isValidSuit(suit)) {
    throw new Error(`Invalid trump suit: ${suit}`);
  }
  if (!Number.isInteger(bid)) {
    throw new Error('Bid must be an integer.');
  }

  const minBid = getFirstAuctionMinBid(auction);
  if (bid < minBid || bid > MAX_BID) {
    throw new Error(`Bid must be between ${minBid} and ${MAX_BID}.`);
  }

  const nextStatus = auction.playerStatus.map((p, idx) =>
    idx === playerIndex ? { ...p, hasBid: true, suit, bid } : p
  );

  const updated = {
    ...auction,
    highestBid: bid,
    highestBidder: playerIndex,
    selectedSuit: suit,
    playerStatus: nextStatus,
    history: [...auction.history, { playerIndex, action: 'select', suit, bid }],
  };

  const activeCount = nextStatus.filter((p) => !p.passed).length;
  if (bid === MAX_BID || activeCount === 1) {
    return finalizeFirstAuction(updated);
  }

  return {
    ...updated,
    currentBidder: findNextActivePlayer(nextStatus, playerIndex),
  };
}

/**
 * Processes an existing bidder raising their bid while keeping their original suit.
 */
export function raiseTrumpBid(auction, playerIndex, bid) {
  if (auction.status !== 'in_progress') {
    throw new Error('First trump auction is already completed.');
  }
  if (playerIndex !== auction.currentBidder) {
    throw new Error(`It is player ${auction.currentBidder}'s turn, not player ${playerIndex}.`);
  }

  const player = auction.playerStatus[playerIndex];
  if (!player || player.passed) {
    throw new Error('A passed player cannot raise.');
  }
  if (!player.hasBid || !player.suit) {
    throw new Error('Player must select a trump suit before raising.');
  }
  if (auction.highestBidder === playerIndex) {
    throw new Error('Current highest bidder cannot raise against themselves.');
  }
  if (!Number.isInteger(bid)) {
    throw new Error('Bid must be an integer.');
  }

  const minBid = Math.max(auction.highestBid + 1, player.bid + 1);
  if (bid < minBid || bid > MAX_BID) {
    throw new Error(`Raised bid must be between ${minBid} and ${MAX_BID}.`);
  }

  const nextStatus = auction.playerStatus.map((p, idx) =>
    idx === playerIndex ? { ...p, bid } : p
  );

  const updated = {
    ...auction,
    highestBid: bid,
    highestBidder: playerIndex,
    selectedSuit: player.suit,
    playerStatus: nextStatus,
    history: [...auction.history, { playerIndex, action: 'raise', suit: player.suit, bid }],
  };

  if (bid === MAX_BID) {
    return finalizeFirstAuction(updated);
  }

  return {
    ...updated,
    currentBidder: findNextActivePlayer(nextStatus, playerIndex),
  };
}

/**
 * Processes a pass in the first trump auction.
 */
export function passFirstAuction(auction, playerIndex) {
  if (auction.status !== 'in_progress') {
    throw new Error('First trump auction is already completed.');
  }
  if (playerIndex !== auction.currentBidder) {
    throw new Error(`It is player ${auction.currentBidder}'s turn, not player ${playerIndex}.`);
  }
  if (auction.playerStatus[playerIndex].passed) {
    throw new Error('Player has already passed.');
  }

  const nextStatus = auction.playerStatus.map((p, idx) =>
    idx === playerIndex ? { ...p, passed: true } : p
  );

  const updated = {
    ...auction,
    playerStatus: nextStatus,
    history: [...auction.history, { playerIndex, action: 'pass', suit: null, bid: 0 }],
  };

  const activePlayers = nextStatus
    .map((p, idx) => ({ ...p, idx }))
    .filter((p) => !p.passed);

  // All 4 passed -> automatic Spades fallback
  if (activePlayers.length === 0) {
    return finalizeFirstAuction(updated);
  }

  // Only 1 active player remains and they already hold the highest bid -> they win
  if (
    activePlayers.length === 1 &&
    updated.highestBidder !== null &&
    activePlayers[0].idx === updated.highestBidder
  ) {
    return finalizeFirstAuction(updated);
  }

  return {
    ...updated,
    currentBidder: findNextActivePlayer(nextStatus, playerIndex),
  };
}

/**
 * Explicitly completes the first auction (applying Spades fallback if no bidder).
 */
export function completeFirstAuction(auction) {
  if (auction.status === 'completed') {
    return auction;
  }
  return finalizeFirstAuction(auction);
}

/**
 * Creates the initial state for the Second Trump Auction (13-card phase).
 * @param {Object} firstAuction
 * @param {number} startingPlayer
 */
export function createSecondAuctionState(firstAuction, startingPlayer = 0) {
  const initialSuit = firstAuction?.winningSuit || DEFAULT_TRUMP_SUIT;
  const initialWinner = firstAuction?.winner ?? null;
  const firstChallenger =
    initialWinner !== null ? (initialWinner + 1) % PLAYER_COUNT : startingPlayer;

  return {
    status: 'in_progress',
    initialSuit,
    initialWinner,
    currentSuit: initialSuit,
    currentHolder: initialWinner,
    highestBid: 0,
    winningSuit: initialSuit,
    winner: initialWinner,
    currentBidder: firstChallenger,
    playerPassed: Array(PLAYER_COUNT).fill(false),
    history: [],
  };
}

/**
 * Returns the minimum challenge bid for the second auction.
 * @param {Object} auction
 * @returns {number}
 */
export function getSecondAuctionMinBid(auction) {
  return auction.highestBid === 0
    ? SECOND_AUCTION_MIN_BID
    : auction.highestBid + 1;
}

function finalizeSecondAuction(auction) {
  return {
    ...auction,
    status: 'completed',
    winningSuit: auction.currentSuit,
    winner: auction.currentHolder,
    currentBidder: null,
  };
}

/**
 * Challenges the existing trump suit in the second trump auction.
 */
export function challengeTrump(auction, playerIndex, suit, bid) {
  if (auction.status !== 'in_progress') {
    throw new Error('Second trump auction is already completed.');
  }
  if (playerIndex !== auction.currentBidder) {
    throw new Error(`It is player ${auction.currentBidder}'s turn, not player ${playerIndex}.`);
  }
  if (auction.playerPassed[playerIndex]) {
    throw new Error('Player has already passed in the second auction.');
  }
  if (playerIndex === auction.currentHolder) {
    throw new Error('Current trump holder cannot challenge their own trump.');
  }
  if (!isValidSuit(suit)) {
    throw new Error(`Invalid trump suit: ${suit}`);
  }
  if (suit === auction.currentSuit) {
    throw new Error(`Challenger must select a new trump suit different from ${auction.currentSuit}.`);
  }
  if (!Number.isInteger(bid)) {
    throw new Error('Challenge bid must be an integer.');
  }

  const minBid = getSecondAuctionMinBid(auction);
  if (bid < minBid || bid > MAX_BID) {
    throw new Error(`Challenge bid must be between ${minBid} and ${MAX_BID}.`);
  }

  const updated = {
    ...auction,
    currentSuit: suit,
    currentHolder: playerIndex,
    highestBid: bid,
    history: [...auction.history, { playerIndex, action: 'challenge', suit, bid }],
  };

  const nextChallenger = findNextSecondAuctionChallenger(
    updated.playerPassed,
    playerIndex,
    playerIndex
  );

  if (bid === MAX_BID || nextChallenger === null) {
    return finalizeSecondAuction(updated);
  }

  return {
    ...updated,
    currentBidder: nextChallenger,
  };
}

/**
 * Passes the opportunity to challenge in the second trump auction.
 */
export function passSecondAuction(auction, playerIndex) {
  if (auction.status !== 'in_progress') {
    throw new Error('Second trump auction is already completed.');
  }
  if (playerIndex !== auction.currentBidder) {
    throw new Error(`It is player ${auction.currentBidder}'s turn, not player ${playerIndex}.`);
  }
  if (auction.playerPassed[playerIndex]) {
    throw new Error('Player has already passed.');
  }

  const nextPassed = auction.playerPassed.map((passed, idx) =>
    idx === playerIndex ? true : passed
  );

  const updated = {
    ...auction,
    playerPassed: nextPassed,
    history: [...auction.history, { playerIndex, action: 'pass', suit: null, bid: 0 }],
  };

  const nextChallenger = findNextSecondAuctionChallenger(
    nextPassed,
    updated.currentHolder,
    playerIndex
  );

  if (nextChallenger === null) {
    return finalizeSecondAuction(updated);
  }

  return {
    ...updated,
    currentBidder: nextChallenger,
  };
}

/**
 * Explicitly completes the second trump auction.
 */
export function completeSecondAuction(auction) {
  if (auction.status === 'completed') {
    return auction;
  }
  return finalizeSecondAuction(auction);
}
