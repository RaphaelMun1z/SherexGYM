import { ThemeMode } from '@/types/models';

export interface AppColors {
  background: string;
  surface: string;
  elevated: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  danger: string;
  warning: string;
  success: string;
}

export const palettes: Record<ThemeMode, AppColors> = {
  dark: {
    background: '#101210',
    surface: '#191C19',
    elevated: '#232723',
    text: '#F3F5F1',
    muted: '#9AA198',
    border: '#303630',
    accent: '#C6F36A',
    danger: '#FF7168',
    warning: '#F4BE59',
    success: '#82D6A4',
  },
  light: {
    background: '#F4F6F1',
    surface: '#FFFFFF',
    elevated: '#E9EDE5',
    text: '#171A16',
    muted: '#656D63',
    border: '#DDE2D8',
    accent: '#527A12',
    danger: '#C93F35',
    warning: '#A96A00',
    success: '#287348',
  },
};
