import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import puzzles from '../data/puzzles.json';
import { allBars, torque } from '../utils/engine';
import { formatTime } from '../utils/format';
import { puzzleNumberFor } from '../utils/daily';

const STORAGE_KEY = 'sway-game-state';

// A save only carries over if the puzzle content still matches (Mirror's
// stale-save lesson: never trust the date key alone).
export const fingerprintOf = (p) => `${p.word}:${p.tray}:${JSON.stringify(p.mobile)}`;

export const isPermutation = (o, n) =>
  Array.isArray(o) && o.length === n && [...o].sort((a, b) => a - b).every((v, i) => v === i);

// placed[hook] = tray index or null; each tray tile hangs on at most one hook.
const isValidPlacement = (placed, hookCount, trayCount) => {
  if (!Array.isArray(placed) || placed.length !== hookCount) return false;
  const used = placed.filter((x) => x != null);
  return used.every((x) => Number.isInteger(x) && x >= 0 && x < trayCount) && new Set(used).size === used.length;
};

// Today's save, normalized, or null when there is none or it doesn't fit
// this puzzle (corrupt or edited storage falls back to a fresh game).
export function loadState(puzzle, dateKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return null;
    if (saved.dateKey !== dateKey || saved.fingerprint !== fingerprintOf(puzzle)) return null;
    if (!isValidPlacement(saved.placed, puzzle.word.length, puzzle.tray.length)) return null;
    const gameStatus = saved.gameStatus ?? 'playing';
    if (gameStatus !== 'playing' && gameStatus !== 'won') return null;
    if (gameStatus === 'won' && saved.placed.map((i) => puzzle.tray[i]).join('') !== puzzle.word) return null;
    const elapsed = saved.elapsedSeconds;
    return {
      placed: saved.placed,
      order: isPermutation(saved.order, puzzle.tray.length) ? saved.order : null,
      gameStatus,
      elapsedSeconds: Number.isInteger(elapsed) && elapsed >= 0 ? elapsed : 0,
      winHandled: saved.winHandled === true,
    };
  } catch { return null; }
}

function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function buildShareText(puzzleNumber, elapsedSeconds, barCount) {
  return `Sway #${puzzleNumber} ⚖️ ${formatTime(elapsedSeconds)}\n${'▬'.repeat(barCount)} ${barCount} bar${barCount > 1 ? 's' : ''} balanced`;
}

