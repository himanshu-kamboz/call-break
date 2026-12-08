import React, { useEffect, useState } from 'react';
import GameControls from '../components/GameControls.jsx';
import GameTable from '../components/GameTable.jsx';
import ResultsModal from '../components/ResultsModal.jsx';
import ScoreBoard from '../components/ScoreBoard.jsx';
import { GAME_STATUS } from '../game/constants.js';
import { useGame } from '../hooks/useGame.js';

/**
 * Active Call Break match page coordinating controls, felt table,
 * optional scoreboard drawer, and round/match results.
 */
export default function Game({
  settings,
  onToggleSound,
  onOpenSettings,
  onOpenRules,
  onOpenStats,
  onExitHome,
}) {
  const { state, dealAnimation, collectingWinner, validHumanCardIds, actions } =
    useGame(settings);
  const [showScoreboard, setShowScoreboard] = useState(false);

  // Deal first 5 cards immediately upon entering a fresh match
  useEffect(() => {
    if (state.gameStatus === GAME_STATUS.WAITING) {
      actions.startGame();
    }
  }, [state.gameStatus, actions]);

  const handleRestart = () => {
    actions.resetGame();
  };

  return (
    <div className="game-page">
      <GameControls
        state={state}
        soundEnabled={settings.soundEnabled}
        onToggleSound={onToggleSound}
        onToggleScoreboard={() => setShowScoreboard((prev) => !prev)}
        onOpenSettings={onOpenSettings}
        onOpenRules={onOpenRules}
        onRestart={handleRestart}
        onExitHome={onExitHome}
      />

      {state.error && (
        <div className="error-toast" role="alert">
          {state.error}
        </div>
      )}

      <div className="game-workspace">
        <GameTable
          state={state}
          dealAnimation={dealAnimation}
          collectingWinner={collectingWinner}
          validHumanCardIds={validHumanCardIds}
          soundEnabled={settings.soundEnabled}
          actions={actions}
        />

        {showScoreboard && (
          <ScoreBoard state={state} onClose={() => setShowScoreboard(false)} />
        )}
      </div>

      <ResultsModal
        state={state}
        onNextRound={actions.startNextRound}
        onRestartGame={handleRestart}
        onViewStats={onOpenStats}
      />
    </div>
  );
}
