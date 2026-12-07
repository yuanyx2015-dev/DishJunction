import { createId } from './ids';
import { analyzeStep } from './parse-recipe';
import type { CombinedRecipe, Ingredient, IngredientWarning, Recipe, Step } from './types';

export type PlannedIngredient = {
  label: string;
  dishes: { id: string; title: string }[];
};

export type PlannedStep = {
  id: string;
  recipeId: string;
  recipeTitle: string;
  text: string;
  kind: Step['kind'];
  minutes: number;
  stated: boolean;
  start: number;
};

export type DishFinish = {
  id: string;
  title: string;
  end: number;
};

export type CookPlan = {
  ingredients: PlannedIngredient[];
  steps: PlannedStep[];
  totalMinutes: number;
  dishes: DishFinish[];
};

const QUANTITY =
  '(\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])';
const UNIT_WORDS =
  'cups?|tablespoons?|tbsp|teaspoons?|tsp|ounces?|oz|grams?|g|kilograms?|kg|milliliters?|ml|liters?|litres?|l|pounds?|lbs?|lb|cloves?|cans?|packages?|bunches?|sticks?|pinches?|dashes?';
const INGREDIENT_LINE = new RegExp(`^${QUANTITY}\\s*(?:(${UNIT_WORDS})\\b\\.?)?\\s+(.+)$`, 'i');

const UNIT_CANON: Record<string, string> = {
  cup: 'cup',
  cups: 'cup',
  tablespoon: 'tablespoon',
  tablespoons: 'tablespoon',
  tbsp: 'tablespoon',
  teaspoon: 'teaspoon',
  teaspoons: 'teaspoon',
  tsp: 'teaspoon',
  ounce: 'ounce',
  ounces: 'ounce',
  oz: 'ounce',
  gram: 'gram',
  grams: 'gram',
  g: 'gram',
  kilogram: 'kilogram',
  kilograms: 'kilogram',
  kg: 'kilogram',
  milliliter: 'milliliter',
  milliliters: 'milliliter',
  ml: 'milliliter',
  liter: 'liter',
  liters: 'liter',
  litre: 'liter',
  litres: 'liter',
  l: 'liter',
  pound: 'pound',
  pounds: 'pound',
  lb: 'pound',
  lbs: 'pound',
  clove: 'clove',
  cloves: 'clove',
  can: 'can',
  cans: 'can',
  package: 'package',
  packages: 'package',
  bunch: 'bunch',
  bunches: 'bunch',
  stick: 'stick',
  sticks: 'stick',
  pinch: 'pinch',
  pinches: 'pinch',
  dash: 'dash',
  dashes: 'dash',
};

export function buildCookPlan(recipes: Recipe[]): CookPlan {
  return {
    ingredients: mergeIngredients(recipes),
    ...scheduleSteps(recipes),
  };
}

export function formatClock(minutes: number): string {
  const rounded = Math.max(0, Math.round(minutes));
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours && mins) {
    return `${hours} hr ${mins} min`;
  }
  if (hours) {
    return hours === 1 ? '1 hr' : `${hours} hr`;
  }
  return mins === 1 ? '1 min' : `${mins} min`;
}

function mergeIngredients(recipes: Recipe[]): PlannedIngredient[] {
  const groups = new Map<
    string,
    {
      qty: number | null;
      unit: string | null;
      name: string;
      dishes: { id: string; title: string }[];
    }
  >();

  for (const recipe of recipes) {
    for (const ingredient of recipe.ingredients) {
      const parsed = parseIngredient(ingredient.text);
      const key = `${parsed.nameKey}|${parsed.unit ?? ''}`;
      const current = groups.get(key);
      if (!current) {
        groups.set(key, {
          qty: parsed.qty,
          unit: parsed.unit,
          name: parsed.name,
          dishes: [{ id: recipe.id, title: recipe.title }],
        });
        continue;
      }
      if (parsed.name.length > current.name.length) {
        current.name = parsed.name;
      }
      if (parsed.qty != null) {
        current.qty = (current.qty ?? 0) + parsed.qty;
      }
      if (!current.dishes.some((dish) => dish.id === recipe.id)) {
        current.dishes.push({ id: recipe.id, title: recipe.title });
      }
    }
  }

  return [...groups.values()]
    .map((group) => ({
      label: formatIngredient(group.qty, group.unit, group.name),
      dishes: group.dishes,
    }))
    .sort((a, b) => {
      const shared = Number(b.dishes.length > 1) - Number(a.dishes.length > 1);
      return shared || a.label.localeCompare(b.label);
    });
}

