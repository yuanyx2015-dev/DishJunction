import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Recipe } from '@/lib/types';

const RECIPES_KEY = 'dishjunction.recipes.v1';
const TONIGHT_KEY = 'dishjunction.tonight.v1';

export type KitchenSnapshot = {
  recipes: Recipe[];
  tonightIds: string[];
};

export async function loadKitchen(): Promise<KitchenSnapshot> {
  const [recipeJson, tonightJson] = await Promise.all([
    AsyncStorage.getItem(RECIPES_KEY),
    AsyncStorage.getItem(TONIGHT_KEY),
  ]);
  return {
    recipes: parseRecipes(recipeJson),
    tonightIds: parseIds(tonightJson),
  };
}

export async function saveRecipes(recipes: Recipe[]): Promise<void> {
  await AsyncStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
}

export async function saveTonight(tonightIds: string[]): Promise<void> {
  await AsyncStorage.setItem(TONIGHT_KEY, JSON.stringify(tonightIds));
}

function parseRecipes(json: string | null): Recipe[] {
  if (!json) {
    return [];
  }
  try {
    const parsed = JSON.parse(json) as Recipe[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function parseIds(json: string | null): string[] {
  if (!json) {
    return [];
  }
  try {
    const parsed = JSON.parse(json) as string[];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}
