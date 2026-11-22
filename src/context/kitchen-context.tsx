import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { createId } from '@/lib/ids';
import { analyzeStep } from '@/lib/parse-recipe';
import { loadKitchen, saveRecipes, saveTonight } from '@/lib/storage';
import { nextUntitled } from '@/lib/titles';
import type { Recipe, RecipeDraft } from '@/lib/types';

type KitchenContextValue = {
  ready: boolean;
  recipes: Recipe[];
  tonight: Recipe[];
  nextNumber: (exceptId?: string) => string;
  saveRecipe: (draft: RecipeDraft, id?: string) => Recipe;
  deleteRecipe: (id: string) => void;
  toggleTonight: (id: string) => void;
  clearTonight: () => void;
  isTonight: (id: string) => boolean;
};

const KitchenContext = createContext<KitchenContextValue | null>(null);

export function KitchenProvider({ children }: { children: ReactNode }) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [tonightIds, setTonightIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);

  useEffect(() => {
    let active = true;
    loadKitchen()
      .then((snapshot) => {
        if (!active) {
          return;
        }
        const known = new Set(snapshot.recipes.map((recipe) => recipe.id));
        setRecipes(snapshot.recipes);
        setTonightIds(snapshot.tonightIds.filter((id) => known.has(id)));
        hydrated.current = true;
        setReady(true);
      })
      .catch(() => {
        if (!active) {
          return;
        }
        hydrated.current = true;
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated.current) {
      return;
    }
    saveRecipes(recipes).catch(() => undefined);
  }, [recipes]);

  useEffect(() => {
    if (!hydrated.current) {
      return;
    }
    saveTonight(tonightIds).catch(() => undefined);
  }, [tonightIds]);

  const tonight = useMemo(
    () =>
      tonightIds
        .map((id) => recipes.find((recipe) => recipe.id === id))
        .filter((recipe): recipe is Recipe => Boolean(recipe)),
    [recipes, tonightIds],
  );

  const nextNumber = useCallback(
    (exceptId?: string) => nextUntitled(recipes.filter((recipe) => recipe.id !== exceptId).map((recipe) => recipe.title)),
    [recipes],
  );

  const saveRecipe = useCallback(
    (draft: RecipeDraft, id?: string) => {
      const existing = id ? recipes.find((recipe) => recipe.id === id) : undefined;
      const title = draft.title.trim() || nextUntitled(recipes.filter((recipe) => recipe.id !== id).map((recipe) => recipe.title));
      const recipe: Recipe = {
        id: existing?.id ?? createId(),
        title,
        ingredients: cleanLines(draft.ingredientLines).map((text) => ({ id: createId(), text })),
        steps: cleanLines(draft.stepLines).map((text) => ({ id: createId(), ...analyzeStep(text) })),
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
      };
      setRecipes((current) => {
        if (existing) {
          return current.map((item) => (item.id === recipe.id ? recipe : item));
        }
        return [...current, recipe];
      });
      return recipe;
    },
    [recipes],
  );

  const deleteRecipe = useCallback((id: string) => {
    setRecipes((current) => current.filter((recipe) => recipe.id !== id));
    setTonightIds((current) => current.filter((tonightId) => tonightId !== id));
  }, []);

  const toggleTonight = useCallback((id: string) => {
    setTonightIds((current) => (current.includes(id) ? current.filter((tonightId) => tonightId !== id) : [...current, id]));
  }, []);

  const clearTonight = useCallback(() => {
    setTonightIds([]);
  }, []);

  const isTonight = useCallback((id: string) => tonightIds.includes(id), [tonightIds]);

  const value = useMemo(
    () => ({
      ready,
      recipes,
      tonight,
      nextNumber,
      saveRecipe,
      deleteRecipe,
      toggleTonight,
      clearTonight,
      isTonight,
    }),
    [ready, recipes, tonight, nextNumber, saveRecipe, deleteRecipe, toggleTonight, clearTonight, isTonight],
  );

  return <KitchenContext.Provider value={value}>{children}</KitchenContext.Provider>;
}

export function useKitchen(): KitchenContextValue {
  const value = useContext(KitchenContext);
  if (!value) {
    throw new Error('useKitchen must be used within KitchenProvider');
  }
  return value;
}

function cleanLines(lines: string[]): string[] {
  return lines.map((line) => line.trim()).filter(Boolean);
}
