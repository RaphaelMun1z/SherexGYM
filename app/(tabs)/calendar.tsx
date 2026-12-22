import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Heading, IconButton, Row, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { formatDateTime } from '@/utils/format';
import { useCurrentTime } from '@/utils/clock';

const keyForDate = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export default function CalendarScreen() {
  const { sessions, workouts, startSession } = useAppStore();
  const colors = useColors();
  const now = useCurrentTime();
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(new Date());
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(month);
  const todayKey = keyForDate(new Date());
  const selectedKey = keyForDate(selectedDate);

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first);
    start.setDate(first.getDate() - first.getDay());
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return date;
    });
  }, [month]);

  const sessionsByDate = useMemo(() => {
    const map = new Map<string, typeof sessions>();
    for (const session of sessions) {
      const date = new Date(session.startedAt);
      const key = keyForDate(date);
      map.set(key, [...(map.get(key) ?? []), session]);
    }
    return map;
  }, [sessions]);
  const selectedSessions = sessionsByDate.get(selectedKey) ?? [];
  const selectedPlanned = workouts.filter((workout) =>
    workout.weekdays.includes(selectedDate.getDay()) &&
    !sessions.some((session) => session.workoutId === workout.id && keyForDate(new Date(session.startedAt)) === selectedKey),
  );
  const monthSessions = sessions.filter((session) => {
    const date = new Date(session.startedAt);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth() && session.status !== 'active';
  });
  const monthCompleted = monthSessions.filter((session) => session.status === 'completed').length;
  const weeklyCount = sessions.filter((session) => {
    const timestamp = new Date(session.startedAt).getTime();
    return timestamp >= now - 7 * 86400000 && session.status !== 'active';
  }).length;

  const dayColor = (date: Date) => {
    const daySessions = sessionsByDate.get(keyForDate(date)) ?? [];
    if (daySessions.some((session) => session.status === 'completed')) return colors.success;
    if (daySessions.some((session) => session.status === 'partial')) return colors.warning;
    if (daySessions.some((session) => session.status === 'active')) return colors.accent;
    if (workouts.some((workout) => workout.weekdays.includes(date.getDay()))) return colors.muted;
    return colors.border;
  };

  return (
    <Screen>
      <Heading title="Calendário" />
      <Card>
        <Row>
          <IconButton icon="chevron-left" label="Mês anterior" onPress={() => setMonth((date) => new Date(date.getFullYear(), date.getMonth() - 1, 1))} />
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', textTransform: 'capitalize' }}>{monthName}</Text>
          <IconButton icon="chevron-right" label="Próximo mês" onPress={() => setMonth((date) => new Date(date.getFullYear(), date.getMonth() + 1, 1))} />
        </Row>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day, index) => <Text key={`${day}-${index}`} style={{ color: colors.muted, width: '12%', textAlign: 'center' }}>{day}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {days.map((date, index) => {
            const key = keyForDate(date);
            const inMonth = date.getMonth() === month.getMonth();
            const selected = key === selectedKey;
            const today = key === todayKey;
            return (
              <View key={`${key}-${index}`} style={{ width: '14.28%', height: 45, alignItems: 'center', justifyContent: 'center' }}>
                <Text
                  accessibilityRole="button"
                  accessibilityLabel={`${date.getDate()} ${new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(date)}`}
                  onPress={() => setSelectedDate(date)}
                  style={{
                    color: inMonth ? colors.text : colors.muted,
                    textAlign: 'center',
                    overflow: 'hidden',
                    width: 34,
                    paddingVertical: 5,
                    borderWidth: selected || today ? 1 : 0,
                    borderColor: today ? colors.accent : colors.text,
                    backgroundColor: selected ? colors.elevated : 'transparent',
                  }}
                >
                  {date.getDate()}
                </Text>
                <View style={{ width: 5, height: 5, marginTop: 2, backgroundColor: dayColor(date) }} />
              </View>
            );
          })}
        </View>
        <Row style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          <Legend color={colors.success} label="Concluído" />
          <Legend color={colors.warning} label="Parcial" />
          <Legend color={colors.muted} label="Planejado" />
          <Legend color={colors.border} label="Descanso" />
        </Row>
      </Card>
      <Row>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ color: colors.accent, fontSize: 24, fontWeight: '800' }}>{weeklyCount}</Text>
          <Text style={{ color: colors.muted }}>últimos 7 dias</Text>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Text style={{ color: colors.accent, fontSize: 24, fontWeight: '800' }}>{monthCompleted}</Text>
          <Text style={{ color: colors.muted }}>concluídos no mês</Text>
        </Card>
      </Row>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
        {new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long' }).format(selectedDate)}
      </Text>
      <Button title="Registrar treino nesta data" variant="secondary" onPress={() => router.push(`/retroactive-session?date=${selectedKey}`)} />
      {selectedSessions.map((session) => (
        <Card key={session.id}>
          <Row>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{session.workoutName}</Text>
              <Text style={{ color: colors.muted }}>{formatDateTime(session.startedAt)} · {session.status === 'completed' ? 'Concluído' : session.status === 'partial' ? 'Parcial' : 'Em andamento'}</Text>
            </View>
          </Row>
          <Row>
            <Button title={session.status === 'active' ? 'Retomar' : 'Ver resumo'} variant="secondary" onPress={() => session.status === 'active' ? router.push(`/session/${session.id}`) : router.push(`/session-summary/${session.id}`)} style={{ flex: 1 }} />
            {session.status !== 'active' ? <Button title="Corrigir" variant="text" onPress={() => router.push(`/session-edit/${session.id}`)} /> : null}
          </Row>
        </Card>
      ))}
      {selectedPlanned.length > 0 ? (
        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.muted }}>Planejados para este dia</Text>
          {selectedPlanned.map((workout) => (
            <Card key={workout.id}>
              <Row>
                <Text style={{ color: colors.text, flex: 1 }}>{workout.name}</Text>
                <Button title="Iniciar" onPress={() => {
                  const active = sessions.find((session) => session.status === 'active');
                  if (active && active.workoutId !== workout.id) {
                    Alert.alert('Treino em andamento', `Retome ou finalize ${active.workoutName} antes de iniciar outro.`);
                    return;
                  }
                  void startSession(workout)
                    .then((session) => router.push(`/session/${session.id}`))
                    .catch((error: unknown) => Alert.alert('Não foi possível iniciar', error instanceof Error ? error.message : 'Tente novamente.'));
                }} />
              </Row>
            </Card>
          ))}
        </View>
      ) : null}
      {selectedSessions.length === 0 && selectedPlanned.length === 0 ? <Text style={{ color: colors.muted }}>Nenhum treino nesta data.</Text> : null}
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginRight: 10 }}><View style={{ width: 8, height: 8, backgroundColor: color }} /><Text style={{ color, fontSize: 12 }}>{label}</Text></View>;
}
