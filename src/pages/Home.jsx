import React from 'react';

/**
 * Landing screen featuring the Call Break emblem, primary Play button,
 * and access to Settings, Statistics, and Game Instructions.
 */
export default function Home({
  settings,
  onPlay,
  onOpenSettings,
  onOpenStats,
  onOpenRules,
}) {
  return (
    <main className="home-screen">
      <div className="home-card">
        <div className="home-logo" aria-hidden="true">
          <span className="home-logo__suit">♠</span>
          <span className="home-logo__suit home-logo__suit--red">♥</span>
          <span className="home-logo__suit">♣</span>
          <span className="home-logo__suit home-logo__suit--red">♦</span>
        </div>

        <h1 className="home-title">Call Break</h1>
        <p className="home-subtitle">
          Offline 4-Player Trick-Taking Card Game with Two-Stage Trump Auctions
        </p>

        <div className="home-summary-pills">
          <span className="hud-pill">Player: <strong>{settings.playerName}</strong></span>
          <span className="hud-pill hud-pill--cap">
            AI: <strong>{settings.botDifficulty}</strong>
          </span>
          <span className="hud-pill">
            Match: <strong>{settings.targetRounds} {settings.targetRounds === 1 ? 'Round' : 'Rounds'}</strong>
          </span>
        </div>

        <div className="home-actions">
          <button type="button" className="btn btn--primary btn--lg" onClick={onPlay}>
            Play Match
          </button>

          <div className="home-actions__row">
            <button type="button" className="btn btn--secondary" onClick={onOpenSettings}>
              Settings
            </button>
            <button type="button" className="btn btn--secondary" onClick={onOpenStats}>
              Statistics
            </button>
            <button type="button" className="btn btn--secondary" onClick={onOpenRules}>
              How to Play
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
