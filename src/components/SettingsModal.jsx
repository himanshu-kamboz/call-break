import React, { useState } from 'react';
import { BOT_DIFFICULTIES } from '../game/constants.js';

/**
 * Settings modal for player name, bot intelligence, round count, speed, and sound.
 */
export default function SettingsModal({ settings, onSave, onClose }) {
  const [form, setForm] = useState(settings);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      playerName: form.playerName.trim() || 'You',
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Settings">
      <form className="modal-card settings-modal" onSubmit={handleSubmit}>
        <div className="modal-card__header">
          <h2>Game Settings</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close settings">
            ✕
          </button>
        </div>

        <div className="form-group">
          <label htmlFor="playerName">Your Name</label>
          <input
            id="playerName"
            type="text"
            maxLength={18}
            value={form.playerName}
            onChange={(e) => setForm({ ...form, playerName: e.target.value })}
          />
        </div>

        <div className="form-group">
          <label htmlFor="botDifficulty">Computer Opponent Difficulty</label>
          <select
            id="botDifficulty"
            value={form.botDifficulty}
            onChange={(e) => setForm({ ...form, botDifficulty: e.target.value })}
          >
            {BOT_DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff.charAt(0).toUpperCase() + diff.slice(1)}
              </option>
            ))}
          </select>
          <small className="form-hint">
            Beginner plays basic legal cards; Intermediate evaluates trumps and ranks; Advanced tracks played cards and bid commitments.
          </small>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="targetRounds">Rounds per Match</label>
            <select
              id="targetRounds"
              value={form.targetRounds}
              onChange={(e) => setForm({ ...form, targetRounds: Number(e.target.value) })}
            >
              {[1, 3, 5, 7, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'Round' : 'Rounds'}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="botSpeed">Bot Pacing</label>
            <select
              id="botSpeed"
              value={form.botSpeed}
              onChange={(e) => setForm({ ...form, botSpeed: e.target.value })}
            >
              <option value="fast">Fast</option>
              <option value="normal">Normal</option>
              <option value="relaxed">Relaxed</option>
            </select>
          </div>
        </div>

        <div className="form-group form-group--inline">
          <label htmlFor="soundEnabled">Sound Effects</label>
          <input
            id="soundEnabled"
            type="checkbox"
            checked={form.soundEnabled}
            onChange={(e) => setForm({ ...form, soundEnabled: e.target.checked })}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary">
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
