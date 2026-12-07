import type { IngredientWarning, StepWarning } from '@/lib/types';

export function warningCopy(warning: IngredientWarning | StepWarning | null | undefined): string | null {
  switch (warning) {
    case 'unit-mismatch':
      return 'Different units, kept separate.';
    case 'missing-amount':
      return 'No amount.';
    case 'unknown-time':
      return 'Time unknown.';
    default:
      return null;
  }
}
