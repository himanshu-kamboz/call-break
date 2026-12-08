import React, { useState } from 'react';
import HowToPlayModal from './components/HowToPlayModal.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import Game from './pages/Game.jsx';
import Home from './pages/Home.jsx';
import Statistics from './pages/Statistics.jsx';
import { soundFX } from './utils/sound.js';
import { loadSettings, saveSettings } from './utils/storage.js';

export default function App() {
  const [page, setPage] = useState('home'); // 'home' | 'game' | 'statistics'
  const [settings, setSettings] = useState(() => loadSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [showRules, setShowRules] = useState(false);

  const handleSaveSettings = (nextSettings) => {
    const saved = saveSettings(nextSettings);
    setSettings(saved);
    soundFX.buttonClick(saved.soundEnabled);
  };

  const handleToggleSound = () => {
    const nextEnabled = !settings.soundEnabled;
    handleSaveSettings({ ...settings, soundEnabled: nextEnabled });
  };

  const navigate = (nextPage) => {
    soundFX.buttonClick(settings.soundEnabled);
    setPage(nextPage);
  };

  return (
    <div className="app-shell">
      <div key={page} className="screen-transition">
        {page === 'home' && (
          <Home
            settings={settings}
            onPlay={() => navigate('game')}
            onOpenSettings={() => {
              soundFX.buttonClick(settings.soundEnabled);
              setShowSettings(true);
            }}
            onOpenStats={() => navigate('statistics')}
            onOpenRules={() => {
              soundFX.buttonClick(settings.soundEnabled);
              setShowRules(true);
            }}
          />
        )}

        {page === 'game' && (
          <Game
            settings={settings}
            onToggleSound={handleToggleSound}
            onOpenSettings={() => {
              soundFX.buttonClick(settings.soundEnabled);
              setShowSettings(true);
            }}
            onOpenRules={() => {
              soundFX.buttonClick(settings.soundEnabled);
              setShowRules(true);
            }}
            onOpenStats={() => navigate('statistics')}
            onExitHome={() => navigate('home')}
          />
        )}

        {page === 'statistics' && <Statistics onBack={() => navigate('home')} />}
      </div>

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={handleSaveSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showRules && <HowToPlayModal onClose={() => setShowRules(false)} />}
    </div>
  );
}
