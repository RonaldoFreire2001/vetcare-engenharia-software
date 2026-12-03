const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isDate,
  isDateTime,
  isAppointmentSlot,
  conflictRange,
  intervalsOverlap,
  startOfWeek,
  nextDate,
} = require('../src/shared/agendaRules');

test('validates calendar dates, including impossible dates', () => {
  assert.equal(isDate('2026-12-01'), true);
  assert.equal(isDate('2026-02-30'), false);
  assert.equal(isDate('01-12-2026'), false);
});

test('creates an overlap search range around a thirty-minute appointment', () => {
  assert.deepEqual(conflictRange('2026-12-01T10:00:00.000Z'), {
    start: '2026-12-01T09:30:00.000Z',
    end: '2026-12-01T10:30:00.000Z',
  });
  assert.equal(isDateTime('invalid-date'), false);
});

test('allows only half-hour appointment slots during clinic shifts', () => {
  assert.equal(isAppointmentSlot('2026-12-01T08:00'), true);
  assert.equal(isAppointmentSlot('2026-12-01T11:30'), true);
  assert.equal(isAppointmentSlot('2026-12-01T14:00'), true);
  assert.equal(isAppointmentSlot('2026-12-01T17:30'), true);
  assert.equal(isAppointmentSlot('2026-12-01T00:00'), false);
  assert.equal(isAppointmentSlot('2026-12-01T12:00'), false);
  assert.equal(isAppointmentSlot('2026-12-01T13:30'), false);
  assert.equal(isAppointmentSlot('2026-12-01T18:00'), false);
  assert.equal(isAppointmentSlot('2026-12-01T14:15'), false);
  assert.equal(isAppointmentSlot('2026-02-30T14:00'), false);
});

test('treats adjacent half-hour appointments as non-overlapping', () => {
  assert.equal(intervalsOverlap('2026-12-01T10:00:00Z', 30, '2026-12-01T10:30:00Z', 30), false);
  assert.equal(intervalsOverlap('2026-12-01T10:00:00Z', 30, '2026-12-01T10:29:00Z', 30), true);
});

test('normalizes weekly schedule boundaries to Monday through the next Monday', () => {
  const monday = startOfWeek('2026-12-02');
  assert.equal(monday, '2026-11-30');
  assert.equal(nextDate(monday, 7), '2026-12-07T00:00:00.000Z');
});
