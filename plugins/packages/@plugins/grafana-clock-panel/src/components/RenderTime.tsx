import { t } from '@grafana/i18n';
import moment, { Moment } from 'moment-timezone';
import React from 'react';
import { ClockMode, ClockOptions, ClockStyle, ClockType, TimeSettings } from 'types';
import { DigitalTime } from './digital/DigitalTime';
import { getHeights } from './digital/utils';
import { useClockStyles } from 'hooks/useClockStyles';
import { TEST_IDS } from '../constants';

function getStrings() {
  const oneYear = t('components.RenderTime.getStrings.oneYear', '1 year');
  const oneMonth = t('components.RenderTime.getStrings.oneMonth', '1 month');
  const oneDay = t('components.RenderTime.getStrings.oneDay', '1 day');
  const oneHour = t('components.RenderTime.getStrings.oneHour', '1 hour');
  const oneMinute = t('components.RenderTime.getStrings.oneMinute', '1 minute');
  const oneSecond = t('components.RenderTime.getStrings.oneSecond', '1 second');
  const years = t('components.RenderTime.getStrings.years', 'years');
  const months = t('components.RenderTime.getStrings.months', 'months');
  const days = t('components.RenderTime.getStrings.days', 'days');
  const hours = t('components.RenderTime.getStrings.hours', 'hours');
  const minutes = t('components.RenderTime.getStrings.minutes', 'minutes');
  const seconds = t('components.RenderTime.getStrings.seconds', 'seconds');

  return {
    oneYear,
    oneMonth,
    oneDay,
    oneHour,
    oneMinute,
    oneSecond,
    years,
    months,
    days,
    hours,
    minutes,
    seconds,
  };
}

function alignToClockZone(value: Moment, clock: Moment): Moment {
  const zone = clock.tz();
  if (zone) {
    return value.clone().tz(zone);
  }
  if (clock.isUTC()) {
    return value.clone().utc();
  }
  return value.clone().utcOffset(clock.utcOffset());
}

function stepCount(
  anchor: Moment,
  other: Moment,
  sign: 1 | -1,
  unit: 'years' | 'months' | 'days',
  baseYears: number,
  baseMonths: number
): number {
  const doesNotPass = (candidate: Moment) =>
    sign === 1 ? candidate.isSameOrBefore(other) : candidate.isSameOrAfter(other);

  const at = (count: number) => {
    const c = anchor.clone();
    if (unit === 'years') {
      return c.add(sign * count, 'years');
    }
    if (unit === 'months') {
      return c.add(sign * baseYears, 'years').add(sign * count, 'months');
    }
    return c
      .add(sign * baseYears, 'years')
      .add(sign * baseMonths, 'months')
      .add(sign * count, 'days');
  };

  let count = 0;
  if (unit === 'years') {
    count = Math.max(0, Math.abs(other.diff(anchor, 'years')) - 1);
  }
  while (doesNotPass(at(count + 1))) {
    count++;
  }
  while (count > 0 && !doesNotPass(at(count))) {
    count--;
  }
  return count;
}

