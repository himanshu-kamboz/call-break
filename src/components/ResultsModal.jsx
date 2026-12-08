import React from 'react';
import { GAME_STATUS, SUIT_NAMES, SUIT_SYMBOLS } from '../game/constants.js';
import { getLeaderboard } from '../game/scoring.js';

/**
 * Modal displayed after each 13-trick round and at the conclusion of the full match.
 */
export default function ResultsModal({
  state,
  onNextRound,
  onRestartGame,
  onViewStats,
}) {
  const {
    gameStatus,
    currentRound,
    targetRounds,
    players,
    bids,
    tricksWon,
    roundScores,
    scores,
    trumpSuit,
  } = state;

  if (
    gameStatus !== GAME_STATUS.ROUND_COMPLETE &&
    gameStatus !== GAME_STATUS.GAME_COMPLETE
  ) {
    return null;
  }

  const isGameComplete = gameStatus === GAME_STATUS.GAME_COMPLETE;
  const leaderboard = getLeaderboard(players, scores);
  const champion = leaderboard[0];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Round results">
      <div className="modal-card results-modal">
        <div className="results-modal__header">
          <span className="table-modal-card__eyebrow">
            {isGameComplete
              ? `Match Complete • ${targetRounds} Rounds`
              : `Round ${currentRound} of ${targetRounds} Complete`}
          </span>
          <h2>
            {isGameComplete
              ? `${champion.player.name} Wins the Match!`
              : `Round ${currentRound} Summary`}
          </h2>
          <p className="results-modal__meta">
            Final Trump: {SUIT_SYMBOLS[trumpSuit]} {SUIT_NAMES[trumpSuit]}
          </p>
        </div>

        <table className="score-table results-table">
          <thead>
            <tr>
              <th>Player</th>
              <th>Bid</th>
              <th>Won</th>
              <th>Round</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, idx) => {
              const rScore = roundScores[idx];
              const madeBid = tricksWon[idx] >= bids[idx];
              return (
                <tr key={player.id} className={player.isHuman ? 'row-human' : ''}>
                  <td>
                    <strong>{player.name}</strong>
                  </td>
                  <td>{bids[idx]}</td>
                  <td>{tricksWon[idx]}</td>
                  <td className={madeBid ? 'score-positive' : 'score-negative'}>
                    {rScore >= 0 ? `+${rScore.toFixed(1)}` : rScore}
                  </td>
                  <td>
                    <strong>{scores[idx].toFixed(1)}</strong>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="results-leaderboard">
          <h4>Cumulative Leaderboard</h4>
          <div className="standings-list">
            {leaderboard.map((entry) => (
              <div
                key={entry.player.id}
                className={`standings-row ${entry.rank === 1 ? 'standings-row--leader' : ''}`}
              >
                <span className="standings-row__rank">#{entry.rank}</span>
                <span className="standings-row__name">{entry.player.name}</span>
                <span className="standings-row__score">{entry.score.toFixed(1)} pts</span>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn--secondary" onClick={onRestartGame}>
            Restart Game
          </button>
          {isGameComplete ? (
            <>
              <button type="button" className="btn btn--secondary" onClick={onViewStats}>
                Statistics
              </button>
              <button type="button" className="btn btn--primary" onClick={onRestartGame}>
                Play Again
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--primary" onClick={onNextRound}>
              Next Round →
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
