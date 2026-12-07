import AsyncStorage from '@react-native-async-storage/async-storage';

import { ThemeDefaults } from '@/constants/palette';
import type { CombinedRecipe, Ingredient, Recipe, Retention, Step, ThemeRoles } from '@/lib/types';
import { THEME_FIELDS } from '@/lib/types';

const RECIPES_KEY = 'dishjunction.recipes.v1';
const COMBINED_KEY = 'dishjunction.combined.v1';
const PROFILE_KEY = 'dishjunction.profile.v1';

export type StoredProfile = {
  theme: ThemeRoles | null;
  retention: Retention;
};

const DEFAULT_PROFILE: StoredProfile = {
  theme: null,
  retention: { kind: 'age', days: 7 },
};

export async function loadRecipes(): Promise<Recipe[]> {
  return parseList(await AsyncStorage.getItem(RECIPES_KEY), normalizeRecipe);
}

export async function saveRecipes(recipes: Recipe[]): Promise<void> {
  await AsyncStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
}

export async function loadCombined(): Promise<CombinedRecipe[]> {
  return parseList(await AsyncStorage.getItem(COMBINED_KEY), normalizeCombined);
}

export async function saveCombined(recipes: CombinedRecipe[]): Promise<void> {
  await AsyncStorage.setItem(COMBINED_KEY, JSON.stringify(recipes));
}

export async function loadProfile(): Promise<StoredProfile> {
  const json = await AsyncStorage.getItem(PROFILE_KEY);
  if (!json) {
    return DEFAULT_PROFILE;
  }
  try {
    const parsed = JSON.parse(json) as Partial<StoredProfile>;
    return {
      theme: sanitizeTheme(parsed.theme),
      retention: sanitizeRetention(parsed.retention),
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveProfile(profile: StoredProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function keptCombined(recipes: CombinedRecipe[], retention: Retention, now: number): CombinedRecipe[] {
  if (retention.kind === 'ephemeral') {
    return [];
  }
  const span = retention.days * 24 * 60 * 60 * 1000;
  return recipes.filter((recipe) => now - (recipe.lastUsedAt ?? recipe.createdAt) < span);
}

function parseList<T>(json: string | null, normalize: (value: unknown) => T | null): T[] {
  if (!json) {
    return [];
  }
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map(normalize).filter((item): item is T => item != null);
  } catch {
    return [];
  }
}

function normalizeRecipe(value: unknown): Recipe | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const recipe = value as Partial<Recipe>;
  if (typeof recipe.id !== 'string' || typeof recipe.title !== 'string') {
    return null;
  }
  return {
    id: recipe.id,
    title: recipe.title,
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients.map(normalizeIngredient).filter((item): item is Ingredient => item != null) : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps.map(normalizeStep).filter((item): item is Step => item != null) : [],
    createdAt: typeof recipe.createdAt === 'number' ? recipe.createdAt : Date.now(),
    updatedAt: typeof recipe.updatedAt === 'number' ? recipe.updatedAt : Date.now(),
    starred: recipe.starred === true,
    lastUsedAt: typeof recipe.lastUsedAt === 'number' ? recipe.lastUsedAt : null,
    photoUri: typeof recipe.photoUri === 'string' ? recipe.photoUri : null,
  };
}

function normalizeCombined(value: unknown): CombinedRecipe | null {
  const recipe = normalizeRecipe(value);
  if (!recipe || !value || typeof value !== 'object') {
    return null;
  }
  const sourceIds = (value as Partial<CombinedRecipe>).sourceIds;
  return {
    ...recipe,
    sourceIds: Array.isArray(sourceIds) ? sourceIds.filter((id): id is string => typeof id === 'string') : [],
  };
}

function normalizeIngredient(value: unknown): Ingredient | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const ingredient = value as Partial<Ingredient>;
  if (typeof ingredient.id !== 'string' || typeof ingredient.text !== 'string') {
    return null;
  }
  const warning = ingredient.warning === 'unit-mismatch' || ingredient.warning === 'missing-amount' ? ingredient.warning : null;
  return { id: ingredient.id, text: ingredient.text, warning };
}

function normalizeStep(value: unknown): Step | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const step = value as Partial<Step>;
  if (typeof step.id !== 'string' || typeof step.text !== 'string') {
    return null;
  }
  return {
    id: step.id,
    text: step.text,
    minutes: typeof step.minutes === 'number' ? step.minutes : null,
    kind: step.kind === 'wait' ? 'wait' : 'active',
    sourceTitle: typeof step.sourceTitle === 'string' ? step.sourceTitle : null,
    warning: step.warning === 'unknown-time' ? 'unknown-time' : null,
  };
}

function sanitizeTheme(value: unknown): ThemeRoles | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const record = value as Record<string, unknown>;
  const theme = { ...ThemeDefaults.light };
  for (const field of THEME_FIELDS) {
    const color = record[field.key];
    if (typeof color !== 'string' || !isHex(color)) {
      return null;
    }
    theme[field.key] = color.toUpperCase();
  }
  return theme;
}

function sanitizeRetention(value: unknown): Retention {
  if (!value || typeof value !== 'object') {
    return DEFAULT_PROFILE.retention;
  }
  const retention = value as Partial<Retention>;
  if (retention.kind === 'ephemeral') {
    return { kind: 'ephemeral' };
  }
  if (retention.kind === 'age' && typeof retention.days === 'number' && retention.days >= 1) {
    return { kind: 'age', days: Math.round(retention.days) };
  }
  return DEFAULT_PROFILE.retention;
}

function isHex(value: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(value);
}
