import {
  FINAL_BID_MIN,
  MAX_BID,
  RANKS,
  RANK_VALUES,
  SUITS,
} from './constants.js';
import { compareCards, getValidCards } from './gameRules.js';
import { getFirstAuctionMinBid, getSecondAuctionMinBid } from './trumpAuction.js';

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function groupBySuit(hand) {
  const groups = { spades: [], hearts: [], clubs: [], diamonds: [] };
  for (const card of hand) {
    groups[card.suit].push(card);
  }
  for (const suit of SUITS) {
    groups[suit].sort((a, b) => a.value - b.value);
  }
  return groups;
}

function getSuitScore5Cards(cardsInSuit, otherAces) {
  let score = cardsInSuit.length * 1.4 + otherAces * 1.1;
  for (const c of cardsInSuit) {
    if (c.rank === 'A') score += 1.6;
    else if (c.rank === 'K') score += 1.2;
    else if (c.rank === 'Q') score += 0.7;
    else if (c.rank === 'J') score += 0.4;
  }
  return score;
}

function estimateTricksForTrump(hand, trumpSuit, difficulty = 'intermediate') {
  const groups = groupBySuit(hand);
  let expected = 0;

  for (const suit of SUITS) {
    const cards = groups[suit];
    const len = cards.length;
    const ranks = new Set(cards.map((c) => c.rank));

    if (suit === trumpSuit) {
      if (ranks.has('A')) expected += 1;
      if (ranks.has('K') && len >= 2) expected += 0.9;
      if (ranks.has('Q') && len >= 3) expected += 0.75;
      if (ranks.has('J') && len >= 4) expected += 0.5;
      // Extra trumps beyond 3 typically pull tricks
      if (len >= 4) expected += (len - 3) * (difficulty === 'advanced' ? 0.85 : 0.75);
    } else {
      if (ranks.has('A')) expected += len <= 5 ? 0.95 : 0.75;
      if (ranks.has('K') && len >= 2 && len <= 5) expected += 0.75;
      if (ranks.has('Q') && len >= 3 && len <= 5) expected += 0.4;
      // Short suits allow ruffing if we hold trumps
      if (len === 0 && groups[trumpSuit].length >= 2) {
        expected += difficulty === 'advanced' ? 0.9 : 0.7;
      } else if (len === 1 && !ranks.has('A') && groups[trumpSuit].length >= 3) {
        expected += 0.5;
      }
    }
  }

  // Cap ruffing bonus by actual trumps held
  const maxPossible = Math.min(MAX_BID, Math.round(expected));
  return clamp(maxPossible, FINAL_BID_MIN, MAX_BID);
}

/**
 * Decides a bot's action in the First Trump Auction (5-card phase).
 * Only reads the bot's own 5-card hand and public auction state.
 */
export function decideBotFirstAuction({ hand, auction, playerIndex, difficulty = 'intermediate' }) {
  const playerState = auction.playerStatus[playerIndex];
  const minBid = getFirstAuctionMinBid(auction);

  if (minBid > MAX_BID || playerState.passed || auction.highestBidder === playerIndex) {
    return { type: 'pass' };
  }

  const groups = groupBySuit(hand);
  const totalAces = hand.filter((c) => c.rank === 'A').length;

  let bestSuit = 'spades';
  let bestScore = -1;
  for (const suit of SUITS) {
    const otherAces = hand.filter((c) => c.rank === 'A' && c.suit !== suit).length;
    const score = getSuitScore5Cards(groups[suit], otherAces);
    if (score > bestScore) {
      bestScore = score;
      bestSuit = suit;
    }
  }

  // If bot already selected a suit earlier, it must keep that suit when raising
  if (playerState.hasBid && playerState.suit) {
    const committedSuit = playerState.suit;
    const otherAces = hand.filter((c) => c.rank === 'A' && c.suit !== committedSuit).length;
    const committedScore = getSuitScore5Cards(groups[committedSuit], otherAces);

    if (difficulty === 'beginner') {
      return { type: 'pass' };
    }

    const maxWilling =
      difficulty === 'advanced'
        ? Math.floor(clamp(committedScore + 0.5, 5, 8))
        : Math.floor(clamp(committedScore, 5, 7));

    if (committedScore >= 5.6 && minBid <= maxWilling) {
      return { type: 'raise', bid: minBid };
    }
    return { type: 'pass' };
  }

  if (difficulty === 'beginner') {
    const suitCount = groups[bestSuit].length;
    const hasAce = groups[bestSuit].some((c) => c.rank === 'A');
    if (suitCount >= 3 && hasAce && minBid === 5) {
      return { type: 'select', suit: bestSuit, bid: 5 };
    }
    return { type: 'pass' };
  }

  const threshold = difficulty === 'advanced' ? 5.2 + (minBid - 5) * 0.85 : 5.5 + (minBid - 5) * 1.0;
  const maxBidCap = difficulty === 'advanced' ? 8 : 7;

  if (bestScore >= threshold && minBid <= maxBidCap) {
    const targetBid = clamp(minBid, 5, maxBidCap);
    return { type: 'select', suit: bestSuit, bid: targetBid };
  }

  // Occasional strong multi-Ace hand on opening
  if (totalAces >= 3 && minBid === 5) {
    return { type: 'select', suit: bestSuit, bid: 5 };
  }

  return { type: 'pass' };
}

