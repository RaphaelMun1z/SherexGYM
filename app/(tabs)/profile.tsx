import { router } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Field, Heading, IconButton, Pill, Row, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { requestNotificationPermission, silentNotificationChannel } from '@/services/notifications';
import * as Notifications from 'expo-notifications';
import { useColors } from '@/theme/use-colors';
import { Preferences } from '@/types/models';
import { readExerciseMediaAsBase64, restoreExerciseMedia } from '@/services/exercise-media';

export default function ProfileScreen() {
  const state = useAppStore();
  const { preferences, sessions, measurements } = state;
  const colors = useColors();
  const [busy, setBusy] = useState(false);

  const update = (patch: Partial<Preferences>) => {
    void state.savePreferences({ ...preferences, ...patch }).catch((error: unknown) =>
      Alert.alert('Não foi possível salvar as preferências', error instanceof Error ? error.message : 'Tente novamente.'),
    );
  };
  const toggleNotifications = async (enabled: boolean) => {
    try {
      const granted = enabled ? await requestNotificationPermission() : false;
      if (enabled && !granted) {
        Alert.alert('Notificações desativadas', 'Permita notificações nas configurações do dispositivo.');
        update({ notificationsEnabled: false });
        return;
      }
      if (!enabled) {
        await Notifications.cancelAllScheduledNotificationsAsync();
        update({ notificationsEnabled: false, workoutReminderEnabled: false, measurementReminderEnabled: false });
      } else {
        update({ notificationsEnabled: true });
      }
    } catch (error) {
      Alert.alert('Não foi possível atualizar as notificações', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  const exportData = async () => {
    setBusy(true);
    try {
      const fileUri = `${FileSystem.cacheDirectory}sherex-gym-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const exercisesWithMedia = await Promise.all(state.exercises.map(async (exercise) => ({
        ...exercise,
        mediaData: exercise.mediaUri ? await readExerciseMediaAsBase64(exercise.mediaUri) : null,
        mediaName: exercise.mediaUri?.split(/[\\/]/).pop() ?? null,
      })));
      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify({
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        exercises: exercisesWithMedia,
        workouts: state.workouts,
        sessions: state.sessions,
        measurements: state.measurements,
        preferences: state.preferences,
      }), { encoding: FileSystem.EncodingType.UTF8 });
      if (!await Sharing.isAvailableAsync()) throw new Error('Compartilhamento de arquivos indisponível neste dispositivo.');
      await Sharing.shareAsync(fileUri, { mimeType: 'application/json', dialogTitle: 'Exportar dados Sherex GYM' });
    } catch (error) {
      Alert.alert('Falha ao exportar', error instanceof Error ? error.message : 'Tente novamente.');
    } finally { setBusy(false); }
  };

  const importData = async () => {
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/json'], copyToCacheDirectory: true });
      if (result.canceled) return;
      const text = await FileSystem.readAsStringAsync(result.assets[0].uri, { encoding: FileSystem.EncodingType.UTF8 });
      const data: unknown = JSON.parse(text);
      if (!isBackup(data)) throw new Error('O arquivo não corresponde a um backup Sherex GYM válido.');
      for (const exercise of data.exercises) {
        const { mediaData, mediaName, ...storedExercise } = exercise;
        const mediaUri = mediaData ? await restoreExerciseMedia(mediaData, mediaName ?? `${storedExercise.id}.img`) : storedExercise.mediaUri;
        await useAppStore.getState().saveExercise({ ...storedExercise, mediaUri });
      }
      for (const workout of data.workouts) await state.saveWorkout(workout);
      for (const session of data.sessions) {
        const existing = useAppStore.getState().sessions.find((item) => item.id === session.id);
        const merged = existing
          ? { ...session, sets: [...existing.sets.filter((item) => !session.sets.some((incoming) => incoming.id === item.id)), ...session.sets] }
          : session;
        await useAppStore.getState().saveSession(merged);
      }
      for (const measurement of data.measurements) await state.saveMeasurement(measurement);
      await state.savePreferences({ ...preferences, ...data.preferences });
      await state.refresh();
      Alert.alert('Importação concluída', 'Os dados do backup foram mesclados com os dados existentes.');
    } catch (error) {
      Alert.alert('Falha ao importar', error instanceof Error ? error.message : 'Verifique o arquivo e tente novamente.');
    } finally { setBusy(false); }
  };

  const measurementsSorted = [...measurements].sort((a, b) => b.measuredAt.localeCompare(a.measuredAt));
  const removeMeasurement = (id: string) => Alert.alert('Excluir medição?', 'Esta ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => {
      void state.removeMeasurement(id).catch((error: unknown) =>
        Alert.alert('Não foi possível excluir', error instanceof Error ? error.message : 'Tente novamente.'),
      );
    } },
  ]);
  const sessionTotal = sessions.filter((item) => item.status !== 'active').length;
  const weightMeasurements = measurements.filter((item) => item.weightKg !== null).sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const weightChange = weightMeasurements.length > 1 ? (weightMeasurements.at(-1)?.weightKg ?? 0) - (weightMeasurements[0].weightKg ?? 0) : null;
  const fatMeasurements = measurements.filter((item) => item.bodyFatPercent !== null).sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  const fatChange = fatMeasurements.length > 1 ? (fatMeasurements.at(-1)?.bodyFatPercent ?? 0) - (fatMeasurements[0].bodyFatPercent ?? 0) : null;

  return (
    <Screen>
      <Heading title="Perfil" />
      <Card>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Dados pessoais</Text>
        <Field label="Nome" value={preferences.name} onChangeText={(name) => update({ name })} placeholder="Seu nome" />
        <Row>
          <View style={{ flex: 1 }}><Field label="Altura (cm)" value={preferences.heightCm === null ? '' : String(preferences.heightCm)} onChangeText={(value) => update({ heightCm: positiveOrNull(value) })} keyboardType="decimal-pad" placeholder="Opcional" /></View>
          <View style={{ flex: 1 }}><Field label="Meta de peso (kg)" value={preferences.targetWeightKg === null ? '' : String(preferences.targetWeightKg)} onChangeText={(value) => update({ targetWeightKg: positiveOrNull(value) })} keyboardType="decimal-pad" placeholder="Opcional" /></View>
        </Row>
        <Field label="Meta de BF (%)" value={preferences.targetBodyFatPercent === null ? '' : String(preferences.targetBodyFatPercent)} onChangeText={(value) => update({ targetBodyFatPercent: positiveOrNull(value) })} keyboardType="decimal-pad" placeholder="Opcional" />
      </Card>
      <Card>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Preferências</Text>
        <Text style={{ color: colors.muted }}>Tema</Text>
        <Row style={{ justifyContent: 'flex-start' }}>
          <Pill label="Escuro" active={preferences.theme === 'dark'} onPress={() => update({ theme: 'dark' })} />
          <Pill label="Claro" active={preferences.theme === 'light'} onPress={() => update({ theme: 'light' })} />
        </Row>
        <Field label="Descanso padrão (segundos)" value={String(preferences.defaultRestSeconds)} onChangeText={(value) => update({ defaultRestSeconds: Math.max(0, Number(value) || 0) })} keyboardType="number-pad" />
        <Toggle label="Notificações" value={preferences.notificationsEnabled} onPress={() => { void toggleNotifications(!preferences.notificationsEnabled); }} />
        <Toggle label="Lembrete de treino (diário)" value={preferences.workoutReminderEnabled} onPress={() => { void toggleReminder('workoutReminderEnabled'); }} />
        <Toggle label="Lembrete de medição (semanal)" value={preferences.measurementReminderEnabled} onPress={() => { void toggleReminder('measurementReminderEnabled'); }} />
      </Card>
      <Card>
        <Row><Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Medições</Text><Button title="＋ Registrar" onPress={() => router.push('/measurement-form')} /></Row>
        {fatChange !== null || weightChange !== null ? <Text style={{ color: colors.muted }}>
          Variação total: {weightChange !== null ? `peso ${weightChange >= 0 ? '+' : ''}${weightChange.toFixed(1)} kg` : ''}
          {weightChange !== null && fatChange !== null ? ' · ' : ''}
          {fatChange !== null ? `BF ${fatChange >= 0 ? '+' : ''}${fatChange.toFixed(1)} p.p.` : ''}
        </Text> : null}
        {measurementsSorted.map((item) => (
          <Row key={item.id}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.text, fontWeight: '600' }}>{new Date(item.measuredAt).toLocaleDateString('pt-BR')}</Text>
              <Text style={{ color: colors.muted }}>{item.weightKg !== null ? `${item.weightKg} kg` : ''}{item.weightKg !== null && item.bodyFatPercent !== null ? ' · ' : ''}{item.bodyFatPercent !== null ? `${item.bodyFatPercent}% BF` : ''}</Text>
            </View>
            <IconButton icon="pencil-outline" label="Editar medição" onPress={() => router.push(`/measurement-form?id=${item.id}`)} />
            <IconButton icon="delete-outline" label="Excluir medição" color={colors.danger} onPress={() => removeMeasurement(item.id)} />
          </Row>
        ))}
        {measurementsSorted.length === 0 ? <Text style={{ color: colors.muted }}>Nenhuma medição registrada.</Text> : null}
      </Card>
      <Card>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Dados locais</Text>
        <Text style={{ color: colors.muted }}>{sessionTotal} sessões · {state.workouts.length} treinos · {state.exercises.filter((item) => item.isCustom).length} exercícios personalizados</Text>
        <Button title={busy ? 'Processando…' : 'Exportar backup'} variant="secondary" onPress={() => { void exportData(); }} disabled={busy} />
        <Button title={busy ? 'Processando…' : 'Importar backup'} variant="secondary" onPress={() => { void importData(); }} disabled={busy} />
      </Card>
    </Screen>
  );

  async function toggleReminder(key: 'workoutReminderEnabled' | 'measurementReminderEnabled') {
    try {
      const enabled = !preferences[key];
      if (enabled && !await requestNotificationPermission()) {
        Alert.alert('Notificações desativadas', 'Permita notificações nas configurações do dispositivo.');
        return;
      }
      const identifier = key === 'workoutReminderEnabled' ? 'workout-reminder' : 'measurement-reminder';
      const scheduled = await Notifications.getAllScheduledNotificationsAsync();
      const existing = scheduled.find((item) => item.identifier === identifier);
      if (existing) await Notifications.cancelScheduledNotificationAsync(identifier);
      if (enabled) {
        await Notifications.scheduleNotificationAsync({
          identifier,
          content: {
            title: key === 'workoutReminderEnabled' ? 'Hora do treino' : 'Hora de registrar suas medidas',
            body: key === 'workoutReminderEnabled' ? 'Seu treino está esperando.' : 'Registre uma nova medição corporal.',
            sound: false,
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds: key === 'workoutReminderEnabled' ? 86400 : 604800,
            repeats: true,
            channelId: silentNotificationChannel,
          },
        });
      }
      update({ [key]: enabled, notificationsEnabled: enabled || preferences.notificationsEnabled });
    } catch (error) {
      Alert.alert('Não foi possível atualizar o lembrete', error instanceof Error ? error.message : 'Tente novamente.');
    }
  }
}

function positiveOrNull(value: string): number | null {
  if (!value.trim()) return null;
  const number = Number(value.replace(',', '.'));
  return Number.isFinite(number) && number > 0 ? number : null;
}

function Toggle({ label, value, onPress }: { label: string; value: boolean; onPress: () => void }) {
  const colors = useColors();
  return <Row><Text style={{ color: colors.text, flex: 1 }}>{label}</Text><Pill label={value ? 'Ativado' : 'Desativado'} active={value} onPress={onPress} /></Row>;
}

function isBackup(value: unknown): value is {
  schemaVersion: number;
  exercises: (import('@/types/models').Exercise & { mediaData?: string | null; mediaName?: string | null })[];
  workouts: import('@/types/models').Workout[];
  sessions: import('@/types/models').TrainingSession[];
  measurements: import('@/types/models').BodyMeasurement[];
  preferences: Preferences;
} {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  return data.schemaVersion === 1 && Array.isArray(data.exercises) && Array.isArray(data.workouts) &&
    Array.isArray(data.sessions) && Array.isArray(data.measurements) && typeof data.preferences === 'object';
}
