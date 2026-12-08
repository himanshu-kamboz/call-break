import React from 'react';
import { SUIT_SYMBOLS } from '../game/constants.js';
import { getLeaderboard } from '../game/scoring.js';

/**
 * Displays live round status, cumulative leaderboard, and round-by-round history.
 */
export default function ScoreBoard({ state, onClose }) {
  const { players, scores, bids, tricksWon, roundHistory, currentRound, targetRounds } = state;
  const leaderboard = getLeaderboard(players, scores);

  return (
    <aside className="scoreboard-drawer" aria-label="Scoreboard">
      <div className="scoreboard-drawer__header">
        <div>
          <h3>Scoreboard</h3>
          <span className="scoreboard-drawer__sub">
            Round {currentRound} of {targetRounds}
          </span>
        </div>
        {onClose && (
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close scoreboard">
            ✕
          </button>
        )}
      </div>

      <div className="scoreboard-section">
        <h4>Cumulative Standings</h4>
        <div className="standings-list">
          {leaderboard.map((entry) => (
            <div
              key={entry.player.id}
              className={`standings-row ${entry.player.isHuman ? 'standings-row--human' : ''}`}
            >
              <span className="standings-row__rank">#{entry.rank}</span>
              <span className="standings-row__name">{entry.player.name}</span>
              <span className="standings-row__score">{entry.score.toFixed(1)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="scoreboard-section">
        <h4>Current Round Progress</h4>
        <table className="score-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Bid</th>
              <th>Won</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p, idx) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>{bids[idx] ?? '—'}</td>
                <td>{tricksWon[idx]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {roundHistory.length > 0 && (
        <div className="scoreboard-section">
          <h4>Previous Rounds</h4>
          <div className="history-table-wrap">
            <table className="score-table score-table--compact">
              <thead>
                <tr>
                  <th>Rd</th>
                  <th>Trump</th>
                  {players.map((p) => (
                    <th key={p.id}>{p.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {roundHistory.map((r) => (
                  <tr key={r.round}>
                    <td>{r.round}</td>
                    <td>{SUIT_SYMBOLS[r.trumpSuit]}</td>
                    {r.roundScores.map((val, idx) => (
                      <td
                        key={idx}
                        className={val >= 0 ? 'score-positive' : 'score-negative'}
                      >
                        {val >= 0 ? `+${val}` : val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </aside>
  );
}
