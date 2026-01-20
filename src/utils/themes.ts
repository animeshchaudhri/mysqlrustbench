export type ThemeName = 'dark' | 'midnight' | 'nord' | 'dracula' | 'monokai' | 'purple' | 'light';

export interface Theme {
  name: ThemeName;
  label: string;
  colors: {
    bg: string;
    sidebar: string;
    panel: string;
    border: string;
    accent: string;
    text: string;
    textMuted: string;
    success: string;
    error: string;
    warning: string;
  };
}

export const themes: Record<ThemeName, Theme> = {
  dark: {
    name: 'dark',
    label: 'Dark',
    colors: {
      bg: '#1e1e1e',
      sidebar: '#252526',
      panel: '#2d2d2d',
      border: '#3c3c3c',
      accent: '#0e639c',
      text: '#cccccc',
      textMuted: '#808080',
      success: '#4ec9b0',
      error: '#f14c4c',
      warning: '#cca700',
    },
  },
  midnight: {
    name: 'midnight',
    label: 'Midnight',
    colors: {
      bg: '#0d1117',
      sidebar: '#161b22',
      panel: '#21262d',
      border: '#30363d',
      accent: '#58a6ff',
      text: '#c9d1d9',
      textMuted: '#8b949e',
      success: '#3fb950',
      error: '#f85149',
      warning: '#d29922',
    },
  },
  nord: {
    name: 'nord',
    label: 'Nord',
    colors: {
      bg: '#2e3440',
      sidebar: '#3b4252',
      panel: '#434c5e',
      border: '#4c566a',
      accent: '#88c0d0',
      text: '#eceff4',
      textMuted: '#d8dee9',
      success: '#a3be8c',
      error: '#bf616a',
      warning: '#ebcb8b',
    },
  },
  dracula: {
    name: 'dracula',
    label: 'Dracula',
    colors: {
      bg: '#282a36',
      sidebar: '#21222c',
      panel: '#343746',
      border: '#44475a',
      accent: '#bd93f9',
      text: '#f8f8f2',
      textMuted: '#6272a4',
      success: '#50fa7b',
      error: '#ff5555',
      warning: '#f1fa8c',
    },
  },
  monokai: {
    name: 'monokai',
    label: 'Monokai',
    colors: {
      bg: '#272822',
      sidebar: '#1e1f1c',
      panel: '#3e3d32',
      border: '#49483e',
      accent: '#a6e22e',
      text: '#f8f8f2',
      textMuted: '#75715e',
      success: '#a6e22e',
      error: '#f92672',
      warning: '#e6db74',
    },
  },
  purple: {
    name: 'purple',
    label: 'Purple Night',
    colors: {
      bg: '#1a1a2e',
      sidebar: '#16213e',
      panel: '#1f2544',
      border: '#2d3561',
      accent: '#9d4edd',
      text: '#e0e0ff',
      textMuted: '#8888aa',
      success: '#00d9ff',
      error: '#ff6b9d',
      warning: '#ffd93d',
    },
  },
  light: {
    name: 'light',
    label: 'Light',
    colors: {
      bg: '#ffffff',
      sidebar: '#f3f3f3',
      panel: '#f8f8f8',
      border: '#e0e0e0',
      accent: '#0066b8',
      text: '#333333',
      textMuted: '#6e6e6e',
      success: '#16825d',
      error: '#c72e32',
      warning: '#bf8803',
    },
  },
};

export function applyTheme(themeName: ThemeName): void {
  const theme = themes[themeName];
  const root = document.documentElement;

  root.style.setProperty('--color-bg', theme.colors.bg);
  root.style.setProperty('--color-sidebar', theme.colors.sidebar);
  root.style.setProperty('--color-panel', theme.colors.panel);
  root.style.setProperty('--color-border', theme.colors.border);
  root.style.setProperty('--color-accent', theme.colors.accent);
  root.style.setProperty('--color-text', theme.colors.text);
  root.style.setProperty('--color-text-muted', theme.colors.textMuted);
  root.style.setProperty('--color-success', theme.colors.success);
  root.style.setProperty('--color-error', theme.colors.error);
  root.style.setProperty('--color-warning', theme.colors.warning);

  localStorage.setItem('mysqlrustbench-theme', themeName);
}

export function getStoredTheme(): ThemeName {
  const stored = localStorage.getItem('mysqlrustbench-theme') as ThemeName | null;
  return stored && themes[stored] ? stored : 'dark';
}
