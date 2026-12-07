import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { Button } from '@/components/button';
import { MissingAmountMark } from '@/components/missing-amount-mark';
import { Screen } from '@/components/screen';
import { SectionHeading } from '@/components/section-heading';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';
import { formatClock, hasMeasurement } from '@/lib/plan';

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = usePalette();
  const kitchen = useKitchen();
  const recipe = kitchen.getRecipe(id);
  const { markUsed, deleteRecipe } = kitchen;

  useFocusEffect(
    useCallback(() => {
      if (id) {
        markUsed(id);
      }
    }, [id, markUsed]),
  );

  if (!recipe) {
    return (
      <Screen>
        <BackBar onBack={() => router.back()} title="Recipe" />
        <Text style={{ color: colors.body }}>That recipe is no longer on the shelf.</Text>
      </Screen>
    );
  }

  function confirmDelete() {
    Alert.alert(`Delete ${recipe?.title}?`, 'This removes the saved recipe.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!recipe) {
            return;
          }
          deleteRecipe(recipe.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title={recipe.title} />
      {recipe.photoUri ? (
        <Image contentFit="cover" source={{ uri: recipe.photoUri }} style={[styles.photo, { backgroundColor: colors.card }]} />
      ) : null}

      <SectionHeading title="Ingredients" />
      <View style={styles.list}>
        {recipe.ingredients.length === 0 ? (
          <Text style={{ color: colors.body }}>No ingredients yet.</Text>
        ) : (
          recipe.ingredients.map((ingredient) => (
            <View key={ingredient.id} style={styles.ingredientRow}>
              <Text style={[styles.item, styles.ingredientText, { color: colors.body }]}>{ingredient.text}</Text>
              {hasMeasurement(ingredient.text) ? null : <MissingAmountMark />}
            </View>
          ))
        )}
      </View>

      <SectionHeading title="Steps" />
      <View style={styles.list}>
        {recipe.steps.length === 0 ? (
          <Text style={{ color: colors.body }}>No steps yet.</Text>
        ) : (
          recipe.steps.map((step, index) => (
            <View key={step.id} style={[styles.step, { backgroundColor: colors.card, borderColor: colors.line }]}>
              <Text style={[styles.stepIndex, { color: colors.heading }]}>{index + 1}</Text>
              <View style={styles.stepCopy}>
                <Text style={[styles.item, { color: colors.body }]}>{step.text}</Text>
                <Text style={[styles.meta, { color: colors.fieldHint }]}>
                  {step.kind === 'wait' ? 'Waiting' : 'Hands on'}
                  {step.minutes != null ? ` · ${formatClock(step.minutes)}` : ''}
                </Text>
              </View>
            </View>
          ))
        )}
      </View>

      <Button label="Edit" onPress={() => open(`/recipe/form?id=${recipe.id}`)} variant="secondary" />
      <Button label="Delete recipe" onPress={confirmDelete} variant="danger" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: 220,
    borderRadius: 24,
  },
  list: {
    gap: 8,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  ingredientText: {
    flex: 1,
  },
  item: {
    fontSize: 16,
    lineHeight: 23,
  },
  step: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
  },
  stepIndex: {
    fontSize: 16,
    fontWeight: '800',
    width: 22,
  },
  stepCopy: {
    flex: 1,
    gap: 4,
  },
  meta: {
    fontSize: 13,
    fontWeight: '700',
  },
});
