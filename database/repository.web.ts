import { createDefaultWorkouts, personalExercises } from '@/database/personal-workouts';
import {
  BodyMeasurement,
  Exercise,
  Preferences,
  TrainingSession,
  Workout,
} from '@/types/models';

const databaseName = 'sherex-gym';
const storeName = 'app-state';
const stateKey = 'current';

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

interface WebState {
  exercises: Exercise[];
  workouts: Workout[];
  sessions: TrainingSession[];
  measurements: BodyMeasurement[];
  preferences: Preferences;
}

let databasePromise: Promise<IDBDatabase> | null = null;
let mutationQueue: Promise<void> = Promise.resolve();

function openDatabase(): Promise<IDBDatabase> {
  if (!databasePromise) {
    databasePromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('O armazenamento local não está disponível neste navegador.'));
        return;
      }

      const request = indexedDB.open(databaseName, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore(storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Não foi possível abrir os dados locais.'));
      request.onblocked = () => reject(new Error('Feche outras abas do Sherex GYM para atualizar o armazenamento.'));
    });
  }
  return databasePromise;
}

function emptyState(): WebState {
  return {
    exercises: [],
    workouts: [],
    sessions: [],
    measurements: [],
    preferences: defaultPreferences,
  };
}

async function readStateImmediately(): Promise<WebState> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readonly');
    const request = transaction.objectStore(storeName).get(stateKey);
    request.onsuccess = () => resolve((request.result as WebState | undefined) ?? emptyState());
    request.onerror = () => reject(request.error ?? new Error('Não foi possível ler os dados locais.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('A leitura dos dados locais foi cancelada.'));
  });
}

async function writeState(state: WebState): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, 'readwrite');
    transaction.objectStore(storeName).put(state, stateKey);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('Não foi possível salvar os dados locais.'));
    transaction.onabort = () => reject(transaction.error ?? new Error('O salvamento dos dados locais foi cancelado.'));
  });
}

async function getState(): Promise<WebState> {
  await mutationQueue;
  return readStateImmediately();
}

function updateState<T>(update: (state: WebState) => T): Promise<T> {
  const result = mutationQueue.then(async () => {
    const state = await readStateImmediately();
    const value = update(state);
    await writeState(state);
    return value;
  });
  mutationQueue = result.then(() => undefined, () => undefined);
  return result;
}

export async function initializeData(): Promise<void> {
  await updateState((state) => {
    for (const exercise of personalExercises) {
      const existing = state.exercises.find((item) => item.id === exercise.id);
      if (!existing) {
        state.exercises.push({ ...exercise, isCustom: false, isFavorite: false });
      } else if (exercise.mediaUri && !existing.mediaUri) {
        existing.mediaUri = exercise.mediaUri;
      }
    }

    if (state.workouts.length === 0) {
      state.workouts = createDefaultWorkouts();
    }
    state.preferences = { ...defaultPreferences, ...state.preferences };
  });
}

export async function getExercises(): Promise<Exercise[]> {
  const state = await getState();
  return state.exercises
    .map((exercise) => ({ ...exercise, secondaryMuscles: [...exercise.secondaryMuscles] }))
    .sort((a, b) => a.primaryMuscle.localeCompare(b.primaryMuscle) || a.name.localeCompare(b.name));
}

export async function saveExercise(exercise: Exercise): Promise<void> {
  await updateState((state) => {
    const index = state.exercises.findIndex((item) => item.id === exercise.id);
    if (index < 0) state.exercises.push({ ...exercise });
    else state.exercises[index] = { ...state.exercises[index], ...exercise };
  });
}

export async function toggleExerciseFavorite(id: string): Promise<void> {
  await updateState((state) => {
    const exercise = state.exercises.find((item) => item.id === id);
    if (exercise) exercise.isFavorite = !exercise.isFavorite;
  });
}

