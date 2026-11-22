export type ParsedRecipe = {
  title: string | null;
  ingredients: string[];
  steps: string[];
};

export type StepKind = 'active' | 'wait';

const QUANTITY =
  '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])';
const UNITS =
  'cups?|tablespoons?|tbsp|teaspoons?|tsp|ounces?|oz|grams?|g|kilograms?|kg|milliliters?|ml|liters?|litres?|l|pounds?|lbs?|lb|cloves?|cans?|packages?|bunches?|sticks?|pinches?|dashes?';
const INGREDIENT_PATTERN = new RegExp(`^${QUANTITY}\\b(?:\\s+(?:${UNITS})\\b)?`, 'i');

const STEP_START =
  /^(preheat|heat|chop|dice|mince|slice|stir|mix|whisk|bake|roast|boil|simmer|saut[eé]|fry|grill|add|combine|cook|pour|place|transfer|cover|bring|season|serve|drain|rinse|peel|zest|fold|knead|marinate|reduce|remove|set|let|allow|cool|chill|rest|beat|cream|grease|line|arrange|toss|sprinkle|spread|brush|flip|turn|return|divide|shape|roll|cut|trim|pat|wash|melt|warm|brown|deglaze|blend|puree|purée|mash|crush|grate|shred|soak|strain|skim|baste|broil|steam|poach|blanch|dissolve|scrape|reserve|discard|adjust|taste)\b/i;

const HEADER_SPLIT =
  /^(ingredients?|instructions?|directions?|method|preparation|steps?|procedure|what you(?:'|’)ll need|you(?:'|’)ll need)\s*:\s+(.+)$/i;

export function parseRecipeText(raw: string): ParsedRecipe {
  const lines = normalizeLines(raw);
  const ingredientAt = lines.findIndex(isIngredientHeader);
  const stepAt = lines.findIndex(isStepHeader);

  if (ingredientAt >= 0 || stepAt >= 0) {
    return parseHeadedRecipe(lines, ingredientAt, stepAt);
  }
  return parseLooseRecipe(lines);
}

export function analyzeStep(text: string): { text: string; minutes: number | null; kind: StepKind } {
  const cleaned = text.trim();
  const hours = cleaned.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
  const minutes = cleaned.match(/(\d+)\s*(?:minutes?|mins?|min)\b/i);
  let total: number | null = null;
  if (hours) {
    total = Math.round(Number(hours[1]) * 60);
  }
  if (minutes) {
    total = (total ?? 0) + Number(minutes[1]);
  }
  const waiting =
    /\b(bake|roast|simmer|boil|rest|chill|refrigerate|marinate|in the oven|let stand|let sit|let rest|rise|proof|cool|set aside|while the|broil|steam)\b/i.test(
      cleaned,
    );
  return { text: cleaned, minutes: total, kind: waiting ? 'wait' : 'active' };
}

function parseHeadedRecipe(lines: string[], ingredientAt: number, stepAt: number): ParsedRecipe {
  const firstSection = Math.min(
    ingredientAt >= 0 ? ingredientAt : Number.POSITIVE_INFINITY,
    stepAt >= 0 ? stepAt : Number.POSITIVE_INFINITY,
  );
  const before = lines.slice(0, firstSection).filter((line) => !isNoise(line) && !isHeader(line));
  const title = before[0] ?? null;
  const ingredients = before.slice(1).filter(isIngredientLine).map(stripMarker);
  const steps: string[] = [];
  let mode: 'idle' | 'ingredients' | 'steps' = 'idle';

  for (let index = firstSection; index < lines.length; index += 1) {
    const line = lines[index];
    if (isStop(line)) {
      break;
    }
    if (isIngredientHeader(line)) {
      mode = 'ingredients';
      continue;
    }
    if (isStepHeader(line)) {
      mode = 'steps';
      continue;
    }
    if (isNoise(line) || mode === 'idle') {
      continue;
    }
    if (mode === 'ingredients' && stepAt < 0 && isStepLine(line) && !isIngredientLine(line) && ingredients.length > 0) {
      mode = 'steps';
    }
    if (mode === 'steps') {
      steps.push(stripMarker(line));
    } else {
      ingredients.push(stripMarker(line));
    }
  }

  return {
    title,
    ingredients: uniqueClean(ingredients),
    steps: uniqueClean(steps),
  };
}

