import { FINAL_BID_MIN, MAX_BID, PLAYER_COUNT, TOTAL_TRICKS } from './constants.js';

function roundToTenth(value) {
  return Math.round(value * 10) / 10;
}

/**
 * Calculates a single player's Call Break round score:
 * - If tricksWon >= bid: bid + (tricksWon - bid) * 0.1
 * - If tricksWon < bid: -bid
 *
 * @param {number} bid
 * @param {number} tricksWon
 * @returns {number}
 */
export function calculatePlayerRoundScore(bid, tricksWon) {
  if (!Number.isInteger(bid) || bid < FINAL_BID_MIN || bid > MAX_BID) {
    throw new Error(`Invalid bid ${bid}; must be integer between ${FINAL_BID_MIN} and ${MAX_BID}.`);
  }
  if (!Number.isInteger(tricksWon) || tricksWon < 0 || tricksWon > TOTAL_TRICKS) {
    throw new Error(`Invalid tricksWon ${tricksWon}; must be integer between 0 and ${TOTAL_TRICKS}.`);
  }

  if (tricksWon >= bid) {
    return roundToTenth(bid + (tricksWon - bid) * 0.1);
  }
  return -bid;
}

/**
 * Calculates round scores for all 4 players.
 * @param {Array<number>} bids
 * @param {Array<number>} tricksWon
 * @returns {Array<number>}
 */
export function calculateRoundScores(bids, tricksWon) {
  if (!Array.isArray(bids) || bids.length !== PLAYER_COUNT) {
    throw new Error(`Expected ${PLAYER_COUNT} bids.`);
  }
  if (!Array.isArray(tricksWon) || tricksWon.length !== PLAYER_COUNT) {
    throw new Error(`Expected ${PLAYER_COUNT} trick counts.`);
  }

  return bids.map((bid, idx) => calculatePlayerRoundScore(bid, tricksWon[idx]));
}

/**
 * Adds round scores to cumulative scores with tenth-precision rounding.
 * @param {Array<number>} previousScores
 * @param {Array<number>} roundScores
 * @returns {Array<number>}
 */
export function updateCumulativeScores(previousScores, roundScores) {
  return previousScores.map((prev, idx) => roundToTenth((prev || 0) + (roundScores[idx] || 0)));
}

/**
 * Returns players sorted by cumulative score descending with 1-based rank.
 * @param {Array} players
 * @param {Array<number>} scores
 * @returns {Array}
 */
export function getLeaderboard(players, scores) {
  const entries = players.map((player, idx) => ({
    playerIndex: idx,
    player,
    score: roundToTenth(scores[idx] || 0),
  }));

  entries.sort((a, b) => b.score - a.score);

  let currentRank = 1;
  return entries.map((entry, idx) => {
    if (idx > 0 && entry.score < entries[idx - 1].score) {
      currentRank = idx + 1;
    }
    return {
      ...entry,
      rank: currentRank,
    };
  });
}
