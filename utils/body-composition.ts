import type { BodyMeasurement } from '@/types/models';

export interface BodyCompositionPoint {
  measuredAt: string;
  weightKg: number;
  bodyFatPercent: number;
  fatMassKg: number;
  leanMassKg: number;
}

export function calculateBodyComposition(measurements: BodyMeasurement[]): BodyCompositionPoint[] {
  const sorted = [...measurements].sort((a, b) => a.measuredAt.localeCompare(b.measuredAt));
  let latestWeight: number | null = null;
  let latestBodyFat: number | null = null;
  const points: BodyCompositionPoint[] = [];

  for (const measurement of sorted) {
    if (measurement.weightKg !== null) latestWeight = measurement.weightKg;
    if (measurement.bodyFatPercent !== null) latestBodyFat = measurement.bodyFatPercent;
    if (latestWeight === null || latestBodyFat === null) continue;
    points.push({
      measuredAt: measurement.measuredAt,
      weightKg: latestWeight,
      bodyFatPercent: latestBodyFat,
      fatMassKg: latestWeight * latestBodyFat / 100,
      leanMassKg: latestWeight * (1 - latestBodyFat / 100),
    });
  }
  return points;
}
