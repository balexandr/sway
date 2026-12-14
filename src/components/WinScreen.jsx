import { useState, useEffect } from 'react';
import { IconClose, IconCheckmark, IconShare, IconLeaderboard } from './Icons';
import { GameLogo } from './GameLogo';
import { formatTime } from '../utils/format';
import { msUntilNextEtMidnight } from '../utils/daily';
import styles from './WinScreen.module.css';
import { withLink } from '../utils/shareLink';
import PlayNext from './PlayNext';

// Next puzzle is at midnight New York time, wherever the player is.
function getTimeToNextPuzzle() {
  const diff = msUntilNextEtMidnight();
  return {
    hours: Math.floor(diff / 3600000),
    minutes: Math.floor((diff % 3600000) / 60000),
    seconds: Math.floor((diff % 60000) / 1000),
  };
}

function pad(n) { return String(n).padStart(2, '0'); }

// Flat time bands for v1; tune after playtesting.
const titleFor = (s) => (s < 60 ? 'Rock steady' : s < 150 ? 'Steady hands' : 'Balanced');

export default function WinScreen({ puzzle, puzzleNumber, barCount, elapsedSeconds, generateShareText, stats, onDismiss, onViewLeaderboard }) {
  const [copied, setCopied] = useState(false);
  const [countdown, setCountdown] = useState(getTimeToNextPuzzle());
  const [showContent, setShowContent] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setShowContent(true), 120);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => setCountdown(getTimeToNextPuzzle()), 1000);
    return () => clearInterval(interval);
  }, []);

  const shareText = generateShareText();

  const handleShare = async () => {
    if (navigator.share) {
      try { await navigator.share({ text: withLink(shareText) }); return; } catch {}
    }
    try { await navigator.clipboard.writeText(withLink(shareText)); }
    catch {
      const ta = document.createElement('textarea');
      ta.value = withLink(shareText);
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={`${styles.overlay} ${showContent ? styles.visible : ''}`}>
      <div className={styles.modal}>
        <div className={styles.resultHeader}>
          <button className={styles.dismissBtn} onClick={onDismiss} aria-label="Close"><IconClose /></button>
          <span className={styles.logoMark}><GameLogo size={48} /></span>
          <h2 className={styles.title}>{titleFor(elapsedSeconds)}</h2>
          <p className={styles.subtitle}>Sway #{puzzleNumber}: {puzzle.word}</p>
        </div>

        <div className={styles.metricsRow}>
          <div className={styles.metric}>
            <span className={styles.metricValue}>{formatTime(elapsedSeconds)}</span>
            <span className={styles.metricLabel}>Time</span>
          </div>
          <div className={styles.metricDivider} />
          <div className={styles.metric}>
            <span className={styles.metricValue}>{barCount}</span>
            <span className={styles.metricLabel}>Bars</span>
          </div>
          <div className={styles.metricDivider} />
          <div className={styles.metric}>
            <span className={styles.metricValue}>{puzzle.word.length}</span>
            <span className={styles.metricLabel}>Letters</span>
          </div>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.gamesPlayed}</span>
            <span className={styles.statLabel}>Played</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.bestTime == null ? '--' : formatTime(stats.bestTime)}</span>
            <span className={styles.statLabel}>Best time</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.currentStreak}</span>
            <span className={styles.statLabel}>Streak</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statValue}>{stats.maxStreak}</span>
            <span className={styles.statLabel}>Best streak</span>
          </div>
        </div>

        <div className={styles.sharePreview}>
          <p className={styles.sharePreviewLabel}>Share text</p>
          <div className={styles.sharePreviewBox}>
            {shareText.split('\n').map((line, i) => (
              <span key={i} className={styles.sharePreviewLine}>{line}</span>
            ))}
          </div>
        </div>

        <button
          className={`${styles.shareButton} ${copied ? styles.copied : ''}`}
          onClick={handleShare}
        >
          {copied ? <><IconCheckmark /> Copied to clipboard</> : <><IconShare /> Share your result</>}
        </button>

        <button className={styles.leaderboardButton} onClick={onViewLeaderboard}>
          <IconLeaderboard size={16} /> View today's leaderboard
        </button>

        <PlayNext current="sway" />
        <div className={styles.countdown}>
          <span className={styles.countdownLabel}>Next puzzle in</span>
          <span className={styles.countdownTime}>
            {pad(countdown.hours)}:{pad(countdown.minutes)}:{pad(countdown.seconds)}
          </span>
        </div>
      </div>
    </div>
  );
}
