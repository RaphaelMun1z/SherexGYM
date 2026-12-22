import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import type { LiveActivity } from 'expo-widgets';
import type { WorkoutLiveActivityProps } from '@/types/workout-live-activity';

let activeSessionId: string | null = null;
let activeActivity: LiveActivity<WorkoutLiveActivityProps> | null = null;
let operationQueue: Promise<void> = Promise.resolve();
const expoWidgetsAvailable = requireOptionalNativeModule('ExpoWidgets') !== null;
let missingModuleWarningShown = false;

function enqueue(operation: () => Promise<void>): Promise<void> {
  const result = operationQueue.then(operation);
  operationQueue = result.then(() => undefined, () => undefined);
  return result;
}

async function getWorkoutLiveActivity() {
  if (!expoWidgetsAvailable) {
    if (!missingModuleWarningShown) {
      console.warn('Live Activities indisponíveis: instale um build de desenvolvimento iOS com expo-widgets.');
      missingModuleWarningShown = true;
    }
    return null;
  }

  const { WorkoutLiveActivity } = await import('@/widgets/workout-live-activity.ios');
  return WorkoutLiveActivity;
}

export function syncWorkoutLiveActivity(props: WorkoutLiveActivityProps): Promise<void> {
  if (Platform.OS !== 'ios') return Promise.resolve();

  return enqueue(async () => {
    if (Platform.OS !== 'ios') return;
    const workoutLiveActivity = await getWorkoutLiveActivity();
    if (!workoutLiveActivity) return;

    let instances = workoutLiveActivity.getInstances();
    if (activeSessionId && activeSessionId !== props.sessionId) {
      await Promise.all(instances.map((instance) => instance.end('immediate')));
      activeActivity = null;
      instances = [];
    }

    if (!activeActivity) {
      activeActivity = activeSessionId === null ? instances[0] ?? null : null;
      const staleInstances = activeActivity ? instances.slice(1) : instances;
      await Promise.all(staleInstances.map((instance) => instance.end('immediate')));

      if (activeActivity) {
        await activeActivity.update(props);
      } else {
        activeActivity = workoutLiveActivity.start(props, `gymapp://session/${encodeURIComponent(props.sessionId)}`);
      }
    } else {
      await activeActivity.update(props);
    }
    activeSessionId = props.sessionId;
  });
}

export function endWorkoutLiveActivity(sessionId: string): Promise<void> {
  if (Platform.OS !== 'ios') return Promise.resolve();

  return enqueue(async () => {
    if (Platform.OS !== 'ios') return;
    if (activeSessionId !== null && activeSessionId !== sessionId) return;
    const workoutLiveActivity = await getWorkoutLiveActivity();
    if (!workoutLiveActivity) return;

    const instances = workoutLiveActivity.getInstances();
    await Promise.all(instances.map((instance) => instance.end('immediate')));
    activeSessionId = null;
    activeActivity = null;
  });
}
