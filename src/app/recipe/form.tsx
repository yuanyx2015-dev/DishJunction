import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { isSupported } from 'expo-text-extractor';
import { useState } from 'react';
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
import { storeRecipePhoto } from '@/lib/photos';
import { textFromClipboardImage, textFromImageUri } from '@/lib/read-recipe-image';

export default function RecipeFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const kitchen = useKitchen();
  const existing = id ? kitchen.getRecipe(id) : undefined;

  if (id && !kitchen.ready) {
    return (
      <Screen>
        <BackBar onBack={() => router.back()} title="Recipe" />
      </Screen>
    );
  }

  return <RecipeEditor existing={existing} id={id} key={id ?? 'new'} />;
}

function RecipeEditor({ existing, id }: { existing?: ReturnType<typeof useKitchen>['recipes'][number]; id?: string }) {
  const colors = usePalette();
  const kitchen = useKitchen();
  const [title, setTitle] = useState(existing?.title ?? '');
  const [sourceText, setSourceText] = useState('');
  const [ingredients, setIngredients] = useState(existing?.ingredients.map((ingredient) => ingredient.text) ?? ['']);
  const [steps, setSteps] = useState(existing?.steps.map((step) => step.text) ?? ['']);
  const [photoUri, setPhotoUri] = useState<string | null>(existing?.photoUri ?? null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const numberPreview = kitchen.nextNumber(id);
  const blankTitle = title.trim().length === 0;

  function plateIt() {
    if (!sourceText.trim()) {
      setError('Paste a recipe, or choose a screenshot first.');
      return;
    }
    const parsed = parseRecipeText(sourceText);
    if (!title.trim()) {
      setTitle(parsed.title ?? '');
    }
    setIngredients(parsed.ingredients.length > 0 ? parsed.ingredients : ['']);
    setSteps(parsed.steps.length > 0 ? parsed.steps : ['']);
    setError(null);
  }

  async function chooseScreenshot() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: 0,
      presentationStyle: ImagePicker.UIImagePickerPresentationStyle.FULL_SCREEN,
    });
    if (result.canceled || result.assets.length === 0) {
      return;
    }
    setReading(true);
    try {
      const parts: string[] = [];
      for (const asset of result.assets) {
        const text = await textFromImageUri(asset.uri);
        if (text) {
          parts.push(text);
        }
      }
      if (parts.length === 0) {
        setError('No text found. Try a clearer screenshot, or paste the words.');
        return;
      }
      setSourceText(parts.join('\n\n'));
      setError(null);
    } catch {
      setError('Could not read that screenshot. Paste the words instead.');
    } finally {
      setReading(false);
    }
  }

  async function pasteScreenshot() {
    setReading(true);
    try {
      const text = await textFromClipboardImage();
      if (text === null) {
        Alert.alert('No picture to paste', 'Copy a picture first, then tap this again. If the phone asks to paste, allow it.');
        return;
      }
      if (!text.trim()) {
        setError('That picture has no readable text. Paste the recipe as words instead.');
        return;
      }
      setSourceText(text);
      setError(null);
    } catch {
      setError('Could not read that picture. Paste the recipe as words instead.');
    } finally {
      setReading(false);
    }
  }

  async function chooseDisplayPhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) {
      return;
    }
    try {
      const uri = await storeRecipePhoto(result.assets[0].uri);
      setPhotoUri(uri);
      setError(null);
    } catch {
      setError('Could not save that photo. Try another picture.');
    }
  }

  function save() {
    const ingredientLines = ingredients.map((line) => line.trim()).filter(Boolean);
    const stepLines = steps.map((line) => line.trim()).filter(Boolean);
    if (ingredientLines.length === 0 && stepLines.length === 0) {
      setError('Add an ingredient or a step before saving.');
      return;
    }
    const recipe = kitchen.saveRecipe({ title, ingredientLines, stepLines, photoUri }, id);
    replace(`/recipe/${recipe.id}`);
  }

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title={id ? 'Edit recipe' : 'New recipe'} />

      <SectionHeading
        detail="Paste the words, or choose a screenshot from Photos. Then plate it."
        title="Bring it in"
      />
      <TextInput
        multiline
        onChangeText={(value) => {
          setSourceText(value);
          setError(null);
        }}
        placeholder={'Chicken noodle soup\n\nIngredients\n2 carrots\n1 onion\n\nInstructions\nChop the vegetables.\nSimmer for 25 minutes.'}
        placeholderTextColor={colors.fieldHint}
        style={[styles.source, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
        textAlignVertical="top"
        value={sourceText}
      />
      <Button label="Plate it" onPress={plateIt} />
      {isSupported ? (
        <View style={styles.photoActions}>
          <Button
            disabled={reading}
            label={reading ? 'Reading screenshot…' : 'Choose a screenshot'}
            onPress={chooseScreenshot}
            variant="secondary"
          />
          <Button disabled={reading} label="Paste a screenshot" onPress={pasteScreenshot} variant="secondary" />
        </View>
      ) : null}

      <SectionHeading detail="This picture sits on the recipe. It is not read as text." title="Photo" />
      <View style={styles.displayPhoto}>
        <View style={[styles.preview, { backgroundColor: colors.card, borderColor: colors.line }]}>
          {photoUri ? (
            <Image contentFit="cover" source={{ uri: photoUri }} style={styles.previewImage} />
          ) : (
            <Text style={[styles.previewLabel, { color: colors.fieldHint }]}>No photo</Text>
          )}
        </View>
        <View style={styles.photoActions}>
          <Button label={photoUri ? 'Change photo' : 'Add a photo'} onPress={chooseDisplayPhoto} variant="secondary" />
          {photoUri ? <Button label="Remove photo" onPress={() => setPhotoUri(null)} variant="secondary" /> : null}
        </View>
      </View>

      <SectionHeading title="Title" />
      <TextInput
        onChangeText={setTitle}
        placeholder={numberPreview}
        placeholderTextColor={colors.fieldHint}
        style={[styles.titleInput, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
        value={title}
      />
      {blankTitle ? (
        <Text style={[styles.hint, { color: colors.fieldHint }]}>No title yet, so this one will be called “{numberPreview}”.</Text>
      ) : null}

      <SectionHeading detail="One item on each line." title="Ingredients" />
      <LineEditor addLabel="Add ingredient" lines={ingredients} markMissingAmount onChange={setIngredients} placeholder="2 carrots" />

      <SectionHeading detail="One action on each line. Include minutes when you know them." title="Steps" />
      <LineEditor addLabel="Add step" lines={steps} onChange={setSteps} placeholder="Simmer for 25 minutes" />

      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
      <View style={styles.save}>
        <Button label="Save recipe" onPress={save} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoActions: {
    gap: 10,
    flex: 1,
  },
  source: {
    minHeight: 150,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
  },
  displayPhoto: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  preview: {
    width: 88,
    height: 88,
    borderRadius: 18,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewLabel: {
    fontSize: 12,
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
  hint: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: -8,
  },
  error: {
    fontSize: 15,
    fontWeight: '700',
  },
  save: {
    marginTop: 8,
  },
});