/**
 * Decides a bot's action in the Second Trump Auction (13-card phase).
 */
export function decideBotSecondAuction({ hand, auction, playerIndex, difficulty = 'intermediate' }) {
  const minBid = getSecondAuctionMinBid(auction);
  if (
    minBid > MAX_BID ||
    auction.playerPassed[playerIndex] ||
    auction.currentHolder === playerIndex
  ) {
    return { type: 'pass' };
  }

  if (difficulty === 'beginner') {
    return { type: 'pass' };
  }

  let bestCandidateSuit = null;
  let bestEstimate = 0;

  for (const suit of SUITS) {
    if (suit === auction.currentSuit) continue;
    const estimate = estimateTricksForTrump(hand, suit, difficulty);
    if (estimate > bestEstimate) {
      bestEstimate = estimate;
      bestCandidateSuit = suit;
    }
  }

  const requiredMargin = difficulty === 'advanced' ? minBid : minBid + 1;
  if (bestCandidateSuit && bestEstimate >= requiredMargin) {
    return {
      type: 'challenge',
      suit: bestCandidateSuit,
      bid: minBid,
    };
  }

  return { type: 'pass' };
}

/**
 * Decides a bot's final playing bid (2..13) based on its 13-card hand and locked trump suit.
 */
export function decideBotFinalBid({ hand, trumpSuit, difficulty = 'intermediate' }) {
  if (difficulty === 'beginner') {
    const aces = hand.filter((c) => c.rank === 'A').length;
    const kings = hand.filter((c) => c.rank === 'K').length;
    const trumps = hand.filter((c) => c.suit === trumpSuit).length;
    const raw = aces + Math.floor(kings * 0.6) + (trumps >= 4 ? 1 : 0);
    return clamp(raw, FINAL_BID_MIN, 6);
  }

  const estimate = estimateTricksForTrump(hand, trumpSuit, difficulty);
  if (difficulty === 'intermediate') {
    return clamp(estimate, FINAL_BID_MIN, 9);
  }

  // Advanced bot is slightly conservative to avoid negative penalty
  const conservative = estimate > 4 ? estimate - 1 : estimate;
  return clamp(conservative, FINAL_BID_MIN, MAX_BID);
}

function getCurrentTrickWinnerEntry(currentTrick, trumpSuit) {
  if (currentTrick.length === 0) return null;
  const leadSuit = currentTrick[0].card.suit;
  let best = currentTrick[0];
  for (let i = 1; i < currentTrick.length; i += 1) {
    if (compareCards(currentTrick[i].card, best.card, leadSuit, trumpSuit) > 0) {
      best = currentTrick[i];
    }
  }
  return best;
}

function isBossCard(card, playedCards, currentTrick, hand) {
  const seen = new Set();
  for (const c of playedCards) seen.add(c.id);
  for (const entry of currentTrick) seen.add(entry.card.id);
  for (const c of hand) seen.add(c.id);

  for (const rank of RANKS) {
    if (RANK_VALUES[rank] > card.value) {
      const higherId = `${card.suit}-${rank}`;
      if (!seen.has(higherId)) {
        return false;
      }
    }
  }
  return true;
}

/**
 * Selects a legal card for a bot to play in the current trick.
 * Strictly picks from `getValidCards(hand, currentTrick)` using only public table state.
 */
