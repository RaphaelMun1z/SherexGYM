export interface WorkoutLiveActivityProps {
  sessionId: string;
  workoutName: string;
  exerciseName: string;
  exerciseNumber: number;
  exerciseCount: number;
  setNumber: number;
  exerciseSetCount: number;
  completedSets: number;
  totalSets: number;
  startedAtMs: number;
  restStartedAtMs: number | null;
  restUntilMs: number | null;
  pausedRestSeconds: number | null;
}
