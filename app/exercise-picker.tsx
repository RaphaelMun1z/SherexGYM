import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text } from 'react-native';
import { Button, Card, Field, Heading, Pill, Row, Screen } from '@/components/ui';
import { muscleGroups } from '@/database/catalog';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';

export default function ExercisePickerScreen() {
  const { exercises, draftExerciseIds, setDraftExerciseIds } = useAppStore();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string | null>(null);
  const colors = useColors();
  const filtered = useMemo(() => exercises.filter((item) =>
    item.name.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')) &&
    (!group || item.primaryMuscle === group),
  ), [exercises, group, query]);
  const toggle = (id: string) => setDraftExerciseIds(
    draftExerciseIds.includes(id) ? draftExerciseIds.filter((value) => value !== id) : [...draftExerciseIds, id],
  );
  return (
    <Screen>
      <Heading title="Adicionar exercícios" />
      <Field label="Pesquisar" value={query} onChangeText={setQuery} placeholder="Nome do exercício" />
      <Row style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
        {muscleGroups.map((item) => <Pill key={item} label={item} active={group === item} onPress={() => setGroup(group === item ? null : item)} />)}
      </Row>
      {filtered.map((exercise) => {
        const selected = draftExerciseIds.includes(exercise.id);
        return (
          <Card key={exercise.id} onPress={() => toggle(exercise.id)}>
            <Row>
              <Text style={{ flex: 1, color: colors.text, fontSize: 16, fontWeight: '700' }}>{exercise.name}</Text>
              <Pill label={selected ? 'Adicionado' : exercise.primaryMuscle} active={selected} />
            </Row>
          </Card>
        );
      })}
      <Button title={`Concluir (${draftExerciseIds.length})`} onPress={() => router.back()} />
    </Screen>
  );
}
