import { extractTextFromImage, isSupported } from 'expo-text-extractor';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { Button } from '@/components/button';
import { LineEditor } from '@/components/line-editor';
import { Screen } from '@/components/screen';
import { SectionHeading } from '@/components/section-heading';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { replace } from '@/lib/nav';
import { parseRecipeText } from '@/lib/parse-recipe';

export default function RecipeFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const palette = usePalette();
  const kitchen = useKitchen();
  const existing = kitchen.recipes.find((recipe) => recipe.id === id);
  const [title, setTitle] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [steps, setSteps] = useState<string[]>(['']);
  const [reading, setReading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!id || loaded || !existing) {
      return;
    }
    setTitle(existing.title);
    setIngredients(existing.ingredients.map((ingredient) => ingredient.text));
    setSteps(existing.steps.map((step) => step.text));
    setLoaded(true);
  }, [existing, id, loaded]);

  const numberPreview = kitchen.nextNumber(id);
  const blankTitle = title.trim().length === 0;

  function applyText(text: string) {
    const parsed = parseRecipeText(text);
    setTitle(parsed.title ?? '');
    setIngredients(parsed.ingredients.length > 0 ? parsed.ingredients : ['']);
    setSteps(parsed.steps.length > 0 ? parsed.steps : ['']);
  }

  function sortSource() {
    if (!sourceText.trim()) {
      Alert.alert('Nothing to sort', 'Paste a recipe, or choose a photo first.');
      return;
    }
    applyText(sourceText);
  }

  async function choosePhoto() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Photos are off', 'Allow photo access so a recipe picture can be read on this phone.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    setReading(true);
    try {
      const lines = await extractTextFromImage(result.assets[0].uri);
      const text = lines.map((line) => line.trim()).filter(Boolean).join('\n');
      if (!text) {
        Alert.alert('No text found', 'Try a clearer photo, or paste the recipe instead.');
        return;
      }
      setSourceText(text);
      applyText(text);
    } catch {
      Alert.alert('Could not read that photo', 'Paste the recipe instead.');
    } finally {
      setReading(false);
    }
  }

  function save() {
    const ingredientLines = ingredients.map((line) => line.trim()).filter(Boolean);
    const stepLines = steps.map((line) => line.trim()).filter(Boolean);
    if (ingredientLines.length === 0 && stepLines.length === 0) {
      Alert.alert('Recipe is empty', 'Add an ingredient or a step before saving.');
      return;
    }
    const recipe = kitchen.saveRecipe({ title, ingredientLines, stepLines }, id);
    replace(`/recipe/${recipe.id}`);
  }

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title={id ? 'Edit recipe' : 'New recipe'} />

      <SectionHeading
        detail="Paste the words, or choose a photo. A photo is read on this phone and turned into text."
        title="Bring it in"
      />
      <TextInput
        multiline
        onChangeText={setSourceText}
        placeholder={'Chicken noodle soup\n\nIngredients\n2 carrots\n1 onion\n\nInstructions\nChop the vegetables.\nSimmer for 25 minutes.'}
        placeholderTextColor={palette.muted}
        style={[styles.source, { color: palette.text, backgroundColor: palette.card, borderColor: palette.line }]}
        textAlignVertical="top"
        value={sourceText}
      />
      <Button label="Sort into a recipe" onPress={sortSource} variant="secondary" />
      {isSupported ? (
        <Button disabled={reading} label={reading ? 'Reading photo…' : 'Choose a photo'} onPress={choosePhoto} variant="secondary" />
      ) : null}

      <SectionHeading title="Title" />
      <TextInput
        onChangeText={setTitle}
        placeholder={numberPreview}
        placeholderTextColor={palette.muted}
        style={[styles.titleInput, { color: palette.text, backgroundColor: palette.card, borderColor: palette.line }]}
        value={title}
      />
      {blankTitle ? (
        <Text style={[styles.hint, { color: palette.muted }]}>
          No title yet, so this one will be called “{numberPreview}”.
        </Text>
      ) : null}

      <SectionHeading detail="One item on each line." title="Ingredients" />
      <LineEditor addLabel="Add ingredient" lines={ingredients} markMissingAmount onChange={setIngredients} placeholder="2 carrots" />

      <SectionHeading detail="One action on each line. Include minutes when you know them." title="Steps" />
      <LineEditor addLabel="Add step" lines={steps} onChange={setSteps} placeholder="Simmer for 25 minutes" />

      <View style={styles.save}>
        <Button label="Save recipe" onPress={save} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  source: {
    minHeight: 150,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
  },
  titleInput: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '700',
  },
  hint: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: -8,
  },
  save: {
    marginTop: 8,
  },
});