export function getCalendarDiff(fixed: Moment, moving: Moment, direction: 'forward' | 'backward') {
  const anchor = alignToClockZone(fixed, moving);
  const sign: 1 | -1 = direction === 'forward' ? 1 : -1;

  const years = stepCount(anchor, moving, sign, 'years', 0, 0);
  const months = stepCount(anchor, moving, sign, 'months', years, 0);
  const days = stepCount(anchor, moving, sign, 'days', years, months);

  const cursor = anchor
    .clone()
    .add(sign * years, 'years')
    .add(sign * months, 'months')
    .add(sign * days, 'days');

  const remainingSeconds = Math.max(0, Math.floor(Math.abs(moving.valueOf() - cursor.valueOf()) / 1000));
  const hours = Math.floor(remainingSeconds / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  return { years, months, days, hours, minutes, seconds };
}

function formatCalendarDiff(fixed: Moment, moving: Moment, direction: 'forward' | 'backward'): string {
  const diff = getCalendarDiff(fixed, moving, direction);
  const { oneYear, oneMonth, oneDay, oneHour, oneMinute, oneSecond, years, months, days, hours, minutes, seconds } =
    getStrings();

  let formatted = '';
  let previous = '';

  if (diff.years > 0) {
    formatted = diff.years === 1 ? `${oneYear}, ` : diff.years + ` ${years}, `;
    previous = years;
  }
  if (diff.months > 0 || previous === years) {
    formatted += diff.months === 1 ? `${oneMonth}, ` : diff.months + ` ${months}, `;
    previous = months;
  }
  if (diff.days > 0 || previous === months) {
    formatted += diff.days === 1 ? `${oneDay}, ` : diff.days + ` ${days}, `;
    previous = days;
  }
  if (diff.hours > 0 || previous === days) {
    formatted += diff.hours === 1 ? `${oneHour}, ` : diff.hours + ` ${hours}, `;
    previous = hours;
  }
  if (diff.minutes > 0 || previous === hours) {
    formatted += diff.minutes === 1 ? `${oneMinute}, ` : diff.minutes + ` ${minutes}, `;
  }

  formatted += diff.seconds === 1 ? `${oneSecond} ` : diff.seconds + ` ${seconds}`;
  return formatted;
}

function getCountdownText({
  countdownSettings,
  targetTime,
  now,
}: {
  countdownSettings: ClockOptions['countdownSettings'];
  targetTime: Moment;
  now: Moment;
}): string {
  const timeDiff = moment.duration(targetTime.diff(now));
  if (timeDiff.asSeconds() <= 0) {
    return countdownSettings.endText;
  }

  if (countdownSettings.customFormat === 'auto') {
    return (timeDiff as any).format();
  }

  if (countdownSettings.customFormat) {
    return (timeDiff as any).format(countdownSettings.customFormat);
  }

  return formatCalendarDiff(targetTime, now, 'backward');
}

function getCountupText({
  countupSettings,
  targetTime,
  now,
}: {
  countupSettings: ClockOptions['countupSettings'];
  targetTime: Moment;
  now: Moment;
}): string {
  const timeDiff = moment.duration(now.diff(targetTime));
  if (timeDiff.asSeconds() <= 0) {
    return countupSettings.beginText;
  }

  if (countupSettings.customFormat === 'auto') {
    return (timeDiff as any).format();
  }

  if (countupSettings.customFormat) {
    return (timeDiff as any).format(countupSettings.customFormat);
  }

  return formatCalendarDiff(targetTime, now, 'forward');
}

function getTimeFormat(clockType: ClockType, timeSettings: TimeSettings): string {
  if (clockType === ClockType.Custom && timeSettings.customFormat) {
    return timeSettings.customFormat;
  }

  if (clockType === ClockType.H12) {
    return 'h:mm:ss A';
  }

  return 'HH:mm:ss';
}

interface RenderTimeProps {
  now: moment.Moment;
  options: ClockOptions;
  targetTime: moment.Moment;
  err: string | null;
  width: number;
  height: number;
}

export function RenderTime({ now, options, targetTime, err, width, height }: RenderTimeProps) {
  const { clockType, timeSettings, mode } = options;
  const { time } = useClockStyles(options);

  let display = '';
  if (err !== null) {
    return <h2 className={time}>{err}</h2>;
  }

  switch (mode) {
    case ClockMode.countdown:
      display = getCountdownText({
        countdownSettings: options.countdownSettings,
        targetTime: targetTime,
        now: now,
      });
      break;
    case ClockMode.countup:
      display = getCountupText({
        countupSettings: options.countupSettings,
        targetTime: targetTime,
        now: now,
      });
      break;
    default:
      display = targetTime.format(getTimeFormat(clockType, timeSettings));
      break;
  }

  if (options.style === ClockStyle.digital) {
    return <DigitalTime text={display} width={width} height={getHeights(height, options).time} options={options} />;
  }

  return (
    <h2 className={time} data-testid={TEST_IDS.clockPanelTime}>
      {display}
    </h2>
  );
}