function parseLooseRecipe(lines: string[]): ParsedRecipe {
  const meaningful = lines.filter((line) => !isNoise(line) && !isHeader(line) && !isStop(line));
  const first = meaningful[0];
  const laterHasIngredient = meaningful.slice(1).some(isIngredientLine);
  const firstIsTitle = Boolean(
    first && !isIngredientLine(first) && (laterHasIngredient || !isStepLine(first)),
  );
  const title = firstIsTitle ? first : null;
  const body = firstIsTitle ? meaningful.slice(1) : meaningful;
  const ingredients: string[] = [];
  const steps: string[] = [];
  let mode: 'seek' | 'ingredients' | 'steps' = 'seek';

  for (const line of body) {
    if (mode === 'steps') {
      steps.push(stripMarker(line));
      continue;
    }
    if (mode === 'ingredients') {
      if (isStepLine(line) && !isIngredientLine(line)) {
        mode = 'steps';
        steps.push(stripMarker(line));
      } else {
        ingredients.push(stripMarker(line));
      }
      continue;
    }
    if (isIngredientLine(line)) {
      mode = 'ingredients';
      ingredients.push(stripMarker(line));
      continue;
    }
    mode = 'steps';
    steps.push(stripMarker(line));
  }

  return {
    title,
    ingredients: uniqueClean(ingredients),
    steps: uniqueClean(steps),
  };
}

function normalizeLines(raw: string): string[] {
  const withBreaks = raw
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(
      /\s+(?=(?:ingredients?|instructions?|directions?|method|preparation|steps?|procedure|what you(?:'|’)ll need|you(?:'|’)ll need)\b)/gi,
      '\n',
    );
  return withBreaks
    .split('\n')
    .flatMap(splitInlineHeader)
    .map((line) => line.trim())
    .filter(Boolean);
}

function splitInlineHeader(line: string): string[] {
  const match = line.match(HEADER_SPLIT);
  if (!match) {
    return [line];
  }
  return [match[1], match[2]];
}

function isIngredientHeader(line: string): boolean {
  return /^(ingredients?|what you(?:'|’)ll need|you(?:'|’)ll need)\s*:?\s*$/i.test(line);
}

function isStepHeader(line: string): boolean {
  return /^(instructions?|directions?|method|preparation|steps?|procedure)\s*:?\s*$/i.test(line);
}

function isHeader(line: string): boolean {
  return isIngredientHeader(line) || isStepHeader(line);
}

function isStop(line: string): boolean {
  return /^(nutrition(?: facts)?|more recipes|related|comments|reviews|did you make|rate this)\b/i.test(
    line,
  );
}

function isNoise(line: string): boolean {
  return (
    /^(prep|cook|total)\s*time\b/i.test(line) ||
    /^(servings?|serves|yield|course|cuisine|author|rating|reviews?)\b/i.test(line) ||
    /^\d+(\.\d+)?\s*(?:stars?)?(?:\s*\(?\d+\s*ratings?\)?)?$/i.test(line) ||
    /^https?:\/\//i.test(line) ||
    /^(jump to|print|pin it|save recipe|share|advertisement|sponsored)\b/i.test(line) ||
    /^[#*|_\-]{3,}$/.test(line)
  );
}

function isIngredientLine(line: string): boolean {
  const text = stripMarker(line);
  if (INGREDIENT_PATTERN.test(text)) {
    return true;
  }
  return /\bto taste\b/i.test(text) && text.length < 60;
}

function isStepLine(line: string): boolean {
  const text = stripMarker(line);
  return /^(?:step\s*)?\d+[\).\:-]\s+\S/i.test(line) || STEP_START.test(text);
}

function stripMarker(line: string): string {
  return line.replace(/^[-*•–]\s*/, '').replace(/^(?:step\s+)?\d+[\).\:-]\s+/i, '').trim();
}

function uniqueClean(lines: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const line of lines) {
    const cleaned = line.trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}
