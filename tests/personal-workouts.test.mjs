import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultWorkouts, getUserGifUrls } from '../database/personal-workouts.ts';

test('cria a divisão pessoal A–E com cargas e séries herdadas do treino enviado', () => {
  const workouts = createDefaultWorkouts();

  assert.deepEqual(workouts.map((workout) => workout.name), [
    'Treino A', 'Treino B', 'Treino C', 'Treino D', 'Treino E',
  ]);
  assert.deepEqual(
    workouts[0].exercises[0].sets.map((set) => [set.reps, set.load]),
    [[10, 14], [10, 14], [10, 14]],
  );
  assert.deepEqual(
    workouts[3].exercises.find((item) => item.exerciseId === 'catalog-16')?.sets.map((set) => set.load),
    [12, 12, 12],
  );
  assert.deepEqual(workouts[1].exercises.at(-1)?.sets.map((set) => [set.reps, set.unit]), [
    [40, 'seconds'], [50, 'seconds'], [60, 'seconds'],
  ]);
});

test('usa apenas GIFs HTTPS do catálogo fornecido e não cria URL demonstrativa', () => {
  const urls = getUserGifUrls();
  assert.equal(urls.length, 29);
  assert.ok(urls.every((url) => url.startsWith('https://fitnessprogramer.com/') && url.endsWith('.gif')));
});
