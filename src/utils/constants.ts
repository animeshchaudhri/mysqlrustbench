import { ThemeName } from './themes';

export type ExecuteMode = 'all' | 'selected' | 'current';

export const LIMIT_OPTIONS = [
  { value: 100, label: '100 rows' },
  { value: 500, label: '500 rows' },
  { value: 1000, label: '1,000 rows' },
  { value: 5000, label: '5,000 rows' },
  { value: 0, label: 'No Limit' },
];

export const THEME_OPTIONS: { value: ThemeName; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'midnight', label: 'Midnight' },
  { value: 'nord', label: 'Nord' },
  { value: 'dracula', label: 'Dracula' },
  { value: 'monokai', label: 'Monokai' },
  { value: 'purple', label: 'Purple' },
  { value: 'light', label: 'Light' },
];
