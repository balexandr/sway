// Sway mark: a little hanging mobile, a big tile close in balancing a
// small tile far out. Same 48px drawing lives in the hub as SwayIcon.
export function GameLogo({ size = 26 }) {
  const patina = '#4fae8f';
  const light = '#d4b26e';
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" style={{ flexShrink: 0 }}>
      <line x1="24" y1="3" x2="24" y2="13" stroke={light} strokeWidth="2" strokeLinecap="round" />
      <line x1="5" y1="13" x2="43" y2="13" stroke={light} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="13" r="3" fill={patina} />
      <line x1="8" y1="13" x2="8" y2="24" stroke={light} strokeWidth="1.6" />
      <line x1="34" y1="13" x2="34" y2="21" stroke={light} strokeWidth="1.6" />
      <rect x="2.5" y="24" width="11" height="11" rx="2.5" fill={patina} />
      <rect x="25" y="21" width="18" height="18" rx="3.5" fill={patina} />
    </svg>
  );
}