function scheduleSteps(recipes: Recipe[]): Pick<CookPlan, 'steps' | 'totalMinutes' | 'dishes'> {
  const indexes = recipes.map(() => 0);
  const readyAt = recipes.map(() => 0);
  let handsFreeAt = 0;
  const steps: PlannedStep[] = [];

  while (indexes.some((index, recipeIndex) => index < recipes[recipeIndex].steps.length)) {
    let best: { recipeIndex: number; start: number; remaining: number } | null = null;
    for (let recipeIndex = 0; recipeIndex < recipes.length; recipeIndex += 1) {
      const stepIndex = indexes[recipeIndex];
      const recipe = recipes[recipeIndex];
      if (stepIndex >= recipe.steps.length) {
        continue;
      }
      const step = recipe.steps[stepIndex];
      const start = step.kind === 'active' ? Math.max(readyAt[recipeIndex], handsFreeAt) : readyAt[recipeIndex];
      const remaining = remainingMinutes(recipe.steps, stepIndex);
      if (
        !best ||
        start < best.start ||
        (start === best.start && remaining > best.remaining)
      ) {
        best = { recipeIndex, start, remaining };
      }
    }
    if (!best) {
      break;
    }
    const recipe = recipes[best.recipeIndex];
    const step = recipe.steps[indexes[best.recipeIndex]];
    const minutes = durationMinutes(step);
    steps.push({
      id: step.id,
      recipeId: recipe.id,
      recipeTitle: recipe.title,
      text: step.text,
      kind: step.kind,
      minutes,
      stated: step.minutes != null,
      start: best.start,
    });
    const end = best.start + minutes;
    readyAt[best.recipeIndex] = end;
    if (step.kind === 'active') {
      handsFreeAt = end;
    }
    indexes[best.recipeIndex] += 1;
  }

  const dishes = recipes.map((recipe) => {
    const recipeSteps = steps.filter((step) => step.recipeId === recipe.id);
    const end = recipeSteps.reduce((latest, step) => Math.max(latest, step.start + step.minutes), 0);
    return { id: recipe.id, title: recipe.title, end };
  });
  const totalMinutes = dishes.reduce((latest, dish) => Math.max(latest, dish.end), 0);
  return { steps, totalMinutes, dishes };
}

function remainingMinutes(steps: Step[], from: number): number {
  return steps.slice(from).reduce((sum, step) => sum + durationMinutes(step), 0);
}

function durationMinutes(step: Step): number {
  if (step.minutes != null && step.minutes > 0) {
    return step.minutes;
  }
  return step.kind === 'wait' ? 10 : 3;
}

export function hasMeasurement(text: string): boolean {
  const cleaned = text.replace(/^[-*•–]\s*/, '').trim();
  if (!cleaned) {
    return true;
  }
  const match = cleaned.match(INGREDIENT_LINE);
  if (!match) {
    return false;
  }
  return parseQuantity(match[1]) != null;
}

function parseIngredient(text: string): { qty: number | null; unit: string | null; name: string; nameKey: string } {
  const cleaned = text.replace(/^[-*•–]\s*/, '').trim();
  const match = cleaned.match(INGREDIENT_LINE);
  if (!match) {
    return { qty: null, unit: null, name: cleaned, nameKey: nameKey(cleaned) };
  }
  const unit = match[2] ? UNIT_CANON[match[2].toLowerCase()] ?? match[2].toLowerCase() : null;
  const name = match[3].trim();
  return { qty: parseQuantity(match[1]), unit, name, nameKey: nameKey(name) };
}

