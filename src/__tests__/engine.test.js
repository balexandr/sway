import { describe, it, expect } from 'vitest';
import { value, isHook, hooksInOrder, weight, torque, allBars } from '../utils/engine';
import { formatTime } from '../utils/format';

// Root: hook 0 at -2, sub-bar at +1 holding hooks 1 (-1) and 2 (+3).
const mobile = { a: [[-2, 0], [1, { a: [[-1, 1], [3, 2]] }]] };

describe('engine', () => {
  it('weighs letters by alphabet position, empty = 0', () => {
    expect(value('A')).toBe(1);
    expect(value('Z')).toBe(26);
    expect(value('')).toBe(0);
    expect(value(undefined)).toBe(0);
  });

  it('tells hooks from bars', () => {
    expect(isHook(0)).toBe(true);
    expect(isHook(mobile)).toBe(false);
  });

  it('lists hooks left to right and every bar', () => {
    expect(hooksInOrder(mobile)).toEqual([0, 1, 2]);
    expect(allBars(mobile)).toEqual([mobile, mobile.a[1][1]]);
  });

  it('sums weight below a node', () => {
    expect(weight(mobile, ['D', 'C', 'A'])).toBe(4 + 3 + 1);
    expect(weight(mobile.a[1][1], ['D', 'C', ''])).toBe(3);
  });

  it('computes torque, positive = right heavy', () => {
    // Sub-bar: -1*3 + 3*1 = 0. Root: -2*4 + 1*(3+1) = -4.
    const letters = ['D', 'C', 'A'];
    const [root, sub] = allBars(mobile);
    expect(torque(sub, letters)).toBe(0);
    expect(torque(root, letters)).toBe(-4);
    // B on hook 0: -2*2 + 1*4 = 0, all balanced.
    expect(allBars(mobile).every((b) => torque(b, ['B', 'C', 'A']) === 0)).toBe(true);
  });
});

describe('formatTime', () => {
  it('formats mm:ss with zero padding past an hour', () => {
    expect(formatTime(0)).toBe('00:00');
    expect(formatTime(65)).toBe('01:05');
    expect(formatTime(3725)).toBe('62:05');
  });
});
