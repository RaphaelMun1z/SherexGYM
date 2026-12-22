import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Field, Heading, IconButton, Pill, Row, Screen } from '@/components/ui';
import { muscleGroups } from '@/database/catalog';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { SetPrescription, Workout, WorkoutExercise } from '@/types/models';

const weekdays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

export default function WorkoutFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const source = useAppStore((state) => state.workouts.find((item) => item.id === params.id));
  const { exercises, preferences, saveWorkout } = useAppStore();
  const draftExerciseIds = useAppStore((state) => state.draftExerciseIds);
  const setDraftExerciseIds = useAppStore((state) => state.setDraftExerciseIds);
  const colors = useColors();
  const [name, setName] = useState(source?.name ?? '');
  const [groups, setGroups] = useState<string[]>(source?.muscleGroups ?? []);
  const [days, setDays] = useState<number[]>(source?.weekdays ?? []);
  const [selected, setSelected] = useState<WorkoutExercise[]>(source?.exercises ?? []);
  const [saving, setSaving] = useState(false);

  useFocusEffect(useCallback(() => {
    if (draftExerciseIds.length === 0) return;
    setSelected((current) => {
      const next = [...current];
      for (const exerciseId of draftExerciseIds) {
        if (next.some((item) => item.exerciseId === exerciseId)) continue;
        next.push({
          id: newId(),
          exerciseId,
          orderIndex: next.length,
          sets: Array.from({ length: 3 }, () => ({ reps: 10, load: 0, restSeconds: preferences.defaultRestSeconds })),
          notes: '',
        });
      }
      return next;
    });
    setDraftExerciseIds([]);
  }, [draftExerciseIds, preferences.defaultRestSeconds, setDraftExerciseIds]));

  const exerciseMap = useMemo(() => new Map(exercises.map((item) => [item.id, item])), [exercises]);
  const toggle = (list: string[], value: string, update: (next: string[]) => void) => {
    update(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  };

  const adjustSet = (itemId: string, index: number, patch: Partial<SetPrescription>) => {
    setSelected((current) => current.map((item) => item.id !== itemId ? item : {
      ...item,
      sets: item.sets.map((set, setIndex) => setIndex === index ? { ...set, ...patch } : set),
    }));
  };
  const moveExercise = (index: number, direction: -1 | 1) => {
    setSelected((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, orderIndex) => ({ ...item, orderIndex }));
    });
  };

  const submit = async () => {
    if (!name.trim()) return Alert.alert('Nome obrigatório', 'Informe o nome do treino.');
    if (selected.length === 0) return Alert.alert('Adicione exercícios', 'O treino precisa ter ao menos um exercício.');
    if (selected.some((item) => item.sets.length === 0)) return Alert.alert('Série obrigatória', 'Cada exercício precisa ter ao menos uma série.');
    if (selected.some((item) => item.sets.some((set) =>
      !Number.isInteger(set.reps) || set.reps < 1 || !Number.isFinite(set.load) || set.load < 0 ||
      !Number.isInteger(set.restSeconds) || set.restSeconds < 0,
    ))) return Alert.alert('Confira as séries', 'Use repetições inteiras maiores que zero e valores de carga/descanso válidos.');
    setSaving(true);
    try {
      const workout: Workout = {
        id: source?.id ?? newId(),
        name: name.trim(),
        muscleGroups: groups,
        weekdays: days,
        exercises: selected.map((item, orderIndex) => ({ ...item, orderIndex })),
        updatedAt: new Date().toISOString(),
      };
      await saveWorkout(workout);
      router.back();
    } catch (error) {
      Alert.alert('Não foi possível salvar', error instanceof Error ? error.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Heading title={source ? 'Editar treino' : 'Novo treino'} />
      <Field label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Treino A" maxLength={60} />
      <View style={{ gap: 10 }}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>Grupos musculares</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {muscleGroups.map((group) => <Pill key={group} label={group} active={groups.includes(group)} onPress={() => toggle(groups, group, setGroups)} />)}
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <Text style={{ color: colors.muted, fontWeight: '600' }}>Dias da semana (opcional)</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {weekdays.map((day, index) => <Pill key={day} label={day} active={days.includes(index)} onPress={() => setDays((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index])} />)}
        </View>
      </View>
      <Heading title="Exercícios" action="＋ Adicionar" onAction={() => router.push('/exercise-picker')} />
      {selected.length === 0 ? <Text style={{ color: colors.muted }}>Adicione exercícios do catálogo.</Text> : null}
      {selected.map((item, itemIndex) => {
        const exercise = exerciseMap.get(item.exerciseId);
        return (
          <Card key={item.id}>
            <Row>
              <Text style={{ flex: 1, color: colors.text, fontSize: 17, fontWeight: '700' }}>{exercise?.name ?? 'Exercício'}</Text>
              <IconButton icon="arrow-up" label="Mover para cima" onPress={() => moveExercise(itemIndex, -1)} />
              <IconButton icon="arrow-down" label="Mover para baixo" onPress={() => moveExercise(itemIndex, 1)} />
              <IconButton icon="close" label="Remover exercício" onPress={() => setSelected((current) => current.filter((value) => value.id !== item.id))} />
            </Row>
            <Text style={{ color: colors.muted, fontWeight: '600' }}>Séries e repetições</Text>
            {item.sets.map((set, setIndex) => (
              <View key={`${item.id}-${setIndex}`} style={{ gap: 7 }}>
                <Row>
                  <Text style={{ color: colors.muted, width: 52 }}>Série {setIndex + 1}</Text>
                  <View style={{ flex: 1, gap: 7 }}>
                    <Pill label={set.unit === 'seconds' ? 'Segundos' : 'Repetições'} active={set.unit === 'seconds'} onPress={() => adjustSet(item.id, setIndex, { unit: set.unit === 'seconds' ? 'reps' : 'seconds' })} />
                    <Field label={set.unit === 'seconds' ? 'Tempo' : 'Reps'} value={String(set.reps)} onChangeText={(value) => adjustSet(item.id, setIndex, { reps: Number(value) || 0 })} keyboardType="number-pad" />
                  </View>
                  <Field label="Carga" value={String(set.load)} onChangeText={(value) => adjustSet(item.id, setIndex, { load: Number(value.replace(',', '.')) || 0 })} keyboardType="decimal-pad" style={{ flex: 1 }} />
                  <IconButton icon="close" label="Remover série" onPress={() => setSelected((current) => current.map((entry) => entry.id === item.id ? { ...entry, sets: entry.sets.filter((_, index) => index !== setIndex) } : entry))} />
                </Row>
                <Field label="Descanso (segundos)" value={String(set.restSeconds)} onChangeText={(value) => adjustSet(item.id, setIndex, { restSeconds: Number(value) || preferences.defaultRestSeconds })} keyboardType="number-pad" />
              </View>
            ))}
            <Button title="Adicionar série" variant="secondary" onPress={() => setSelected((current) => current.map((entry) => {
              if (entry.id !== item.id) return entry;
              const last = entry.sets[entry.sets.length - 1];
              return {
                ...entry,
                sets: [...entry.sets, last ? { ...last } : { reps: 10, load: 0, restSeconds: preferences.defaultRestSeconds }],
              };
            }))} />
            <Field label="Observações" value={item.notes} onChangeText={(notes) => setSelected((current) => current.map((entry) => entry.id === item.id ? { ...entry, notes } : entry))} placeholder="Opcional" />
          </Card>
        );
      })}
      <Button title={saving ? 'Salvando…' : 'Salvar treino'} onPress={() => { void submit(); }} disabled={saving} />
      <Button title="Cancelar" variant="text" onPress={() => router.back()} />
    </Screen>
  );
}
