import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Field, Heading, IconButton, Row, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { TrainingSession, WorkoutSet } from '@/types/models';
import { isValidDateInput, isValidTimeInput } from '@/utils/format';

function localDateTime(date: string) {
  const parsed = new Date(date);
  const pad = (value: number) => String(value).padStart(2, '0');
  return {
    date: `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`,
    time: `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`,
  };
}

export default function SessionEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sessions, exercises, saveSession } = useAppStore();
  const colors = useColors();
  const session = sessions.find((item) => item.id === id);
  const [date, setDate] = useState(session ? localDateTime(session.startedAt).date : '');
  const [time, setTime] = useState(session ? localDateTime(session.startedAt).time : '');
  const [sets, setSets] = useState<WorkoutSet[]>(session?.sets ?? []);
  const [saving, setSaving] = useState(false);

  if (!session) return <Screen><Text style={{ color: colors.text }}>Sessão não encontrada.</Text></Screen>;

  const submit = async () => {
    if (!isValidDateInput(date) || !isValidTimeInput(time)) {
      Alert.alert('Data inválida', 'Informe a data no formato AAAA-MM-DD e a hora HH:MM.');
      return;
    }
    if (sets.some((set) => !Number.isInteger(set.reps) || set.reps < 1 || !Number.isFinite(set.load) || set.load < 0)) {
      Alert.alert('Série inválida', 'Repetições devem ser inteiras e maiores que zero; carga não pode ser negativa.');
      return;
    }
    const newStart = new Date(`${date}T${time}:00`).toISOString();
    const delta = new Date(newStart).getTime() - new Date(session.startedAt).getTime();
    const updated: TrainingSession = {
      ...session,
      startedAt: newStart,
      endedAt: session.endedAt ? new Date(new Date(session.endedAt).getTime() + delta).toISOString() : null,
      restStartedAt: session.restStartedAt ? new Date(new Date(session.restStartedAt).getTime() + delta).toISOString() : null,
      sets: sets.map((set) => ({ ...set, completedAt: new Date(new Date(set.completedAt).getTime() + delta).toISOString() })),
    };
    setSaving(true);
    try {
      await saveSession(updated);
      router.back();
    } catch (error) {
      Alert.alert('Não foi possível corrigir a sessão', error instanceof Error ? error.message : 'Tente novamente.');
    } finally { setSaving(false); }
  };

  return (
    <Screen>
      <Heading title="Corrigir sessão" />
      <Text style={{ color: colors.muted }}>{session.workoutName}</Text>
      <Row>
        <View style={{ flex: 1 }}><Field label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} /></View>
        <View style={{ flex: 1 }}><Field label="Hora (HH:MM)" value={time} onChangeText={setTime} /></View>
      </Row>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Séries registradas</Text>
      {sets.map((set, index) => (
        <Card key={set.id}>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{exercises.find((item) => item.id === set.exerciseId)?.name ?? 'Exercício'} · Série {set.setNumber}</Text>
          <Row>
          <View style={{ flex: 1 }}><Field label="Carga (kg)" value={String(set.load)} keyboardType="decimal-pad" onChangeText={(value) => setSets((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, load: Number(value.replace(',', '.')) || 0 } : item))} /></View>
          <View style={{ flex: 1 }}><Field label={set.unit === 'seconds' ? 'Segundos' : 'Repetições'} value={String(set.reps)} keyboardType="number-pad" onChangeText={(value) => setSets((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, reps: Number(value) || 0 } : item))} /></View>
            <IconButton icon="delete-outline" label="Remover série" color={colors.danger} onPress={() => setSets((current) => current.filter((item) => item.id !== set.id))} />
          </Row>
        </Card>
      ))}
      <Button title={saving ? 'Salvando…' : 'Salvar correções'} onPress={() => { void submit(); }} disabled={saving} />
      <Button title="Cancelar" variant="text" onPress={() => router.back()} />
    </Screen>
  );
}
