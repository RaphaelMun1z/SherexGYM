import { getDatabase } from '@/database/client';
import { createDefaultWorkouts, personalExercises } from '@/database/personal-workouts';
import {
  BodyMeasurement,
  Exercise,
  Preferences,
  TrainingSession,
  Workout,
  WorkoutSet,
} from '@/types/models';

const defaultPreferences: Preferences = {
  name: '',
  heightCm: null,
  targetWeightKg: null,
  targetBodyFatPercent: null,
  theme: 'dark',
  defaultRestSeconds: 90,
  notificationsEnabled: false,
  workoutReminderEnabled: false,
  measurementReminderEnabled: false,
};

function mapExercise(row: Record<string, unknown>): Exercise {
  return {
    id: String(row.id),
    name: String(row.name),
    primaryMuscle: String(row.primary_muscle) as Exercise['primaryMuscle'],
    secondaryMuscles: JSON.parse(String(row.secondary_muscles)) as Exercise['secondaryMuscles'],
    equipment: String(row.equipment),
    instructions: String(row.instructions),
    mediaUri: row.media_uri ? String(row.media_uri) : null,
    isCustom: Number(row.is_custom) === 1,
    isFavorite: Number(row.is_favorite) === 1,
  };
}

export async function initializeData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const exercise of personalExercises) {
      await db.runAsync(
        `INSERT OR IGNORE INTO exercises (id, name, primary_muscle, secondary_muscles, equipment, instructions, media_uri, is_custom, is_favorite, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`,
        exercise.id,
        exercise.name,
        exercise.primaryMuscle,
        JSON.stringify(exercise.secondaryMuscles),
        exercise.equipment,
        exercise.instructions,
        exercise.mediaUri,
        new Date().toISOString(),
      );
      if (exercise.mediaUri) {
        await db.runAsync('UPDATE exercises SET media_uri = ? WHERE id = ? AND media_uri IS NULL', exercise.mediaUri, exercise.id);
      }
    }
    const workoutCount = await db.getFirstAsync<{ count: number }>('SELECT COUNT(*) AS count FROM workouts');
    if (!workoutCount || workoutCount.count === 0) {
      for (const workout of createDefaultWorkouts()) {
        await db.runAsync(
          'INSERT INTO workouts (id, name, muscle_groups, weekdays, updated_at) VALUES (?, ?, ?, ?, ?)',
          workout.id, workout.name, JSON.stringify(workout.muscleGroups), JSON.stringify(workout.weekdays), new Date().toISOString(),
        );
        for (const [index, item] of workout.exercises.entries()) {
          await db.runAsync(
            'INSERT INTO workout_exercises (id, workout_id, exercise_id, order_index, sets, notes) VALUES (?, ?, ?, ?, ?, ?)',
            item.id, workout.id, item.exerciseId, index, JSON.stringify(item.sets), item.notes,
          );
        }
      }
    }
  });
  await db.runAsync(
    'INSERT OR IGNORE INTO preferences (id, data) VALUES (1, ?)',
    JSON.stringify(defaultPreferences),
  );
}

export async function getExercises(): Promise<Exercise[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM exercises ORDER BY primary_muscle, name');
  return rows.map(mapExercise);
}

export async function saveExercise(exercise: Exercise): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO exercises (id, name, primary_muscle, secondary_muscles, equipment, instructions, media_uri, is_custom, is_favorite, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET name=excluded.name, primary_muscle=excluded.primary_muscle,
     secondary_muscles=excluded.secondary_muscles, equipment=excluded.equipment, instructions=excluded.instructions,
     media_uri=excluded.media_uri`,
    exercise.id, exercise.name, exercise.primaryMuscle, JSON.stringify(exercise.secondaryMuscles),
    exercise.equipment, exercise.instructions, exercise.mediaUri, exercise.isCustom ? 1 : 0,
    exercise.isFavorite ? 1 : 0, new Date().toISOString(),
  );
}

export async function toggleExerciseFavorite(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE exercises SET is_favorite = 1 - is_favorite WHERE id = ?', id);
}

export async function getWorkouts(): Promise<Workout[]> {
  const db = await getDatabase();
  const workoutRows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM workouts ORDER BY updated_at DESC');
  const exerciseRows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM workout_exercises ORDER BY order_index');
  const byWorkout = new Map<string, Workout['exercises']>();
  for (const row of exerciseRows) {
    const workoutId = String(row.workout_id);
    const list = byWorkout.get(workoutId) ?? [];
    list.push({
      id: String(row.id),
      exerciseId: String(row.exercise_id),
      orderIndex: Number(row.order_index),
      sets: JSON.parse(String(row.sets)) as Workout['exercises'][number]['sets'],
      notes: String(row.notes),
    });
    byWorkout.set(workoutId, list);
  }
  return workoutRows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    muscleGroups: JSON.parse(String(row.muscle_groups)) as string[],
    weekdays: JSON.parse(String(row.weekdays)) as number[],
    exercises: byWorkout.get(String(row.id)) ?? [],
    updatedAt: String(row.updated_at),
  }));
}

export async function saveWorkout(workout: Workout): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO workouts (id, name, muscle_groups, weekdays, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET name=excluded.name, muscle_groups=excluded.muscle_groups,
       weekdays=excluded.weekdays, updated_at=excluded.updated_at`,
      workout.id, workout.name, JSON.stringify(workout.muscleGroups), JSON.stringify(workout.weekdays), new Date().toISOString(),
    );
    await db.runAsync('DELETE FROM workout_exercises WHERE workout_id = ?', workout.id);
    for (const [index, item] of workout.exercises.entries()) {
      await db.runAsync(
        'INSERT INTO workout_exercises (id, workout_id, exercise_id, order_index, sets, notes) VALUES (?, ?, ?, ?, ?, ?)',
        item.id, workout.id, item.exerciseId, index, JSON.stringify(item.sets), item.notes,
      );
    }
  });
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', id);
}

