import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { createId } from '@/lib/ids';
import { ingredientsFromLines, stepsFromLines } from '@/lib/plan';
import { analyzeStep } from '@/lib/parse-recipe';
import { keptCombined, loadCombined, loadProfile, loadRecipes, saveCombined, saveRecipes } from '@/lib/storage';
import { nextUntitled } from '@/lib/titles';
import type { CombinedRecipe, Recipe, RecipeDraft, Retention } from '@/lib/types';

type StepEdit = {
  text: string;
  sourceTitle: string | null;
};

type KitchenContextValue = {
  ready: boolean;
  recipes: Recipe[];
  combined: CombinedRecipe[];
  nextNumber: (exceptId?: string) => string;
  saveRecipe: (draft: RecipeDraft, id?: string) => Recipe;
  deleteRecipe: (id: string) => void;
  toggleStar: (id: string) => void;
  setPhoto: (id: string, photoUri: string | null) => void;
  markUsed: (id: string) => void;
  getRecipe: (id: string) => Recipe | undefined;
  saveCombinedRecipe: (recipe: CombinedRecipe) => void;
  updateCombined: (id: string, draft: { title: string; ingredientLines: string[]; steps: StepEdit[] }) => void;
  deleteCombined: (id: string) => void;
  touchCombined: (id: string) => void;
  getCombined: (id: string) => CombinedRecipe | undefined;
  markRecipesUsed: (ids: string[]) => void;
  applyRetention: (retention: Retention) => void;
};

const KitchenContext = createContext<KitchenContextValue | null>(null);

export function KitchenProvider({ children }: { children: ReactNode }) {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [combined, setCombined] = useState<CombinedRecipe[]>([]);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);
  const recipesRef = useRef<Recipe[]>([]);
  const combinedRef = useRef<CombinedRecipe[]>([]);

  function commitRecipes(next: Recipe[]) {
    recipesRef.current = next;
    setRecipes(next);
  }

  function commitCombined(next: CombinedRecipe[]) {
    combinedRef.current = next;
    setCombined(next);
  }

  useEffect(() => {
    let active = true;
    Promise.all([loadRecipes(), loadCombined(), loadProfile()])
      .then(([loadedRecipes, loadedCombined, profile]) => {
        if (!active) {
          return;
        }
        hydrated.current = true;
        const kept = keptCombined(loadedCombined, profile.retention, Date.now());
        recipesRef.current = loadedRecipes;
        combinedRef.current = kept;
        setRecipes(loadedRecipes);
        setCombined(kept);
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
    saveCombined(combined).catch(() => undefined);
  }, [combined]);

  const nextNumber = useCallback(
    (exceptId?: string) => nextUntitled(recipes.filter((recipe) => recipe.id !== exceptId).map((recipe) => recipe.title)),
    [recipes],
  );

  const saveRecipe = useCallback((draft: RecipeDraft, id?: string) => {
    const current = recipesRef.current;
    const existing = id ? current.find((recipe) => recipe.id === id) : undefined;
    const title = draft.title.trim() || nextUntitled(current.filter((recipe) => recipe.id !== id).map((recipe) => recipe.title));
    const recipe: Recipe = {
      id: existing?.id ?? createId(),
      title,
      ingredients: cleanLines(draft.ingredientLines).map((text) => ({ id: createId(), text, warning: null })),
      steps: cleanLines(draft.stepLines).map((text) => ({ id: createId(), ...analyzeStep(text), sourceTitle: null, warning: null })),
      createdAt: existing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
      starred: existing?.starred ?? false,
      lastUsedAt: existing?.lastUsedAt ?? null,
      photoUri: draft.photoUri === undefined ? (existing?.photoUri ?? null) : draft.photoUri,
    };
    commitRecipes(existing ? current.map((item) => (item.id === recipe.id ? recipe : item)) : [...current, recipe]);
    return recipe;
  }, []);

  const deleteRecipe = useCallback((id: string) => {
    commitRecipes(recipesRef.current.filter((recipe) => recipe.id !== id));
  }, []);

  const toggleStar = useCallback((id: string) => {
    commitRecipes(recipesRef.current.map((recipe) => (recipe.id === id ? { ...recipe, starred: !recipe.starred } : recipe)));
  }, []);

  const setPhoto = useCallback((id: string, photoUri: string | null) => {
    commitRecipes(
      recipesRef.current.map((recipe) => (recipe.id === id ? { ...recipe, photoUri, updatedAt: Date.now() } : recipe)),
    );
  }, []);

  const markUsed = useCallback((id: string) => {
    const now = Date.now();
    commitRecipes(recipesRef.current.map((recipe) => (recipe.id === id ? { ...recipe, lastUsedAt: now } : recipe)));
  }, []);

  const markRecipesUsed = useCallback((ids: string[]) => {
    const now = Date.now();
    const chosen = new Set(ids);
    commitRecipes(recipesRef.current.map((recipe) => (chosen.has(recipe.id) ? { ...recipe, lastUsedAt: now } : recipe)));
  }, []);

  const getRecipe = useCallback((id: string) => recipesRef.current.find((recipe) => recipe.id === id), []);

  const saveCombinedRecipe = useCallback((recipe: CombinedRecipe) => {
    commitCombined([recipe, ...combinedRef.current.filter((item) => item.id !== recipe.id)]);
  }, []);

  const updateCombined = useCallback((id: string, draft: { title: string; ingredientLines: string[]; steps: StepEdit[] }) => {
    commitCombined(
      combinedRef.current.map((recipe) => {
        if (recipe.id !== id) {
          return recipe;
        }
        return {
          ...recipe,
          title: draft.title.trim() || recipe.title,
          ingredients: ingredientsFromLines(draft.ingredientLines),
          steps: stepsFromLines(draft.steps),
          updatedAt: Date.now(),
        };
      }),
    );
  }, []);

  const deleteCombined = useCallback((id: string) => {
    commitCombined(combinedRef.current.filter((recipe) => recipe.id !== id));
  }, []);

  const touchCombined = useCallback((id: string) => {
    const now = Date.now();
    commitCombined(combinedRef.current.map((recipe) => (recipe.id === id ? { ...recipe, lastUsedAt: now } : recipe)));
  }, []);

  const getCombined = useCallback((id: string) => combinedRef.current.find((recipe) => recipe.id === id), []);

  const applyRetention = useCallback((retention: Retention) => {
    commitCombined(keptCombined(combinedRef.current, retention, Date.now()));
  }, []);

  const value = useMemo(
    () => ({
      ready,
      recipes,
      combined,
      nextNumber,
      saveRecipe,
      deleteRecipe,
      toggleStar,
      setPhoto,
      markUsed,
      getRecipe,
      saveCombinedRecipe,
      updateCombined,
      deleteCombined,
      touchCombined,
      getCombined,
      markRecipesUsed,
      applyRetention,
    }),
    [
      ready,
      recipes,
      combined,
      nextNumber,
      saveRecipe,
      deleteRecipe,
      toggleStar,
      setPhoto,
      markUsed,
      getRecipe,
      saveCombinedRecipe,
      updateCombined,
      deleteCombined,
      touchCombined,
      getCombined,
      markRecipesUsed,
      applyRetention,
    ],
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
