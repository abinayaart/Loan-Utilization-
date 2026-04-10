import { MD3LightTheme as DefaultTheme } from 'react-native-paper';
import { colors } from './colors';

export const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary.main,
    onPrimary: colors.primary.contrast,
    secondary: colors.secondary.main,
    onSecondary: colors.secondary.contrast,
    error: colors.error.main,
    onError: colors.error.contrast,
    background: colors.background.default,
    surface: colors.background.paper,
    onSurface: colors.text.primary,
    onBackground: colors.text.primary,
    outline: colors.border.main,
    elevation: {
      level0: 'transparent',
      level1: colors.background.paper,
      level2: colors.background.paper,
      level3: colors.background.paper,
      level4: colors.background.paper,
      level5: colors.background.paper,
    },
  },
};