export function decideBotCard({
  hand,
  currentTrick = [],
  trumpSuit,
  bids = [],
  tricksWon = [],
  playerIndex,
  playedCards = [],
  difficulty = 'intermediate',
}) {
  const validCards = getValidCards(hand, currentTrick);
  if (validCards.length === 0) {
    throw new Error('Bot has no valid cards to play.');
  }
  if (validCards.length === 1) {
    return validCards[0];
  }

  const sortedValid = [...validCards].sort((a, b) => a.value - b.value);

  // Beginner: simple selection (occasionally plays highest when following, otherwise lowest)
  if (difficulty === 'beginner') {
    if (currentTrick.length === 0) {
      return sortedValid[sortedValid.length - 1];
    }
    const leadSuit = currentTrick[0].card.suit;
    const currentWinner = getCurrentTrickWinnerEntry(currentTrick, trumpSuit);
    const winningOptions = sortedValid.filter(
      (c) => compareCards(c, currentWinner.card, leadSuit, trumpSuit) > 0
    );
    return winningOptions.length > 0 ? winningOptions[0] : sortedValid[0];
  }

  // Intermediate & Advanced shared helpers
  const myBid = bids[playerIndex] ?? 2;
  const myTricks = tricksWon[playerIndex] ?? 0;
  const tricksNeeded = myBid - myTricks;
  const isLeading = currentTrick.length === 0;

  if (isLeading) {
    if (difficulty === 'advanced') {
      // 1. If we still need tricks, cash guaranteed non-trump boss cards first
      const nonTrumpBosses = sortedValid.filter(
        (c) => c.suit !== trumpSuit && isBossCard(c, playedCards, currentTrick, hand)
      );
      if (nonTrumpBosses.length > 0 && tricksNeeded > 0) {
        return nonTrumpBosses[nonTrumpBosses.length - 1];
      }

      // 2. If holding strong boss trump & need tricks, draw opponent trumps
      const trumpCards = sortedValid.filter((c) => c.suit === trumpSuit);
      const trumpBoss = trumpCards.find((c) => isBossCard(c, playedCards, currentTrick, hand));
      if (trumpBoss && trumpCards.length >= 3 && tricksNeeded > 0) {
        return trumpBoss;
      }

      // 3. Otherwise lead a low card from a long non-trump suit (or lowest overall)
      const nonTrumps = sortedValid.filter((c) => c.suit !== trumpSuit);
      if (nonTrumps.length > 0) {
        return nonTrumps[0];
      }
      return sortedValid[0];
    }

    // Intermediate leading: cash Aces/Kings in non-trump first, else play low card
    const highNonTrump = sortedValid.filter(
      (c) => c.suit !== trumpSuit && (c.rank === 'A' || c.rank === 'K')
    );
    if (highNonTrump.length > 0) {
      return highNonTrump[highNonTrump.length - 1];
    }
    const nonTrumps = sortedValid.filter((c) => c.suit !== trumpSuit);
    return nonTrumps.length > 0 ? nonTrumps[0] : sortedValid[0];
  }

  // Following in a trick
  const leadSuit = currentTrick[0].card.suit;
  const currentWinner = getCurrentTrickWinnerEntry(currentTrick, trumpSuit);
  const winningOptions = sortedValid.filter(
    (c) => compareCards(c, currentWinner.card, leadSuit, trumpSuit) > 0
  );

  // If we can win:
  if (winningOptions.length > 0) {
    // Advanced bot avoids wasting high trumps if it already met its bid and doesn't want to risk losing control,
    // unless it's the last player or winning with a non-trump / cheap card.
    if (difficulty === 'advanced' && tricksNeeded <= 0) {
      const nonTrumpWins = winningOptions.filter((c) => c.suit !== trumpSuit);
      if (nonTrumpWins.length > 0) {
        return nonTrumpWins[0];
      }
      // If we'd have to spend a high trump when bid is already secured, duck if possible
      const nonWinning = sortedValid.filter(
        (c) => compareCards(c, currentWinner.card, leadSuit, trumpSuit) <= 0
      );
      if (nonWinning.length > 0 && winningOptions[0].value >= 11) {
        return nonWinning[0];
      }
    }

    // If last to act (4th seat), play the cheapest possible winning card
    if (currentTrick.length === 3) {
      return winningOptions[0];
    }

    // In 2nd or 3rd seat, if holding a boss card of the lead suit, play it; else cheapest winner
    if (difficulty === 'advanced') {
      const bossWin = winningOptions.find((c) =>
        isBossCard(c, playedCards, currentTrick, hand)
      );
      if (bossWin && bossWin.suit === leadSuit) {
        return bossWin;
      }
    }

    return winningOptions[0];
  }

  // Cannot win the trick: shed lowest-value card (prefer non-trump)
  const nonTrumpLosers = sortedValid.filter((c) => c.suit !== trumpSuit);
  return nonTrumpLosers.length > 0 ? nonTrumpLosers[0] : sortedValid[0];
}
