import { describe, it, expect } from 'vitest';
import { eraForDistance } from './eraForDistance';
import { ERAS } from '../config';

describe('eraForDistance', () => {
  it('starts at Stone Age', () => {
    expect(eraForDistance(0).name).toBe('STONE AGE');
    expect(eraForDistance(119).name).toBe('STONE AGE');
  });
  it('switches exactly at each era boundary', () => {
    expect(eraForDistance(120).name).toBe('BRONZE & GOLD');
    expect(eraForDistance(260).name).toBe('STEAMPUNK');
    expect(eraForDistance(420).name).toBe('SMART INDUSTRY');
    expect(eraForDistance(600).name).toBe('THE FUTURE');
  });
  it('stays on the final era past its start', () => {
    expect(eraForDistance(9999).name).toBe(ERAS[4].name);
  });
});
