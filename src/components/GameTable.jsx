import React from 'react';
import { GAME_STATUS, SUIT_NAMES, SUIT_SYMBOLS } from '../game/constants.js';
import { determineTrickWinner } from '../game/trickManager.js';
import { soundFX } from '../utils/sound.js';
import BiddingPanel from './BiddingPanel.jsx';
import PlayerHand from './PlayerHand.jsx';
import PlayerSeat from './PlayerSeat.jsx';
import PlayingCard from './PlayingCard.jsx';
import TrumpSelector from './TrumpSelector.jsx';

// Fixed four-deck sequence: Red Deck -> Black Deck -> Red Deck -> Black Deck
const FIXED_FOUR_DECKS = [
  { id: 'deck-1', theme: 'red', label: 'Red Deck' },
  { id: 'deck-2', theme: 'black', label: 'Black Deck' },
  { id: 'deck-3', theme: 'red', label: 'Red Deck' },
  { id: 'deck-4', theme: 'black', label: 'Black Deck' },
];

function getAuctionBadge(state, playerIndex) {
  if (state.gameStatus === GAME_STATUS.FIRST_AUCTION && state.firstTrumpAuction) {
    const st = state.firstTrumpAuction.playerStatus[playerIndex];
    if (st.passed) return 'Passed';
    if (st.hasBid) return `Trump ${st.bid} ${SUIT_SYMBOLS[st.suit]}`;
  }
  if (state.gameStatus === GAME_STATUS.SECOND_AUCTION && state.secondTrumpAuction) {
    if (state.secondTrumpAuction.currentHolder === playerIndex) {
      return state.secondTrumpAuction.highestBid > 0
        ? `Challenged ${state.secondTrumpAuction.highestBid} ${SUIT_SYMBOLS[state.secondTrumpAuction.currentSuit]}`
        : `Holds ${SUIT_SYMBOLS[state.secondTrumpAuction.currentSuit]}`;
    }
    if (state.secondTrumpAuction.playerPassed[playerIndex]) return 'Passed';
  }
  return null;
}

function getTrumpHolderIndex(state) {
  if (state.secondTrumpAuction?.status === 'completed') {
    return state.secondTrumpAuction.winner;
  }
  if (state.secondTrumpAuction) {
    return state.secondTrumpAuction.currentHolder;
  }
  if (state.firstTrumpAuction) {
    return state.firstTrumpAuction.highestBidder;
  }
  return null;
}

/**
 * Main green-felt playing table hosting:
 * - Fixed LEFT-side Trump indicator (always separate from the 4 decks)
 * - Fixed 4-deck tray in exact order: Red -> Black -> Red -> Black
 * - 4 player seats, dealing flight animation, center trick arena, and player hand.
 */
