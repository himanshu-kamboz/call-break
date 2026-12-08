import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import {
  decideBotCard,
  decideBotFinalBid,
  decideBotFirstAuction,
  decideBotSecondAuction,
} from '../game/botStrategy.js';
import { ACTIONS, GAME_STATUS } from '../game/constants.js';
import { createInitialState, gameReducer } from '../game/gameEngine.js';
import { getValidCards } from '../game/gameRules.js';
import { determineTrickWinner } from '../game/trickManager.js';
import { soundFX } from '../utils/sound.js';
import { recordCompletedGame } from '../utils/storage.js';
import { useDealAnimation } from './useDealAnimation.js';

const BOT_DELAYS = {
  fast: 340,
  normal: 620,
  relaxed: 950,
};

/**
 * Coordinates centralized game reducer state, dealing/trick animations,
 * bot turns, audio cues, and persistent game history recording.
 */
export function useGame(settings) {
  const [state, dispatch] = useReducer(gameReducer, settings, (cfg) =>
    createInitialState({
      playerName: cfg.playerName,
      botDifficulty: cfg.botDifficulty,
      targetRounds: cfg.targetRounds,
    })
  );

  const [collectingWinner, setCollectingWinner] = useState(null);
  const recordedGameRef = useRef(false);
  const botDelay = BOT_DELAYS[settings.botSpeed] ?? BOT_DELAYS.normal;

  const dealAnimation = useDealAnimation({
    gameStatus: state.gameStatus,
    currentRound: state.currentRound,
    dealerIndex: state.dealerIndex,
    players: state.players,
    botSpeed: settings.botSpeed,
    soundEnabled: settings.soundEnabled,
  });

  const startGame = useCallback(() => {
    recordedGameRef.current = false;
    setCollectingWinner(null);
    dispatch({
      type: ACTIONS.START_GAME,
      payload: {
        playerName: settings.playerName,
        botDifficulty: settings.botDifficulty,
        targetRounds: settings.targetRounds,
      },
    });
  }, [settings.botDifficulty, settings.playerName, settings.targetRounds]);

  const selectTrump = useCallback(
    (suit, bid) => {
      if (dealAnimation.isDealing) return;
      soundFX.bid(settings.soundEnabled);
      dispatch({
        type: ACTIONS.SELECT_TRUMP,
        payload: { playerIndex: 0, suit, bid },
      });
    },
    [dealAnimation.isDealing, settings.soundEnabled]
  );

  const raiseTrumpBid = useCallback(
    (bid) => {
      if (dealAnimation.isDealing) return;
      soundFX.bid(settings.soundEnabled);
      dispatch({
        type: ACTIONS.RAISE_TRUMP_BID,
        payload: { playerIndex: 0, bid },
      });
    },
    [dealAnimation.isDealing, settings.soundEnabled]
  );

  const passFirstAuction = useCallback(() => {
    if (dealAnimation.isDealing) return;
    soundFX.bid(settings.soundEnabled);
    dispatch({
      type: ACTIONS.PASS_TRUMP_AUCTION,
      payload: { playerIndex: 0 },
    });
  }, [dealAnimation.isDealing, settings.soundEnabled]);

  const challengeTrump = useCallback(
    (suit, bid) => {
      if (dealAnimation.isDealing) return;
      soundFX.bid(settings.soundEnabled);
      dispatch({
        type: ACTIONS.CHALLENGE_TRUMP,
        payload: { playerIndex: 0, suit, bid },
      });
    },
    [dealAnimation.isDealing, settings.soundEnabled]
  );

  const passSecondAuction = useCallback(() => {
    if (dealAnimation.isDealing) return;
    soundFX.bid(settings.soundEnabled);
    dispatch({
      type: ACTIONS.PASS_SECOND_AUCTION,
      payload: { playerIndex: 0 },
    });
  }, [dealAnimation.isDealing, settings.soundEnabled]);

  const submitFinalBid = useCallback(
    (bid) => {
      soundFX.bid(settings.soundEnabled);
      dispatch({
        type: ACTIONS.SUBMIT_FINAL_BID,
        payload: { playerIndex: 0, bid },
      });
    },
    [settings.soundEnabled]
  );

  const playCard = useCallback(
    (cardId) => {
      if (dealAnimation.isDealing) return;
      soundFX.cardPlay(settings.soundEnabled);
      dispatch({
        type: ACTIONS.PLAY_CARD,
        payload: { playerIndex: 0, cardId },
      });
    },
    [dealAnimation.isDealing, settings.soundEnabled]
  );

  const startNextRound = useCallback(() => {
    setCollectingWinner(null);
    dispatch({ type: ACTIONS.START_NEXT_ROUND });
  }, []);

  const resetGame = useCallback(() => {
    recordedGameRef.current = false;
    setCollectingWinner(null);
    dispatch({
      type: ACTIONS.RESET_GAME,
      payload: {
        playerName: settings.playerName,
        botDifficulty: settings.botDifficulty,
        targetRounds: settings.targetRounds,
      },
    });
  }, [settings.botDifficulty, settings.playerName, settings.targetRounds]);

  // Deal remaining 8 cards after brief pause following first auction
  useEffect(() => {
    if (state.gameStatus !== GAME_STATUS.FIRST_FIVE_DEALT) return undefined;
    const timer = setTimeout(() => {
      dispatch({ type: ACTIONS.DEAL_REMAINING_CARDS });
    }, Math.max(750, botDelay + 150));
    return () => clearTimeout(timer);
  }, [state.gameStatus, botDelay]);

  // Show winning trick highlight, animate sweep toward winner, then complete trick
  useEffect(() => {
    if (state.gameStatus !== GAME_STATUS.TRICK_COMPLETE || state.currentTrick.length !== 4) {
      return undefined;
    }

    const winner = determineTrickWinner(state.currentTrick, state.trumpSuit);
    const holdDuration = Math.max(550, botDelay);
    const sweepDuration = 360;

    let sweepTimer = null;
    const holdTimer = setTimeout(() => {
      setCollectingWinner(winner);
      soundFX.trickWin(settings.soundEnabled);
      sweepTimer = setTimeout(() => {
        setCollectingWinner(null);
        dispatch({ type: ACTIONS.COMPLETE_TRICK });
      }, sweepDuration);
    }, holdDuration);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(sweepTimer);
    };
  }, [state.gameStatus, state.currentTrick, state.trumpSuit, botDelay, settings.soundEnabled]);

  // Automate computer opponent turns once any card dealing animation finishes
  useEffect(() => {
    if (dealAnimation.isDealing) return undefined;

    const turn = state.currentTurn;
    if (turn === null || turn === 0) return undefined;

    if (state.gameStatus === GAME_STATUS.FIRST_AUCTION && state.firstTrumpAuction) {
      const timer = setTimeout(() => {
        const decision = decideBotFirstAuction({
          hand: state.players[turn].hand,
          auction: state.firstTrumpAuction,
          playerIndex: turn,
          difficulty: state.botDifficulty,
        });
        soundFX.bid(settings.soundEnabled);
        if (decision.type === 'select') {
          dispatch({
            type: ACTIONS.SELECT_TRUMP,
            payload: { playerIndex: turn, suit: decision.suit, bid: decision.bid },
          });
        } else if (decision.type === 'raise') {
          dispatch({
            type: ACTIONS.RAISE_TRUMP_BID,
            payload: { playerIndex: turn, bid: decision.bid },
          });
        } else {
          dispatch({
            type: ACTIONS.PASS_TRUMP_AUCTION,
            payload: { playerIndex: turn },
          });
        }
      }, botDelay);
      return () => clearTimeout(timer);
    }

    if (state.gameStatus === GAME_STATUS.SECOND_AUCTION && state.secondTrumpAuction) {
      const timer = setTimeout(() => {
        const decision = decideBotSecondAuction({
          hand: state.players[turn].hand,
          auction: state.secondTrumpAuction,
          playerIndex: turn,
          difficulty: state.botDifficulty,
        });
        soundFX.bid(settings.soundEnabled);
        if (decision.type === 'challenge') {
          dispatch({
            type: ACTIONS.CHALLENGE_TRUMP,
            payload: { playerIndex: turn, suit: decision.suit, bid: decision.bid },
          });
        } else {
          dispatch({
            type: ACTIONS.PASS_SECOND_AUCTION,
            payload: { playerIndex: turn },
          });
        }
      }, botDelay);
      return () => clearTimeout(timer);
    }

    if (state.gameStatus === GAME_STATUS.FINAL_BIDDING && state.finalBidding) {
      const timer = setTimeout(() => {
        const bid = decideBotFinalBid({
          hand: state.players[turn].hand,
          trumpSuit: state.trumpSuit,
          difficulty: state.botDifficulty,
        });
        soundFX.bid(settings.soundEnabled);
        dispatch({
          type: ACTIONS.SUBMIT_FINAL_BID,
          payload: { playerIndex: turn, bid },
        });
      }, botDelay);
      return () => clearTimeout(timer);
    }

    if (state.gameStatus === GAME_STATUS.PLAYING) {
      const timer = setTimeout(() => {
        const chosenCard = decideBotCard({
          hand: state.players[turn].hand,
          currentTrick: state.currentTrick,
          trumpSuit: state.trumpSuit,
          bids: state.bids,
          tricksWon: state.tricksWon,
          playerIndex: turn,
          playedCards: state.playedCards,
          difficulty: state.botDifficulty,
        });
        soundFX.cardPlay(settings.soundEnabled);
        dispatch({
          type: ACTIONS.PLAY_CARD,
          payload: { playerIndex: turn, cardId: chosenCard.id },
        });
      }, botDelay);
      return () => clearTimeout(timer);
    }

    return undefined;
  }, [
    dealAnimation.isDealing,
    state.currentTurn,
    state.gameStatus,
    state.firstTrumpAuction,
    state.secondTrumpAuction,
    state.finalBidding,
    state.players,
    state.botDifficulty,
    state.trumpSuit,
    state.currentTrick,
    state.bids,
    state.tricksWon,
    state.playedCards,
    botDelay,
    settings.soundEnabled,
  ]);

  // Play round completion fanfare & record stats when game concludes
  useEffect(() => {
    if (
      state.gameStatus === GAME_STATUS.ROUND_COMPLETE ||
      state.gameStatus === GAME_STATUS.GAME_COMPLETE
    ) {
      soundFX.roundComplete(settings.soundEnabled);
    }
    if (state.gameStatus === GAME_STATUS.GAME_COMPLETE && !recordedGameRef.current) {
      recordedGameRef.current = true;
      recordCompletedGame({
        players: state.players,
        scores: state.scores,
        roundsPlayed: state.roundHistory.length,
        botDifficulty: state.botDifficulty,
      });
    }
  }, [
    state.gameStatus,
    state.players,
    state.scores,
    state.roundHistory.length,
    state.botDifficulty,
    settings.soundEnabled,
  ]);

  const validHumanCardIds = useMemo(() => {
    if (
      dealAnimation.isDealing ||
      state.gameStatus !== GAME_STATUS.PLAYING ||
      state.currentTurn !== 0
    ) {
      return new Set();
    }
    const legal = getValidCards(state.players[0].hand, state.currentTrick);
    return new Set(legal.map((c) => c.id));
  }, [
    dealAnimation.isDealing,
    state.gameStatus,
    state.currentTurn,
    state.players,
    state.currentTrick,
  ]);

  return {
    state,
    dealAnimation,
    collectingWinner,
    validHumanCardIds,
    actions: {
      startGame,
      selectTrump,
      raiseTrumpBid,
      passFirstAuction,
      challengeTrump,
      passSecondAuction,
      submitFinalBid,
      playCard,
      startNextRound,
      resetGame,
    },
  };
}
