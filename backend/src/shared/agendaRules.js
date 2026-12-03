const APPOINTMENT_SLOT_ERROR = 'Horário fora do expediente. Agende das 08:00 às 12:00 ou das 14:00 às 18:00, em intervalos de 30 minutos.';
const APPOINTMENT_SHIFTS = [
  { start: 8 * 60, end: 12 * 60 },
  { start: 14 * 60, end: 18 * 60 },
];

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isDateTime(value) {
  return typeof value === 'string' && !Number.isNaN(Date.parse(value));
}

function isAppointmentSlot(value) {
  if (!isDateTime(value)) return false;
  const parts = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/.exec(value);
  if (!parts || !isDate(parts[1])) return false;

  const hours = Number(parts[2]);
  const minutes = Number(parts[3]);
  const seconds = Number(parts[4] || 0);
  if (hours > 23 || minutes > 59 || seconds !== 0 || minutes % 30 !== 0) return false;

  const start = hours * 60 + minutes;
  return APPOINTMENT_SHIFTS.some((shift) => start >= shift.start && start + 30 <= shift.end);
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

module.exports = {
  APPOINTMENT_SLOT_ERROR,
  isDate,
  isDateTime,
  isAppointmentSlot,
  conflictRange,
  intervalsOverlap,
  nextDate,
  startOfWeek,
};
