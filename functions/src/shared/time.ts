const appTimeZone = 'Asia/Tokyo';
const dateTimeFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: appTimeZone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function formatDateKey(date: Date) {
  const parts = getZonedDateTimeParts(date);

  return [
    parts.year,
    parts.month,
    parts.day,
  ].join('');
}

export function formatRunDate(date: Date) {
  const parts = getZonedDateTimeParts(date);

  return [
    parts.year,
    parts.month,
    parts.day,
  ].join('-');
}

export function formatYearMonth(date: Date) {
  const parts = getZonedDateTimeParts(date);

  return `${parts.year}-${parts.month}`;
}

export function buildScheduledAt(date: Date, hour: number, minute: number) {
  const parts = getZonedDateTimeParts(date);
  const safeHour = String(clampInteger(hour, 0, 23)).padStart(2, '0');
  const safeMinute = String(clampInteger(minute, 0, 59)).padStart(2, '0');

  return new Date(`${parts.year}-${parts.month}-${parts.day}T${safeHour}:${safeMinute}:00+09:00`);
}

export function addMinutes(date: Date, minutes: number) {
  const next = new Date(date);
  next.setMinutes(next.getMinutes() + clampInteger(minutes, 1, 1440));
  return next;
}

export function clampInteger(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return min;
  }

  return Math.min(Math.max(Math.trunc(value), min), max);
}

function getZonedDateTimeParts(date: Date) {
  const values = Object.fromEntries(
    dateTimeFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );

  return {
    year: values.year,
    month: values.month,
    day: values.day,
    hour: values.hour,
    minute: values.minute,
    second: values.second,
  };
}
