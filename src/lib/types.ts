import type { StepKind } from './parse-recipe';

export type IngredientWarning = 'unit-mismatch' | 'missing-amount';

export type StepWarning = 'unknown-time';

export type Ingredient = {
  id: string;
  text: string;
  warning?: IngredientWarning | null;
};

export type Step = {
  id: string;
  text: string;
  minutes: number | null;
  kind: StepKind;
  sourceTitle?: string | null;
  warning?: StepWarning | null;
};

export type Recipe = {
  id: string;
  title: string;
  ingredients: Ingredient[];
  steps: Step[];
  createdAt: number;
  updatedAt: number;
  starred: boolean;
  lastUsedAt: number | null;
  photoUri: string | null;
};

export type CombinedRecipe = Recipe & {
  sourceIds: string[];
};

export type RecipeDraft = {
  title: string;
  ingredientLines: string[];
  stepLines: string[];
  photoUri?: string | null;
};

export type ThemeRoles = {
  button: string;
  buttonPressed: string;
  buttonDisabled: string;
  heading: string;
  title: string;
  body: string;
  fieldText: string;
  fieldHint: string;
  background: string;
  card: string;
  line: string;
  error: string;
};

export type Retention = { kind: 'age'; days: number } | { kind: 'ephemeral' };

export const THEME_FIELDS: { key: keyof ThemeRoles; label: string }[] = [
  { key: 'button', label: 'Buttons' },
  { key: 'buttonPressed', label: 'Pressed buttons' },
  { key: 'buttonDisabled', label: 'Buttons that cannot be pressed' },
  { key: 'heading', label: 'Headings' },
  { key: 'title', label: 'Titles' },
  { key: 'body', label: 'Body text' },
  { key: 'fieldText', label: 'Text while typing' },
  { key: 'fieldHint', label: 'Hints in empty fields' },
  { key: 'background', label: 'Background' },
  { key: 'card', label: 'Cards' },
  { key: 'line', label: 'Dividing lines' },
  { key: 'error', label: 'Error messages' },
];
