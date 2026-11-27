export const name = 'date';

const DATE_ONLY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:T| )(\d{2}):(\d{2}):(\d{2})(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/;
const INTEGER_PATTERN = /^[+-]?\d+$/;
const MIN_MILLISECONDS_TIMESTAMP = 1000000000000;

function isValidDateParts(year, month, day) {
  // Date.UTC treats years 0-99 as 1900-1999; setters preserve the actual year.
  const value = new Date(0);
  value.setUTCFullYear(year, month - 1, day);
  return value.getUTCFullYear() === year
    && value.getUTCMonth() === month - 1
    && value.getUTCDate() === day;
}

function isValidTimeParts(hour, minute, second) {
  return hour >= 0 && hour <= 23
    && minute >= 0 && minute <= 59
    && second >= 0 && second <= 59;
}

function parseDateString(value) {
  const dateOnlyMatch = DATE_ONLY_PATTERN.exec(value);
  if (dateOnlyMatch) {
    const [, yearText, monthText, dayText] = dateOnlyMatch;
    const year = Number(yearText);
    const month = Number(monthText);
    const day = Number(dayText);
    if (!isValidDateParts(year, month, day)) return value;
    return new Date(`${value}T00:00:00.000Z`);
  }

  const dateTimeMatch = DATE_TIME_PATTERN.exec(value);
  if (!dateTimeMatch) return value;
  const [, yearText, monthText, dayText, hourText, minuteText, secondText, fraction = '', zone] = dateTimeMatch;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const millisecond = Number((fraction.slice(1) || '0').padEnd(3, '0'));
  if (!isValidDateParts(year, month, day) || !isValidTimeParts(hour, minute, second)) return value;
  if (!zone) {
    const date = new Date(0);
    date.setFullYear(year, month - 1, day);
    date.setHours(hour, minute, second, millisecond);
    return date;
  }
  return new Date(`${yearText}-${monthText}-${dayText}T${hourText}:${minuteText}:${secondText}${fraction}${zone}`);
}

export function normalizeValue(value) {
  if (Number.isInteger(value)) {
    if (Math.abs(value) < MIN_MILLISECONDS_TIMESTAMP) return value;
    return new Date(value);
  }
  if (typeof value !== 'string') return value;

  const normalized = value.trim();
  const parsedDate = parseDateString(normalized);
  if (parsedDate !== normalized) return parsedDate;

  if (!INTEGER_PATTERN.test(normalized)) return value;
  const timestamp = Number(normalized);
  if (!Number.isSafeInteger(timestamp) || Math.abs(timestamp) < MIN_MILLISECONDS_TIMESTAMP) return value;
  return new Date(timestamp);
}

export function isValidType(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}
