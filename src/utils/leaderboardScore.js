// Sway's definition of winning: solve time, lower is better (matches the
// 'asc' sort_direction for 'sway' in leaderboard_games).
export function toLeaderboardScore(elapsedSeconds) {
  const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')
  const ss = String(elapsedSeconds % 60).padStart(2, '0')
  return { score: elapsedSeconds, tiebreak: null, scoreDisplay: `${mm}:${ss}` }
}
