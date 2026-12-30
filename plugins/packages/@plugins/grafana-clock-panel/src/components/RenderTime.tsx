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

export function getCalendarDiff(start: Moment, end: Moment) {
  const cursor = start.clone();
  const years = end.diff(cursor, 'years');
  cursor.add(years, 'years');
  const months = end.diff(cursor, 'months');
  cursor.add(months, 'months');
  const days = end.diff(cursor, 'days');
  cursor.add(days, 'days');
  const hours = end.diff(cursor, 'hours');
  cursor.add(hours, 'hours');
  const minutes = end.diff(cursor, 'minutes');
  cursor.add(minutes, 'minutes');
  const seconds = end.diff(cursor, 'seconds');

  return { years, months, days, hours, minutes, seconds };
}

function formatCalendarDiff(start: Moment, end: Moment): string {
  const diff = getCalendarDiff(start, end);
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

  return formatCalendarDiff(now, targetTime);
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

  return formatCalendarDiff(targetTime, now);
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
