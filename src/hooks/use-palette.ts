import { useColorScheme } from 'react-native';

import { Palette, type PaletteSet } from '@/constants/palette';

export function usePalette(): PaletteSet {
  const scheme = useColorScheme();
  return scheme === 'dark' ? Palette.dark : Palette.light;
}
