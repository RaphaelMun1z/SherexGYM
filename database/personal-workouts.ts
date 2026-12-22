import type { Exercise, MuscleGroup, Workout, WorkoutExercise } from '../types/models';
import { seedExercises } from './catalog.ts';

type NewExercise = Omit<Exercise, 'isCustom' | 'isFavorite'>;

const userGifByName: Record<string, string> = {
  'Supino inclinado com halteres': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Incline-Dumbbell-Press.gif',
  'Elevação lateral': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Lateral-Raise.gif',
  'Supino reto com barra': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Barbell-Bench-Press.gif',
  'Crossover na polia baixa': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Low-Cable-Crossover.gif',
  'Elevação frontal com halteres': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Front-Raise.gif',
  'Tríceps na polia com corda': 'https://fitnessprogramer.com/wp-content/uploads/2021/06/Rope-Pushdown.gif',
  'Remada alta com kettlebell': 'https://fitnessprogramer.com/wp-content/uploads/2021/04/Dumbbell-Upright-Row.gif',
  'Tríceps coice unilateral na polia baixa': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Cable-Tricep-Kickback.gif',
  'Tríceps francês na polia com barra reta': 'https://fitnessprogramer.com/wp-content/uploads/2021/06/High-Pulley-Overhead-Tricep-Extension.gif',
  'Cadeira flexora': 'https://fitnessprogramer.com/wp-content/uploads/2021/08/Seated-Leg-Curl.gif',
  'Agachamento goblet': 'https://fitnessprogramer.com/wp-content/uploads/2023/01/Dumbbell-Goblet-Squat.gif',
  'Mesa flexora': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Leg-Curl.gif',
  'Agachamento no Smith': 'https://fitnessprogramer.com/wp-content/uploads/2024/10/smith-machine-squat.gif',
  'Leg press 45': 'https://fitnessprogramer.com/wp-content/uploads/2015/11/Leg-Press.gif',
  'Agachamento hack invertido': 'https://fitnessprogramer.com/wp-content/uploads/2022/10/Reverse-Hack-Squat.gif',
  'Cadeira extensora': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/LEG-EXTENSION.gif',
  'Afundo com halteres': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Lunge.gif',
  'Panturrilha sentada': 'https://fitnessprogramer.com/wp-content/uploads/2021/06/Lever-Seated-Calf-Raise.gif',
  'Remada curvada com barra pegada supinada': 'https://fitnessprogramer.com/wp-content/uploads/2021/04/Reverse-Grip-Barbell-Row.gif',
  'Remada baixa triângulo': 'https://fitnessprogramer.com/wp-content/uploads/2021/06/close-grip-cable-row.gif',
  'Rosca martelo sentada com halteres': 'https://fitnessprogramer.com/wp-content/uploads/2021/04/Seated-Hammer-Curl.gif',
  'Puxada neutra com triângulo': 'https://fitnessprogramer.com/wp-content/uploads/2021/06/V-bar-Lat-Pulldown.gif',
  'Remada unilateral com halter': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Dumbbell-Row.gif',
  'Rosca alternada inclinada': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Seated-Incline-Dumbbell-Curl.gif',
  'Rosca direta com barra W': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Z-Bar-Curl.gif',
  'Rosca direta na polia': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/cable-curl.gif',
  'Abdominal escalador': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Mountain-climber.gif',
  'Abdominal remador': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/Seated-Bench-Leg-Pull-in.gif',
  'Prancha': 'https://fitnessprogramer.com/wp-content/uploads/2021/02/plank.gif',
};

