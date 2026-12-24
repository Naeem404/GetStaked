/** Colours and type from the app design. The older dark theme lives in theme.ts until its screens are replaced. */
export const color = {
  paper: '#F4F7FC',
  ink: '#1B2033',
  sub: '#4C5678',
  line: '#D5DCEB',
  white: '#FFFFFF',

  red: '#D32F3B',
  redDeep: '#BF2F40',
  pencil: '#EE4B55',
  error: '#9E1B28',
  errorLine: '#B3202D',

  amber: '#F6B545',
  peach: '#FFDCC2',
  sky: '#D3EAF9',
  teal: '#1C7369',

  /** A square with no photo. */
  dark: '#2A3048',
  green: '#27B064',
  greenDeep: '#1B7F50',
  greenLight: '#5BE88C',
} as const;

export const font = {
  body: 'SofiaSans_400Regular',
  medium: 'SofiaSans_500Medium',
  semi: 'SofiaSans_600SemiBold',
  bold: 'SofiaSans_700Bold',
  head: 'SofiaSansExtraCondensed_800ExtraBold',
} as const;
