import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { RecipeCard } from '@/components/recipe-card';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';

export function CombinedPanel() {
  const colors = usePalette();
  const kitchen = useKitchen();

  return (
    <ScrollView contentContainerStyle={styles.content} nestedScrollEnabled showsVerticalScrollIndicator={false}>
      <Text style={[styles.title, { color: colors.title }]}>Combined</Text>
      <Text style={[styles.detail, { color: colors.body }]}>Recipes you kept after combining them.</Text>
      {kitchen.combined.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.emptyTitle, { color: colors.title }]}>Nothing kept yet.</Text>
          <Text style={[styles.detail, { color: colors.body }]}>Combine from Home. What you keep shows up here until it expires.</Text>
        </View>
      ) : (
        <View style={styles.list}>
          {kitchen.combined.map((recipe) => (
            <View key={recipe.id} style={styles.item}>
              <RecipeCard onPress={() => open(`/combined/${recipe.id}`)} recipe={recipe} />
              {recipe.ingredients.some((ingredient) => ingredient.warning) || recipe.steps.some((step) => step.warning) ? (
                <Text style={[styles.flag, { color: colors.error }]}>Needs a look</Text>
              ) : null}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 14,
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
  item: {
    gap: 6,
  },
  flag: {
    fontSize: 13,
    fontWeight: '800',
    paddingLeft: 8,
  },
});
