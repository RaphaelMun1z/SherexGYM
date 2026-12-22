import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAppStore } from '@/stores/app-store';
import { Button, Card, EmptyState, Heading, IconButton, Row, Screen } from '@/components/ui';
import { useColors } from '@/theme/use-colors';
import { Workout } from '@/types/models';
import { formatDateTime } from '@/utils/format';

export default function WorkoutsScreen() {
  const colors = useColors();
  const { workouts, sessions, startSession, removeWorkout, ready } = useAppStore();
  const active = sessions.find((session) => session.status === 'active');

  const begin = async (workout: Workout) => {
    if (workout.exercises.length === 0) {
      Alert.alert('Treino vazio', 'Adicione ao menos um exercício antes de iniciar.');
      return;
    }
    if (active && active.workoutId !== workout.id) {
      Alert.alert('Treino em andamento', `Retome ou finalize ${active.workoutName} antes de iniciar outro.`);
      return;
    }
    try {
      const session = await startSession(workout);
      router.push(`/session/${session.id}`);
    } catch (error) {
      Alert.alert('Não foi possível iniciar', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  const duplicate = async (workout: Workout) => {
    const copy = {
      ...workout,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: `${workout.name} (cópia)`,
      exercises: workout.exercises.map((item, index) => ({
        ...item,
        id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 5)}`,
        sets: item.sets.map((set) => ({ ...set })),
      })),
    };
    try {
      await useAppStore.getState().saveWorkout(copy);
    } catch (error) {
      Alert.alert('Não foi possível duplicar', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  const confirmDelete = (workout: Workout) => Alert.alert('Excluir treino?', workout.name, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => {
      void removeWorkout(workout.id).catch((error: unknown) =>
        Alert.alert('Não foi possível excluir', error instanceof Error ? error.message : 'Tente novamente.'),
      );
    } },
  ]);

  return (
    <Screen>
      <Heading title="Treinos" action="＋ Criar" onAction={() => router.push('/workout-form')} />
      {active ? (
        <Card style={{ borderColor: colors.accent }}>
          <Row>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>TREINO EM ANDAMENTO</Text>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{active.workoutName}</Text>
              <Text style={{ color: colors.muted }}>{formatDateTime(active.startedAt)}</Text>
            </View>
            <Button title="Retomar" onPress={() => router.push(`/session/${active.id}`)} />
          </Row>
        </Card>
      ) : null}
      {!ready ? <Text style={{ color: colors.muted }}>Carregando treinos…</Text> : null}
      {workouts.length === 0 ? (
        <EmptyState title="Nenhum treino criado" action="Criar treino" onAction={() => router.push('/workout-form')} />
      ) : workouts.map((workout) => (
        <Card key={workout.id}>
          <Row>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.text, fontSize: 19, fontWeight: '700' }}>{workout.name}</Text>
              <Text style={{ color: colors.muted }}>{workout.muscleGroups.join(' · ') || 'Sem grupos musculares'}</Text>
              <Text style={{ color: colors.muted, fontSize: 13 }}>{workout.exercises.length} exercícios · {workout.exercises.reduce((sum, item) => sum + item.sets.length, 0)} séries</Text>
            </View>
            <IconButton icon="pencil-outline" label="Editar treino" onPress={() => router.push(`/workout-form?id=${workout.id}`)} />
          </Row>
          <Row>
            <Button title="Iniciar treino" icon="play" onPress={() => { void begin(workout); }} style={{ flex: 1 }} />
            <IconButton icon="content-copy" label="Duplicar treino" onPress={() => { void duplicate(workout); }} />
            <IconButton icon="delete-outline" label="Excluir treino" color={colors.danger} onPress={() => confirmDelete(workout)} />
          </Row>
        </Card>
      ))}
    </Screen>
  );
}
