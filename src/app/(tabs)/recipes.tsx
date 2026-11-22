import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { RecipeCard } from '@/components/recipe-card';
import { Screen } from '@/components/screen';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';
import { compareTitles } from '@/lib/titles';

export default function RecipesScreen() {
  const palette = usePalette();
  const kitchen = useKitchen();
  const recipes = [...kitchen.recipes].sort((a, b) => compareTitles(a.title, b.title));

  return (
    <Screen scroll tab>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Recipes</Text>
        <Text style={[styles.detail, { color: palette.muted }]}>Each dish is saved on its own.</Text>
      </View>
      <Button label="Add a recipe" onPress={() => open('/recipe/form')} />
      {recipes.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: palette.card, borderColor: palette.line }]}>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>The shelf is empty.</Text>
          <Text style={[styles.detail, { color: palette.muted }]}>
            Paste a recipe or choose a photo. It gets sorted into a title, ingredients, and steps.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {recipes.map((recipe) => {
            const tonightIndex = kitchen.tonight.findIndex((item) => item.id === recipe.id);
            return (
              <RecipeCard
                key={recipe.id}
                onOpen={() => open(`/recipe/${recipe.id}`)}
                onToggleTonight={() => kitchen.toggleTonight(recipe.id)}
                recipe={recipe}
                tonightIndex={tonightIndex === -1 ? null : tonightIndex}
              />
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 4,
  },
  title: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  detail: {
    fontSize: 16,
    lineHeight: 23,
  },
  empty: {
    borderRadius: 24,
    borderWidth: 1.5,
    padding: 18,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
  },
  list: {
    gap: 10,
  },
});
