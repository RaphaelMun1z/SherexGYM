import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  font,
  foregroundStyle,
  monospacedDigit,
  padding,
} from '@expo/ui/swift-ui/modifiers';
import { createLiveActivity, type LiveActivityEnvironment } from 'expo-widgets';
import type { WorkoutLiveActivityProps } from '@/types/workout-live-activity';

function WorkoutLiveActivityLayout(
  props: WorkoutLiveActivityProps,
  environment: LiveActivityEnvironment,
) {
  'widget';

  const accentColor = environment.isLuminanceReduced ? '#FFFFFF' : '#C6F36A';
  const startedAt = new Date(props.startedAtMs);
  const timerLimit = new Date(props.startedAtMs + 24 * 60 * 60 * 1000);
  const elapsedTimer = () => (
    <Text
      timerInterval={{ lower: startedAt, upper: timerLimit }}
      countsDown={false}
      modifiers={[font({ weight: 'bold', size: 18 }), monospacedDigit()]}
    />
  );
  const restTimer = () => (
    <Text
      timerInterval={{
        lower: new Date(props.restStartedAtMs ?? props.startedAtMs),
        upper: new Date(props.restUntilMs ?? props.startedAtMs),
      }}
      countsDown
      modifiers={[font({ weight: 'bold', size: 18 }), monospacedDigit()]}
    />
  );
  const pausedRest = () => {
    const seconds = props.pausedRestSeconds ?? 0;
    const minutesPart = Math.floor(seconds / 60);
    const secondsPart = String(seconds % 60).padStart(2, '0');
    return `${minutesPart}:${secondsPart}`;
  };
  const restIsActive = props.restUntilMs !== null;
  const restIsPaused = props.pausedRestSeconds !== null;
  const compactTimer = restIsActive
    ? restTimer()
    : restIsPaused
      ? <Text modifiers={[font({ weight: 'bold' }), monospacedDigit()]}>{pausedRest()}</Text>
      : elapsedTimer();

  return {
    banner: (
      <VStack spacing={8} modifiers={[padding({ all: 16 })]}>
        <HStack spacing={8}>
          <Image systemName="dumbbell.fill" size={16} color={accentColor} />
          <Text modifiers={[font({ weight: 'bold', size: 15 })]}>{props.workoutName}</Text>
          <Spacer />
          <Text modifiers={[foregroundStyle(accentColor)]}>
            {props.exerciseNumber}/{props.exerciseCount}
          </Text>
        </HStack>
        <Text modifiers={[font({ weight: 'semibold', size: 19 })]}>{props.exerciseName}</Text>
        <HStack spacing={8}>
          <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
            Série {props.setNumber}/{props.exerciseSetCount} · {props.completedSets}/{props.totalSets} concluídas
          </Text>
          <Spacer />
          {elapsedTimer()}
        </HStack>
        {restIsActive || restIsPaused
          ? <HStack spacing={8}>
              <Text modifiers={[foregroundStyle(accentColor)]}>{restIsPaused ? 'Descanso pausado' : 'Descanso'}</Text>
              <Spacer />
              {restIsActive ? restTimer() : <Text modifiers={[monospacedDigit()]}>{pausedRest()}</Text>}
            </HStack>
          : null}
      </VStack>
    ),
    compactLeading: <Image systemName="dumbbell.fill" size={16} color={accentColor} />,
    compactTrailing: compactTimer,
    minimal: <Image systemName="dumbbell.fill" size={16} color={accentColor} />,
    expandedLeading: (
      <VStack spacing={6} modifiers={[padding({ all: 12 })]}>
        <Text modifiers={[font({ weight: 'bold' })]}>{props.workoutName}</Text>
        <Text modifiers={[foregroundStyle(accentColor)]}>
          Exercício {props.exerciseNumber}/{props.exerciseCount}
        </Text>
      </VStack>
    ),
    expandedTrailing: (
      <VStack spacing={6} modifiers={[padding({ all: 12 })]}>
        <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>Treino</Text>
        {elapsedTimer()}
        {restIsActive || restIsPaused
          ? <HStack spacing={5}>
              <Text modifiers={[foregroundStyle(accentColor)]}>Descanso</Text>
              {restIsActive ? restTimer() : <Text modifiers={[monospacedDigit()]}>{pausedRest()}</Text>}
            </HStack>
          : null}
      </VStack>
    ),
    expandedBottom: (
      <VStack spacing={6} modifiers={[padding({ all: 12 })]}>
        <Text modifiers={[font({ weight: 'semibold', size: 18 })]}>{props.exerciseName}</Text>
        <Text modifiers={[foregroundStyle({ type: 'hierarchical', style: 'secondary' })]}>
          Série {props.setNumber}/{props.exerciseSetCount} · {props.completedSets}/{props.totalSets} séries concluídas
        </Text>
      </VStack>
    ),
  };
}

export const WorkoutLiveActivity = createLiveActivity(
  'GymAppWorkout',
  WorkoutLiveActivityLayout,
);
