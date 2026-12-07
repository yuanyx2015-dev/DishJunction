import * as ImagePicker from 'expo-image-picker';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button } from '@/components/button';
import { RecipeCard } from '@/components/recipe-card';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { open } from '@/lib/nav';
import { storeRecipePhoto } from '@/lib/photos';
import { compareTitles } from '@/lib/titles';
import type { Recipe } from '@/lib/types';

type SortMode = 'added' | 'used' | 'alpha' | 'starred';

const SORTS: { id: SortMode; label: string }[] = [
  { id: 'added', label: 'Recently added' },
  { id: 'used', label: 'Recently used' },
  { id: 'alpha', label: 'A to Z' },
  { id: 'starred', label: 'Starred' },
];

export function RecipesPanel() {
  const colors = usePalette();
  const kitchen = useKitchen();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortMode>('added');
  const recipes = useMemo(() => sortRecipes(kitchen.recipes, sort, query), [kitchen.recipes, sort, query]);

  async function changePhoto(id: string) {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    try {
      const uri = await storeRecipePhoto(result.assets[0].uri);
      kitchen.setPhoto(id, uri);
    } catch {
      Alert.alert('Could not save that photo', 'Try another picture.');
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}>
      <Text style={[styles.title, { color: colors.title }]}>Recipes</Text>
      <Button label="New recipe" onPress={() => open('/recipe/form')} />
      <TextInput
        onChangeText={setQuery}
        placeholder="Search recipes"
        placeholderTextColor={colors.fieldHint}
        style={[styles.search, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
        value={query}
      />
      <View style={styles.sorts}>
        {SORTS.map((item) => {
          const active = sort === item.id;
          return (
            <Pressable accessibilityRole="button" key={item.id} onPress={() => setSort(item.id)}>
              <Text style={[styles.sort, { color: active ? colors.buttonPressed : colors.fieldHint }]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {recipes.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.line }]}>
          <Text style={[styles.emptyTitle, { color: colors.title }]}>
            {kitchen.recipes.length === 0 ? 'The shelf is empty.' : 'Nothing matches.'}
          </Text>
          <Text style={[styles.emptyBody, { color: colors.body }]}>
            {kitchen.recipes.length === 0
              ? 'Paste a recipe or choose a screenshot. It becomes a name, ingredients, and steps.'
              : 'Try another search, or a different sort.'}
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {recipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              onChangePhoto={() => changePhoto(recipe.id)}
              onPress={() => open(`/recipe/${recipe.id}`)}
              onToggleStar={() => kitchen.toggleStar(recipe.id)}
              recipe={recipe}
            />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function sortRecipes(recipes: Recipe[], sort: SortMode, query: string): Recipe[] {
  const needle = query.trim().toLowerCase();
  const filtered = needle
    ? recipes.filter(
        (recipe) =>
          recipe.title.toLowerCase().includes(needle) ||
          recipe.ingredients.some((ingredient) => ingredient.text.toLowerCase().includes(needle)),
      )
    : recipes;
  const copy = [...filtered];
  if (sort === 'added') {
    copy.sort((a, b) => b.createdAt - a.createdAt);
  } else if (sort === 'used') {
    copy.sort((a, b) => (b.lastUsedAt ?? 0) - (a.lastUsedAt ?? 0));
  } else if (sort === 'alpha') {
    copy.sort((a, b) => compareTitles(a.title, b.title));
  } else {
    copy.sort((a, b) => Number(b.starred) - Number(a.starred) || compareTitles(a.title, b.title));
  }
  return copy;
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
  search: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
  },
  sorts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  sort: {
    fontSize: 14,
    fontWeight: '800',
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
