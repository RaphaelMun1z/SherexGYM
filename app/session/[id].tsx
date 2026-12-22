import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Button, Card, Field, Heading, IconButton, Row, Screen } from '@/components/ui';
import { cancelScheduledNotification, scheduleRestEnd } from '@/services/notifications';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { formatDuration } from '@/utils/format';
import { useCurrentTime } from '@/utils/clock';
import { TrainingSession } from '@/types/models';
import { endWorkoutLiveActivity, syncWorkoutLiveActivity } from '@/services/workout-live-activity';

const emptyPlan: TrainingSession['planSnapshot'] = [];

function deadlineAfter(seconds: number): string {
  return new Date(Date.now() + seconds * 1000).toISOString();
}

function getLastSet(sessions: TrainingSession[], currentSessionId?: string, exerciseId?: string) {
  if (!currentSessionId || !exerciseId) return undefined;
  return sessions
    .filter((item) => item.id !== currentSessionId)
    .flatMap((item) => item.sets)
    .filter((item) => item.exerciseId === exerciseId)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))[0];
}

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const { sessions, exercises, preferences, saveSet, saveSession, finishSession, updateRestUntil } = useAppStore();
  const session = sessions.find((item) => item.id === id);
  const [exerciseIndex, setExerciseIndex] = useState(0);
  const [setNumber, setSetNumber] = useState(1);
  const [editedSets, setEditedSets] = useState<Record<string, { load: string; reps: string }>>({});
  const [editingSetKey, setEditingSetKey] = useState<string | null>(null);
  const [showExerciseList, setShowExerciseList] = useState(true);
  const now = useCurrentTime();
  const [pausedSeconds, setPausedSeconds] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const notificationId = useRef<string | null>(null);
  const clearedExpired = useRef(false);
  const liveActivityErrorReported = useRef(false);

  const plan = session?.planSnapshot ?? emptyPlan;
  const currentPlan = plan[exerciseIndex];
  const currentExercise = exercises.find((item) => item.id === currentPlan?.exerciseId);
  const currentPrescription = currentPlan?.sets[setNumber - 1];
  const completed = session?.sets ?? [];
  const plannedCount = plan.reduce((sum, item) => sum + item.sets.length, 0);
  const completedCount = completed.length;
  const lastSet = getLastSet(sessions, session?.id, currentPlan?.exerciseId);
  const knownSet = currentPlan ? completed.find((item) => item.exerciseId === currentPlan.exerciseId && item.setNumber === setNumber) : undefined;
  const setKey = currentPlan ? `${currentPlan.exerciseId}-${setNumber}` : '';
  const loadValue = editedSets[setKey]?.load ?? String(knownSet?.load ?? lastSet?.load ?? currentPrescription?.load ?? 0);
  const repsValue = editedSets[setKey]?.reps ?? String(knownSet?.reps ?? currentPrescription?.reps ?? '');
  const restRemaining = pausedSeconds ?? (session?.restUntil ? Math.max(0, Math.ceil((new Date(session.restUntil).getTime() - now) / 1000)) : 0);
  const elapsed = session ? Math.floor((now - new Date(session.startedAt).getTime()) / 1000) : 0;

  useEffect(() => {
    if (session?.restUntil && new Date(session.restUntil).getTime() <= now && !clearedExpired.current) {
      clearedExpired.current = true;
      void updateRestUntil(session.id, null);
    }
    if (session?.restUntil && new Date(session.restUntil).getTime() > now) clearedExpired.current = false;
  }, [now, session, updateRestUntil]);

  useEffect(() => {
    if (Platform.OS !== 'ios' || !session) return;
    let active = true;
    const restUntilMs = session.restUntil ? new Date(session.restUntil).getTime() : null;
    const lastCompletedSet = session.sets.reduce<TrainingSession['sets'][number] | null>(
      (latest, item) => !latest || item.completedAt > latest.completedAt ? item : latest,
      null,
    );
    const lastCompletedPlan = lastCompletedSet
      ? plan.find((item) => item.exerciseId === lastCompletedSet.exerciseId)
      : undefined;
    const restDuration = lastCompletedSet
      ? lastCompletedPlan?.sets[lastCompletedSet.setNumber - 1]?.restSeconds || preferences.defaultRestSeconds
      : preferences.defaultRestSeconds;
    const restStartedAtMs = session.restStartedAt
      ? new Date(session.restStartedAt).getTime()
      : restUntilMs === null
        ? null
        : Math.max(new Date(session.startedAt).getTime(), restUntilMs - restDuration * 1000);
    const operation = session.status === 'active' && currentPlan && currentExercise
      ? syncWorkoutLiveActivity({
          sessionId: session.id,
          workoutName: session.workoutName,
          exerciseName: currentExercise.name,
          exerciseNumber: exerciseIndex + 1,
          exerciseCount: plan.length,
          setNumber,
          exerciseSetCount: currentPlan.sets.length,
          completedSets: completedCount,
          totalSets: plannedCount,
          startedAtMs: new Date(session.startedAt).getTime(),
          restStartedAtMs,
          restUntilMs,
          pausedRestSeconds: pausedSeconds,
        })
      : endWorkoutLiveActivity(session.id);
    void operation.then(() => {
      liveActivityErrorReported.current = false;
    }).catch((error: unknown) => {
      if (!active || liveActivityErrorReported.current) return;
      liveActivityErrorReported.current = true;
      Alert.alert(
        'Atividade ao vivo indisponível',
        error instanceof Error ? error.message : 'Não foi possível atualizar o treino na tela bloqueada.',
      );
    });
    return () => { active = false; };
  }, [session, currentPlan, currentExercise, exerciseIndex, setNumber, completedCount, plannedCount, pausedSeconds, plan, preferences.defaultRestSeconds]);

  const stopLiveActivity = async (sessionId: string) => {
    try {
      await endWorkoutLiveActivity(sessionId);
    } catch (error) {
      Alert.alert(
        'Treino salvo, atividade não encerrada',
        error instanceof Error ? error.message : 'Feche o Sherex GYM para remover a atividade da tela bloqueada.',
      );
    }
  };

  const selectSet = (next: number) => {
    if (!currentPlan || next < 1 || next > currentPlan.sets.length) return;
    setSetNumber(next);
    setEditingSetKey(null);
  };

  const uncompleteSet = async (number: number) => {
    if (!session || !currentPlan) return;
    const doneSet = completed.find((item) => item.exerciseId === currentPlan.exerciseId && item.setNumber === number);
    if (!doneSet) return;
    setSaving(true);
    try {
      await saveSession({
        ...session,
        sets: session.sets.filter((item) => item.id !== doneSet.id),
      });
      setSetNumber(number);
      setEditedSets((current) => ({
        ...current,
        [`${currentPlan.exerciseId}-${number}`]: {
          load: String(doneSet.load),
          reps: String(doneSet.reps),
        },
      }));
      setEditingSetKey(`${currentPlan.exerciseId}-${number}`);
    } catch (error) {
      Alert.alert('Não foi possível reabrir a série', error instanceof Error ? error.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const completeSet = async () => {
    if (!session || !currentPlan || !currentPrescription) return;
    const reps = Number(repsValue);
    const load = Number(loadValue.replace(',', '.'));
    if (!Number.isInteger(reps) || reps < 1 || !Number.isFinite(load) || load < 0) {
      Alert.alert('Confira os valores', 'Informe um valor inteiro maior que zero e uma carga igual ou maior que zero.');
      return;
    }
    setSaving(true);
    try {
      await saveSet(session.id, currentPlan.exerciseId, setNumber, load, reps, currentPrescription.unit ?? 'reps');
      const completedAfterSave = completedCount + (knownSet ? 0 : 1);
      if (plannedCount > 0 && completedAfterSave >= plannedCount) {
        await finishSession(session.id, 'completed');
        await stopLiveActivity(session.id);
        router.replace(`/session-summary/${session.id}`);
        return;
      }
      const duration = currentPrescription.restSeconds || preferences.defaultRestSeconds;
      const restStartedAt = new Date().toISOString();
      const until = new Date(new Date(restStartedAt).getTime() + duration * 1000).toISOString();
      await cancelScheduledNotification(notificationId.current ?? session.restNotificationId);
      notificationId.current = preferences.notificationsEnabled
        ? await scheduleRestEnd(duration)
        : null;
      await updateRestUntil(session.id, until, notificationId.current, restStartedAt);
      setEditedSets((current) => {
        const next = { ...current };
        delete next[setKey];
        return next;
      });
      setEditingSetKey(null);
      if (!knownSet) {
        const next = currentPlan.sets.findIndex((_, index) =>
          index + 1 > setNumber && !completed.some((item) => item.exerciseId === currentPlan.exerciseId && item.setNumber === index + 1),
        );
        if (next >= 0) setSetNumber(next + 1);
      }
    } catch (error) {
      Alert.alert('Erro ao salvar série', error instanceof Error ? error.message : 'Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const clearRest = async () => {
    await cancelScheduledNotification(notificationId.current ?? session?.restNotificationId ?? null);
    notificationId.current = null;
    setPausedSeconds(null);
    clearedExpired.current = true;
    if (session) await updateRestUntil(session.id, null);
  };

  const pauseRest = async () => {
    if (!session || !session.restUntil) return;
    setPausedSeconds(restRemaining);
    await cancelScheduledNotification(notificationId.current ?? session.restNotificationId);
    notificationId.current = null;
    clearedExpired.current = true;
    await updateRestUntil(session.id, null);
  };
  const resumeRest = async () => {
    const seconds = pausedSeconds;
    if (!seconds || !session) return;
    const restStartedAt = new Date().toISOString();
    const until = deadlineAfter(seconds);
    setPausedSeconds(null);
    clearedExpired.current = false;
    notificationId.current = preferences.notificationsEnabled
      ? await scheduleRestEnd(seconds)
      : null;
    await updateRestUntil(session.id, until, notificationId.current, restStartedAt);
  };
  const adjustRest = async (delta: number) => {
    const next = Math.max(0, restRemaining + delta);
    if (pausedSeconds !== null) {
      setPausedSeconds(next > 0 ? next : null);
    } else if (session) {
      const until = next === 0 ? null : deadlineAfter(next);
      await cancelScheduledNotification(notificationId.current ?? session.restNotificationId);
      notificationId.current = until && preferences.notificationsEnabled
        ? await scheduleRestEnd(next)
        : null;
      await updateRestUntil(session.id, until, notificationId.current);
    }
  };
  const handleRestAction = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error) {
      Alert.alert('Não foi possível atualizar o descanso', error instanceof Error ? error.message : 'Tente novamente.');
    }
  };

  const end = () => {
    if (!session) return;
    const allSetsDone = completedCount >= plannedCount;
    Alert.alert(allSetsDone ? 'Finalizar treino?' : 'Encerrar treino?', allSetsDone ? 'Concluir esta sessão.' : 'O treino será salvo como parcial.', [
      { text: 'Continuar', style: 'cancel' },
      {
        text: 'Finalizar',
        onPress: () => {
          void finishSession(session.id, allSetsDone ? 'completed' : 'partial')
            .then(async () => {
              await stopLiveActivity(session.id);
              router.replace(`/session-summary/${session.id}`);
            })
            .catch((error: unknown) => Alert.alert('Não foi possível finalizar', error instanceof Error ? error.message : 'Tente novamente.'));
        },
      },
    ]);
  };

  if (!session) return <Screen><Text style={{ color: colors.text }}>Sessão não encontrada.</Text><Button title="Voltar" onPress={() => router.back()} /></Screen>;
  if (session.status !== 'active') return <Screen><Text style={{ color: colors.text }}>Esta sessão já foi encerrada.</Text><Button title="Ver resumo" onPress={() => router.replace(`/session-summary/${session.id}`)} /></Screen>;
  if (!currentPlan || !currentExercise) return <Screen><Heading title={session.workoutName} /><Text style={{ color: colors.muted }}>Este treino não possui exercícios registrados.</Text><Button title="Finalizar sessão" onPress={end} /></Screen>;

  const restActive = Boolean(session.restUntil) || pausedSeconds !== null;

  return (
    <Screen>
      <Row>
        <IconButton
          icon="arrow-left"
          label={showExerciseList ? 'Sair da sessão' : 'Voltar para exercícios'}
          onPress={() => {
            if (showExerciseList) router.back();
            else setShowExerciseList(true);
          }}
        />
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 13 }}>{session.workoutName}</Text>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{formatDuration(elapsed)}</Text>
        </View>
        <Button title="Finalizar" variant="text" onPress={end} />
      </Row>
      <View style={{ height: 7, backgroundColor: colors.elevated }}>
        <View style={{ width: `${plannedCount ? Math.min(100, completedCount / plannedCount * 100) : 0}%`, height: 7, backgroundColor: colors.accent }} />
      </View>
      <Text style={{ color: colors.muted }}>{completedCount} de {plannedCount} séries concluídas</Text>
      {showExerciseList ? (
        <View style={{ gap: 10 }}>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>Exercícios do treino</Text>
          {plan.map((item, index) => {
            const exercise = exercises.find((candidate) => candidate.id === item.exerciseId);
            const doneCount = completed.filter((set) => set.exerciseId === item.exerciseId).length;
            const isCurrent = index === exerciseIndex;
            return (
              <Pressable
                key={`${item.exerciseId}-${index}`}
                accessibilityRole="button"
                accessibilityLabel={`${exercise?.name ?? 'Exercício removido'}, ${doneCount} de ${item.sets.length} séries concluídas`}
                onPress={() => {
                  const nextSet = item.sets.findIndex((_, setIndex) =>
                    !completed.some((set) => set.exerciseId === item.exerciseId && set.setNumber === setIndex + 1),
                  );
                  setExerciseIndex(index);
                  setSetNumber(nextSet < 0 ? 1 : nextSet + 1);
                  setEditingSetKey(null);
                  setShowExerciseList(false);
                }}
                style={({ pressed }) => ({
                  minHeight: 68,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: isCurrent ? colors.accent : colors.border,
                  backgroundColor: colors.surface,
                  opacity: pressed ? 0.75 : 1,
                })}
              >
                <Row>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{index + 1}. {exercise?.name ?? 'Exercício removido'}</Text>
                    <Text style={{ color: colors.muted, fontSize: 13 }}>{exercise?.primaryMuscle ?? '—'}</Text>
                  </View>
                  <Text style={{ color: doneCount === item.sets.length && item.sets.length > 0 ? colors.success : colors.muted, fontWeight: '700' }}>
                    {doneCount}/{item.sets.length}
                  </Text>
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
                </Row>
              </Pressable>
            );
          })}
        </View>
      ) : (
      <>
      <Card>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{currentExercise.name}</Text>
        <Text style={{ color: colors.muted }}>{currentExercise.primaryMuscle} · {currentExercise.equipment}</Text>
        {currentExercise.mediaUri
          ? <Image source={{ uri: currentExercise.mediaUri }} contentFit="contain" cachePolicy="disk" style={{ height: 190, width: '100%', backgroundColor: colors.elevated }} accessibilityLabel={`Demonstração de ${currentExercise.name}`} />
          : <View style={{ height: 92, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.elevated }}><Text style={{ color: colors.muted }}>Demonstração não cadastrada</Text></View>}
        <Text style={{ color: colors.text, lineHeight: 21 }}>{currentExercise.instructions}</Text>
      </Card>
      <Card>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Séries</Text>
        <Row style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          {currentPlan.sets.map((_, index) => {
            const number = index + 1;
            const isDone = completed.some((item) => item.exerciseId === currentPlan.exerciseId && item.setNumber === number);
            return (
              <Pressable
                key={number}
                accessibilityRole="button"
                accessibilityLabel={`Série ${number}${isDone ? ' concluída, toque para reabrir' : ', toque para selecionar'}`}
                accessibilityState={{ selected: setNumber === number, disabled: saving }}
                disabled={saving}
                onPress={() => {
                  if (isDone) void uncompleteSet(number);
                  else selectSet(number);
                }}
                style={({ pressed }) => ({
                  width: 48,
                  height: 48,
                  borderRadius: 24,
                  borderWidth: 1,
                  borderColor: isDone ? colors.success : setNumber === number ? colors.accent : colors.border,
                  backgroundColor: isDone ? colors.success : setNumber === number ? colors.elevated : colors.surface,
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: pressed || saving ? 0.72 : 1,
                })}
              >
                <Text style={{ color: isDone ? colors.background : colors.text, fontSize: 16, fontWeight: '800' }}>{number}</Text>
              </Pressable>
            );
          })}
        </Row>
        <Text style={{ color: colors.muted }}>Planejado: {currentPrescription?.reps ?? '—'} {currentPrescription?.unit === 'seconds' ? 'segundos' : 'repetições'} · Última carga: {lastSet ? `${lastSet.load} kg × ${lastSet.reps}` : '—'}</Text>
        {editingSetKey === setKey
          ? <Row>
              <View style={{ flex: 1 }}><Field label={currentPrescription?.unit === 'seconds' ? 'Segundos realizados' : 'Repetições realizadas'} value={repsValue} onChangeText={(reps) => setEditedSets((current) => ({ ...current, [setKey]: { load: current[setKey]?.load ?? loadValue, reps } }))} keyboardType="number-pad" /></View>
              <View style={{ flex: 1 }}><Field label="Carga (kg)" value={loadValue} onChangeText={(load) => setEditedSets((current) => ({ ...current, [setKey]: { reps: current[setKey]?.reps ?? repsValue, load } }))} keyboardType="decimal-pad" /></View>
            </Row>
          : <Row>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.muted, fontSize: 13 }}>{currentPrescription?.unit === 'seconds' ? 'Tempo realizado' : 'Repetições realizadas'}</Text>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{repsValue} {currentPrescription?.unit === 'seconds' ? 's' : 'reps'}</Text>
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={{ color: colors.muted, fontSize: 13 }}>Carga</Text>
                <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{loadValue} kg</Text>
              </View>
              <IconButton icon="pencil-outline" label="Editar repetições e carga" onPress={() => setEditingSetKey(setKey)} />
            </Row>}
        {editingSetKey === setKey
          ? <Row>
              <Button title="Fechar edição" variant="text" onPress={() => setEditingSetKey(null)} />
              <Button title={saving ? 'Salvando…' : 'Concluir série'} icon="check" onPress={() => { void completeSet(); }} disabled={saving} style={{ flex: 1 }} />
            </Row>
          : <Button title={saving ? 'Salvando…' : knownSet ? 'Série concluída' : 'Concluir série'} icon={knownSet ? 'check-circle' : 'check'} onPress={() => { void completeSet(); }} disabled={saving || Boolean(knownSet)} />}
      </Card>
      <Card>
        <Row>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>Descanso</Text>
          <Text accessibilityLiveRegion="polite" style={{ color: colors.accent, fontSize: 24, fontWeight: '800' }}>{formatDuration(restRemaining)}</Text>
        </Row>
        <Row>
          <Button title="− 15s" variant="secondary" onPress={() => { void handleRestAction(() => adjustRest(-15)); }} />
          {restActive
            ? <Button title={pausedSeconds !== null ? 'Retomar' : 'Pausar'} variant="secondary" onPress={() => { void handleRestAction(() => pausedSeconds !== null ? resumeRest() : pauseRest()); }} />
            : <Button title="+ 15s" variant="secondary" onPress={() => { void handleRestAction(() => adjustRest(15)); }} />}
          <Button title="Pular" variant="text" onPress={() => { void handleRestAction(clearRest); }} />
          {pausedSeconds !== null ? <Button title="+ 15s" variant="secondary" onPress={() => { void handleRestAction(() => adjustRest(15)); }} /> : null}
        </Row>
      </Card>
      <Row style={{ justifyContent: 'center' }}>
        <IconButton icon="chevron-left" label="Exercício anterior" onPress={() => {
          setExerciseIndex((value) => Math.max(0, value - 1));
          setSetNumber(1);
          setEditingSetKey(null);
        }} disabled={exerciseIndex === 0} />
        <Text style={{ color: colors.muted, fontWeight: '700' }}>{exerciseIndex + 1} / {plan.length}</Text>
        <IconButton icon={exerciseIndex === plan.length - 1 ? 'check' : 'chevron-right'} label={exerciseIndex === plan.length - 1 ? 'Concluir treino' : 'Próximo exercício'} onPress={() => {
          if (exerciseIndex === plan.length - 1) end();
          else {
            setExerciseIndex((value) => value + 1);
            setSetNumber(1);
            setEditingSetKey(null);
          }
        }} color={exerciseIndex === plan.length - 1 ? colors.success : undefined} />
      </Row>
      </>
      )}
    </Screen>
  );
}
