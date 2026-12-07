import { useProfile } from '@/context/profile-context';
import type { ThemeRoles } from '@/lib/types';

export function usePalette(): ThemeRoles {
  return useProfile().colors;
}
