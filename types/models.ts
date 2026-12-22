export type MuscleGroup =
  | 'Peito'
  | 'Costas'
  | 'Bíceps'
  | 'Tríceps'
  | 'Ombros'
  | 'Quadríceps'
  | 'Posteriores de coxa'
  | 'Glúteos'
  | 'Panturrilhas'
  | 'Abdômen'
  | 'Antebraços'
  | 'Outros';

export type ThemeMode = 'dark' | 'light';
export type SessionStatus = 'active' | 'completed' | 'partial';
export type SetUnit = 'reps' | 'seconds';

export interface Exercise {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: string;
  instructions: string;
  mediaUri: string | null;
  isCustom: boolean;
  isFavorite: boolean;
}

export interface SetPrescription {
  reps: number;
  load: number;
  restSeconds: number;
  unit?: SetUnit;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  orderIndex: number;
  sets: SetPrescription[];
  notes: string;
}

export interface Workout {
  id: string;
  name: string;
  muscleGroups: string[];
  weekdays: number[];
  exercises: WorkoutExercise[];
  updatedAt: string;
}

export interface WorkoutSet {
  id: string;
  sessionId: string;
  exerciseId: string;
  setNumber: number;
  load: number;
  reps: number;
  unit: SetUnit;
  completedAt: string;
}

export interface TrainingSession {
  id: string;
  workoutId: string | null;
  workoutName: string;
  startedAt: string;
  endedAt: string | null;
  status: SessionStatus;
  sets: WorkoutSet[];
  planSnapshot: WorkoutExercise[];
  restUntil: string | null;
  restStartedAt: string | null;
  restNotificationId: string | null;
}

export interface BodyMeasurement {
  id: string;
  measuredAt: string;
  weightKg: number | null;
  bodyFatPercent: number | null;
  notes: string;
}

export interface Preferences {
  name: string;
  heightCm: number | null;
  targetWeightKg: number | null;
  targetBodyFatPercent: number | null;
  theme: ThemeMode;
  defaultRestSeconds: number;
  notificationsEnabled: boolean;
  workoutReminderEnabled: boolean;
  measurementReminderEnabled: boolean;
}
