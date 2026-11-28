import { describe, it, expect } from 'vitest';
import { excursionDegrees, getReadingStatus } from '../lib/readingStatus.js';

// Default vaccine storage range used by the seed data and the Prisma schema.
const MIN = 2;
const MAX = 8;

describe('excursionDegrees', () => {
  it('is 0 inside the range and on either bound', () => {
    expect(excursionDegrees(5, MIN, MAX)).toBe(0);
    expect(excursionDegrees(MIN, MIN, MAX)).toBe(0);
    expect(excursionDegrees(MAX, MIN, MAX)).toBe(0);
  });

  it('measures distance to the nearer (violated) bound, not the farther one', () => {
    expect(excursionDegrees(9, MIN, MAX)).toBe(1);
    expect(excursionDegrees(1, MIN, MAX)).toBe(1);
  });

  it('treats 0 as a real bound', () => {
    expect(excursionDegrees(-1, 0, 4)).toBe(1);
    expect(excursionDegrees(1, -4, 0)).toBe(1);
  });

  it('ignores a missing bound', () => {
    expect(excursionDegrees(100, MIN, null)).toBe(0);
    expect(excursionDegrees(-100, undefined, MAX)).toBe(0);
    expect(excursionDegrees(9, null, MAX)).toBe(1);
  });
});

describe('getReadingStatus', () => {
  describe('temperature, 2 to 8 °C range', () => {
    it('is NORMAL inside the range and on the bounds', () => {
      expect(getReadingStatus(5, MIN, MAX)).toBe('NORMAL');
      expect(getReadingStatus(MIN, MIN, MAX)).toBe('NORMAL');
      expect(getReadingStatus(MAX, MIN, MAX)).toBe('NORMAL');
    });

    // The old implementation measured distance to the farther bound, so any
    // excursion on a 6 °C-wide range was at least 6 °C "away" and these were CRITICAL.
    it('is WARNING for a small excursion above the range', () => {
      expect(getReadingStatus(8.5, MIN, MAX)).toBe('WARNING');
    });

    it('is WARNING for a small excursion below the range', () => {
      expect(getReadingStatus(1.5, MIN, MAX)).toBe('WARNING');
    });

    it('is still WARNING at exactly 2 °C outside the range', () => {
      expect(getReadingStatus(10, MIN, MAX)).toBe('WARNING');
      expect(getReadingStatus(0, MIN, MAX)).toBe('WARNING');
    });

    it('is CRITICAL more than 2 °C outside the range', () => {
      expect(getReadingStatus(10.5, MIN, MAX)).toBe('CRITICAL');
      expect(getReadingStatus(-0.5, MIN, MAX)).toBe('CRITICAL');
      expect(getReadingStatus(12, MIN, MAX)).toBe('CRITICAL');
    });
  });

  describe('thresholds at 0 °C', () => {
    // The old implementation used `if (minTemp && maxTemp)`, so a 0 bound
    // skipped the temperature check entirely and these all came back NORMAL.
    it('checks a range whose minimum is 0', () => {
      expect(getReadingStatus(2, 0, 4)).toBe('NORMAL');
      expect(getReadingStatus(-1, 0, 4)).toBe('WARNING');
      expect(getReadingStatus(-3, 0, 4)).toBe('CRITICAL');
    });

    it('checks a range whose maximum is 0', () => {
      expect(getReadingStatus(-2, -4, 0)).toBe('NORMAL');
      expect(getReadingStatus(1, -4, 0)).toBe('WARNING');
      expect(getReadingStatus(3, -4, 0)).toBe('CRITICAL');
    });
  });

  it('handles an all-negative (freezer) range', () => {
    expect(getReadingStatus(-20, -25, -15)).toBe('NORMAL');
    expect(getReadingStatus(-14, -25, -15)).toBe('WARNING');
    expect(getReadingStatus(-10, -25, -15)).toBe('CRITICAL');
    expect(getReadingStatus(-30, -25, -15)).toBe('CRITICAL');
  });

  it('skips the temperature check when no thresholds are set', () => {
    expect(getReadingStatus(50, null, null)).toBe('NORMAL');
    expect(getReadingStatus(-50, undefined, undefined)).toBe('NORMAL');
  });

  describe('battery', () => {
    it('is CRITICAL below 5% and WARNING below 20% when temperature is in range', () => {
      expect(getReadingStatus(5, MIN, MAX, 0)).toBe('CRITICAL');
      expect(getReadingStatus(5, MIN, MAX, 4)).toBe('CRITICAL');
      expect(getReadingStatus(5, MIN, MAX, 5)).toBe('WARNING');
      expect(getReadingStatus(5, MIN, MAX, 19)).toBe('WARNING');
      expect(getReadingStatus(5, MIN, MAX, 20)).toBe('NORMAL');
    });

    it('is ignored when missing', () => {
      expect(getReadingStatus(5, MIN, MAX, null)).toBe('NORMAL');
      expect(getReadingStatus(5, MIN, MAX, undefined)).toBe('NORMAL');
    });

    it('does not mask a critical temperature excursion', () => {
      expect(getReadingStatus(12, MIN, MAX, 15)).toBe('CRITICAL');
    });
  });
});
