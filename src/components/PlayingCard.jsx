import React from 'react';
import { SUIT_SYMBOLS } from '../game/constants.js';

/**
 * Renders a realistic casino-grade playing card (face-up or face-down)
 * with sharp rank/suit typography, court frames, trump indicator, and selection states.
 */
export default function PlayingCard({
  card,
  faceDown = false,
  backTheme = 'black',
  playable = false,
  selected = false,
  disabled = false,
  isTrump = false,
  isWinning = false,
  size = 'md',
  className = '',
  onClick,
  onDoubleClick,
  style,
}) {
  if (faceDown || !card) {
    return (
      <div
        className={`playing-card playing-card--back playing-card--back-${backTheme} playing-card--${size} ${className}`}
        style={style}
        aria-hidden="true"
      >
        <div className="playing-card__back-pattern" />
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const symbol = SUIT_SYMBOLS[card.suit];
  const isCourt =
    card.rank === 'J' || card.rank === 'Q' || card.rank === 'K' || card.rank === 'A';

  const classes = [
    'playing-card',
    `playing-card--${size}`,
    isRed ? 'playing-card--red' : 'playing-card--black',
    playable ? 'playing-card--playable' : '',
    selected ? 'playing-card--selected' : '',
    disabled ? 'playing-card--disabled' : '',
    isTrump ? 'playing-card--trump' : '',
    isWinning ? 'playing-card--winning' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={classes}
      onClick={onClick && playable && !disabled ? () => onClick(card) : undefined}
      onDoubleClick={
        onDoubleClick && playable && !disabled ? () => onDoubleClick(card) : undefined
      }
      disabled={onClick ? !playable || disabled : undefined}
      style={style}
      aria-pressed={onClick ? selected : undefined}
      aria-label={`${card.rank} of ${card.suit}${isTrump ? ' (Trump)' : ''}${
        selected ? ' (Selected)' : ''
      }`}
      title={
        onClick && !playable
          ? 'You must follow the leading suit when possible'
          : selected
            ? `Click again to play ${card.rank}${symbol}`
            : `${card.rank} of ${card.suit}`
      }
    >
      <div className="playing-card__corner playing-card__corner--top">
        <span className="playing-card__rank">{card.rank}</span>
        <span className="playing-card__suit">{symbol}</span>
      </div>

      <div className="playing-card__center">
        {isCourt ? (
          <div className="playing-card__court">
            <span className="playing-card__court-rank">{card.rank}</span>
            <span className="playing-card__court-suit">{symbol}</span>
          </div>
        ) : (
          <span className="playing-card__center-pip">{symbol}</span>
        )}
      </div>

      <div className="playing-card__corner playing-card__corner--bottom">
        <span className="playing-card__rank">{card.rank}</span>
        <span className="playing-card__suit">{symbol}</span>
      </div>

      {isTrump && <span className="playing-card__trump-dot" title="Trump suit" />}
    </Tag>
  );
}
