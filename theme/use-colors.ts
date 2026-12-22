import { palettes } from '@/theme/colors';
import { useAppStore } from '@/stores/app-store';

export function useColors() {
  const mode = useAppStore((state) => state.preferences.theme);
  return palettes[mode];
}
