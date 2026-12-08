import { describe, expect, it } from 'vitest';
import {
  decideBotCard,
  decideBotFinalBid,
  decideBotFirstAuction,
  decideBotSecondAuction,
} from '../botStrategy.js';
import { ACTIONS, BOT_DIFFICULTIES, GAME_STATUS, TOTAL_TRICKS } from '../constants.js';
import { createInitialState, gameReducer } from '../gameEngine.js';

function createSeededRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('Full Round & Bot Intelligence Simulation', () => {
  it.each(BOT_DIFFICULTIES)(
    'completes an entire 13-trick round legally with %s bots',
    (difficulty) => {
      const rng = createSeededRng(1234 + difficulty.length);
      let state = createInitialState({
        botDifficulty: difficulty,
        targetRounds: 2,
      });

      state = gameReducer(state, {
        type: ACTIONS.START_GAME,
        payload: { rng },
      });

      expect(state.gameStatus).toBe(GAME_STATUS.FIRST_AUCTION);
      state.players.forEach((p) => expect(p.hand).toHaveLength(5));

      // First auction
      let guard = 0;
      while (state.gameStatus === GAME_STATUS.FIRST_AUCTION && guard < 40) {
        const idx = state.currentTurn;
        const decision = decideBotFirstAuction({
          hand: state.players[idx].hand,
          auction: state.firstTrumpAuction,
          playerIndex: idx,
          difficulty,
        });

        if (decision.type === 'select') {
          state = gameReducer(state, {
            type: ACTIONS.SELECT_TRUMP,
            payload: { playerIndex: idx, suit: decision.suit, bid: decision.bid },
          });
        } else if (decision.type === 'raise') {
          state = gameReducer(state, {
            type: ACTIONS.RAISE_TRUMP_BID,
            payload: { playerIndex: idx, bid: decision.bid },
          });
        } else {
          state = gameReducer(state, {
            type: ACTIONS.PASS_TRUMP_AUCTION,
            payload: { playerIndex: idx },
          });
        }
        guard += 1;
      }

      expect(state.gameStatus).toBe(GAME_STATUS.FIRST_FIVE_DEALT);

      // Deal remaining 8 cards
      state = gameReducer(state, { type: ACTIONS.DEAL_REMAINING_CARDS });
      expect(state.gameStatus).toBe(GAME_STATUS.SECOND_AUCTION);
      state.players.forEach((p) => expect(p.hand).toHaveLength(13));

      // Second auction
      guard = 0;
      while (state.gameStatus === GAME_STATUS.SECOND_AUCTION && guard < 40) {
        const idx = state.currentTurn;
        const decision = decideBotSecondAuction({
          hand: state.players[idx].hand,
          auction: state.secondTrumpAuction,
          playerIndex: idx,
          difficulty,
        });

        if (decision.type === 'challenge') {
          state = gameReducer(state, {
            type: ACTIONS.CHALLENGE_TRUMP,
            payload: { playerIndex: idx, suit: decision.suit, bid: decision.bid },
          });
        } else {
          state = gameReducer(state, {
            type: ACTIONS.PASS_SECOND_AUCTION,
            payload: { playerIndex: idx },
          });
        }
        guard += 1;
      }

      expect(state.gameStatus).toBe(GAME_STATUS.FINAL_BIDDING);

      // Final bidding
      for (let i = 0; i < 4; i += 1) {
        const idx = state.currentTurn;
        const bid = decideBotFinalBid({
          hand: state.players[idx].hand,
          trumpSuit: state.trumpSuit,
          difficulty,
        });
        state = gameReducer(state, {
          type: ACTIONS.SUBMIT_FINAL_BID,
          payload: { playerIndex: idx, bid },
        });
      }

      expect(state.gameStatus).toBe(GAME_STATUS.PLAYING);
      expect(state.finalBidding.locked).toBe(true);

      // Play all 13 tricks
      for (let trickNum = 0; trickNum < TOTAL_TRICKS; trickNum += 1) {
        for (let turn = 0; turn < 4; turn += 1) {
          const idx = state.currentTurn;
          const card = decideBotCard({
            hand: state.players[idx].hand,
            currentTrick: state.currentTrick,
            trumpSuit: state.trumpSuit,
            bids: state.bids,
            tricksWon: state.tricksWon,
            playerIndex: idx,
            playedCards: state.playedCards,
            difficulty,
          });
          state = gameReducer(state, {
            type: ACTIONS.PLAY_CARD,
            payload: { playerIndex: idx, cardId: card.id },
          });
          expect(state.error).toBeNull();
        }
        expect(state.gameStatus).toBe(GAME_STATUS.TRICK_COMPLETE);
        state = gameReducer(state, { type: ACTIONS.COMPLETE_TRICK });
      }

      expect(state.completedTricks).toBe(13);
      expect(state.tricksWon.reduce((sum, x) => sum + x, 0)).toBe(13);
      expect(state.gameStatus).toBe(GAME_STATUS.ROUND_COMPLETE);
      expect(state.roundHistory).toHaveLength(1);
    }
  );
});