// State for one day's puzzle. The caller remounts it (key={dateKey}) when
// the day rolls over, so nothing carries across days.
export function useGameState(dateKey) {
  const puzzle = puzzles[dateKey] || null;
  const puzzleNumber = puzzleNumberFor(dateKey);
  const fingerprint = puzzle ? fingerprintOf(puzzle) : null;
  const L = puzzle ? puzzle.word.length : 0;
  const tray = useMemo(() => (puzzle ? [...puzzle.tray] : []), [puzzle]);
  const bars = useMemo(() => (puzzle ? allBars(puzzle.mobile) : []), [puzzle]);

  // placed[hook] = index into tray, or null
  const [placed, setPlaced] = useState(() => Array(L).fill(null));
  const [selected, setSelected] = useState(null); // tray index picked up
  // Display order of the tray. Shuffling only permutes this; placed[] keeps
  // pointing at stable tray indices.
  const [order, setOrder] = useState(() => tray.map((_, i) => i));
  const [gameStatus, setGameStatus] = useState('playing');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [lastPlaced, setLastPlaced] = useState(null); // { hook, n } for the drop animation
  // Win side effects (stats, history, share cookie) already ran for today.
  const [winHandled, setWinHandled] = useState(false);
  const elapsedRef = useRef(0);
  const nRef = useRef(0);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      elapsedRef.current += 1;
      setElapsedSeconds(elapsedRef.current);
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!puzzle) { setInitialized(true); return; }
    const saved = loadState(puzzle, dateKey);
    if (saved) {
      setPlaced(saved.placed);
      if (saved.order) setOrder(saved.order);
      setGameStatus(saved.gameStatus);
      setWinHandled(saved.winHandled);
      elapsedRef.current = saved.elapsedSeconds;
      setElapsedSeconds(saved.elapsedSeconds);
      if (saved.gameStatus !== 'won' && saved.placed.some((x) => x != null)) setTimerRunning(true);
    }
    setInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  useEffect(() => {
    if (!initialized || !puzzle) return;
    saveState({ dateKey, fingerprint, placed, order, gameStatus, elapsedSeconds, winHandled });
  }, [placed, order, gameStatus, elapsedSeconds, winHandled, initialized, dateKey, fingerprint, puzzle]);

  const letters = useMemo(() => placed.map((i) => (i == null ? '' : tray[i])), [placed, tray]);
  const torques = useMemo(() => bars.map((b) => torque(b, letters)), [bars, letters]);
  const allFilled = letters.every(Boolean);
  const allBalanced = torques.every((t) => t === 0);
  const spelled = letters.join('');
  const solved = !!puzzle && allFilled && allBalanced && spelled === puzzle.word;
  // Balanced but not the answer. Only possible on the legacy decoy days
  // (through 2026-12-04, where the generator guaranteed no other dictionary
  // word balances); since then exactly one arrangement balances at all.
  const balancedNotWord = !!puzzle && allFilled && allBalanced && !solved;

  useEffect(() => {
    if (solved && gameStatus === 'playing') {
      setGameStatus('won');
      setTimerRunning(false);
      setSelected(null);
    }
  }, [solved, gameStatus]);

  const placeOn = useCallback((hook, trayIndex = selected) => {
    if (gameStatus !== 'playing' || trayIndex == null) return;
    setPlaced((prev) => {
      const next = prev.map((x) => (x === trayIndex ? null : x)); // moving from another hook
      next[hook] = trayIndex; // whatever was here goes back to the tray
      return next;
    });
    setSelected(null);
    setTimerRunning(true);
    nRef.current += 1;
    setLastPlaced({ hook, n: nRef.current });
  }, [gameStatus, selected]);

  const removeFrom = useCallback((hook) => {
    if (gameStatus !== 'playing') return;
    setPlaced((prev) => prev.map((x, i) => (i === hook ? null : x)));
  }, [gameStatus]);

  const reset = useCallback(() => {
    if (gameStatus !== 'playing') return;
    setPlaced(Array(L).fill(null));
    setSelected(null);
  }, [gameStatus, L]);

  // Fisher-Yates, retried so the tray visibly changes (tiles with the same
  // letter count as identical, so compare letters, not indices).
  const shuffle = useCallback(() => {
    if (gameStatus !== 'playing') return;
    setOrder((prev) => {
      const key = (o) => o.map((i) => tray[i]).join('');
      if (new Set(tray).size < 2) return prev;
      let next = prev;
      for (let tries = 0; tries < 10 && key(next) === key(prev); tries++) {
        next = [...prev];
        for (let i = next.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [next[i], next[j]] = [next[j], next[i]];
        }
      }
      return next;
    });
  }, [gameStatus, tray]);

  const generateShareText = useCallback(() => {
    if (!puzzle || gameStatus !== 'won') return '';
    return buildShareText(puzzleNumber, elapsedSeconds, bars.length);
  }, [puzzle, gameStatus, elapsedSeconds, puzzleNumber, bars.length]);

  const markWinHandled = useCallback(() => setWinHandled(true), []);

  return {
    puzzle,
    dateKey,
    puzzleNumber,
    initialized,
    tray,
    order,
    placed,
    letters,
    bars,
    torques,
    selected,
    setSelected: (i) => gameStatus === 'playing' && setSelected(i),
    placeOn,
    removeFrom,
    reset,
    shuffle,
    lastPlaced,
    allFilled,
    balancedNotWord,
    gameStatus,
    elapsedSeconds,
    timerRunning,
    generateShareText,
    winHandled,
    markWinHandled,
  };
}
