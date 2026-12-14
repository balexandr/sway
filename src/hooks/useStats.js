import { useState, useCallback, useEffect } from 'react';
import { addDays, getTodayKey } from '../utils/daily';
import { syncStats, mergeStats } from '../lib/statsSync';

const STATS_KEY = 'sway-stats';
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

function getDefaultStats() {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    bestTime: null,
    totalTime: 0,
    lastCompletedDate: null,
  };
}

const isCount = (v) => Number.isInteger(v) && v >= 0;

// Field by field, so one corrupt value can't break the stats screen.
function sanitize(raw) {
  const s = getDefaultStats();
  if (!raw || typeof raw !== 'object') return s;
  for (const k of ['gamesPlayed', 'gamesWon', 'currentStreak', 'maxStreak', 'totalTime']) {
    if (isCount(raw[k])) s[k] = raw[k];
  }
  if (isCount(raw.bestTime)) s.bestTime = raw.bestTime;
  if (typeof raw.lastCompletedDate === 'string' && DATE_KEY_RE.test(raw.lastCompletedDate)) {
    s.lastCompletedDate = raw.lastCompletedDate;
  }
  return s;
}

function saveStats(stats) {
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch {}
}

// A streak survives only while the last win is today or yesterday (New York
// days). Otherwise it shows 0 and the reset is saved; maxStreak is kept.
export function loadStats(todayKey = getTodayKey()) {
  let stats;
  try {
    stats = sanitize(JSON.parse(localStorage.getItem(STATS_KEY) || 'null'));
  } catch {
    return getDefaultStats();
  }
  const last = stats.lastCompletedDate;
  if (stats.currentStreak > 0 && last !== todayKey && last !== addDays(todayKey, -1)) {
    stats = { ...stats, currentStreak: 0 };
    saveStats(stats);
  }
  return stats;
}

function isConsecutiveDay(dateA, dateB) {
  if (!dateA || !dateB) return false;
  const diff = Math.abs(new Date(dateB) - new Date(dateA));
  return diff >= 86400000 && diff < 172800000;
}

// Stats after a win on dateKey. Idempotent per day: a repeat for the same
// date returns prev unchanged.
export function applyWin(prev, dateKey, elapsedSeconds) {
  if (prev.lastCompletedDate === dateKey) return prev;
  const currentStreak = isConsecutiveDay(prev.lastCompletedDate, dateKey) || prev.gamesPlayed === 0
    ? prev.currentStreak + 1
    : 1;
  return {
    ...prev,
    gamesPlayed: prev.gamesPlayed + 1,
    gamesWon: prev.gamesWon + 1,
    totalTime: prev.totalTime + elapsedSeconds,
    lastCompletedDate: dateKey,
    bestTime: prev.bestTime === null || elapsedSeconds < prev.bestTime ? elapsedSeconds : prev.bestTime,
    currentStreak,
    maxStreak: Math.max(prev.maxStreak, currentStreak),
  };
}

export function useStats(todayKey) {
  const [stats, setStats] = useState(() => loadStats(todayKey));

  // Signed in: fold in this game's account history so streaks follow the
  // player across devices (hub STATS_SYNC_DESIGN.md).
  useEffect(() => {
    let live = true;
    syncStats('sway').then((server) => {
      if (!live || !server) return;
      setStats((prev) => {
        const next = mergeStats(prev, server);
        if (next !== prev) saveStats(next);
        return next;
      });
    });
    return () => { live = false; };
  }, []);

  const recordGame = useCallback((dateKey, elapsedSeconds) => {
    setStats((prev) => {
      const next = applyWin(prev, dateKey, elapsedSeconds);
      if (next !== prev) saveStats(next);
      return next;
    });
  }, []);

  return { stats, recordGame };
}
