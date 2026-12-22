import { useMemo, useState } from 'react';
import { Dimensions, Text, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-chart-kit';
import type { ChartConfig } from 'react-native-chart-kit/dist/HelperTypes';
import { router } from 'expo-router';
import { Button, Card, Heading, Pill, Row, Screen } from '@/components/ui';
import { useAppStore } from '@/stores/app-store';
import { useColors } from '@/theme/use-colors';
import { calculateBodyComposition } from '@/utils/body-composition';
import { useCurrentTime } from '@/utils/clock';

const periods = [
  { label: '7d', days: 7 }, { label: '30d', days: 30 }, { label: '90d', days: 90 },
  { label: '6m', days: 183 }, { label: '1a', days: 365 }, { label: 'Tudo', days: 0 },
];
const chartWidth = Math.max(280, Dimensions.get('window').width - 44);

export default function AnalyticsScreen() {
  const { sessions, measurements, exercises } = useAppStore();
  const colors = useColors();
  const [period, setPeriod] = useState(periods[1]);
  const [mode, setMode] = useState<'frequência' | 'corpo' | 'exercício'>('frequência');
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const now = useCurrentTime();
  const cutoff = period.days ? now - period.days * 86400000 : 0;
  const selectedSessions = sessions.filter((item) => item.status !== 'active' && new Date(item.startedAt).getTime() >= cutoff);
  const selectedMeasurements = measurements.filter((item) => new Date(item.measuredAt).getTime() >= cutoff);
  const chartConfig = {
    backgroundColor: colors.surface,
    backgroundGradientFrom: colors.surface,
    backgroundGradientTo: colors.surface,
    decimalPlaces: 0,
    color: (opacity = 1) => `rgba(${colors.accent === '#C6F36A' ? '198, 243, 106' : '82, 122, 18'}, ${opacity})`,
    labelColor: () => colors.muted,
    propsForBackgroundLines: { stroke: colors.border },
    propsForDots: { r: '4', strokeWidth: '1', stroke: colors.accent },
  };

  const bodyWeights = selectedMeasurements.filter((item) => item.weightKg !== null).slice().reverse();
  const bodyFat = selectedMeasurements.filter((item) => item.bodyFatPercent !== null).slice().reverse();
  const composition = calculateBodyComposition(measurements)
    .filter((item) => new Date(item.measuredAt).getTime() >= cutoff);
  const chosenExercise = exercises.find((item) => item.id === exerciseId) ?? exercises[0];
  const exerciseTrend = useMemo(() => {
    if (!chosenExercise) return [];
    return selectedSessions
      .slice()
      .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
      .map((session) => {
        const sets = session.sets.filter((item) => item.exerciseId === chosenExercise.id);
        const bestLoad = sets.reduce((best, item) => Math.max(best, item.load), 0);
        return {
          session,
          bestLoad,
          volume: sets.reduce((sum, item) => sum + item.load * item.reps, 0),
          reps: sets.filter((item) => item.unit !== 'seconds').reduce((sum, item) => sum + item.reps, 0),
        };
      })
      .filter((entry) => entry.bestLoad > 0 || entry.reps > 0);
  }, [chosenExercise, selectedSessions]);

  const sessionsWithDuration = selectedSessions.filter((session) => session.endedAt !== null);
  const avgDuration = sessionsWithDuration.length
    ? Math.round(sessionsWithDuration.reduce((total, session) => total + new Date(session.endedAt!).getTime() - new Date(session.startedAt).getTime(), 0) / sessionsWithDuration.length / 60000)
    : 0;
  const totalDuration = selectedSessions.reduce((total, session) => total + (session.endedAt ? new Date(session.endedAt).getTime() - new Date(session.startedAt).getTime() : 0), 0);
  const weeklyData = useMemo(() => {
    const weeks = Array.from({ length: 8 }, (_, index) => {
      const weekEnd = now - (7 - index) * 7 * 86400000;
      const weekStart = weekEnd - 7 * 86400000;
      return selectedSessions.filter((session) => {
        const time = new Date(session.startedAt).getTime();
        return time >= weekStart && time < weekEnd;
      }).length;
    });
    return weeks;
  }, [now, selectedSessions]);
  const monthlyData = useMemo(() => Array.from({ length: 12 }, (_, index) => {
    const start = new Date(now);
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    start.setMonth(start.getMonth() - (11 - index));
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    return {
      label: start.toLocaleDateString('pt-BR', { month: 'short' }),
      count: selectedSessions.filter((session) => {
        const date = new Date(session.startedAt);
        return date >= start && date < end;
      }).length,
    };
  }), [now, selectedSessions]);

  return (
    <Screen>
      <Heading title="Análises" />
      <Row style={{ justifyContent: 'flex-start', flexWrap: 'wrap' }}>
        {periods.map((item) => <Pill key={item.label} label={item.label} active={period.label === item.label} onPress={() => setPeriod(item)} />)}
      </Row>
      <Row style={{ justifyContent: 'flex-start' }}>
        {(['frequência', 'corpo', 'exercício'] as const).map((item) => <Pill key={item} label={item[0].toUpperCase() + item.slice(1)} active={mode === item} onPress={() => setMode(item)} />)}
      </Row>
      {mode === 'frequência' ? (
        <>
          <Row>
            <Metric label="Sessões" value={String(selectedSessions.length)} />
            <Metric label="Duração total" value={`${Math.floor(totalDuration / 3600000)}h ${Math.floor(totalDuration % 3600000 / 60000)}m`} />
            <Metric label="Média" value={`${avgDuration} min`} />
          </Row>
          {selectedSessions.length > 0
            ? <>
              <Card><Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Treinos por semana</Text>
              <BarChart
                data={{ labels: ['-7s', '-6s', '-5s', '-4s', '-3s', '-2s', '-1s', 'Atual'], datasets: [{ data: weeklyData.map((value) => Math.max(0, value)) }] }}
                width={chartWidth - 32} height={220} yAxisLabel="" yAxisSuffix="" chartConfig={chartConfig} fromZero showValuesOnTopOfBars
              />
              </Card>
              <Card><Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>Treinos por mês</Text>
                <BarChart
                  data={{ labels: monthlyData.map((item) => item.label), datasets: [{ data: monthlyData.map((item) => item.count) }] }}
                  width={chartWidth - 32} height={220} yAxisLabel="" yAxisSuffix="" chartConfig={chartConfig} fromZero showValuesOnTopOfBars
                />
              </Card>
            </>
            : <EmptyChart text="Registre treinos para ver sua frequência." />}
        </>
      ) : null}
      {mode === 'corpo' ? (
        <>
          <ChartCard title="Peso corporal" values={bodyWeights.map((item) => item.weightKg!)} labels={bodyWeights.map((item) => new Date(item.measuredAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} />
          <ChartCard title="Percentual de gordura" values={bodyFat.map((item) => item.bodyFatPercent!)} labels={bodyFat.map((item) => new Date(item.measuredAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} suffix="%" />
          <ChartCard title="Massa gorda estimada" values={composition.map((item) => item.fatMassKg)} labels={composition.map((item) => new Date(item.measuredAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} suffix=" kg" />
          <ChartCard title="Massa livre de gordura estimada" values={composition.map((item) => item.leanMassKg)} labels={composition.map((item) => new Date(item.measuredAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} suffix=" kg" />
          {bodyWeights.length === 0 && bodyFat.length === 0 ? <EmptyChart text="Registre medições para ver sua evolução corporal." /> : null}
          <Text style={{ color: colors.muted, fontSize: 12 }}>Massa gorda e massa livre de gordura usam os últimos valores disponíveis de peso e BF.</Text>
          {composition.map((item, index) => (
            <Card key={`${item.measuredAt}-${index}`}>
              <Row><Text style={{ color: colors.text }}>{new Date(item.measuredAt).toLocaleDateString('pt-BR')}</Text><Text style={{ color: colors.muted }}>{item.fatMassKg.toFixed(1)} kg gordura</Text></Row>
              <Text style={{ color: colors.muted }}>{item.leanMassKg.toFixed(1)} kg massa livre de gordura</Text>
            </Card>
          ))}
        </>
      ) : null}
      {mode === 'exercício' ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {exercises.map((item) => <Pill key={item.id} label={item.name} active={chosenExercise?.id === item.id} onPress={() => setExerciseId(item.id)} />)}
          </View>
          {exerciseTrend.length > 0 ? (
            <>
              <ChartCard title={`Maior carga · ${chosenExercise?.name ?? ''}`} values={exerciseTrend.map((item) => item.bestLoad)} labels={exerciseTrend.map((item) => new Date(item.session.startedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} suffix=" kg" />
              <ChartCard title="Volume por sessão" values={exerciseTrend.map((item) => item.volume)} labels={exerciseTrend.map((item) => new Date(item.session.startedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} suffix=" kg" />
              <ChartCard title="Repetições por sessão" values={exerciseTrend.map((item) => item.reps)} labels={exerciseTrend.map((item) => new Date(item.session.startedAt).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }))} config={chartConfig} />
              <Card>
                <Text style={{ color: colors.text, fontWeight: '700' }}>Recorde registrado</Text>
                <Text style={{ color: colors.accent, fontSize: 24, fontWeight: '800' }}>{Math.max(...exerciseTrend.map((item) => item.bestLoad))} kg</Text>
                <Text style={{ color: colors.muted }}>{exerciseTrend.reduce((sum, item) => sum + item.reps, 0)} repetições no período</Text>
                {exerciseTrend.filter((item) => item.bestLoad > 0).length > 1 ? <Text style={{ color: colors.muted }}>
                  Evolução de carga: {variationPercent(
                    exerciseTrend.filter((item) => item.bestLoad > 0)[0].bestLoad,
                    exerciseTrend.filter((item) => item.bestLoad > 0).at(-1)?.bestLoad ?? 0,
                  )}
                </Text> : null}
              </Card>
              {exerciseTrend.map((entry) => (
                <Card key={entry.session.id}>
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{new Date(entry.session.startedAt).toLocaleDateString('pt-BR')} · {entry.bestLoad} kg</Text>
                  {entry.session.sets.filter((set) => set.exerciseId === chosenExercise?.id).map((set) =>
                    <Text key={set.id} style={{ color: colors.muted }}>Série {set.setNumber}: {set.load} kg × {set.reps}</Text>,
                  )}
                  <Text style={{ color: colors.muted }}>Volume: {entry.volume.toLocaleString('pt-BR')} kg</Text>
                </Card>
              ))}
            </>
          ) : <EmptyChart text="Registre séries neste exercício para ver sua evolução." />}
        </>
      ) : null}
      <Button title="Registrar medição corporal" variant="secondary" onPress={() => router.push('/measurement-form')} />
    </Screen>
  );
}

function variationPercent(first: number, last: number): string {
  if (first === 0) return '—';
  const change = ((last - first) / first) * 100;
  return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
}

function Metric({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return <Card style={{ flex: 1, alignItems: 'center', paddingHorizontal: 10 }}><Text style={{ color: colors.accent, fontWeight: '800', fontSize: 20 }}>{value}</Text><Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center' }}>{label}</Text></Card>;
}

function EmptyChart({ text }: { text: string }) {
  const colors = useColors();
  return <Card><Text style={{ color: colors.muted, textAlign: 'center' }}>{text}</Text></Card>;
}

function ChartCard({ title, values, labels, config, suffix = '' }: {
  title: string;
  values: number[];
  labels: string[];
  config: ChartConfig;
  suffix?: string;
}) {
  const colors = useColors();
  if (values.length < 2) {
    return <Card><Text style={{ color: colors.text, fontWeight: '700' }}>{title}</Text><Text style={{ color: colors.muted }}>{values.length === 1 ? `${values[0]}${suffix} · registre mais medições para ver a evolução` : 'Sem dados no período'}</Text></Card>;
  }
  return (
    <Card>
      <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>{title}</Text>
      <LineChart
        data={{ labels: labels.map((label, index) => index % Math.ceil(labels.length / 5) === 0 ? label : ''), datasets: [{ data: values }] }}
        width={chartWidth - 32}
        height={220}
        chartConfig={config}
        bezier
        withDots
        withInnerLines
        withOuterLines={false}
        style={{ marginLeft: -16 }}
      />
    </Card>
  );
}
