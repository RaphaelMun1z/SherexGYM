import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Button, Card, Field, Heading, IconButton, Pill, Row, Screen } from '@/components/ui';
import { muscleGroups } from '@/database/catalog';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';

export default function ExercisesScreen() {
  const params = useLocalSearchParams<{ select?: string }>();
  const selecting = params.select === '1';
  const { exercises, toggleFavorite, draftExerciseIds, setDraftExerciseIds } = useAppStore();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string | null>(null);
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const filtered = useMemo(() => exercises.filter((exercise) => {
    const matchesText = `${exercise.name} ${exercise.equipment}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'));
    return matchesText && (!group || exercise.primaryMuscle === group) && (!favoritesOnly || exercise.isFavorite);
  }), [exercises, favoritesOnly, group, query]);
  const toggleSelection = (id: string) => setDraftExerciseIds(
    draftExerciseIds.includes(id) ? draftExerciseIds.filter((value) => value !== id) : [...draftExerciseIds, id],
  );

  return (
    <Screen>
      <Heading
        title={selecting ? 'Adicionar exercícios' : 'Exercícios'}
        action={selecting ? 'Concluir' : '＋ Criar'}
        onAction={() => selecting ? router.back() : router.push('/exercise-form')}
      />
      <Field label="Pesquisar" value={query} onChangeText={setQuery} placeholder="Nome ou equipamento" accessibilityLabel="Pesquisar exercícios" />
      <Row style={{ justifyContent: 'flex-start' }}>
        <Pill label="Todos" active={!favoritesOnly} onPress={() => setFavoritesOnly(false)} />
        <Pill label="Favoritos" active={favoritesOnly} onPress={() => setFavoritesOnly(true)} />
      </Row>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {muscleGroups.map((item) => <Pill key={item} label={item} active={group === item} onPress={() => setGroup(group === item ? null : item)} />)}
      </View>
      {filtered.map((exercise) => {
        const selected = draftExerciseIds.includes(exercise.id);
        return (
          <Card key={exercise.id} style={selected ? { borderColor: colors.accent } : undefined}>
            {exercise.mediaUri
              ? <ExpoImage source={{ uri: exercise.mediaUri }} contentFit="contain" cachePolicy="disk" style={{ width: '100%', height: 190, backgroundColor: colors.elevated }} accessibilityLabel={`Demonstração de ${exercise.name}`} />
              : <View style={{ height: 68, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.elevated }}>
                <Text style={{ color: colors.muted, fontSize: 13 }}>Demonstração não cadastrada</Text>
              </View>}
            <Row>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{exercise.name}</Text>
                <Text style={{ color: colors.muted }}>{exercise.primaryMuscle} · {exercise.equipment}</Text>
                {exercise.secondaryMuscles.length > 0 ? <Text style={{ color: colors.muted, fontSize: 13 }}>Também trabalha: {exercise.secondaryMuscles.join(', ')}</Text> : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <IconButton
                  icon={exercise.isFavorite ? 'star' : 'star-outline'}
                  label={exercise.isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
                  color={exercise.isFavorite ? colors.accent : colors.muted}
                  onPress={() => {
                    void toggleFavorite(exercise.id).catch((error: unknown) =>
                      Alert.alert('Não foi possível atualizar o favorito', error instanceof Error ? error.message : 'Tente novamente.'),
                    );
                  }}
                />
                {exercise.isCustom ? <IconButton icon="pencil-outline" label="Editar exercício" onPress={() => router.push(`/exercise-form?id=${exercise.id}`)} /> : null}
              </View>
            </Row>
            <Text style={{ color: colors.text, lineHeight: 21 }}>{exercise.instructions}</Text>
            {exercise.mediaUri?.startsWith('https://fitnessprogramer.com/') ? <Text style={{ color: colors.muted, fontSize: 11 }}>GIF: FitnessProgramer</Text> : null}
            {selecting ? <Button title={selected ? 'Adicionado' : 'Adicionar ao treino'} variant={selected ? 'secondary' : 'primary'} onPress={() => toggleSelection(exercise.id)} /> : null}
          </Card>
        );
      })}
      {filtered.length === 0 ? <Text style={{ color: colors.muted }}>Nenhum exercício encontrado.</Text> : null}
      {selecting ? <Button title={`Concluir (${draftExerciseIds.length})`} onPress={() => router.back()} /> : null}
    </Screen>
  );
}
