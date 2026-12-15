import { useState, useEffect, useRef } from 'react';
import { useGameState } from './hooks/useGameState';
import { useStats } from './hooks/useStats';
import Mobile from './components/Mobile';
import WinScreen from './components/WinScreen';
import HowToPlay from './components/HowToPlay';
import StatsScreen from './components/StatsScreen';
import LeaderboardPanel from './components/LeaderboardPanel';
import styles from './App.module.css';
import { GameLogo } from './components/GameLogo';
import { NoodleLogoIcon } from './components/NoodleLogo';
import { recordTodayShare, getCompletedTodayCount, buildShareAllText, TOTAL_GAMES } from './utils/shareAll';
import { toLeaderboardScore } from './utils/leaderboardScore';
import { fetchTodayBoard, findMyRow, wouldQualify } from './utils/leaderboard';
import { value } from './utils/engine';
import { formatTime } from './utils/format';
import { getTodayKey } from './utils/daily';
import { IconCheckmark, IconShare, IconLeaderboard, IconReset, IconShuffle } from './components/Icons';
import { recordHistory } from './lib/history';
import Presence from './components/Presence';
import { haptic } from './utils/haptics';
import BugReport from './components/BugReport';
import { withLink } from './utils/shareLink';
import { useShareAllCard } from './utils/useShareAllCard';

const HOW_TO_PLAY_KEY = 'sway-how-to-play-seen';
const DRAG_PX = 6;
const DAY_CHECK_MS = 30000;

