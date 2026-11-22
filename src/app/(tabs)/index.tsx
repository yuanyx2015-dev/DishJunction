import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/button';
import { RecipeCard } from '@/components/recipe-card';
import { Screen } from '@/components/screen';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';

export default function TonightScreen() {
  const palette = usePalette();
  const kitchen = useKitchen();

  if (!kitchen.ready) {
    return (
      <Screen>
        <Text style={[styles.motto, { color: palette.accent }]}>Dinner, in sync.</Text>
      </Screen>
    );
  }

  return (
    <Screen scroll tab>
      <View style={styles.header}>
        <Text style={[styles.kicker, { color: palette.accent }]}>DishJunction</Text>
        <Text style={[styles.title, { color: palette.text }]}>Tonight</Text>
        <Text style={[styles.motto, { color: palette.text }]}>Dinner, in sync.</Text>
      </View>

      {kitchen.tonight.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: palette.card, borderColor: palette.line }]}>
          <Text style={[styles.emptyTitle, { color: palette.text }]}>What are we making?</Text>
          <Text style={[styles.emptyBody, { color: palette.muted }]}>
            Pick the dishes. They stay separate in your library, and tonight turns them into one plan.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {kitchen.tonight.map((recipe, index) => (
            <RecipeCard
              key={recipe.id}
              onOpen={() => open(`/recipe/${recipe.id}`)}
              onToggleTonight={() => kitchen.toggleTonight(recipe.id)}
              recipe={recipe}
              tonightIndex={index}
            />
          ))}
        </View>
      )}

      <Button
        label={kitchen.recipes.length === 0 ? 'Add a recipe' : 'Choose recipes'}
        onPress={() => open(kitchen.recipes.length === 0 ? '/recipe/form' : '/recipes')}
      />
      {kitchen.tonight.length > 0 ? (
        <>
          <Button
            label={kitchen.tonight.length > 1 ? 'Cook together' : 'Cook'}
            onPress={() => open('/cook')}
          />
          <Button label="Clear tonight" onPress={kitchen.clearTonight} variant="secondary" />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 2,
  },
  kicker: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  motto: {
    fontSize: 22,
    fontWeight: '700',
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
  emptyBody: {
    fontSize: 16,
    lineHeight: 23,
  },
  list: {
    gap: 10,
  },
});
