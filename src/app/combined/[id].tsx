import { router, useFocusEffect, useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { Button } from '@/components/button';
import { LineEditor } from '@/components/line-editor';
import { Screen } from '@/components/screen';
import { SectionHeading } from '@/components/section-heading';
import { useKitchen } from '@/context/kitchen-context';
import { useProfile } from '@/context/profile-context';
import { usePalette } from '@/hooks/use-palette';
import { warningCopy } from '@/lib/warnings';

export default function CombinedDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = usePalette();
  const kitchen = useKitchen();
  const profile = useProfile();
  const recipe = id ? kitchen.getCombined(id) : undefined;
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [steps, setSteps] = useState<string[]>(['']);
  const [sources, setSources] = useState<(string | null)[]>([]);
  const { touchCombined, deleteCombined, updateCombined } = kitchen;
  const navigation = useNavigation();
  const ephemeral = profile.retention.kind === 'ephemeral';

  useFocusEffect(
    useCallback(() => {
      if (id) {
        touchCombined(id);
      }
    }, [id, touchCombined]),
  );

  useEffect(() => {
    const nav = navigation as unknown as {
      addListener: (event: 'beforeRemove', callback: () => void) => () => void;
    };
    return nav.addListener('beforeRemove', () => {
      if (ephemeral && id) {
        deleteCombined(id);
      }
    });
  }, [deleteCombined, ephemeral, id, navigation]);

  if (!recipe) {
    return (
      <Screen>
        <BackBar onBack={() => router.back()} title="Combined" />
        <Text style={{ color: colors.body }}>That combination is no longer kept.</Text>
      </Screen>
    );
  }

  function changeSteps(next: string[]) {
    setSources((current) => {
      if (next.length === steps.length) {
        return current;
      }
      if (next.length === steps.length + 1) {
        return [...current, null];
      }
      if (next.length === steps.length - 1) {
        const removedAt = steps.findIndex((line, index) => next[index] !== line);
        const index = removedAt === -1 ? steps.length - 1 : removedAt;
        return current.filter((_, itemIndex) => itemIndex !== index);
      }
      return next.map((_, index) => current[index] ?? null);
    });
    setSteps(next);
  }

  function save() {
    if (!recipe) {
      return;
    }
    updateCombined(recipe.id, {
      title,
      ingredientLines: ingredients,
      steps: steps.map((text, index) => ({ text, sourceTitle: sources[index] ?? null })),
    });
    setEditing(false);
  }

  function confirmDelete() {
    Alert.alert(`Delete ${recipe?.title}?`, 'This removes the combined recipe. The originals stay on the shelf.', [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (!recipe) {
            return;
          }
          deleteCombined(recipe.id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title={recipe.title} />
      {editing ? (
        <>
          <SectionHeading title="Title" />
          <TextInput
            onChangeText={setTitle}
            placeholder="Combined"
            placeholderTextColor={colors.fieldHint}
            style={[styles.titleInput, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
            value={title}
          />
          <SectionHeading detail="Marked amounts clear once the lines agree." title="Ingredients" />
          <LineEditor addLabel="Add ingredient" lines={ingredients} markMissingAmount onChange={setIngredients} placeholder="2 carrots" />
          <SectionHeading detail="Add minutes to clear an unknown time." title="Steps" />
          <LineEditor addLabel="Add step" lines={steps} onChange={changeSteps} placeholder="Simmer for 25 minutes" />
          <Button label="Save changes" onPress={save} />
        </>
      ) : (
        <>
          <SectionHeading title="Ingredients" />
          <View style={styles.list}>
            {recipe.ingredients.length === 0 ? (
              <Text style={{ color: colors.body }}>No ingredients yet.</Text>
            ) : (
              recipe.ingredients.map((ingredient) => {
                const warning = warningCopy(ingredient.warning);
                return (
                  <View key={ingredient.id} style={styles.block}>
                    <Text style={[styles.item, { color: colors.body }]}>{ingredient.text}</Text>
                    {warning ? <Text style={[styles.warning, { color: colors.error }]}>{warning}</Text> : null}
                  </View>
                );
              })
            )}
          </View>
          <SectionHeading title="Steps" />
          <View style={styles.list}>
            {recipe.steps.length === 0 ? (
              <Text style={{ color: colors.body }}>No steps yet.</Text>
            ) : (
              recipe.steps.map((step, index) => {
                const warning = warningCopy(step.warning);
                return (
                  <View key={step.id} style={[styles.step, { backgroundColor: colors.card, borderColor: colors.line }]}>
                    <Text style={[styles.stepIndex, { color: colors.heading }]}>{index + 1}</Text>
                    <View style={styles.block}>
                      <Text style={[styles.item, { color: colors.body }]}>{step.text}</Text>
                      {step.sourceTitle ? (
                        <Text style={[styles.meta, { color: colors.fieldHint }]}>From {step.sourceTitle}</Text>
                      ) : null}
                      {warning ? <Text style={[styles.warning, { color: colors.error }]}>{warning}</Text> : null}
                    </View>
                  </View>
                );
              })
            )}
          </View>
          <Button
            label="Edit lines"
            onPress={() => {
              setTitle(recipe.title);
              setIngredients(recipe.ingredients.map((item) => item.text));
              setSteps(recipe.steps.map((item) => item.text));
              setSources(recipe.steps.map((item) => item.sourceTitle ?? null));
              setEditing(true);
            }}
            variant="secondary"
          />
        </>
      )}
      <Button label="Delete combination" onPress={confirmDelete} variant="danger" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: 8,
  },
  block: {
    flex: 1,
    gap: 2,
  },
  item: {
    fontSize: 16,
    lineHeight: 23,
  },
  warning: {
    fontSize: 13,
    fontWeight: '700',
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
  meta: {
    fontSize: 13,
    fontWeight: '700',
  },
  titleInput: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '700',
  },
});