// Today's New York date key, kept current while the tab stays open
// (re-checked on an interval and whenever the tab becomes visible again).
function useTodayKey() {
  const [todayKey, setTodayKey] = useState(getTodayKey);
  useEffect(() => {
    const check = () => setTodayKey(getTodayKey());
    const id = setInterval(check, DAY_CHECK_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return todayKey;
}

// Remounting per day gives the new puzzle a fresh board, timer and UI state.
export default function App() {
  const todayKey = useTodayKey();
  return <Game key={todayKey} dateKey={todayKey} />;
}

function Game({ dateKey }) {
  const {
    puzzle,
    puzzleNumber,
    initialized,
    tray,
    order,
    placed,
    letters,
    bars,
    torques,
    selected,
    setSelected,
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
  } = useGameState(dateKey);

  const { stats, recordGame } = useStats(dateKey);

  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [winDismissed, setWinDismissed] = useState(false);
  const [winReady, setWinReady] = useState(false);
  const [shareAllCount, setShareAllCount] = useState(0);
  const [shareAllCopied, setShareAllCopied] = useState(false);
  const currentYear = new Date().getFullYear();

  // Let the mobile settle and the word light up before the card covers it.
  useEffect(() => {
    if (gameStatus !== 'won') return;
    const t = setTimeout(() => setWinReady(true), lastPlaced ? 1700 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStatus]);

  useEffect(() => {
    try {
      if (!localStorage.getItem(HOW_TO_PLAY_KEY)) setShowHowToPlay(true);
    } catch {}
  }, []);

  const dismissHowToPlay = () => {
    setShowHowToPlay(false);
    try { localStorage.setItem(HOW_TO_PLAY_KEY, '1'); } catch {}
  };

  // Win side effects run once per day: winHandled is saved with the game, so
  // reopening a solved puzzle doesn't re-record it. The ref covers StrictMode.
  const [checkBoard, setCheckBoard] = useState(false);
  const winHandledRef = useRef(false);
  useEffect(() => {
    if (gameStatus !== 'won' || winHandled || winHandledRef.current) return;
    winHandledRef.current = true;
    markWinHandled();
    recordGame(dateKey, elapsedSeconds);
    recordTodayShare('sway', dateKey, generateShareText());
    recordHistory('sway', 'won', toLeaderboardScore(elapsedSeconds).scoreDisplay);
    haptic('success');
    setCheckBoard(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameStatus, winHandled]);

  // Auto-opens the leaderboard (initials prompt included) after a qualifying win.
  useEffect(() => {
    if (!checkBoard) return;
    const t = setTimeout(() => {
      const pending = toLeaderboardScore(elapsedSeconds);
      fetchTodayBoard('sway', dateKey).then((board) => {
        if (!board.config) return;
        if (findMyRow('sway', board.rows)) return;
        if (wouldQualify(pending.score, board.rows, board.config)) setShowLeaderboard(true);
      });
    }, 3600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkBoard]);

  useEffect(() => {
    setShareAllCount(getCompletedTodayCount(dateKey));
  }, [gameStatus, dateKey]);

  // ── Drag and tap ────────────────────────────────────────────────
  // One gesture system for tray tiles and hung tiles. A press that never
  // moves past DRAG_PX is a tap: tap a tray letter to pick it up, tap a
  // hung letter to send it back, tap an empty hook to hang the picked-up
  // letter. A real drag drops on whatever hook is under the finger.
  const [drag, setDrag] = useState(null); // { trayIdx, x, y, over }
  const dragRef = useRef(null);

  const hookAt = (x, y) => {
    const el = document.elementFromPoint(x, y)?.closest?.('[data-hook]');
    return el ? Number(el.getAttribute('data-hook')) : null;
  };

  const beginGesture = (e, gesture) => {
    if (gameStatus !== 'playing') return;
    e.preventDefault();
    dragRef.current = { ...gesture, sx: e.clientX, sy: e.clientY, moved: false };
    const move = (ev) => {
      const g = dragRef.current;
      if (!g || g.trayIdx == null) return;
      if (!g.moved && Math.hypot(ev.clientX - g.sx, ev.clientY - g.sy) < DRAG_PX) return;
      g.moved = true;
      setDrag({ trayIdx: g.trayIdx, x: ev.clientX, y: ev.clientY, over: hookAt(ev.clientX, ev.clientY) });
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const g = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!g) return;
      if (g.moved) {
        const over = hookAt(ev.clientX, ev.clientY);
        if (over != null) placeOn(over, g.trayIdx);
        else if (g.from === 'hook') removeFrom(g.hook);
        return;
      }
      if (g.from === 'tray') setSelected(selected === g.trayIdx ? null : g.trayIdx);
      else if (g.trayIdx != null) removeFrom(g.hook);
      else if (selected != null) placeOn(g.hook);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const onHookDown = (e, hook, trayIdx) => beginGesture(e, { from: 'hook', hook, trayIdx: trayIdx ?? null });

  const shareAllCard = useShareAllCard(dateKey, shareAllCount);
  const handleShareAll = async () => {
    if (await shareAllCard.share()) return;
    const text = buildShareAllText(dateKey);
    if (!text) return;
    if (navigator.share) {
      try { await navigator.share({ text: withLink(text) }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(withLink(text)); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = withLink(text);
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setShareAllCopied(true);
    setTimeout(() => setShareAllCopied(false), 2500);
  };

  const footer = (
    <footer className={styles.footer}>
      <a href="https://noodlegames.co" target="_blank" rel="noopener noreferrer" className={styles.footerLogo}>
        <NoodleLogoIcon size={18} /> NoodleGames
      </a>
      {shareAllCount > 0 && (
        <button
          className={`${styles.footerShareAll} ${shareAllCopied ? styles.copied : ''}`}
          onClick={handleShareAll}
        >
          {shareAllCopied
            ? <><IconCheckmark size={13} /> Copied</>
            : <><IconShare size={13} /> Share all completed ({shareAllCount}/{TOTAL_GAMES})</>}
        </button>
      )}
      <BugReport game="Sway" />
      <a href="https://noodlegames.co/privacy" target="_blank" rel="noopener noreferrer" className={styles.footerPrivacy}>Privacy Policy</a>
      <span className={styles.footerCopy}>© {currentYear} NoodleGames.co</span>
    </footer>
  );

  const Logo = () => (
    <h1 className={styles.logo}>
      <GameLogo />
      <span className={styles.logoText}>Sway</span>
    </h1>
  );

  if (!initialized) return null;

  if (!puzzle) {
    return (
      <div className={styles.container}>
        <header className={styles.header}>
          <div className={styles.headerLeft}><Logo /></div>
        </header>
        <div className={styles.noPuzzle}>
          <span className={styles.noPuzzleEmoji}><GameLogo size={44} /></span>
          <p>No puzzle for today yet.</p>
          <p className={styles.muted}>Check back tomorrow!</p>
        </div>
        {footer}
      </div>
    );
  }

  const solved = gameStatus === 'won';
  const balancedCount = torques.filter((t) => t === 0).length;
  const anyPlaced = placed.some((x) => x != null);

  let message = 'Hang every letter so each bar balances. Letters weigh A=1 to Z=26.';
  if (solved) message = '';
  else if (balancedNotWord) message = 'Balanced! But that doesn’t spell a word. Try other letters.';
  else if (selected != null) message = `Tap a hook to hang ${tray[selected]}.`;
  else if (allFilled) message = 'Every hook is full. Swap letters until every bar sits level.';

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Logo />
          {puzzleNumber > 0 && <span className={styles.puzzleNumber}>#{puzzleNumber}</span>}
        </div>
        <div className={styles.headerRight}>
          <button className={styles.iconButton} onClick={() => setShowLeaderboard(true)} aria-label="Leaderboard">
            <IconLeaderboard size={20} />
          </button>
          <button className={styles.iconButton} onClick={() => setShowStats(true)} aria-label="Statistics">
            <svg className={styles.statsIcon} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M4 20H20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              <rect x="6" y="11" width="2.8" height="7" rx="1" fill="currentColor" />
              <rect x="10.6" y="7" width="2.8" height="11" rx="1" fill="currentColor" opacity="0.9" />
              <rect x="15.2" y="4" width="2.8" height="14" rx="1" fill="currentColor" opacity="0.8" />
            </svg>
          </button>
          <button className={styles.iconButton} onClick={() => setShowHowToPlay(true)} aria-label="How to play">?</button>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.statusBar}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Time</span>
            <span className={`${styles.statValue} ${styles.movesValue} ${!timerRunning && !solved && anyPlaced ? styles.timerPaused : ''}`}>
              {formatTime(elapsedSeconds)}
            </span>
          </div>
          <div className={`${styles.stat} ${styles.statDivided}`}>
            <span className={styles.statLabel}>Level bars</span>
            <span className={styles.statValue}>{solved ? bars.length : balancedCount}/{bars.length}</span>
          </div>
          <div className={styles.actions}>
            <button type="button" className={styles.actionButton} onClick={shuffle} disabled={solved} aria-label="Shuffle letters">
              <IconShuffle size={15} />
            </button>
            <button type="button" className={styles.actionButton} onClick={reset} disabled={solved || !anyPlaced} aria-label="Clear all hooks">
              <IconReset size={15} />
            </button>
          </div>
        </div>

        <div className={styles.stage}>
          <Mobile
            mobile={puzzle.mobile}
            bars={bars}
            torques={torques}
            letters={letters}
            tray={tray}
            placed={placed}
            selected={selected}
            solved={solved}
            dragOver={drag ? drag.over : null}
            lastPlaced={lastPlaced}
            onHookDown={onHookDown}
          />
        </div>

        {solved ? (
          <div className={styles.reveal}>
            {[...puzzle.word].map((ch, i) => (
              <span key={i} style={{ animationDelay: `${300 + i * 110}ms` }}>{ch}</span>
            ))}
          </div>
        ) : (
          <div className={styles.tray} role="group" aria-label="Letter tray">
            {order.map((i) => {
              const ch = tray[i];
              const used = placed.includes(i);
              const lifted = drag && drag.trayIdx === i;
              return (
                <button
                  key={i}
                  type="button"
                  className={[
                    styles.trayTile,
                    used ? styles.trayUsed : '',
                    selected === i ? styles.traySelected : '',
                    lifted ? styles.trayLifted : '',
                  ].join(' ')}
                  disabled={used}
                  onPointerDown={(e) => !used && beginGesture(e, { from: 'tray', trayIdx: i })}
                  aria-label={`${ch}, weighs ${value(ch)}`}
                >
                  <span className={styles.trayLetter}>{ch}</span>
                  <span className={styles.trayValue}>{value(ch)}</span>
                </button>
              );
            })}
          </div>
        )}

        {message && <p className={`${styles.hint} ${balancedNotWord ? styles.hintWarn : ''}`}>{message}</p>}
      </main>

      {drag && (
        <div className={styles.ghost} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <span className={styles.trayLetter}>{tray[drag.trayIdx]}</span>
          <span className={styles.trayValue}>{value(tray[drag.trayIdx])}</span>
        </div>
      )}

      <Presence show={solved && winReady && !winDismissed}>{() => (
        <WinScreen
          puzzle={puzzle}
          puzzleNumber={puzzleNumber}
          barCount={bars.length}
          elapsedSeconds={elapsedSeconds}
          generateShareText={generateShareText}
          stats={stats}
          onDismiss={() => setWinDismissed(true)}
          onViewLeaderboard={() => setShowLeaderboard(true)}
        />
      )}</Presence>

      <Presence show={showHowToPlay}>{() => <HowToPlay onClose={dismissHowToPlay} />}</Presence>
      <Presence show={showStats}>{() => <StatsScreen stats={stats} onClose={() => setShowStats(false)} />}</Presence>
      <Presence show={showLeaderboard}>{() => (
        <LeaderboardPanel
          dateKey={dateKey}
          pendingScore={solved ? toLeaderboardScore(elapsedSeconds) : null}
          onClose={() => setShowLeaderboard(false)}
        />
      )}</Presence>

      {footer}
    </div>
  );
}
