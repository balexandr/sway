import styles from './HowToPlay.module.css';

// Tiny worked example: C (3) two notches out balances F (6) one notch out.
function Example() {
  const tile = (x, y, ch, v) => (
    <g transform={`translate(${x - 17}, ${y})`}>
      <rect width="34" height="38" rx="8" y="3" fill="#c9c4b6" />
      <rect width="34" height="38" rx="8" fill="#f4f2ec" />
      <text x="17" y="25" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="600" fontSize="19" fill="#1d2420">{ch}</text>
      <text x="29" y="34" textAnchor="end" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="7.5" fill="#8a8577">{v}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 220 120" className={styles.exampleSvg} aria-hidden="true">
      <line x1="110" y1="2" x2="110" y2="24" stroke="#b8934f" strokeWidth="1.2" />
      <line x1="50" y1="24" x2="140" y2="24" stroke="#6cc7a7" strokeWidth="5" strokeLinecap="round" />
      {[50, 80, 140].map((x) => <circle key={x} cx={x} cy="24" r="2.6" fill="#eef3ef" />)}
      <circle cx="110" cy="24" r="4.5" fill="#6cc7a7" />
      <text x="50" y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill="#6a7c73">2</text>
      <text x="140" y="16" textAnchor="middle" fontSize="8" fontWeight="700" fill="#6a7c73">1</text>
      <line x1="50" y1="24" x2="50" y2="48" stroke="#b8934f" strokeWidth="1.2" />
      <line x1="140" y1="24" x2="140" y2="48" stroke="#b8934f" strokeWidth="1.2" />
      {tile(50, 48, 'C', 3)}
      {tile(140, 48, 'F', 6)}
      <text x="50" y="108" textAnchor="middle" fontSize="9" fontWeight="700" fill="#b2c2b9">3 × 2 = 6</text>
      <text x="140" y="108" textAnchor="middle" fontSize="9" fontWeight="700" fill="#b2c2b9">6 × 1 = 6</text>
    </svg>
  );
}

export default function HowToPlay({ onClose }) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <h2 className={styles.title}>How to Play</h2>
        <p className={styles.intro}>
          Hang letters on the mobile so every bar balances. When it does, the hooks spell today&apos;s hidden word.
        </p>

        <div className={styles.steps}>
          <div className={styles.step}>
            <span className={styles.stepNum}>1</span>
            <div>
              <p className={styles.stepTitle}>Letters have weight</p>
              <p className={styles.stepDesc}>A weighs 1, B weighs 2, all the way to Z at 26. The number is on every tile.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>2</span>
            <div>
              <p className={styles.stepTitle}>Distance matters</p>
              <p className={styles.stepDesc}>Weight × notches from the middle must match on both sides. A bar hanging from a bar weighs everything below it.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>3</span>
            <div>
              <p className={styles.stepTitle}>Watch it tip</p>
              <p className={styles.stepDesc}>Bars lean toward the heavy side and show how much heavier. Level bars glow.</p>
            </div>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>4</span>
            <div>
              <p className={styles.stepTitle}>Not every letter fits</p>
              <p className={styles.stepDesc}>The tray has a few extra letters. Only one arrangement balances everything and spells a real word.</p>
            </div>
          </div>
        </div>

        <div className={styles.example}>
          <p className={styles.exampleLabel}>Balanced: C two notches out, F one notch out</p>
          <Example />
        </div>

        <button className={styles.playButton} onClick={onClose}>
          Start playing
        </button>
      </div>
    </div>
  );
}
