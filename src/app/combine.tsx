import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { Button } from '@/components/button';
import { RecipeCard } from '@/components/recipe-card';
import { Screen } from '@/components/screen';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { replace } from '@/lib/nav';
import { buildCombinedRecipe } from '@/lib/plan';

export default function CombineScreen() {
  const colors = usePalette();
  const kitchen = useKitchen();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const ready = selected.length >= 2;

  function toggle(id: string) {
    setError(null);
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function continueCombine() {
    const chosen = selected
      .map((id) => kitchen.recipes.find((recipe) => recipe.id === id))
      .filter((recipe): recipe is NonNullable<typeof recipe> => Boolean(recipe));
    if (chosen.length < 2) {
      setError('Select at least two recipes.');
      return;
    }
    const combined = buildCombinedRecipe(chosen);
    kitchen.markRecipesUsed(chosen.map((recipe) => recipe.id));
    kitchen.saveCombinedRecipe(combined);
    replace(`/combined/${combined.id}`);
  }

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title="Combine" />
      <Text style={[styles.detail, { color: colors.body }]}>Select recipes. This does not edit them.</Text>
      {kitchen.recipes.length === 0 ? (
        <Text style={[styles.detail, { color: colors.body }]}>The shelf is empty. Add a recipe first.</Text>
      ) : (
        kitchen.recipes.map((recipe) => (
          <RecipeCard
            key={recipe.id}
            onPress={() => toggle(recipe.id)}
            recipe={recipe}
            selected={selected.includes(recipe.id)}
          />
        ))
      )}
      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
      <Text style={[styles.count, { color: ready ? colors.body : colors.fieldHint }]}>
        {selected.length === 1 ? '1 selected' : `${selected.length} selected`}
      </Text>
      <Button disabled={!ready} label="Continue" onPress={continueCombine} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  detail: {
    fontSize: 16,
    lineHeight: 23,
  },
  error: {
    fontSize: 15,
    fontWeight: '700',
  },
  count: {
    fontSize: 14,
    fontWeight: '700',
  },
});