function nameKey(name: string): string {
  return name
    .split(',')[0]
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseQuantity(raw: string): number | null {
  const glyphs: Record<string, number> = {
    '¼': 0.25,
    '½': 0.5,
    '¾': 0.75,
    '⅓': 1 / 3,
    '⅔': 2 / 3,
    '⅛': 0.125,
    '⅜': 0.375,
    '⅝': 0.625,
    '⅞': 0.875,
  };
  if (glyphs[raw] != null) {
    return glyphs[raw];
  }
  const mixed = raw.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  }
  const fraction = raw.match(/^(\d+)\/(\d+)$/);
  if (fraction) {
    return Number(fraction[1]) / Number(fraction[2]);
  }
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function formatIngredient(qty: number | null, unit: string | null, name: string): string {
  if (qty == null) {
    return name;
  }
  const amount = formatQuantity(qty);
  if (!unit) {
    return `${amount} ${qty > 1 ? pluralWord(name) : name}`;
  }
  return `${amount} ${pluralUnit(unit, qty)} ${name}`;
}

function pluralUnit(unit: string, qty: number): string {
  return qty > 1 ? pluralWord(unit) : unit;
}

function pluralWord(word: string): string {
  const [first, ...rest] = word.split(' ');
  if (!first || first.endsWith('s')) {
    return word;
  }
  return [`${first}s`, ...rest].join(' ');
}

export function buildCombinedRecipe(recipes: Recipe[]): CombinedRecipe {
  const now = Date.now();
  const title = recipes
    .map((recipe) => recipe.title.trim())
    .filter(Boolean)
    .join(' + ');
  return {
    id: createId(),
    title: title || 'Combined',
    ingredients: mergeCombinedIngredients(recipes),
    steps: scheduleSteps(recipes).steps.map((step) => ({
      id: createId(),
      text: step.text,
      minutes: step.stated ? step.minutes : null,
      kind: step.kind,
      sourceTitle: step.recipeTitle,
      warning: step.stated ? null : 'unknown-time',
    })),
    createdAt: now,
    updatedAt: now,
    starred: false,
    lastUsedAt: now,
    photoUri: null,
    sourceIds: recipes.map((recipe) => recipe.id),
  };
}

export function ingredientsFromLines(lines: string[]): Ingredient[] {
  const cleaned = lines.map((line) => line.trim()).filter(Boolean);
  const parsed = cleaned.map((text) => ({ text, ...parseIngredient(text) }));
  const unitsByName = new Map<string, Set<string>>();
  for (const item of parsed) {
    const units = unitsByName.get(item.nameKey) ?? new Set<string>();
    units.add(item.unit ?? '');
    unitsByName.set(item.nameKey, units);
  }
  return parsed.map((item) => {
    const mismatch = (unitsByName.get(item.nameKey)?.size ?? 0) > 1;
    let warning: IngredientWarning | null = null;
    if (mismatch) {
      warning = 'unit-mismatch';
    } else if (item.qty == null) {
      warning = 'missing-amount';
    }
    return { id: createId(), text: item.text, warning };
  });
}

export function stepsFromLines(lines: { text: string; sourceTitle: string | null }[]): Step[] {
  return lines
    .map((line) => ({ text: line.text.trim(), sourceTitle: line.sourceTitle }))
    .filter((line) => line.text.length > 0)
    .map((line) => {
      const analyzed = analyzeStep(line.text);
      return {
        id: createId(),
        ...analyzed,
        sourceTitle: line.sourceTitle,
        warning: analyzed.minutes == null ? 'unknown-time' : null,
      };
    });
}

function mergeCombinedIngredients(recipes: Recipe[]): Ingredient[] {
  const parsed = recipes.flatMap((recipe) =>
    recipe.ingredients.map((ingredient) => parseIngredient(ingredient.text)).filter((item) => item.name.length > 0),
  );
  const byName = new Map<string, ReturnType<typeof parseIngredient>[]>();
  for (const item of parsed) {
    const group = byName.get(item.nameKey) ?? [];
    group.push(item);
    byName.set(item.nameKey, group);
  }

  const result: Ingredient[] = [];
  for (const group of byName.values()) {
    const units = new Set(group.map((item) => item.unit ?? ''));
    const mismatch = units.size > 1;
    const byUnit = new Map<string, typeof group>();
    for (const item of group) {
      const key = item.unit ?? '';
      const unitGroup = byUnit.get(key) ?? [];
      unitGroup.push(item);
      byUnit.set(key, unitGroup);
    }
    for (const unitGroup of byUnit.values()) {
      const measured = unitGroup.filter((item) => item.qty != null);
      const missing = unitGroup.filter((item) => item.qty == null);
      if (measured.length > 0) {
        const qty = measured.reduce((sum, item) => sum + (item.qty ?? 0), 0);
        const name = measured.reduce((longest, item) => (item.name.length > longest.length ? item.name : longest), measured[0].name);
        result.push({
          id: createId(),
          text: formatIngredient(qty, measured[0].unit, name),
          warning: mismatch ? 'unit-mismatch' : null,
        });
      }
      for (const item of missing) {
        result.push({
          id: createId(),
          text: item.name,
          warning: mismatch ? 'unit-mismatch' : 'missing-amount',
        });
      }
    }
  }
  return result.sort((a, b) => a.text.localeCompare(b.text));
}

function formatQuantity(value: number): string {
  const whole = Math.floor(value + 1e-6);
  const fraction = value - whole;
  const table: [number, string][] = [
    [0, ''],
    [0.125, '1/8'],
    [0.25, '1/4'],
    [0.333, '1/3'],
    [0.375, '3/8'],
    [0.5, '1/2'],
    [0.625, '5/8'],
    [0.667, '2/3'],
    [0.75, '3/4'],
    [0.875, '7/8'],
  ];
  let fractionText = '';
  for (const [amount, label] of table) {
    if (Math.abs(fraction - amount) < 0.02) {
      fractionText = label;
      break;
    }
  }
  if (!fractionText && fraction > 0.02) {
    return String(Math.round(value * 100) / 100);
  }
  if (whole && fractionText) {
    return `${whole} ${fractionText}`;
  }
  if (whole) {
    return String(whole);
  }
  return fractionText || '0';
}
