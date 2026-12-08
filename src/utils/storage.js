const SETTINGS_KEY = 'call_break_settings_v1';
const STATS_KEY = 'call_break_stats_v1';

export const DEFAULT_SETTINGS = {
  playerName: 'You',
  botDifficulty: 'intermediate',
  targetRounds: 5,
  soundEnabled: true,
  botSpeed: 'normal',
};

export const DEFAULT_STATS = {
  gamesPlayed: 0,
  gamesWon: 0,
  roundsPlayed: 0,
  totalScore: 0,
  bestGameScore: null,
  history: [],
};

function safeRead(key, fallback) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return fallback;
    }
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function loadSettings() {
  return safeRead(SETTINGS_KEY, DEFAULT_SETTINGS);
}

export function saveSettings(settings) {
  const merged = { ...DEFAULT_SETTINGS, ...settings };
  safeWrite(SETTINGS_KEY, merged);
  return merged;
}

export function loadStats() {
  const stats = safeRead(STATS_KEY, DEFAULT_STATS);
  if (!Array.isArray(stats.history)) {
    stats.history = [];
  }
  return stats;
}

export function recordCompletedGame(summary) {
  const current = loadStats();
  const humanScore = summary.scores[0] ?? 0;
  const maxScore = Math.max(...summary.scores);
  const humanWon = humanScore === maxScore;

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    difficulty: summary.botDifficulty,
    rounds: summary.roundsPlayed,
    players: summary.players.map((p, idx) => ({
      name: p.name,
      isHuman: p.isHuman,
      score: summary.scores[idx],
    })),
    humanWon,
    humanScore,
  };

  const nextBest =
    current.bestGameScore === null
      ? humanScore
      : Math.max(current.bestGameScore, humanScore);

  const updated = {
    gamesPlayed: current.gamesPlayed + 1,
    gamesWon: current.gamesWon + (humanWon ? 1 : 0),
    roundsPlayed: current.roundsPlayed + summary.roundsPlayed,
    totalScore: Math.round((current.totalScore + humanScore) * 10) / 10,
    bestGameScore: nextBest,
    history: [entry, ...current.history].slice(0, 25),
  };

  safeWrite(STATS_KEY, updated);
  return updated;
}

export function clearStats() {
  safeWrite(STATS_KEY, DEFAULT_STATS);
  return DEFAULT_STATS;
}
