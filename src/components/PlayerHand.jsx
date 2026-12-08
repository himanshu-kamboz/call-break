import React, { useState } from 'react';
import { SUIT_SYMBOLS } from '../game/constants.js';
import PlayingCard from './PlayingCard.jsx';

/**
 * Displays the human player's hand at the bottom of the table.
 * Supports smooth hover, clear visual selection on first click, and playing on second click (or double-click).
 */
export default function PlayerHand({
  cards,
  trumpSuit,
  isPlayablePhase,
  isHumanTurn,
  validCardIds,
  onSelectCard,
  onPlayCard,
}) {
  const [selectedCardId, setSelectedCardId] = useState(null);
  const total = cards.length;

  const activeSelectedId =
    isPlayablePhase &&
    isHumanTurn &&
    selectedCardId &&
    validCardIds.has(selectedCardId) &&
    cards.some((c) => c.id === selectedCardId)
      ? selectedCardId
      : null;

  const selectedCard = activeSelectedId
    ? cards.find((c) => c.id === activeSelectedId)
    : null;

  const handleCardClick = (card) => {
    if (!isPlayablePhase || !isHumanTurn || !validCardIds.has(card.id)) return;
    if (activeSelectedId === card.id) {
      setSelectedCardId(null);
      onPlayCard(card.id);
    } else {
      setSelectedCardId(card.id);
      if (onSelectCard) onSelectCard(card);
    }
  };

  const handleCardDoubleClick = (card) => {
    if (!isPlayablePhase || !isHumanTurn || !validCardIds.has(card.id)) return;
    setSelectedCardId(null);
    onPlayCard(card.id);
  };

  return (
    <div className="player-hand-wrapper">
      {selectedCard && (
        <div className="selected-card-banner" role="status">
          <span>
            Selected{' '}
            <strong>
              {selectedCard.rank}
              {SUIT_SYMBOLS[selectedCard.suit]}
            </strong>
          </span>
          <button
            type="button"
            className="btn btn--primary btn--xs"
            onClick={() => {
              setSelectedCardId(null);
              onPlayCard(selectedCard.id);
            }}
          >
            Play Card
          </button>
        </div>
      )}

      <div className="player-hand" aria-label="Your hand">
        <div className="player-hand__row">
          {cards.map((card, index) => {
            const offsetFromCenter = index - (total - 1) / 2;
            const angle = total > 6 ? offsetFromCenter * 1.15 : offsetFromCenter * 1.9;
            const translateY = Math.abs(offsetFromCenter) * (total > 6 ? 1.2 : 2.1);

            const isLegal = isPlayablePhase && isHumanTurn && validCardIds.has(card.id);
            const isDimmed = isPlayablePhase && isHumanTurn && !validCardIds.has(card.id);
            const isSelected = activeSelectedId === card.id;

            return (
              <div
                key={card.id}
                className={`player-hand__slot ${
                  isSelected ? 'player-hand__slot--selected' : ''
                }`}
                style={{
                  transform: `translateY(${translateY}px) rotate(${angle}deg)`,
                  zIndex: isSelected ? 40 : index + 1,
                }}
              >
                <PlayingCard
                  card={card}
                  size="lg"
                  isTrump={card.suit === trumpSuit}
                  playable={isLegal}
                  selected={isSelected}
                  disabled={isDimmed}
                  onClick={isPlayablePhase ? handleCardClick : undefined}
                  onDoubleClick={isPlayablePhase ? handleCardDoubleClick : undefined}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
