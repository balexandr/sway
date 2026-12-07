import Tutorial from './Tutorial';
import styles from './HowToPlay.module.css';

const value = (ch) => ch.charCodeAt(0) - 64;

function Tile({ ch, delay, className = '' }) {
  return (
    <span className={`${styles.tile} ${className}`} style={{ '--d': delay }}>
      {ch}
      <span className={styles.val}>{value(ch)}</span>
    </span>
  );
}

function Weights() {
  return (
    <div className={styles.row}>
      {['A', 'M', 'Z'].map((ch, i) => <Tile key={ch} ch={ch} delay={`${i * 0.35}s`} className={styles.dropLoop} />)}
    </div>
  );
}

// C (3) two notches left. F (6) starts two notches right (12, tips right),
// then moves one notch in (6 = 6) and the bar levels and glows.
function svgTile(ch) {
  return (
    <g transform="translate(-17, 0)">
      <rect width="34" height="38" rx="8" y="3" fill="#c9c4b6" />
      <rect width="34" height="38" rx="8" fill="#f4f2ec" />
      <text x="17" y="25" textAnchor="middle" fontFamily="Fredoka, sans-serif" fontWeight="600" fontSize="19" fill="#1d2420">{ch}</text>
      <text x="29" y="34" textAnchor="end" fontFamily="system-ui, sans-serif" fontWeight="700" fontSize="7.5" fill="#6f6d61">{value(ch)}</text>
    </g>
  );
}

function Balance() {
  return (
    <svg viewBox="0 0 220 130" className={styles.svg} aria-hidden="true">
      <line x1="110" y1="4" x2="110" y2="30" stroke="#b8934f" strokeWidth="1.2" />
      <g className={styles.beam}>
        <line x1="40" y1="30" x2="180" y2="30" className={styles.bar} strokeWidth="5" strokeLinecap="round" />
        {[40, 75, 145, 180].map((x) => <circle key={x} cx={x} cy="30" r="2.6" fill="#eef3ef" />)}
        <circle cx="110" cy="30" r="4.5" fill="#6cc7a7" />
        <g transform="translate(40, 30)">
          <line y2="22" stroke="#b8934f" strokeWidth="1.2" />
          <g transform="translate(0, 22)">{svgTile('C')}</g>
        </g>
        <g className={styles.mover}>
          <line y2="22" stroke="#b8934f" strokeWidth="1.2" />
          <g transform="translate(0, 22)">{svgTile('F')}</g>
        </g>
      </g>
      <text x="40" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#b2c2b9">3 × 2 = 6</text>
      <text x="180" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#e58f7a" className={styles.heavy}>6 × 2 = 12</text>
      <text x="145" y="122" textAnchor="middle" fontSize="10" fontWeight="700" fill="#8fe0c2" className={styles.even}>6 × 1 = 6</text>
    </svg>
  );
}

function Spells() {
  return (
    <div className={styles.row}>
      {['S', 'W', 'A', 'Y'].map((ch, i) => (
        <span key={ch} className={styles.hook}>
          <Tile ch={ch} delay={`${i * 0.3}s`} className={styles.hookTile} />
        </span>
      ))}
    </div>
  );
}

export default function HowToPlay({ onClose }) {
  const cards = [
    { demo: <Weights />, title: 'Letters have weight', text: 'A is 1, B is 2, all the way up to Z at 26.' },
    { demo: <Balance />, title: 'Balance every bar', text: 'Weight × notches out must match on both sides.' },
    { demo: <Spells />, title: 'It spells a word', text: 'Use every letter. Only one way balances.' },
  ];
  return <Tutorial cards={cards} onClose={onClose} />;
}
