import { create } from 'zustand';
import {
  deleteMeasurement,
  deleteSession,
  deleteWorkout,
  getExercises,
  getMeasurements,
  getPreferences,
  getSessions,
  getWorkouts,
  initializeData,
  saveExercise,
  saveMeasurement,
  savePreferences,
  saveSession,
  saveWorkout,
  toggleExerciseFavorite,
} from '@/database/repository';
import { cancelScheduledNotification } from '@/services/notifications';
import {
  BodyMeasurement,
  Exercise,
  Preferences,
  SetUnit,
  TrainingSession,
  Workout,
  WorkoutSet,
} from '@/types/models';

interface AppState {
  ready: boolean;
  loading: boolean;
  exercises: Exercise[];
  workouts: Workout[];
  sessions: TrainingSession[];
  measurements: BodyMeasurement[];
  preferences: Preferences;
  draftExerciseIds: string[];
  error: string | null;
  hydrate: () => Promise<void>;
  refresh: () => Promise<void>;
  saveWorkout: (workout: Workout) => Promise<void>;
  removeWorkout: (id: string) => Promise<void>;
  saveExercise: (exercise: Exercise) => Promise<void>;
  toggleFavorite: (id: string) => Promise<void>;
  saveMeasurement: (measurement: BodyMeasurement) => Promise<void>;
  removeMeasurement: (id: string) => Promise<void>;
  savePreferences: (preferences: Preferences) => Promise<void>;
  startSession: (workout: Workout) => Promise<TrainingSession>;
  saveSet: (sessionId: string, exerciseId: string, setNumber: number, load: number, reps: number, unit?: SetUnit) => Promise<void>;
  finishSession: (sessionId: string, status?: TrainingSession['status']) => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  saveSession: (session: TrainingSession) => Promise<void>;
  setDraftExerciseIds: (ids: string[]) => void;
  updateRestUntil: (sessionId: string, restUntil: string | null, notificationId?: string | null, restStartedAt?: string | null) => Promise<void>;
}

const blankPreferences: Preferences = {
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

async function loadAll(): Promise<Pick<AppState, 'exercises' | 'workouts' | 'sessions' | 'measurements' | 'preferences'>> {
  const [exercises, workouts, sessions, measurements, preferences] = await Promise.all([
    getExercises(), getWorkouts(), getSessions(), getMeasurements(), getPreferences(),
  ]);
  return { exercises, workouts, sessions, measurements, preferences };
}

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  loading: false,
  exercises: [],
  workouts: [],
  sessions: [],
  measurements: [],
  preferences: blankPreferences,
  draftExerciseIds: [],
  error: null,
  hydrate: async () => {
    if (get().loading || get().ready) return;
    set({ loading: true, error: null });
    try {
      await initializeData();
      set({ ...(await loadAll()), ready: true, loading: false });
    } catch (error) {
      set({ loading: false, error: error instanceof Error ? error.message : 'Não foi possível abrir os dados locais.' });
    }
  },
  refresh: async () => set(await loadAll()),
  saveWorkout: async (workout) => {
    await saveWorkout(workout);
    await get().refresh();
  },
  removeWorkout: async (id) => {
    await deleteWorkout(id);
    await get().refresh();
  },
  saveExercise: async (exercise) => {
    await saveExercise(exercise);
    await get().refresh();
  },
  toggleFavorite: async (id) => {
    await toggleExerciseFavorite(id);
    await get().refresh();
  },
  saveMeasurement: async (measurement) => {
    await saveMeasurement(measurement);
    await get().refresh();
  },
  removeMeasurement: async (id) => {
    await deleteMeasurement(id);
    await get().refresh();
  },
  savePreferences: async (preferences) => {
    await savePreferences(preferences);
    set({ preferences });
  },
  startSession: async (workout) => {
    const active = get().sessions.find((session) => session.status === 'active');
    if (active) return active;
    const session: TrainingSession = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      workoutId: workout.id,
      workoutName: workout.name,
      startedAt: new Date().toISOString(),
      endedAt: null,
      status: 'active',
      sets: [],
      planSnapshot: workout.exercises.map((exercise) => ({ ...exercise, sets: exercise.sets.map((item) => ({ ...item })) })),
      restUntil: null,
      restStartedAt: null,
      restNotificationId: null,
    };
    await saveSession(session);
    await get().refresh();
    return session;
  },
  saveSet: async (sessionId, exerciseId, setNumber, load, reps, unit = 'reps') => {
    const session = get().sessions.find((item) => item.id === sessionId);
    if (!session) throw new Error('A sessão não está disponível.');
    const existing = session.sets.find((item) => item.exerciseId === exerciseId && item.setNumber === setNumber);
    const updatedSet: WorkoutSet = {
      id: existing?.id ?? `${sessionId}-${exerciseId}-${setNumber}`,
      sessionId,
      exerciseId,
      setNumber,
      load,
      reps,
      unit,
      completedAt: new Date().toISOString(),
    };
    await saveSession({ ...session, sets: [...session.sets.filter((item) => item.id !== updatedSet.id), updatedSet] });
    await get().refresh();
  },
  finishSession: async (sessionId, status = 'completed') => {
    const session = get().sessions.find((item) => item.id === sessionId);
    if (!session) throw new Error('A sessão não está disponível.');
    await cancelScheduledNotification(session.restNotificationId);
    await saveSession({ ...session, endedAt: new Date().toISOString(), status, restUntil: null, restStartedAt: null, restNotificationId: null });
    await get().refresh();
  },
  removeSession: async (id) => {
    await deleteSession(id);
    await get().refresh();
  },
  saveSession: async (session) => {
    await saveSession(session);
    await get().refresh();
  },
  setDraftExerciseIds: (ids) => set({ draftExerciseIds: ids }),
  updateRestUntil: async (sessionId, restUntil, notificationId = null, restStartedAt) => {
    const session = get().sessions.find((item) => item.id === sessionId);
    if (!session) throw new Error('A sessão não está disponível.');
    await saveSession({
      ...session,
      restUntil,
      restStartedAt: restUntil ? restStartedAt ?? session.restStartedAt ?? null : null,
      restNotificationId: notificationId,
    });
    await get().refresh();
  },
}));
