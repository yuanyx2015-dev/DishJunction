export type PaletteSet = {
  background: string;
  card: string;
  text: string;
  muted: string;
  accent: string;
  accentText: string;
  sun: string;
  herb: string;
  line: string;
  soft: string;
  missing: string;
};

export const Palette: { light: PaletteSet; dark: PaletteSet } = {
  light: {
    background: '#FFF6EE',
    card: '#FFFFFF',
    text: '#241533',
    muted: '#6E6478',
    accent: '#FF4D3A',
    accentText: '#FFFFFF',
    sun: '#FFC53D',
    herb: '#1F8A4C',
    line: '#F0E2D6',
    soft: '#FFF1E4',
    missing: '#D1006A',
  },
  dark: {
    background: '#1B1224',
    card: '#2C2238',
    text: '#FFF6EE',
    muted: '#CDBFD6',
    accent: '#FF6B5A',
    accentText: '#1B1224',
    sun: '#FFD56A',
    herb: '#7DDEA6',
    line: '#413452',
    soft: '#342843',
    missing: '#FF4D9A',
  },
};

export const DishColors = ['#FF4D3A', '#1F8A4C', '#2F6FED', '#E59A12', '#B14AED', '#0E9AA7'] as const;

export function dishColor(index: number): string {
  return DishColors[index % DishColors.length];
}