export async function getSessions(): Promise<TrainingSession[]> {
  const db = await getDatabase();
  const sessionRows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM sessions ORDER BY started_at DESC');
  const setRows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM workout_sets ORDER BY set_number');
  const bySession = new Map<string, WorkoutSet[]>();
  for (const row of setRows) {
    const sessionId = String(row.session_id);
    const list = bySession.get(sessionId) ?? [];
    list.push({
      id: String(row.id),
      sessionId,
      exerciseId: String(row.exercise_id),
      setNumber: Number(row.set_number),
      load: Number(row.load),
      reps: Number(row.reps),
      unit: String(row.unit ?? 'reps') as WorkoutSet['unit'],
      completedAt: String(row.completed_at),
    });
    bySession.set(sessionId, list);
  }
  return sessionRows.map((row) => ({
    id: String(row.id),
    workoutId: row.workout_id ? String(row.workout_id) : null,
    workoutName: String(row.workout_name),
    startedAt: String(row.started_at),
    endedAt: row.ended_at ? String(row.ended_at) : null,
    status: String(row.status) as TrainingSession['status'],
    sets: bySession.get(String(row.id)) ?? [],
    planSnapshot: JSON.parse(String(row.plan_snapshot ?? '[]')) as TrainingSession['planSnapshot'],
    restUntil: row.rest_until ? String(row.rest_until) : null,
    restStartedAt: row.rest_started_at ? String(row.rest_started_at) : null,
    restNotificationId: row.rest_notification_id ? String(row.rest_notification_id) : null,
  }));
}

export async function saveSession(session: TrainingSession): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO sessions (id, workout_id, workout_name, started_at, ended_at, status, plan_snapshot, rest_until, rest_started_at, rest_notification_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET workout_id=excluded.workout_id, workout_name=excluded.workout_name,
       started_at=excluded.started_at, ended_at=excluded.ended_at, status=excluded.status,
       plan_snapshot=excluded.plan_snapshot, rest_until=excluded.rest_until, rest_started_at=excluded.rest_started_at,
       rest_notification_id=excluded.rest_notification_id`,
      session.id, session.workoutId, session.workoutName, session.startedAt, session.endedAt, session.status,
      JSON.stringify(session.planSnapshot), session.restUntil, session.restStartedAt ?? null, session.restNotificationId,
    );
    await db.runAsync('DELETE FROM workout_sets WHERE session_id = ?', session.id);
    for (const set of session.sets) {
      await db.runAsync(
        `INSERT INTO workout_sets (id, session_id, exercise_id, set_number, load, reps, unit, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET load=excluded.load, reps=excluded.reps, unit=excluded.unit, completed_at=excluded.completed_at`,
        set.id, set.sessionId, set.exerciseId, set.setNumber, set.load, set.reps, set.unit ?? 'reps', set.completedAt,
      );
    }
  });
}

export async function deleteSession(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sessions WHERE id = ?', id);
}

export async function getMeasurements(): Promise<BodyMeasurement[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM body_measurements ORDER BY measured_at DESC');
  return rows.map((row) => ({
    id: String(row.id),
    measuredAt: String(row.measured_at),
    weightKg: row.weight_kg === null ? null : Number(row.weight_kg),
    bodyFatPercent: row.body_fat_percent === null ? null : Number(row.body_fat_percent),
    notes: String(row.notes),
  }));
}

export async function saveMeasurement(measurement: BodyMeasurement): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO body_measurements (id, measured_at, weight_kg, body_fat_percent, notes) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET measured_at=excluded.measured_at, weight_kg=excluded.weight_kg,
     body_fat_percent=excluded.body_fat_percent, notes=excluded.notes`,
    measurement.id, measurement.measuredAt, measurement.weightKg, measurement.bodyFatPercent, measurement.notes,
  );
}

export async function deleteMeasurement(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM body_measurements WHERE id = ?', id);
}

export async function getPreferences(): Promise<Preferences> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ data: string }>('SELECT data FROM preferences WHERE id = 1');
  const saved = row ? JSON.parse(row.data) as Partial<Preferences> & {
    soundEnabled?: boolean;
    vibrationEnabled?: boolean;
  } : {};
  delete saved.soundEnabled;
  delete saved.vibrationEnabled;
  return { ...defaultPreferences, ...saved };
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('INSERT OR REPLACE INTO preferences (id, data) VALUES (1, ?)', JSON.stringify(preferences));
}
