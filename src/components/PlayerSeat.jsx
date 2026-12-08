import React from 'react';
import { SUIT_SYMBOLS } from '../game/constants.js';
import PlayingCard from './PlayingCard.jsx';

function AvatarIcon({ avatar, isHuman }) {
  const palette = {
    player: { bg: '#d97706', fg: '#fffbeb' },
    'bot-1': { bg: '#0284c7', fg: '#f0f9ff' },
    'bot-2': { bg: '#7c3aed', fg: '#f5f3ff' },
    'bot-3': { bg: '#0d9488', fg: '#f0fdfa' },
  };
  const colors = palette[avatar] || palette.player;

  return (
    <div
      className="player-seat__avatar"
      style={{ backgroundColor: colors.bg, color: colors.fg }}
      aria-hidden="true"
    >
      {isHuman ? (
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor">
          <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4.42 0-8 2.24-8 5v1h16v-1c0-2.76-3.58-5-8-5Z" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor">
          <path d="M12 2a2 2 0 0 1 2 2v1h3a3 3 0 0 1 3 3v7a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8a3 3 0 0 1 3-3h3V4a2 2 0 0 1 2-2Zm-3 9a1.5 1.5 0 1 0 1.5 1.5A1.5 1.5 0 0 0 9 11Zm6 0a1.5 1.5 0 1 0 1.5 1.5A1.5 1.5 0 0 0 15 11Zm-5 4.5h4a1 1 0 0 0 0-2h-4a1 1 0 0 0 0 2Z" />
        </svg>
      )}
    </div>
  );
}

/**
 * Renders a player's seat around the felt table with avatar, name, bid/tricks stats,
 * cumulative score, auction status badge, and animated bot card backs.
 */
export default function PlayerSeat({
  player,
  position,
  isActiveTurn,
  bid,
  tricksWon,
  score,
  auctionBadge,
  isTrumpHolder,
  trumpSuit,
  visibleCardCount,
}) {
  const cardCount = visibleCardCount ?? player.hand?.length ?? 0;
  const visibleBacks = Math.min(cardCount, 6);

  return (
    <div
      className={`player-seat player-seat--${position} ${
        isActiveTurn ? 'player-seat--active' : ''
      }`}
    >
      <div className="player-seat__card">
        <AvatarIcon avatar={player.avatar} isHuman={player.isHuman} />
        <div className="player-seat__info">
          <div className="player-seat__name-row">
            <span className="player-seat__name">{player.name}</span>
            {isActiveTurn && <span className="turn-indicator-dot" title="Active turn" />}
            {isTrumpHolder && trumpSuit && (
              <span
                className="player-seat__trump-tag"
                title={`Controls trump (${SUIT_SYMBOLS[trumpSuit]})`}
              >
                {SUIT_SYMBOLS[trumpSuit]}
              </span>
            )}
          </div>
          <div className="player-seat__metrics">
            <span>
              Tricks: <strong>{tricksWon}</strong>
              {bid !== null && bid !== undefined ? ` / ${bid}` : ''}
            </span>
            <span className="player-seat__divider">•</span>
            <span>
              Pts: <strong>{score.toFixed ? score.toFixed(1) : score}</strong>
            </span>
          </div>
        </div>
      </div>

      {auctionBadge && <div className="player-seat__badge">{auctionBadge}</div>}

      {!player.isHuman && cardCount > 0 && (
        <div className="player-seat__bot-cards" aria-label={`${cardCount} cards remaining`}>
          {Array.from({ length: visibleBacks }).map((_, idx) => (
            <PlayingCard
              key={idx}
              faceDown
              backTheme={idx % 2 === 0 ? 'red' : 'black'}
              size="sm"
            />
          ))}
          <span className="player-seat__card-count">{cardCount}</span>
        </div>
      )}
    </div>
  );
}
