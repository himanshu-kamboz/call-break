import {
  submitFinalBid,
  createFinalBiddingState,
} from './bidding.js';
import {
  ACTIONS,
  DEFAULT_PLAYERS,
  DEFAULT_TRUMP_SUIT,
  GAME_STATUS,
  PLAYER_COUNT,
  TOTAL_TRICKS,
} from './constants.js';
import { dealFirstFive, dealRemainingEight } from './dealCards.js';
import { createDeck, sortHand } from './deck.js';
import {
  calculateRoundScores,
  getLeaderboard,
  updateCumulativeScores,
} from './scoring.js';
import { shuffleDeck } from './shuffle.js';
import { determineTrickWinner, playCardInTrick } from './trickManager.js';
import {
  challengeTrump,
  completeFirstAuction,
  completeSecondAuction,
  createFirstAuctionState,
  createSecondAuctionState,
  passFirstAuction,
  passSecondAuction,
  raiseTrumpBid,
  selectTrump,
} from './trumpAuction.js';

export function createInitialPlayers(playerName = 'You') {
  return DEFAULT_PLAYERS.map((p, idx) =>
    idx === 0 ? { ...p, name: playerName || 'You', hand: [] } : { ...p, hand: [] }
  );
}

/**
 * Creates a clean initial game state for useReducer.
 */
export function createInitialState(options = {}) {
  const {
    playerName = 'You',
    botDifficulty = 'intermediate',
    targetRounds = 5,
  } = options;

  return {
    players: createInitialPlayers(playerName),
    deck: [],
    currentRound: 1,
    targetRounds,
    dealerIndex: 0,
    currentTurn: 0,
    gameStatus: GAME_STATUS.WAITING,

    firstFiveCardsDealt: false,
    firstTrumpAuction: null,
    secondTrumpAuction: null,
    finalBidding: null,

    trumpSuit: DEFAULT_TRUMP_SUIT,

    bids: Array(PLAYER_COUNT).fill(null),
    currentTrick: [],
    lastTrick: [],
    lastTrickWinner: null,
    tricksWon: Array(PLAYER_COUNT).fill(0),
    playedCards: [],

    roundScores: Array(PLAYER_COUNT).fill(0),
    scores: Array(PLAYER_COUNT).fill(0),
    roundHistory: [],

    completedTricks: 0,
    botDifficulty,
    error: null,
  };
}

function getStartingPlayer(dealerIndex) {
  return (dealerIndex + 1) % PLAYER_COUNT;
}

function setupNewRound(state, nextRoundNumber, nextDealerIndex, preserveScores = true) {
  const cleanPlayers = state.players.map((p) => ({ ...p, hand: [] }));
  return {
    ...state,
    players: cleanPlayers,
    deck: [],
    currentRound: nextRoundNumber,
    dealerIndex: nextDealerIndex,
    currentTurn: getStartingPlayer(nextDealerIndex),
    gameStatus: GAME_STATUS.WAITING,
    firstFiveCardsDealt: false,
    firstTrumpAuction: null,
    secondTrumpAuction: null,
    finalBidding: null,
    trumpSuit: DEFAULT_TRUMP_SUIT,
    bids: Array(PLAYER_COUNT).fill(null),
    currentTrick: [],
    lastTrick: [],
    lastTrickWinner: null,
    tricksWon: Array(PLAYER_COUNT).fill(0),
    playedCards: [],
    roundScores: Array(PLAYER_COUNT).fill(0),
    scores: preserveScores ? state.scores : Array(PLAYER_COUNT).fill(0),
    roundHistory: preserveScores ? state.roundHistory : [],
    completedTricks: 0,
    error: null,
  };
}

/**
 * Centralized reducer handling all Call Break game state transitions.
 */