const additionalExercises: NewExercise[] = [
  { id: 'personal-low-cable-crossover', name: 'Crossover na polia baixa', primaryMuscle: 'Peito', secondaryMuscles: ['Ombros'], equipment: 'Cabo', instructions: 'Com as polias baixas, traga as mãos para cima e para dentro, mantendo o tronco estável.', mediaUri: userGifByName['Crossover na polia baixa'] },
  { id: 'personal-front-raise', name: 'Elevação frontal com halteres', primaryMuscle: 'Ombros', secondaryMuscles: [], equipment: 'Halteres', instructions: 'Eleve os halteres à frente até a altura dos ombros e desça com controle.', mediaUri: userGifByName['Elevação frontal com halteres'] },
  { id: 'personal-rope-pushdown', name: 'Tríceps na polia com corda', primaryMuscle: 'Tríceps', secondaryMuscles: [], equipment: 'Cabo e corda', instructions: 'Mantenha os cotovelos junto ao tronco, estenda os braços e separe as pontas da corda.', mediaUri: userGifByName['Tríceps na polia com corda'] },
  { id: 'personal-upright-row', name: 'Remada alta com kettlebell', primaryMuscle: 'Ombros', secondaryMuscles: ['Antebraços'], equipment: 'Kettlebell', instructions: 'Eleve o peso próximo ao corpo até uma amplitude confortável, sem forçar os ombros.', mediaUri: userGifByName['Remada alta com kettlebell'] },
  { id: 'personal-cable-kickback', name: 'Tríceps coice unilateral na polia baixa', primaryMuscle: 'Tríceps', secondaryMuscles: [], equipment: 'Cabo', instructions: 'Com o braço alinhado ao tronco, estenda o cotovelo e retorne lentamente.', mediaUri: userGifByName['Tríceps coice unilateral na polia baixa'] },
  { id: 'personal-overhead-triceps', name: 'Tríceps francês na polia com barra reta', primaryMuscle: 'Tríceps', secondaryMuscles: [], equipment: 'Cabo', instructions: 'De costas para a polia, estenda os cotovelos acima da cabeça e retorne controlando.', mediaUri: userGifByName['Tríceps francês na polia com barra reta'] },
  { id: 'personal-seated-leg-curl', name: 'Cadeira flexora', primaryMuscle: 'Posteriores de coxa', secondaryMuscles: ['Panturrilhas'], equipment: 'Máquina', instructions: 'Flexione os joelhos contra o rolo e retorne devagar sem tirar o quadril do apoio.', mediaUri: userGifByName['Cadeira flexora'] },
  { id: 'personal-goblet-squat', name: 'Agachamento goblet', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Halter ou kettlebell', instructions: 'Segure o peso junto ao peito e agache mantendo os pés apoiados e o tronco firme.', mediaUri: userGifByName['Agachamento goblet'] },
  { id: 'personal-smith-squat', name: 'Agachamento no Smith', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Máquina Smith', instructions: 'Posicione-se sob a barra, desça com controle e suba mantendo os joelhos alinhados aos pés.', mediaUri: userGifByName['Agachamento no Smith'] },
  { id: 'personal-leg-press-45', name: 'Leg press 45', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Máquina', instructions: 'Desça a plataforma até uma amplitude confortável e empurre sem travar os joelhos.', mediaUri: userGifByName['Leg press 45'] },
  { id: 'personal-reverse-hack-squat', name: 'Agachamento hack invertido', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Máquina hack', instructions: 'Fique de frente para o encosto, desça controlando os joelhos e retorne sem travá-los.', mediaUri: userGifByName['Agachamento hack invertido'] },
  { id: 'personal-supinated-row', name: 'Remada curvada com barra pegada supinada', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps', 'Antebraços'], equipment: 'Barra', instructions: 'Incline o tronco mantendo a coluna neutra e puxe a barra em direção ao abdômen.', mediaUri: userGifByName['Remada curvada com barra pegada supinada'] },
  { id: 'personal-close-grip-row', name: 'Remada baixa triângulo', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps'], equipment: 'Cabo e triângulo', instructions: 'Puxe o triângulo até o abdômen sem balançar o tronco e retorne controlando.', mediaUri: userGifByName['Remada baixa triângulo'] },
  { id: 'personal-seated-hammer-curl', name: 'Rosca martelo sentada com halteres', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Halteres', instructions: 'Sentado e com as palmas voltadas uma para a outra, flexione os cotovelos sem balançar.', mediaUri: userGifByName['Rosca martelo sentada com halteres'] },
  { id: 'personal-vbar-pulldown', name: 'Puxada neutra com triângulo', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps'], equipment: 'Cabo e triângulo', instructions: 'Puxe o triângulo em direção à parte superior do peito mantendo o tronco estável.', mediaUri: userGifByName['Puxada neutra com triângulo'] },
  { id: 'personal-dumbbell-row', name: 'Remada unilateral com halter', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps'], equipment: 'Halter', instructions: 'Apoie uma mão no banco e puxe o halter em direção ao quadril sem girar o tronco.', mediaUri: userGifByName['Remada unilateral com halter'] },
  { id: 'personal-incline-curl', name: 'Rosca alternada inclinada', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Halteres e banco inclinado', instructions: 'Com as costas apoiadas, flexione um cotovelo de cada vez sem mover os ombros.', mediaUri: userGifByName['Rosca alternada inclinada'] },
  { id: 'personal-ez-curl', name: 'Rosca direta com barra W', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Barra W', instructions: 'Segure a barra com os cotovelos próximos ao tronco e flexione os braços sem impulso.', mediaUri: userGifByName['Rosca direta com barra W'] },
  { id: 'personal-cable-curl', name: 'Rosca direta na polia', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Cabo', instructions: 'Com os cotovelos junto ao corpo, flexione os braços e retorne mantendo tensão.', mediaUri: userGifByName['Rosca direta na polia'] },
  { id: 'personal-mountain-climber', name: 'Abdominal escalador', primaryMuscle: 'Abdômen', secondaryMuscles: ['Ombros'], equipment: 'Peso corporal', instructions: 'Na posição de prancha alta, leve os joelhos alternadamente em direção ao peito.', mediaUri: userGifByName['Abdominal escalador'] },
  { id: 'personal-seated-leg-pull-in', name: 'Abdominal remador', primaryMuscle: 'Abdômen', secondaryMuscles: [], equipment: 'Peso corporal', instructions: 'Sentado e apoiado, aproxime os joelhos do tronco e retorne sem perder o controle.', mediaUri: userGifByName['Abdominal remador'] },
];

export const personalExercises: Exercise[] = [
  ...seedExercises.map((exercise) => ({
    ...exercise,
    mediaUri: userGifByName[exercise.name] ?? exercise.mediaUri,
  })),
  ...additionalExercises.map((exercise) => ({ ...exercise, isCustom: false, isFavorite: false })),
];

const byName = new Map(personalExercises.map((exercise) => [exercise.name, exercise]));

interface TemplateExercise {
  name: string;
  reps?: number[];
  load?: number;
  unit?: 'reps' | 'seconds';
  notes?: string;
}

interface WorkoutTemplate {
  name: string;
  groups: MuscleGroup[];
  exercises: TemplateExercise[];
}

const templates: WorkoutTemplate[] = [
  {
    name: 'Treino A',
    groups: ['Peito', 'Tríceps'],
    exercises: [
      { name: 'Supino inclinado com halteres', load: 14 },
      { name: 'Supino reto com barra', load: 30 },
      { name: 'Crossover na polia baixa' },
      { name: 'Tríceps na polia com corda' },
      { name: 'Tríceps coice unilateral na polia baixa' },
      { name: 'Tríceps francês na polia com barra reta' },
    ],
  },
  {
    name: 'Treino B',
    groups: ['Costas', 'Bíceps', 'Abdômen'],
    exercises: [
      { name: 'Remada curvada com barra pegada supinada' },
      { name: 'Remada baixa triângulo' },
      { name: 'Puxada neutra com triângulo' },
      { name: 'Remada unilateral com halter' },
      { name: 'Rosca martelo sentada com halteres' },
      { name: 'Rosca alternada inclinada' },
      { name: 'Rosca direta com barra W' },
      { name: 'Rosca direta na polia' },
      { name: 'Abdominal escalador', reps: [20, 20, 20] },
      { name: 'Abdominal remador', reps: [15, 15, 15] },
      { name: 'Prancha', reps: [40, 50, 60], unit: 'seconds', notes: 'Duração planejada em segundos, conforme o treino enviado.' },
    ],
  },
  {
    name: 'Treino C',
    groups: ['Quadríceps', 'Glúteos'],
    exercises: [
      { name: 'Agachamento goblet' },
      { name: 'Agachamento no Smith' },
      { name: 'Leg press 45' },
      { name: 'Agachamento hack invertido' },
      { name: 'Cadeira extensora' },
      { name: 'Afundo com halteres' },
    ],
  },
  {
    name: 'Treino D',
    groups: ['Ombros'],
    exercises: [
      { name: 'Desenvolvimento com halteres' },
      { name: 'Elevação lateral', load: 12 },
      { name: 'Elevação frontal com halteres', load: 8 },
      { name: 'Remada alta com kettlebell' },
      { name: 'Face pull' },
    ],
  },
  {
    name: 'Treino E',
    groups: ['Posteriores de coxa', 'Glúteos', 'Panturrilhas'],
    exercises: [
      { name: 'Cadeira flexora' },
      { name: 'Mesa flexora' },
      { name: 'Stiff com halteres' },
      { name: 'Elevação pélvica' },
      { name: 'Abdução de quadril' },
      { name: 'Panturrilha sentada' },
    ],
  },
];

function toWorkoutExercise(entry: TemplateExercise, orderIndex: number): WorkoutExercise {
  const exercise = byName.get(entry.name);
  if (!exercise) throw new Error(`Exercício de treino padrão não encontrado: ${entry.name}`);
  return {
    id: `default-${entry.name.toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-')}`,
    exerciseId: exercise.id,
    orderIndex,
    sets: (entry.reps ?? [10, 10, 10]).map((reps) => ({
      reps,
      load: entry.load ?? 0,
      restSeconds: 90,
      ...(entry.unit ? { unit: entry.unit } : {}),
    })),
    notes: entry.notes ?? '',
  };
}

export function createDefaultWorkouts(): Workout[] {
  return templates.map((template, index) => ({
    id: `default-workout-${String.fromCharCode(97 + index)}`,
    name: template.name,
    muscleGroups: template.groups,
    weekdays: [],
    exercises: template.exercises.map(toWorkoutExercise),
    updatedAt: new Date(0).toISOString(),
  }));
}

export function getUserGifUrls(): string[] {
  return [...new Set(Object.values(userGifByName))];
}
