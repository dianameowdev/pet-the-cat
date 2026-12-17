import { describe, it, expect } from 'vitest';
import { getCatVisibleTime, getLevel, isWin, POINTS_PER_LEVEL, WIN_SCORE } from './logic';

describe('getCatVisibleTime', () => {
  it('на 0 очков (1 уровень) возвращает 1200', () => {
    expect(getCatVisibleTime(0)).toBe(1200);
  });

  it('на 8 очков (2 уровень) возвращает меньше 1200', () => {
    const time = getCatVisibleTime(8);
    expect(time).toBeLessThan(1200);
    expect(time).toBeGreaterThanOrEqual(800);
  });

  it('на 72 очках (10 уровень) возвращает 800', () => {
    expect(getCatVisibleTime(72)).toBe(800);
  });

  it('не опускается ниже 800', () => {
    expect(getCatVisibleTime(1000)).toBeGreaterThanOrEqual(800);
  });
});

describe('getLevel', () => {
  it('на 0 очков — 1 уровень', () => {
    expect(getLevel(0)).toBe(1);
  });

  it('на 8 очков — 2 уровень', () => {
    expect(getLevel(8)).toBe(2);
  });

  it('на 72 очках — 10 уровень', () => {
    expect(getLevel(72)).toBe(10);
  });

  it('не поднимается выше 10', () => {
    expect(getLevel(1000)).toBe(10);
  });
});

describe('isWin', () => {
  it('на 71 очке — не победа', () => {
    expect(isWin(71)).toBe(false);
  });

  it('на 72 очках — победа', () => {
    expect(isWin(72)).toBe(true);
  });
});