export function gameReducer(state, action) {
  try {
    switch (action.type) {
      case ACTIONS.START_GAME: {
        const fresh = createInitialState({
          playerName: action.payload?.playerName ?? state.players[0]?.name ?? 'You',
          botDifficulty: action.payload?.botDifficulty ?? state.botDifficulty,
          targetRounds: action.payload?.targetRounds ?? state.targetRounds,
        });
        return dealFirstFiveAction(fresh, action.payload?.rng);
      }

      case ACTIONS.DEAL_FIRST_FIVE: {
        return dealFirstFiveAction(state, action.payload?.rng);
      }

      case ACTIONS.SELECT_TRUMP: {
        if (state.gameStatus !== GAME_STATUS.FIRST_AUCTION || !state.firstTrumpAuction) {
          return { ...state, error: 'Not in first trump auction.' };
        }
        const { playerIndex, suit, bid } = action.payload;
        const nextAuction = selectTrump(state.firstTrumpAuction, playerIndex, suit, bid);
        return applyFirstAuctionUpdate(state, nextAuction);
      }

      case ACTIONS.RAISE_TRUMP_BID: {
        if (state.gameStatus !== GAME_STATUS.FIRST_AUCTION || !state.firstTrumpAuction) {
          return { ...state, error: 'Not in first trump auction.' };
        }
        const { playerIndex, bid } = action.payload;
        const nextAuction = raiseTrumpBid(state.firstTrumpAuction, playerIndex, bid);
        return applyFirstAuctionUpdate(state, nextAuction);
      }

      case ACTIONS.PASS_TRUMP_AUCTION: {
        if (state.gameStatus !== GAME_STATUS.FIRST_AUCTION || !state.firstTrumpAuction) {
          return { ...state, error: 'Not in first trump auction.' };
        }
        const { playerIndex } = action.payload;
        const nextAuction = passFirstAuction(state.firstTrumpAuction, playerIndex);
        return applyFirstAuctionUpdate(state, nextAuction);
      }

      case ACTIONS.COMPLETE_FIRST_AUCTION: {
        if (!state.firstTrumpAuction) return state;
        const completed = completeFirstAuction(state.firstTrumpAuction);
        return {
          ...state,
          firstTrumpAuction: completed,
          trumpSuit: completed.winningSuit,
          gameStatus: GAME_STATUS.FIRST_FIVE_DEALT,
          currentTurn: null,
          error: null,
        };
      }

      case ACTIONS.DEAL_REMAINING_CARDS: {
        if (!state.firstFiveCardsDealt || state.deck.length !== 32) {
          return { ...state, error: 'Cannot deal remaining cards right now.' };
        }
        const existingHands = state.players.map((p) => p.hand);
        const { hands, remainingDeck } = dealRemainingEight(existingHands, state.deck);
        const updatedPlayers = state.players.map((p, idx) => ({
          ...p,
          hand: idx === 0 ? sortHand(hands[idx], state.trumpSuit) : hands[idx],
        }));
        const secondAuction = createSecondAuctionState(
          state.firstTrumpAuction,
          getStartingPlayer(state.dealerIndex)
        );
        return {
          ...state,
          players: updatedPlayers,
          deck: remainingDeck,
          secondTrumpAuction: secondAuction,
          gameStatus: GAME_STATUS.SECOND_AUCTION,
          currentTurn: secondAuction.currentBidder,
          error: null,
        };
      }

      case ACTIONS.START_SECOND_AUCTION: {
        const secondAuction = createSecondAuctionState(
          state.firstTrumpAuction,
          getStartingPlayer(state.dealerIndex)
        );
        return {
          ...state,
          secondTrumpAuction: secondAuction,
          gameStatus: GAME_STATUS.SECOND_AUCTION,
          currentTurn: secondAuction.currentBidder,
          error: null,
        };
      }

      case ACTIONS.CHALLENGE_TRUMP: {
        if (state.gameStatus !== GAME_STATUS.SECOND_AUCTION || !state.secondTrumpAuction) {
          return { ...state, error: 'Not in second trump auction.' };
        }
        const { playerIndex, suit, bid } = action.payload;
        const nextAuction = challengeTrump(state.secondTrumpAuction, playerIndex, suit, bid);
        return applySecondAuctionUpdate(state, nextAuction);
      }

      case ACTIONS.PASS_SECOND_AUCTION: {
        if (state.gameStatus !== GAME_STATUS.SECOND_AUCTION || !state.secondTrumpAuction) {
          return { ...state, error: 'Not in second trump auction.' };
        }
        const { playerIndex } = action.payload;
        const nextAuction = passSecondAuction(state.secondTrumpAuction, playerIndex);
        return applySecondAuctionUpdate(state, nextAuction);
      }

      case ACTIONS.COMPLETE_SECOND_AUCTION: {
        if (!state.secondTrumpAuction) return state;
        const completed = completeSecondAuction(state.secondTrumpAuction);
        return finalizeSecondAuctionTransition(state, completed);
      }

      case ACTIONS.SUBMIT_FINAL_BID: {
        if (state.gameStatus !== GAME_STATUS.FINAL_BIDDING || !state.finalBidding) {
          return { ...state, error: 'Not in final bidding phase.' };
        }
        const { playerIndex, bid } = action.payload;
        const nextBidding = submitFinalBid(state.finalBidding, playerIndex, bid);
        const startPlayer = getStartingPlayer(state.dealerIndex);

        if (nextBidding.locked) {
          return {
            ...state,
            finalBidding: nextBidding,
            bids: nextBidding.bids,
            gameStatus: GAME_STATUS.PLAYING,
            currentTurn: startPlayer,
            error: null,
          };
        }

        return {
          ...state,
          finalBidding: nextBidding,
          bids: nextBidding.bids,
          currentTurn: nextBidding.currentBidder,
          error: null,
        };
      }

      case ACTIONS.PLAY_CARD: {
        if (state.gameStatus !== GAME_STATUS.PLAYING) {
          return { ...state, error: 'Cannot play a card outside playing phase.' };
        }
        const { playerIndex, cardId } = action.payload;
        if (playerIndex !== state.currentTurn) {
          return { ...state, error: `It is player ${state.currentTurn}'s turn.` };
        }

        const player = state.players[playerIndex];
        const { updatedHand, updatedTrick, playedCard } = playCardInTrick(
          player.hand,
          state.currentTrick,
          playerIndex,
          cardId
        );

        const updatedPlayers = state.players.map((p, idx) =>
          idx === playerIndex ? { ...p, hand: updatedHand } : p
        );

        const trickFull = updatedTrick.length === PLAYER_COUNT;

        return {
          ...state,
          players: updatedPlayers,
          currentTrick: updatedTrick,
          playedCards: [...state.playedCards, playedCard],
          currentTurn: trickFull ? null : (playerIndex + 1) % PLAYER_COUNT,
          gameStatus: trickFull ? GAME_STATUS.TRICK_COMPLETE : GAME_STATUS.PLAYING,
          error: null,
        };
      }

      case ACTIONS.COMPLETE_TRICK: {
        if (state.currentTrick.length !== PLAYER_COUNT) {
          return { ...state, error: 'Cannot complete trick before 4 cards are played.' };
        }

        const winner = determineTrickWinner(state.currentTrick, state.trumpSuit);
        const updatedTricksWon = state.tricksWon.map((count, idx) =>
          idx === winner ? count + 1 : count
        );
        const nextCompletedTricks = state.completedTricks + 1;
        const roundFinished = nextCompletedTricks === TOTAL_TRICKS;

        const baseState = {
          ...state,
          lastTrick: state.currentTrick,
          lastTrickWinner: winner,
          currentTrick: [],
          tricksWon: updatedTricksWon,
          completedTricks: nextCompletedTricks,
          currentTurn: roundFinished ? null : winner,
          error: null,
        };

        if (roundFinished) {
          return finalizeRound(baseState);
        }

        return {
          ...baseState,
          gameStatus: GAME_STATUS.PLAYING,
        };
      }

      case ACTIONS.COMPLETE_ROUND: {
        return finalizeRound(state);
      }

      case ACTIONS.START_NEXT_ROUND: {
        const nextRound = state.currentRound + 1;
        const nextDealer = (state.dealerIndex + 1) % PLAYER_COUNT;
        const resetRoundState = setupNewRound(state, nextRound, nextDealer, true);
        return dealFirstFiveAction(resetRoundState, action.payload?.rng);
      }

      case ACTIONS.RESET_GAME: {
        return createInitialState({
          playerName: action.payload?.playerName ?? state.players[0]?.name ?? 'You',
          botDifficulty: action.payload?.botDifficulty ?? state.botDifficulty,
          targetRounds: action.payload?.targetRounds ?? state.targetRounds,
        });
      }

      default:
        return state;
    }
  } catch (err) {
    return {
      ...state,
      error: err.message || 'Invalid game action.',
    };
  }
}

