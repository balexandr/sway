// Sway's definition of winning: solve time, lower is better (matches the
// 'asc' sort_direction for 'sway' in leaderboard_games).
import { formatTime } from './format';

export function toLeaderboardScore(elapsedSeconds) {
  return { score: elapsedSeconds, tiebreak: null, scoreDisplay: formatTime(elapsedSeconds) };
}