export default function GameTable({
  state,
  dealAnimation,
  collectingWinner,
  validHumanCardIds,
  soundEnabled,
  actions,
}) {
  const {
    players,
    currentTurn,
    gameStatus,
    trumpSuit,
    bids,
    tricksWon,
    scores,
    currentTrick,
    completedTricks,
    firstTrumpAuction,
    secondTrumpAuction,
    finalBidding,
  } = state;

  const { isDealing, dealingStage, revealedCounts, visibleHumanHand, flyingTarget } =
    dealAnimation;

  const trumpHolder = getTrumpHolderIndex(state);
  const trickWinnerIndex =
    gameStatus === GAME_STATUS.TRICK_COMPLETE && currentTrick.length === 4
      ? determineTrickWinner(currentTrick, trumpSuit)
      : null;

  const isPlayablePhase = !isDealing && gameStatus === GAME_STATUS.PLAYING;
  const isHumanTurn = !isDealing && currentTurn === 0;
  const isTrumpLocked =
    gameStatus === GAME_STATUS.FINAL_BIDDING ||
    gameStatus === GAME_STATUS.PLAYING ||
    gameStatus === GAME_STATUS.TRICK_COMPLETE ||
    gameStatus === GAME_STATUS.ROUND_COMPLETE ||
    gameStatus === GAME_STATUS.GAME_COMPLETE;

  const isRedTrump = trumpSuit === 'hearts' || trumpSuit === 'diamonds';

  const seatPositions = [
    { idx: 2, pos: 'top' },
    { idx: 1, pos: 'left' },
    { idx: 3, pos: 'right' },
    { idx: 0, pos: 'bottom' },
  ];

  return (
    <div className="game-table-shell">
      <div className="felt-table">
        <div className="felt-table__surface">
          {/* FIXED LEFT SIDE: Trump Indicator (Always separate from the 4 decks) */}
          <div className="table-trump-dock" aria-label="Trump suit indicator">
            <span className="table-trump-dock__label">Trump</span>
            <div
              className={`table-trump-dock__emblem ${
                isRedTrump ? 'table-trump-dock__emblem--red' : ''
              }`}
            >
              <span className="table-trump-dock__symbol">{SUIT_SYMBOLS[trumpSuit]}</span>
            </div>
            <span className="table-trump-dock__name">{SUIT_NAMES[trumpSuit]}</span>
            <span
              className={`table-trump-dock__status ${
                isTrumpLocked ? 'table-trump-dock__status--locked' : ''
              }`}
            >
              {isTrumpLocked ? 'Locked' : 'Active'}
            </span>
          </div>

          {/* FIXED TOP-RIGHT TRAY: Four Decks in exact Red -> Black -> Red -> Black order */}
          <div
            className="table-decks-dock"
            aria-label="Four card decks: Red, Black, Red, Black"
          >
            <div className="table-decks-dock__row">
              {FIXED_FOUR_DECKS.map((deck, idx) => (
                <div key={deck.id} className="table-deck-stack" title={deck.label}>
                  <div className={`deck-stack-layer deck-stack-layer--${deck.theme}`} />
                  <PlayingCard
                    faceDown
                    backTheme={deck.theme}
                    size="sm"
                    className={
                      flyingTarget && flyingTarget.deckIndex === idx
                        ? 'deck-card--active'
                        : ''
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Flying Card During Sequential Dealing Animation */}
          {flyingTarget && (
            <div
              key={flyingTarget.key}
              className={`flying-deal-card flying-deal-card--to-${flyingTarget.playerIndex}`}
              style={{ '--deal-tilt': `${flyingTarget.tilt}deg` }}
              aria-hidden="true"
            >
              <PlayingCard
                faceDown
                backTheme={FIXED_FOUR_DECKS[flyingTarget.deckIndex].theme}
                size="md"
              />
            </div>
          )}

          {/* 4 Player Seats */}
          {seatPositions.map(({ idx, pos }) => (
            <PlayerSeat
              key={players[idx].id}
              player={players[idx]}
              position={pos}
              isActiveTurn={!isDealing && currentTurn === idx}
              bid={bids[idx]}
              tricksWon={tricksWon[idx]}
              score={scores[idx]}
              auctionBadge={getAuctionBadge(state, idx)}
              isTrumpHolder={trumpHolder === idx}
              trumpSuit={trumpSuit}
              visibleCardCount={revealedCounts[idx]}
            />
          ))}

          {/* Center Table Content */}
          <div className="felt-table__center">
            {isDealing && (
              <div className="status-banner status-banner--dealing">
                <span className="pulse-dot" />
                <div>
                  <strong>
                    {dealingStage === 'first'
                      ? 'Dealing First 5 Cards…'
                      : 'Dealing Remaining 8 Cards…'}
                  </strong>
                  <p>Distributing one card at a time clockwise</p>
                </div>
              </div>
            )}

            {!isDealing &&
              gameStatus === GAME_STATUS.FIRST_AUCTION &&
              firstTrumpAuction && (
                <TrumpSelector
                  phase="first"
                  auction={firstTrumpAuction}
                  players={players}
                  isHumanTurn={isHumanTurn}
                  onSelectTrump={actions.selectTrump}
                  onRaiseTrumpBid={actions.raiseTrumpBid}
                  onPassFirstAuction={actions.passFirstAuction}
                />
              )}

            {!isDealing && gameStatus === GAME_STATUS.FIRST_FIVE_DEALT && (
              <div className="status-banner">
                <span className="status-banner__suit">{SUIT_SYMBOLS[trumpSuit]}</span>
                <div>
                  <strong>
                    {firstTrumpAuction?.winner !== null
                      ? `${players[firstTrumpAuction.winner].name} leads with ${SUIT_NAMES[trumpSuit]} (${firstTrumpAuction.highestBid})`
                      : `Everyone passed — ${SUIT_NAMES[trumpSuit]} is default trump`}
                  </strong>
                  <p>Preparing remaining 8 cards for each player…</p>
                </div>
              </div>
            )}

            {!isDealing &&
              gameStatus === GAME_STATUS.SECOND_AUCTION &&
              secondTrumpAuction && (
                <TrumpSelector
                  phase="second"
                  auction={secondTrumpAuction}
                  players={players}
                  isHumanTurn={isHumanTurn}
                  onChallengeTrump={actions.challengeTrump}
                  onPassSecondAuction={actions.passSecondAuction}
                />
              )}

            {!isDealing &&
              gameStatus === GAME_STATUS.FINAL_BIDDING &&
              finalBidding && (
                <BiddingPanel
                  bidding={finalBidding}
                  players={players}
                  trumpSuit={trumpSuit}
                  isHumanTurn={isHumanTurn}
                  onSubmitBid={actions.submitFinalBid}
                />
              )}

            {(gameStatus === GAME_STATUS.PLAYING ||
              gameStatus === GAME_STATUS.TRICK_COMPLETE) && (
              <div className="trick-arena">
                <div className="trick-arena__meta">
                  <span>Trick {Math.min(completedTricks + 1, 13)} of 13</span>
                  {trickWinnerIndex !== null ? (
                    <strong className="trick-arena__winner">
                      {players[trickWinnerIndex].name} takes the trick
                    </strong>
                  ) : (
                    <span>
                      {currentTurn === 0
                        ? 'Your turn — select a card to play'
                        : `${players[currentTurn]?.name}'s turn…`}
                    </span>
                  )}
                </div>

                <div
                  className={`trick-arena__cards ${
                    collectingWinner !== null
                      ? `trick-arena--collecting-${collectingWinner}`
                      : ''
                  }`}
                >
                  {[0, 1, 2, 3].map((seatIdx) => {
                    const entry = currentTrick.find((e) => e.playerIndex === seatIdx);
                    return (
                      <div key={seatIdx} className={`trick-slot trick-slot--${seatIdx}`}>
                        {entry && (
                          <div className="trick-slot__card-wrap">
                            <PlayingCard
                              card={entry.card}
                              size="md"
                              isTrump={entry.card.suit === trumpSuit}
                              isWinning={trickWinnerIndex === seatIdx}
                            />
                            <span className="trick-slot__label">
                              {players[seatIdx].name}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Human Player's Hand Dock */}
      <div className="human-hand-dock">
        <PlayerHand
          cards={visibleHumanHand}
          trumpSuit={trumpSuit}
          isPlayablePhase={isPlayablePhase}
          isHumanTurn={isHumanTurn}
          validCardIds={validHumanCardIds}
          onSelectCard={() => soundFX.cardSelect(soundEnabled)}
          onPlayCard={actions.playCard}
        />
      </div>
    </div>
  );
}
