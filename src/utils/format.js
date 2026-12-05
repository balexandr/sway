// Seconds as mm:ss (minutes keep counting past 59).
const pad = (n) => String(n).padStart(2, '0');

export const formatTime = (s) => `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
