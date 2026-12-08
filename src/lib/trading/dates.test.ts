import { describe, expect, it } from 'vitest';
import { dateKeyInTimezone, mondayWeekKey, startOfDayInTimezone } from './dates';
describe('timezone-safe trading dates',()=>{
 it('uses the selected profile timezone rather than UTC calendar date',()=>{
  expect(dateKeyInTimezone('2026-12-07T22:30:00.000Z','Africa/Nairobi')).toBe('2026-12-08');
 });
 it('preserves date-only keys without shifting them',()=>{
  expect(dateKeyInTimezone('2026-12-08','America/Los_Angeles')).toBe('2026-12-08');
 });
 it('falls back to UTC for an invalid timezone',()=>{
  expect(dateKeyInTimezone('2026-12-08T00:30:00.000Z','Not/A_Timezone')).toBe('2026-12-08');
 });
 it('converts local midnight to its correct UTC instant',()=>{
  expect(startOfDayInTimezone('2026-12-08','Africa/Nairobi').toISOString()).toBe('2026-12-07T21:00:00.000Z');
 });
 it('groups weeks from Monday',()=>{
  expect(mondayWeekKey('2026-12-08T12:00:00.000Z','UTC')).toBe('2026-12-07');
 });
});
