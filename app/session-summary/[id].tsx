import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { Button, Card, Heading, Row, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { formatDateTime, formatDuration } from '@/utils/format';

export default function SessionSummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useAppStore((state) => state.sessions.find((item) => item.id === id));
  const exercises = useAppStore((state) => state.exercises);
  const colors = useColors();
  if (!session) return <Screen><Text style={{ color: colors.text }}>Sessão não encontrada.</Text></Screen>;
  const duration = session.endedAt ? Math.floor((new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime()) / 1000) : null;
  const volume = session.sets.reduce((sum, item) => sum + item.load * item.reps, 0);
  const grouped = new Map<string, typeof session.sets>();
  session.sets.forEach((set) => grouped.set(set.exerciseId, [...(grouped.get(set.exerciseId) ?? []), set]));
  return (
    <Screen>
      <Heading title="Treino finalizado" />
      <Text style={{ color: colors.muted }}>{session.workoutName} · {formatDateTime(session.startedAt)}</Text>
      <Card>
        <Row><Text style={{ color: colors.muted }}>Duração</Text><Text style={{ color: colors.text, fontWeight: '700' }}>{duration === null ? 'Não informada' : formatDuration(duration)}</Text></Row>
        <Row><Text style={{ color: colors.muted }}>Séries</Text><Text style={{ color: colors.text, fontWeight: '700' }}>{session.sets.length}</Text></Row>
        <Row><Text style={{ color: colors.muted }}>Repetições</Text><Text style={{ color: colors.text, fontWeight: '700' }}>{session.sets.filter((item) => item.unit !== 'seconds').reduce((sum, item) => sum + item.reps, 0)}</Text></Row>
        {session.sets.some((item) => item.unit === 'seconds') ? <Row><Text style={{ color: colors.muted }}>Isometria</Text><Text style={{ color: colors.text, fontWeight: '700' }}>{session.sets.filter((item) => item.unit === 'seconds').reduce((sum, item) => sum + item.reps, 0)} s</Text></Row> : null}
        <Row><Text style={{ color: colors.muted }}>Volume</Text><Text style={{ color: colors.text, fontWeight: '700' }}>{volume.toLocaleString('pt-BR')} kg</Text></Row>
      </Card>
      {[...grouped.entries()].map(([exerciseId, sets]) => (
        <Card key={exerciseId}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{exercises.find((item) => item.id === exerciseId)?.name ?? 'Exercício'}</Text>
          {sets.map((set) => <Text key={set.id} style={{ color: colors.muted }}>Série {set.setNumber}: {set.load > 0 ? `${set.load} kg × ` : ''}{set.reps}{set.unit === 'seconds' ? ' s' : ' reps'}</Text>)}
        </Card>
      ))}
      <View style={{ height: 8 }} />
      <Button title="Corrigir sessão" variant="secondary" onPress={() => router.push(`/session-edit/${session.id}`)} />
      <Button title="Voltar aos treinos" onPress={() => router.replace('/(tabs)')} />
    </Screen>
  );
}
