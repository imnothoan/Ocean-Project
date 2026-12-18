import { describe, expect, it } from 'vitest';
import { axisTicks, percentChange } from '../src/features/design/adminOverviewData';

describe('admin overview helpers', () => {
  it('reports change against the previous value, or nothing to compare with', () => {
    expect(percentChange(128, 113.5)).toBe(12.8);
    expect(percentChange(90, 100)).toBe(-10);
    expect(percentChange(5, 0)).toBeNull();
  });

  it('picks four round ticks that cover the largest value', () => {
    expect(axisTicks(400)).toEqual([100, 200, 300, 400]);
    expect(axisTicks(370)).toEqual([100, 200, 300, 400]);
    expect(axisTicks(0)).toEqual([1, 2, 3, 4]);
    expect(axisTicks(9)).toEqual([2.5, 5, 7.5, 10]);
    expect(axisTicks(1284)).toEqual([500, 1000, 1500, 2000]);
  });
});
