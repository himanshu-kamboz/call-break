import React from 'react';
import { SUIT_NAMES, SUIT_SYMBOLS } from '../game/constants.js';

/**
 * Top bar controls inside the active game view.
 */
export default function GameControls({
  state,
  soundEnabled,
  onToggleSound,
  onToggleScoreboard,
  onOpenSettings,
  onOpenRules,
  onRestart,
  onExitHome,
}) {
  const { currentRound, targetRounds, trumpSuit, botDifficulty, completedTricks } = state;

  return (
    <header className="game-topbar">
      <div className="game-topbar__left">
        <button type="button" className="btn btn--ghost btn--sm" onClick={onExitHome}>
          ← Home
        </button>
        <div className="hud-pills">
          <span className="hud-pill">
            Round <strong>{currentRound}/{targetRounds}</strong>
          </span>
          <span className="hud-pill">
            Trump{' '}
            <strong
              className={
                trumpSuit === 'hearts' || trumpSuit === 'diamonds' ? 'text-red' : ''
              }
            >
              {SUIT_SYMBOLS[trumpSuit]} {SUIT_NAMES[trumpSuit]}
            </strong>
          </span>
          <span className="hud-pill hud-pill--hide-mobile">
            Tricks <strong>{completedTricks}/13</strong>
          </span>
          <span className="hud-pill hud-pill--cap hud-pill--hide-mobile">
            AI: <strong>{botDifficulty}</strong>
          </span>
        </div>
      </div>

      <div className="game-topbar__right">
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={onToggleSound}
          title={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
        >
          {soundEnabled ? 'Sound On' : 'Muted'}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onToggleScoreboard}>
          Scoreboard
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onOpenRules}>
          Rules
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onOpenSettings}>
          Settings
        </button>
        <button type="button" className="btn btn--secondary btn--sm" onClick={onRestart}>
          New Match
        </button>
      </div>
    </header>
  );
}
