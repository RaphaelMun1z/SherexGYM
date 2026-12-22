import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBodyComposition } from '../utils/body-composition.ts';

test('combina a última medida disponível de peso e BF sem inventar valores', () => {
  const result = calculateBodyComposition([
    { id: '1', measuredAt: '2026-01-01T12:00:00.000Z', weightKg: 80, bodyFatPercent: null, notes: '' },
    { id: '2', measuredAt: '2026-01-02T12:00:00.000Z', weightKg: null, bodyFatPercent: 20, notes: '' },
    { id: '3', measuredAt: '2026-01-03T12:00:00.000Z', weightKg: 78, bodyFatPercent: null, notes: '' },
  ]);

  assert.equal(result.length, 2);
  assert.deepEqual(result.map((point) => [point.weightKg, point.bodyFatPercent]), [[80, 20], [78, 20]]);
  assert.equal(result[0].fatMassKg, 16);
  assert.equal(result[0].leanMassKg, 64);
});

test('não calcula composição enquanto peso ou percentual estiver ausente', () => {
  assert.deepEqual(calculateBodyComposition([
    { id: '1', measuredAt: '2026-01-01T12:00:00.000Z', weightKg: 0, bodyFatPercent: null, notes: '' },
  ]), []);
});
