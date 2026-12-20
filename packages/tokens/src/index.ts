/** Design tokens Pastille v0.1 — miroir de tokens.css pour React Native. Contrastes : brand/README.md */
export const colors = {
  primary: '#1F4D3A',
  primaryPressed: '#163828',
  primarySoft: '#2C6550',
  accent: '#FF6B35', // jamais sous du texte blanc
  bg: '#FFF8EE',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EEE4',
  border: '#E8DFD0',
  borderStrong: '#D8CDBA',
  text: '#1A1A1A',
  textSecondary: '#3D3D3D',
  textMuted: '#5C5C5C',
  textOnPrimary: '#FFF8EE',
  ok: '#22A06B',
  todo: '#F5A524',
  alert: '#E5484D',
  cold: '#3B9EFF',
  alertText: '#B3261E',
  alertBg: '#FCE8E8',
  alertTitle: '#8C1D18',
  todoBg: '#FDF1DC',
  todoText: '#6B4A00',
} as const;

export const fonts = {
  display: 'BricolageGrotesque_700Bold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const fontSize = {
  xs: 12,
  sm: 13,
  md: 15,
  base: 17,
  lg: 19,
  xl: 26,
  '2xl': 34,
  value: 76,
} as const;
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 20, pill: 999 } as const;
export const touch = { min: 56, primary: 64, statusDot: 30 } as const;
