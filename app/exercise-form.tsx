import { router, useLocalSearchParams } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { Button, Field, Heading, Pill, Screen } from '@/components/ui';
import { muscleGroups } from '@/database/catalog';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { Exercise, MuscleGroup } from '@/types/models';
import { persistExerciseMedia } from '@/services/exercise-media';

export default function ExerciseFormScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const { saveExercise, exercises } = useAppStore();
  const existing = exercises.find((item) => item.id === params.id && item.isCustom);
  const colors = useColors();
  const [name, setName] = useState(existing?.name ?? '');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroup>(existing?.primaryMuscle ?? 'Outros');
  const [secondary, setSecondary] = useState<MuscleGroup[]>(existing?.secondaryMuscles ?? []);
  const [equipment, setEquipment] = useState(existing?.equipment ?? '');
  const [instructions, setInstructions] = useState(existing?.instructions ?? '');
  const [mediaUri, setMediaUri] = useState<string | null>(existing?.mediaUri ?? null);

  const selectMedia = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/gif', 'image/*'], copyToCacheDirectory: true });
    if (!result.canceled) {
      try {
        setMediaUri(await persistExerciseMedia(result.assets[0].uri, result.assets[0].name));
      } catch (error) {
        Alert.alert('Não foi possível copiar a mídia', error instanceof Error ? error.message : 'Tente outra imagem.');
      }
    }
  };
  const submit = async () => {
    if (!name.trim() || !equipment.trim() || !instructions.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha nome, equipamento e instruções.');
      return;
    }
    const exercise: Exercise = {
      id: existing?.id ?? `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim(),
      primaryMuscle,
      secondaryMuscles: secondary,
      equipment: equipment.trim(),
      instructions: instructions.trim(),
      mediaUri,
      isCustom: true,
      isFavorite: existing?.isFavorite ?? false,
    };
    try {
      await saveExercise(exercise);
      router.back();
    } catch (error) {
      Alert.alert('Não foi possível salvar', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  return (
    <Screen>
      <Heading title={existing ? 'Editar exercício' : 'Novo exercício'} />
      <Field label="Nome" value={name} onChangeText={setName} placeholder="Nome do exercício" maxLength={70} />
      <Text style={{ color: colors.muted, fontWeight: '600' }}>Grupo muscular principal</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {muscleGroups.map((group) => <Pill key={group} label={group} active={primaryMuscle === group} onPress={() => setPrimaryMuscle(group)} />)}
      </View>
      <Text style={{ color: colors.muted, fontWeight: '600' }}>Grupos secundários</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {muscleGroups.filter((group) => group !== primaryMuscle).map((group) => <Pill
          key={group}
          label={group}
          active={secondary.includes(group)}
          onPress={() => setSecondary((items) => items.includes(group) ? items.filter((item) => item !== group) : [...items, group])}
        />)}
      </View>
      <Field label="Equipamento" value={equipment} onChangeText={setEquipment} placeholder="Halteres, máquina, peso corporal…" />
      <Field label="Instruções" value={instructions} onChangeText={setInstructions} placeholder="Execução objetiva" multiline maxLength={500} />
      {mediaUri ? <Image source={{ uri: mediaUri }} contentFit="contain" style={{ height: 180, width: '100%', backgroundColor: colors.elevated }} /> : null}
      <Button title={mediaUri ? 'Trocar imagem ou GIF' : 'Adicionar imagem ou GIF'} variant="secondary" onPress={() => { void selectMedia(); }} />
      {mediaUri ? <Button title="Remover mídia" variant="text" onPress={() => setMediaUri(null)} /> : null}
      <Button title={existing ? 'Salvar alterações' : 'Salvar exercício'} onPress={() => { void submit(); }} />
    </Screen>
  );
}