function dealFirstFiveAction(state, rng) {
  const deck = shuffleDeck(createDeck(), rng);
  const { hands, remainingDeck } = dealFirstFive(deck);
  const startPlayer = getStartingPlayer(state.dealerIndex);
  const firstAuction = createFirstAuctionState(startPlayer);

  const players = state.players.map((p, idx) => ({
    ...p,
    hand: idx === 0 ? sortHand(hands[idx]) : hands[idx],
  }));

  return {
    ...state,
    players,
    deck: remainingDeck,
    firstFiveCardsDealt: true,
    firstTrumpAuction: firstAuction,
    gameStatus: GAME_STATUS.FIRST_AUCTION,
    currentTurn: firstAuction.currentBidder,
    error: null,
  };
}

function applyFirstAuctionUpdate(state, nextAuction) {
  if (nextAuction.status === 'completed') {
    const completed = completeFirstAuction(nextAuction);
    return {
      ...state,
      firstTrumpAuction: completed,
      trumpSuit: completed.winningSuit,
      gameStatus: GAME_STATUS.FIRST_FIVE_DEALT,
      currentTurn: null,
      error: null,
    };
  }

  return {
    ...state,
    firstTrumpAuction: nextAuction,
    trumpSuit: nextAuction.selectedSuit || DEFAULT_TRUMP_SUIT,
    currentTurn: nextAuction.currentBidder,
    error: null,
  };
}