export async function getWorkouts(): Promise<Workout[]> {
  const state = await getState();
  return state.workouts
    .map((workout) => ({
      ...workout,
      muscleGroups: [...workout.muscleGroups],
      weekdays: [...workout.weekdays],
      exercises: workout.exercises.map((item) => ({
        ...item,
        sets: item.sets.map((set) => ({ ...set })),
      })),
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveWorkout(workout: Workout): Promise<void> {
  await updateState((state) => {
    for (const item of workout.exercises) {
      if (!state.exercises.some((exercise) => exercise.id === item.exerciseId)) {
        throw new Error(`O exercício ${item.exerciseId} não está cadastrado.`);
      }
    }
    const savedWorkout: Workout = {
      ...workout,
      updatedAt: new Date().toISOString(),
      exercises: workout.exercises.map((item, orderIndex) => ({
        ...item,
        orderIndex,
        sets: item.sets.map((set) => ({ ...set })),
      })),
    };
    const index = state.workouts.findIndex((item) => item.id === workout.id);
    if (index < 0) state.workouts.push(savedWorkout);
    else state.workouts[index] = savedWorkout;
  });
}

export async function deleteWorkout(id: string): Promise<void> {
  await updateState((state) => {
    state.workouts = state.workouts.filter((item) => item.id !== id);
    state.sessions = state.sessions.map((session) =>
      session.workoutId === id ? { ...session, workoutId: null } : session,
    );
  });
}

export async function getSessions(): Promise<TrainingSession[]> {
  const state = await getState();
  return state.sessions
    .map((session) => ({
      ...session,
      planSnapshot: session.planSnapshot.map((item) => ({
        ...item,
        sets: item.sets.map((set) => ({ ...set })),
      })),
      sets: session.sets.map((set) => ({ ...set })),
    }))
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export async function saveSession(session: TrainingSession): Promise<void> {
  await updateState((state) => {
    for (const set of session.sets) {
      if (!state.exercises.some((exercise) => exercise.id === set.exerciseId)) {
        throw new Error(`O exercício ${set.exerciseId} não está cadastrado.`);
      }
    }
    const savedSession: TrainingSession = {
      ...session,
      planSnapshot: session.planSnapshot.map((item) => ({
        ...item,
        sets: item.sets.map((set) => ({ ...set })),
      })),
      sets: session.sets.map((set) => ({ ...set })),
    };
    const index = state.sessions.findIndex((item) => item.id === session.id);
    if (index < 0) state.sessions.push(savedSession);
    else state.sessions[index] = savedSession;
  });
}

export async function deleteSession(id: string): Promise<void> {
  await updateState((state) => {
    state.sessions = state.sessions.filter((item) => item.id !== id);
  });
}

export async function getMeasurements(): Promise<BodyMeasurement[]> {
  const state = await getState();
  return state.measurements
    .map((measurement) => ({ ...measurement }))
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
}

export async function saveMeasurement(measurement: BodyMeasurement): Promise<void> {
  if (measurement.weightKg === null && measurement.bodyFatPercent === null) {
    throw new Error('Informe o peso ou o percentual de gordura.');
  }
  await updateState((state) => {
    const index = state.measurements.findIndex((item) => item.id === measurement.id);
    if (index < 0) state.measurements.push({ ...measurement });
    else state.measurements[index] = { ...measurement };
  });
}

export async function deleteMeasurement(id: string): Promise<void> {
  await updateState((state) => {
    state.measurements = state.measurements.filter((item) => item.id !== id);
  });
}

export async function getPreferences(): Promise<Preferences> {
  const state = await getState();
  const saved = { ...state.preferences } as Preferences & {
    soundEnabled?: boolean;
    vibrationEnabled?: boolean;
  };
  delete saved.soundEnabled;
  delete saved.vibrationEnabled;
  return { ...defaultPreferences, ...saved };
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  await updateState((state) => {
    state.preferences = { ...preferences };
  });
}
