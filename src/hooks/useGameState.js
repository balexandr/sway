import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import puzzles from '../data/puzzles.json';
import { allBars, torque } from '../utils/engine';

const STORAGE_KEY = 'sway-game-state';
const EPOCH = '2026-12-03';

function getTodayKey() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
}

// A save only carries over if the puzzle content still matches (Mirror's
// stale-save lesson: never trust the date key alone).
const fingerprintOf = (p) => `${p.word}:${p.tray}:${JSON.stringify(p.mobile)}`;

function loadState(dateKey, fingerprint) {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || saved.dateKey !== dateKey || saved.fingerprint !== fingerprint) return null;
    return saved;
  } catch { return null; }
}

function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

export function useGameState() {
  const dateKey = getTodayKey();
  const puzzle = puzzles[dateKey] || null;
  const puzzleNumber = Math.floor((new Date(dateKey) - new Date(EPOCH)) / 86400000) + 1;
  const fingerprint = puzzle ? fingerprintOf(puzzle) : null;
  const L = puzzle ? puzzle.word.length : 0;
  const tray = useMemo(() => (puzzle ? [...puzzle.tray] : []), [puzzle]);
  const bars = useMemo(() => (puzzle ? allBars(puzzle.mobile) : []), [puzzle]);

  // placed[hook] = index into tray, or null
  const [placed, setPlaced] = useState(() => Array(L).fill(null));
  const [selected, setSelected] = useState(null); // tray index picked up
  const [gameStatus, setGameStatus] = useState('playing');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [lastPlaced, setLastPlaced] = useState(null); // { hook, n } for the drop animation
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
    const saved = loadState(dateKey, fingerprint);
    if (saved) {
      setPlaced(saved.placed);
      setGameStatus(saved.gameStatus || 'playing');
      elapsedRef.current = saved.elapsedSeconds || 0;
      setElapsedSeconds(elapsedRef.current);
      if (saved.gameStatus !== 'won' && saved.placed.some((x) => x != null)) setTimerRunning(true);
    }
    setInitialized(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  useEffect(() => {
    if (!initialized || !puzzle) return;
    saveState({ dateKey, fingerprint, placed, gameStatus, elapsedSeconds });
  }, [placed, gameStatus, elapsedSeconds, initialized, dateKey, fingerprint, puzzle]);

  const letters = useMemo(() => placed.map((i) => (i == null ? '' : tray[i])), [placed, tray]);
  const torques = useMemo(() => bars.map((b) => torque(b, letters)), [bars, letters]);
  const allFilled = letters.every(Boolean);
  const allBalanced = torques.every((t) => t === 0);
  const spelled = letters.join('');
  const solved = !!puzzle && allFilled && allBalanced && spelled === puzzle.word;
  // Balanced with letters that don't make the word (the generator guarantees
  // no other dictionary word balances, so this is always a non-word).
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

  const generateShareText = useCallback(() => {
    if (!puzzle || gameStatus !== 'won') return '';
    const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
    const ss = String(elapsedSeconds % 60).padStart(2, '0');
    return `Sway #${puzzleNumber} ⚖️ ${mm}:${ss}\n${'▬'.repeat(bars.length)} ${bars.length} bar${bars.length > 1 ? 's' : ''} balanced`;
  }, [puzzle, gameStatus, elapsedSeconds, puzzleNumber, bars.length]);

  return {
    puzzle,
    dateKey,
    puzzleNumber,
    initialized,
    tray,
    placed,
    letters,
    bars,
    torques,
    selected,
    setSelected: (i) => gameStatus === 'playing' && setSelected(i),
    placeOn,
    removeFrom,
    reset,
    lastPlaced,
    allFilled,
    balancedNotWord,
    gameStatus,
    elapsedSeconds,
    timerRunning,
    generateShareText,
  };
}
