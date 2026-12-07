import type { ThemeRoles } from '@/lib/types';

export const ThemeDefaults: { light: ThemeRoles; dark: ThemeRoles } = {
  light: {
    button: '#FF4D3A',
    buttonPressed: '#241533',
    buttonDisabled: '#6E6478',
    heading: '#FF4D3A',
    title: '#241533',
    body: '#241533',
    fieldText: '#241533',
    fieldHint: '#6E6478',
    background: '#FFF6EE',
    card: '#FFFFFF',
    line: '#F0E2D6',
    error: '#D1006A',
  },
  dark: {
    button: '#FF6B5A',
    buttonPressed: '#FFF6EE',
    buttonDisabled: '#CDBFD6',
    heading: '#FF6B5A',
    title: '#FFF6EE',
    body: '#FFF6EE',
    fieldText: '#FFF6EE',
    fieldHint: '#CDBFD6',
    background: '#1B1224',
    card: '#2C2238',
    line: '#413452',
    error: '#FF4D9A',
  },
};

export function isLightColor(hex: string): boolean {
  const value = hex.replace('#', '');
  if (!/^[0-9A-Fa-f]{6}$/.test(value)) {
    return true;
  }
  const red = parseInt(value.slice(0, 2), 16);
  const green = parseInt(value.slice(2, 4), 16);
  const blue = parseInt(value.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 160;
}
