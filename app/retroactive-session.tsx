import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Field, Heading, Pill, Row, Screen } from '@/components/ui';
import { TrainingSession, WorkoutSet } from '@/types/models';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { isValidDateInput, isValidTimeInput } from '@/utils/format';

function currentTime() {
  const date = new Date();
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function createSessionId(): string {
  return `retro-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function RetroactiveSessionScreen() {
  const { date: initialDate } = useLocalSearchParams<{ date?: string }>();
  const { workouts, exercises, sessions, saveSession } = useAppStore();
  const colors = useColors();
  const [workoutId, setWorkoutId] = useState<string | null>(null);
  const workout = workouts.find((item) => item.id === workoutId);
  const [date, setDate] = useState(initialDate ?? (() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  })());
  const [time, setTime] = useState(currentTime());
  const [durationMinutes, setDurationMinutes] = useState('');
  const [results, setResults] = useState<Record<string, { load: string; reps: string }>>({});
  const [saving, setSaving] = useState(false);

  const lastLoadByExercise = useMemo(() => {
    const allSets = sessions.flatMap((session) => session.sets).sort((a, b) => b.completedAt.localeCompare(a.completedAt));
    const map = new Map<string, number>();
    for (const set of allSets) if (!map.has(set.exerciseId)) map.set(set.exerciseId, set.load);
    return map;
  }, [sessions]);
  const updateResult = (key: string, patch: Partial<{ load: string; reps: string }>) =>
    setResults((current) => ({ ...current, [key]: { ...(current[key] ?? { load: '', reps: '' }), ...patch } }));

  const submit = async () => {
    if (!workout) return Alert.alert('Selecione um treino', 'Escolha o treino realizado.');
    if (!isValidDateInput(date) || !isValidTimeInput(time)) return Alert.alert('Data inválida', 'Use uma data real em AAAA-MM-DD e hora válida em HH:MM.');
    const start = new Date(`${date}T${time}:00`);
    const minutes = durationMinutes.trim() ? Number(durationMinutes) : null;
    if (Number.isNaN(start.getTime()) || (minutes !== null && (!Number.isFinite(minutes) || minutes < 0))) return Alert.alert('Confira os dados', 'Data, hora ou duração inválida.');
    const id = createSessionId();
    const completedSets: WorkoutSet[] = [];
    for (const item of workout.exercises) {
      for (let index = 0; index < item.sets.length; index += 1) {
        const key = `${item.exerciseId}-${index + 1}`;
        const value = results[key];
        if (!value?.reps.trim()) continue;
        const reps = Number(value.reps);
        const load = Number(value.load.replace(',', '.'));
        if (!Number.isInteger(reps) || reps < 1 || !Number.isFinite(load) || load < 0) {
          return Alert.alert('Confira as séries', `Valores inválidos em ${exercises.find((entry) => entry.id === item.exerciseId)?.name ?? 'um exercício'}.`);
        }
        completedSets.push({
          id: `${id}-${item.exerciseId}-${index + 1}`,
          sessionId: id,
          exerciseId: item.exerciseId,
          setNumber: index + 1,
          load,
          reps,
          unit: item.sets[index].unit ?? 'reps',
          completedAt: new Date(start.getTime() + (minutes ?? 0) * 60000).toISOString(),
        });
      }
    }
    if (completedSets.length === 0) return Alert.alert('Nenhuma série registrada', 'Informe as repetições realizadas em pelo menos uma série.');
    const session: TrainingSession = {
      id,
      workoutId: workout.id,
      workoutName: workout.name,
      startedAt: start.toISOString(),
      endedAt: minutes === null ? null : new Date(start.getTime() + minutes * 60000).toISOString(),
      status: completedSets.length === workout.exercises.reduce((sum, item) => sum + item.sets.length, 0) ? 'completed' : 'partial',
      sets: completedSets,
      planSnapshot: workout.exercises,
      restUntil: null,
      restStartedAt: null,
      restNotificationId: null,
    };
    setSaving(true);
    try {
      await saveSession(session);
      router.replace(`/session-summary/${id}`);
    } catch (error) {
      Alert.alert('Não foi possível registrar', error instanceof Error ? error.message : 'Tente novamente.');
    } finally { setSaving(false); }
  };

  return (
    <Screen>
      <Heading title="Registrar treino" />
      <Text style={{ color: colors.muted }}>Registre uma sessão passada com os resultados reais de cada série.</Text>
      <Field label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} />
      <Row>
        <View style={{ flex: 1 }}><Field label="Hora (HH:MM)" value={time} onChangeText={setTime} /></View>
        <View style={{ flex: 1 }}><Field label="Duração (min)" value={durationMinutes} onChangeText={setDurationMinutes} keyboardType="number-pad" placeholder="Opcional" /></View>
      </Row>
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Treino</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {workouts.map((item) => <Pill key={item.id} label={item.name} active={workoutId === item.id} onPress={() => setWorkoutId(item.id)} />)}
      </View>
      {workout?.exercises.map((item) => {
        const exercise = exercises.find((entry) => entry.id === item.exerciseId);
        return (
          <Card key={item.id}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{exercise?.name ?? 'Exercício'}</Text>
            {item.sets.map((planned, index) => {
              const key = `${item.exerciseId}-${index + 1}`;
              return (
                <Row key={key} style={{ alignItems: 'flex-end' }}>
                  <Text style={{ width: 52, color: colors.muted }}>Série {index + 1}</Text>
                  <View style={{ flex: 1 }}><Field label={`${planned.unit === 'seconds' ? 'Segundos' : 'Reps'} (plano ${planned.reps})`} value={results[key]?.reps ?? ''} onChangeText={(reps) => updateResult(key, { reps })} keyboardType="number-pad" placeholder="—" /></View>
                  <View style={{ flex: 1 }}><Field label={`Carga (kg${lastLoadByExercise.has(item.exerciseId) ? ` · últ. ${lastLoadByExercise.get(item.exerciseId)}` : ''})`} value={results[key]?.load ?? ''} onChangeText={(load) => updateResult(key, { load })} keyboardType="decimal-pad" placeholder="0" /></View>
                </Row>
              );
            })}
          </Card>
        );
      })}
      <Button title={saving ? 'Salvando…' : 'Salvar registro'} onPress={() => { void submit(); }} disabled={saving} />
    </Screen>
  );
}
