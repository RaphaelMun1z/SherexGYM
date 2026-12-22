import type { Exercise, MuscleGroup } from '../types/models.ts';

type CatalogItem = Pick<Exercise, 'name' | 'primaryMuscle' | 'secondaryMuscles' | 'equipment' | 'instructions'>;

const items: CatalogItem[] = [
  { name: 'Supino reto com barra', primaryMuscle: 'Peito', secondaryMuscles: ['Tríceps', 'Ombros'], equipment: 'Barra', instructions: 'Mantenha os pés apoiados. Desça a barra até o peito com controle e empurre sem travar os cotovelos.' },
  { name: 'Supino inclinado com halteres', primaryMuscle: 'Peito', secondaryMuscles: ['Tríceps', 'Ombros'], equipment: 'Halteres', instructions: 'Com o banco inclinado, desça os halteres ao lado do peito e empurre para cima com controle.' },
  { name: 'Crucifixo na máquina', primaryMuscle: 'Peito', secondaryMuscles: ['Ombros'], equipment: 'Máquina', instructions: 'Ajuste os apoios na altura do peito e aproxime os braços sem impulsionar o tronco.' },
  { name: 'Flexão de braços', primaryMuscle: 'Peito', secondaryMuscles: ['Tríceps', 'Abdômen'], equipment: 'Peso corporal', instructions: 'Alinhe cabeça, tronco e quadril. Desça o peito e estenda os braços mantendo o corpo firme.' },
  { name: 'Puxada frontal', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps'], equipment: 'Cabo', instructions: 'Puxe a barra à frente até a parte superior do peito, mantendo o tronco estável.' },
  { name: 'Remada curvada com barra', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps', 'Antebraços'], equipment: 'Barra', instructions: 'Incline o tronco com a coluna neutra e traga a barra em direção ao abdômen.' },
  { name: 'Remada baixa', primaryMuscle: 'Costas', secondaryMuscles: ['Bíceps'], equipment: 'Cabo', instructions: 'Sente-se com o tronco ereto. Puxe o pegador até o abdômen e retorne sem arredondar as costas.' },
  { name: 'Levantamento terra', primaryMuscle: 'Costas', secondaryMuscles: ['Posteriores de coxa', 'Glúteos'], equipment: 'Barra', instructions: 'Com a barra próxima às pernas, empurre o chão e estenda quadris e joelhos mantendo a coluna neutra.' },
  { name: 'Rosca direta com barra', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Barra', instructions: 'Mantenha os cotovelos junto ao tronco e flexione os braços sem balançar o corpo.' },
  { name: 'Rosca alternada', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Halteres', instructions: 'Alterne a flexão dos cotovelos, mantendo o punho alinhado e o tronco estável.' },
  { name: 'Rosca martelo', primaryMuscle: 'Bíceps', secondaryMuscles: ['Antebraços'], equipment: 'Halteres', instructions: 'Segure os halteres com as palmas voltadas uma para a outra e flexione os cotovelos.' },
  { name: 'Tríceps na polia', primaryMuscle: 'Tríceps', secondaryMuscles: [], equipment: 'Cabo', instructions: 'Com os cotovelos junto ao corpo, estenda os braços e retorne controlando o movimento.' },
  { name: 'Tríceps francês', primaryMuscle: 'Tríceps', secondaryMuscles: ['Ombros'], equipment: 'Halter', instructions: 'Com os braços elevados, flexione os cotovelos levando o peso atrás da cabeça e estenda.' },
  { name: 'Mergulho entre bancos', primaryMuscle: 'Tríceps', secondaryMuscles: ['Peito', 'Ombros'], equipment: 'Peso corporal', instructions: 'Apoie as mãos com segurança, flexione os cotovelos e estenda sem forçar a amplitude.' },
  { name: 'Desenvolvimento com halteres', primaryMuscle: 'Ombros', secondaryMuscles: ['Tríceps'], equipment: 'Halteres', instructions: 'Com os halteres na altura dos ombros, empurre acima da cabeça e retorne controlando.' },
  { name: 'Elevação lateral', primaryMuscle: 'Ombros', secondaryMuscles: [], equipment: 'Halteres', instructions: 'Eleve os braços lateralmente até a linha dos ombros, com cotovelos levemente flexionados.' },
  { name: 'Face pull', primaryMuscle: 'Ombros', secondaryMuscles: ['Costas'], equipment: 'Cabo', instructions: 'Puxe a corda em direção ao rosto, separando as mãos e mantendo os cotovelos elevados.' },
  { name: 'Agachamento livre', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos', 'Posteriores de coxa'], equipment: 'Barra', instructions: 'Desça flexionando quadris e joelhos com a coluna neutra. Empurre o chão para subir.' },
  { name: 'Leg press', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Máquina', instructions: 'Desça a plataforma até uma amplitude confortável e empurre sem travar os joelhos.' },
  { name: 'Cadeira extensora', primaryMuscle: 'Quadríceps', secondaryMuscles: [], equipment: 'Máquina', instructions: 'Ajuste o rolo acima dos pés, estenda os joelhos e retorne lentamente.' },
  { name: 'Afundo com halteres', primaryMuscle: 'Quadríceps', secondaryMuscles: ['Glúteos'], equipment: 'Halteres', instructions: 'Dê um passo à frente, desça verticalmente e retorne mantendo o joelho alinhado ao pé.' },
  { name: 'Mesa flexora', primaryMuscle: 'Posteriores de coxa', secondaryMuscles: ['Panturrilhas'], equipment: 'Máquina', instructions: 'Flexione os joelhos contra o rolo e retorne devagar sem tirar o quadril do apoio.' },
  { name: 'Stiff com halteres', primaryMuscle: 'Posteriores de coxa', secondaryMuscles: ['Glúteos'], equipment: 'Halteres', instructions: 'Leve o quadril para trás com joelhos levemente flexionados e coluna neutra.' },
  { name: 'Elevação pélvica', primaryMuscle: 'Glúteos', secondaryMuscles: ['Posteriores de coxa'], equipment: 'Barra', instructions: 'Apoie as costas no banco, eleve o quadril contraindo os glúteos e retorne com controle.' },
  { name: 'Abdução de quadril', primaryMuscle: 'Glúteos', secondaryMuscles: [], equipment: 'Máquina', instructions: 'Afaste as pernas contra a resistência sem inclinar o tronco e retorne lentamente.' },
  { name: 'Panturrilha em pé', primaryMuscle: 'Panturrilhas', secondaryMuscles: [], equipment: 'Máquina', instructions: 'Eleve os calcanhares até a ponta dos pés e desça até alongar confortavelmente.' },
  { name: 'Panturrilha sentada', primaryMuscle: 'Panturrilhas', secondaryMuscles: [], equipment: 'Máquina', instructions: 'Com os joelhos apoiados, eleve e abaixe os calcanhares em amplitude confortável.' },
  { name: 'Prancha', primaryMuscle: 'Abdômen', secondaryMuscles: ['Glúteos'], equipment: 'Peso corporal', instructions: 'Apoie antebraços e pontas dos pés, mantendo o corpo alinhado e o abdômen contraído.' },
  { name: 'Abdominal na polia', primaryMuscle: 'Abdômen', secondaryMuscles: [], equipment: 'Cabo', instructions: 'Flexione o tronco aproximando as costelas do quadril sem puxar com os braços.' },
  { name: 'Elevação de pernas', primaryMuscle: 'Abdômen', secondaryMuscles: [], equipment: 'Peso corporal', instructions: 'Eleve as pernas sem balançar o corpo e retorne controlando a região lombar.' },
  { name: 'Rosca de punho', primaryMuscle: 'Antebraços', secondaryMuscles: ['Bíceps'], equipment: 'Halteres', instructions: 'Com os antebraços apoiados, flexione os punhos e retorne sem movimentar os braços.' },
  { name: 'Farmer walk', primaryMuscle: 'Antebraços', secondaryMuscles: ['Ombros', 'Abdômen'], equipment: 'Halteres', instructions: 'Caminhe com um peso em cada mão, tronco ereto e passos controlados.' },
  { name: 'Alongamento de corpo inteiro', primaryMuscle: 'Outros', secondaryMuscles: [], equipment: 'Peso corporal', instructions: 'Faça movimentos leves e controlados, sem dor, adequados à sua mobilidade.' },
];

export const seedExercises = items.map((item, index): Exercise => ({
  ...item,
  id: `catalog-${index + 1}`,
  mediaUri: null,
  isCustom: false,
  isFavorite: false,
}));

export const muscleGroups: MuscleGroup[] = [
  'Peito', 'Costas', 'Bíceps', 'Tríceps', 'Ombros', 'Quadríceps',
  'Posteriores de coxa', 'Glúteos', 'Panturrilhas', 'Abdômen', 'Antebraços', 'Outros',
];
