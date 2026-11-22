import type { StepKind } from './parse-recipe';

export type Ingredient = {
  id: string;
  text: string;
};

export type Step = {
  id: string;
  text: string;
  minutes: number | null;
  kind: StepKind;
};

export type Recipe = {
  id: string;
  title: string;
  ingredients: Ingredient[];
  steps: Step[];
  createdAt: number;
  updatedAt: number;
};

export type RecipeDraft = {
  title: string;
  ingredientLines: string[];
  stepLines: string[];
};
