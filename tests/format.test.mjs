import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDuration, isValidDateInput, isValidTimeInput } from '../utils/format.ts';

test('valida datas reais e horários locais', () => {
  assert.equal(isValidDateInput('2024-02-29'), true);
  assert.equal(isValidDateInput('2025-02-29'), false);
  assert.equal(isValidDateInput('2026-13-01'), false);
  assert.equal(isValidTimeInput('23:59'), true);
  assert.equal(isValidTimeInput('24:00'), false);
});

test('formata o descanso sem truncar minutos acima de uma hora', () => {
  assert.equal(formatDuration(90), '01:30');
  assert.equal(formatDuration(3600), '60:00');
});
