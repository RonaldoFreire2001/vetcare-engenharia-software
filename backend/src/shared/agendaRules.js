function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isDateTime(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function conflictRange(value, durationMinutes = 30) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError('Data/hora inválida.');
  const halfDuration = durationMinutes * 60_000;
  return {
    start: new Date(date.getTime() - halfDuration).toISOString(),
    end: new Date(date.getTime() + halfDuration).toISOString(),
  };
}

function intervalsOverlap(firstStart, firstDuration, secondStart, secondDuration) {
  const first = new Date(firstStart).getTime();
  const second = new Date(secondStart).getTime();
  if (!Number.isFinite(first) || !Number.isFinite(second)) return false;
  return first < second + secondDuration * 60_000 && second < first + firstDuration * 60_000;
}

function nextDate(value, days = 1) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

function startOfWeek(value) {
  const date = new Date(`${value}T00:00:00Z`);
  const weekday = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - ((weekday + 6) % 7));
  return date.toISOString().slice(0, 10);
}

module.exports = { isDate, isDateTime, conflictRange, intervalsOverlap, nextDate, startOfWeek };
