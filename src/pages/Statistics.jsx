import React, { useState } from 'react';
import { clearStats, loadStats } from '../utils/storage.js';

/**
 * Displays persistent offline player statistics and completed match history.
 */
export default function Statistics({ onBack }) {
  const [stats, setStats] = useState(() => loadStats());

  const winRate =
    stats.gamesPlayed > 0
      ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100)
      : 0;

  const handleClear = () => {
    setStats(clearStats());
  };

  return (
    <main className="stats-screen">
      <div className="stats-container">
        <header className="stats-header">
          <div>
            <h1>Player Statistics</h1>
            <p>Saved locally on this device for offline play.</p>
          </div>
          <div className="stats-header__actions">
            {stats.history.length > 0 && (
              <button type="button" className="btn btn--secondary btn--sm" onClick={handleClear}>
                Clear History
              </button>
            )}
            <button type="button" className="btn btn--primary btn--sm" onClick={onBack}>
              ← Back to Home
            </button>
          </div>
        </header>

        <section className="stats-grid" aria-label="Summary metrics">
          <div className="stat-box">
            <span className="stat-box__label">Matches Played</span>
            <strong className="stat-box__value">{stats.gamesPlayed}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-box__label">Matches Won</span>
            <strong className="stat-box__value">{stats.gamesWon}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-box__label">Win Rate</span>
            <strong className="stat-box__value">{winRate}%</strong>
          </div>
          <div className="stat-box">
            <span className="stat-box__label">Rounds Played</span>
            <strong className="stat-box__value">{stats.roundsPlayed}</strong>
          </div>
          <div className="stat-box">
            <span className="stat-box__label">Best Match Score</span>
            <strong className="stat-box__value">
              {stats.bestGameScore !== null ? stats.bestGameScore.toFixed(1) : '—'}
            </strong>
          </div>
        </section>

        <section className="stats-history">
          <h2>Recent Match History</h2>
          {stats.history.length === 0 ? (
            <div className="empty-state">
              No completed matches yet. Finish a match to record your results here.
            </div>
          ) : (
            <div className="history-list">
              {stats.history.map((match) => (
                <div key={match.id} className="history-card">
                  <div className="history-card__top">
                    <span
                      className={`history-badge ${
                        match.humanWon ? 'history-badge--win' : 'history-badge--loss'
                      }`}
                    >
                      {match.humanWon ? 'Victory' : 'Finished'}
                    </span>
                    <span className="history-card__meta">
                      {new Date(match.date).toLocaleDateString()} • {match.rounds}{' '}
                      {match.rounds === 1 ? 'Round' : 'Rounds'} •{' '}
                      <span className="hud-pill--cap">{match.difficulty}</span>
                    </span>
                  </div>
                  <div className="history-card__players">
                    {match.players.map((p, idx) => (
                      <div key={idx} className="history-player">
                        <span>{p.name}</span>
                        <strong className={p.score >= 0 ? 'score-positive' : 'score-negative'}>
                          {p.score.toFixed(1)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
