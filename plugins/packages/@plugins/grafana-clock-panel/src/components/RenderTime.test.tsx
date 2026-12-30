import moment from 'moment-timezone';
import { getCalendarDiff } from './RenderTime';

describe('getCalendarDiff', () => {
  it('counts January 1 to March 1 as 2 months and 0 days', () => {
    const start = moment.utc('2026-01-01T00:00:00Z');
    const end = moment.utc('2026-03-01T00:00:00Z');
    expect(getCalendarDiff(end, start, 'backward')).toEqual({
      years: 0,
      months: 2,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it('counts 31 days from January 1 as 1 month and 0 days', () => {
    const start = moment.utc('2026-01-01T00:00:00Z');
    const end = start.clone().add(31, 'days');
    expect(getCalendarDiff(start, end, 'forward')).toEqual({
      years: 0,
      months: 1,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it('never produces negative parts across a DST transition', () => {
    const now = moment.tz('2027-03-07 02:30', 'America/New_York');
    const target = moment.tz('2027-03-14 03:10', 'America/New_York');
    const diff = getCalendarDiff(target, now, 'backward');
    expect(diff.years).toBeGreaterThanOrEqual(0);
    expect(diff.months).toBeGreaterThanOrEqual(0);
    expect(diff.days).toBeGreaterThanOrEqual(0);
    expect(diff.hours).toBeGreaterThanOrEqual(0);
    expect(diff.minutes).toBeGreaterThanOrEqual(0);
    expect(diff.seconds).toBeGreaterThanOrEqual(0);
  });

  it('never produces negative parts when dates are in different time zones', () => {
    const now = moment.tz('2020-03-31T23:12:34Z', 'America/Chicago');
    const target = moment.utc('2021-01-01T00:00:00Z');
    const diff = getCalendarDiff(target, now, 'backward');
    expect(diff.hours).toBeGreaterThanOrEqual(0);
    expect(diff.minutes).toBeGreaterThanOrEqual(0);
    expect(diff.seconds).toBeGreaterThanOrEqual(0);
  });

  it('handles month-end countup without exceeding 30 days', () => {
    const start = moment.utc('2026-02-28T23:59:00Z');
    const now = moment.utc('2026-12-30T00:00:00Z');
    const diff = getCalendarDiff(start, now, 'forward');
    expect(diff.months).toBe(10);
    expect(diff.days).toBe(1);
    expect(diff.days).toBeLessThanOrEqual(30);
  });

  it('does not gain a day on countdown right after midnight', () => {
    const target = moment.utc('2027-03-01T00:00:00Z');
    const atMidnight = getCalendarDiff(target, moment.utc('2027-01-29T00:00:00Z'), 'backward');
    const oneSecLater = getCalendarDiff(target, moment.utc('2027-01-29T00:00:01Z'), 'backward');
    expect(atMidnight.months).toBe(1);
    expect(atMidnight.days).toBe(3);
    expect(oneSecLater.months).toBe(1);
    expect(oneSecLater.days).toBe(2);
    expect(oneSecLater.hours).toBe(23);
  });
});
