import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Text } from 'react-native';
import { Button, Card, Field, Heading, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { BodyMeasurement } from '@/types/models';
import { isValidDateInput, parsePositiveNumber } from '@/utils/format';

function todayInput() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function MeasurementFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { measurements, saveMeasurement } = useAppStore();
  const existing = measurements.find((item) => item.id === id);
  const colors = useColors();
  const [date, setDate] = useState(existing ? existing.measuredAt.slice(0, 10) : todayInput());
  const [weight, setWeight] = useState(existing?.weightKg === null || existing?.weightKg === undefined ? '' : String(existing.weightKg));
  const [bodyFat, setBodyFat] = useState(existing?.bodyFatPercent === null || existing?.bodyFatPercent === undefined ? '' : String(existing.bodyFatPercent));
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const prior = useMemo(() => measurements
    .filter((item) => item.id !== existing?.id && item.measuredAt.slice(0, 10) < date)
    .sort((a, b) => b.measuredAt.localeCompare(a.measuredAt))[0], [date, existing?.id, measurements]);

  const submit = async () => {
    if (!isValidDateInput(date)) {
      Alert.alert('Data inválida', 'Use o formato AAAA-MM-DD.');
      return;
    }
    const parsedWeight = parsePositiveNumber(weight);
    const parsedFat = parsePositiveNumber(bodyFat);
    if (weight && (parsedWeight === null || parsedWeight <= 0)) return Alert.alert('Peso inválido', 'Informe um peso maior que zero.');
    if (bodyFat && (parsedFat === null || parsedFat > 100)) return Alert.alert('BF inválido', 'Informe um percentual entre 0 e 100.');
    if (parsedWeight === null && parsedFat === null) return Alert.alert('Medição vazia', 'Informe peso ou percentual de gordura.');
    const measurement: BodyMeasurement = {
      id: existing?.id ?? `measurement-${Date.now()}`,
      measuredAt: new Date(`${date}T12:00:00`).toISOString(),
      weightKg: parsedWeight,
      bodyFatPercent: parsedFat,
      notes: notes.trim(),
    };
    try {
      await saveMeasurement(measurement);
      router.back();
    } catch (error) {
      Alert.alert('Não foi possível salvar', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  return (
    <Screen>
      <Heading title={existing ? 'Editar medição' : 'Nova medição'} />
      <Field label="Data (AAAA-MM-DD)" value={date} onChangeText={setDate} placeholder="2026-01-31" />
      <Field label="Peso (kg)" value={weight} onChangeText={setWeight} placeholder="Opcional" keyboardType="decimal-pad" />
      <Field label="Gordura corporal (%)" value={bodyFat} onChangeText={setBodyFat} placeholder="Opcional" keyboardType="decimal-pad" />
      <Field label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" multiline maxLength={500} />
      {prior ? (
        <Card>
          <Text style={{ color: colors.text, fontWeight: '700' }}>Variação da medição anterior</Text>
          {parsedDifference(weight, prior.weightKg) !== null ? <Text style={{ color: colors.muted }}>Peso: {parsedDifference(weight, prior.weightKg)! >= 0 ? '+' : ''}{parsedDifference(weight, prior.weightKg)!.toFixed(1)} kg</Text> : null}
          {parsedDifference(bodyFat, prior.bodyFatPercent) !== null ? <Text style={{ color: colors.muted }}>BF: {parsedDifference(bodyFat, prior.bodyFatPercent)! >= 0 ? '+' : ''}{parsedDifference(bodyFat, prior.bodyFatPercent)!.toFixed(1)} p.p.</Text> : null}
        </Card>
      ) : null}
      <Button title="Salvar medição" onPress={() => { void submit(); }} />
      <Button title="Cancelar" variant="text" onPress={() => router.back()} />
    </Screen>
  );
}

function parsedDifference(value: string, previous: number | null): number | null {
  const current = parsePositiveNumber(value);
  return current !== null && previous !== null ? current - previous : null;
}