function applySecondAuctionUpdate(state, nextAuction) {
  if (nextAuction.status === 'completed') {
    return finalizeSecondAuctionTransition(state, nextAuction);
  }

  return {
    ...state,
    secondTrumpAuction: nextAuction,
    trumpSuit: nextAuction.currentSuit,
    currentTurn: nextAuction.currentBidder,
    error: null,
  };
}

function finalizeSecondAuctionTransition(state, completedSecondAuction) {
  const lockedTrump = completedSecondAuction.winningSuit;
  const startPlayer = getStartingPlayer(state.dealerIndex);
  const finalBidding = createFinalBiddingState(startPlayer);

  // Re-sort human hand with locked trump suit first
  const updatedPlayers = state.players.map((p, idx) =>
    idx === 0 ? { ...p, hand: sortHand(p.hand, lockedTrump) } : p
  );

  return {
    ...state,
    players: updatedPlayers,
    secondTrumpAuction: completedSecondAuction,
    trumpSuit: lockedTrump,
    finalBidding,
    gameStatus: GAME_STATUS.FINAL_BIDDING,
    currentTurn: finalBidding.currentBidder,
    error: null,
  };
}

function finalizeRound(state) {
  const roundScores = calculateRoundScores(state.bids, state.tricksWon);
  const cumulativeScores = updateCumulativeScores(state.scores, roundScores);

  const roundRecord = {
    round: state.currentRound,
    trumpSuit: state.trumpSuit,
    firstAuctionWinner: state.firstTrumpAuction?.winner ?? null,
    secondAuctionWinner: state.secondTrumpAuction?.winner ?? null,
    bids: [...state.bids],
    tricksWon: [...state.tricksWon],
    roundScores,
    cumulativeScores,
  };

  const isGameFinished = state.currentRound >= state.targetRounds;

  return {
    ...state,
    roundScores,
    scores: cumulativeScores,
    roundHistory: [...state.roundHistory, roundRecord],
    gameStatus: isGameFinished ? GAME_STATUS.GAME_COMPLETE : GAME_STATUS.ROUND_COMPLETE,
    currentTurn: null,
    error: null,
  };
}

export { getLeaderboard };
