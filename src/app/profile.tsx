import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { Button } from '@/components/button';
import { Screen } from '@/components/screen';
import { SectionHeading } from '@/components/section-heading';
import { useKitchen } from '@/context/kitchen-context';
import { useProfile } from '@/context/profile-context';
import { usePalette } from '@/hooks/use-palette';
import type { Retention, ThemeRoles } from '@/lib/types';
import { THEME_FIELDS } from '@/lib/types';

export default function ProfileScreen() {
  const colors = usePalette();
  const profile = useProfile();
  const kitchen = useKitchen();
  const [customDays, setCustomDays] = useState(
    profile.retention.kind === 'age' && profile.retention.days !== 7 && profile.retention.days !== 30
      ? String(profile.retention.days)
      : '',
  );
  const [daysError, setDaysError] = useState<string | null>(null);

  function choose(retention: Retention) {
    setDaysError(null);
    profile.setRetention(retention);
    kitchen.applyRetention(retention);
  }

  function chooseCustom() {
    const days = Number(customDays);
    if (!Number.isInteger(days) || days < 1) {
      setDaysError('Enter a whole number of days, at least 1.');
      return;
    }
    choose({ kind: 'age', days });
  }

  const age = profile.retention.kind === 'age' ? profile.retention.days : null;

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title="Profile" />

      <SectionHeading detail="How long a combination stays if you do not open it." title="Combined recipes" />
      <Choice active={age === 7} colors={colors} label="Keep for 7 days" onPress={() => choose({ kind: 'age', days: 7 })} />
      <Choice active={age === 30} colors={colors} label="Keep for 30 days" onPress={() => choose({ kind: 'age', days: 30 })} />
      <View style={styles.custom}>
        <TextInput
          keyboardType="number-pad"
          onChangeText={setCustomDays}
          placeholder="Custom days"
          placeholderTextColor={colors.fieldHint}
          style={[styles.input, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
          value={customDays}
        />
        <Button label="Use custom days" onPress={chooseCustom} variant="secondary" />
      </View>
      {daysError ? <Text style={[styles.error, { color: colors.error }]}>{daysError}</Text> : null}
      <Choice
        active={profile.retention.kind === 'ephemeral'}
        colors={colors}
        label="Delete after each use and hide the tab"
        onPress={() => choose({ kind: 'ephemeral' })}
      />

      <SectionHeading detail="Every color in the app comes from this list." title="Colors" />
      {THEME_FIELDS.map((field) => (
        <ColorRow
          key={`${field.key}-${colors[field.key]}`}
          label={field.label}
          onCommit={(value) => profile.setColor(field.key, value)}
          value={colors[field.key]}
        />
      ))}
      {profile.customized ? <Button label="Use device colors" onPress={profile.resetColors} variant="secondary" /> : null}
    </Screen>
  );
}

function Choice({
  label,
  active,
  onPress,
  colors,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  colors: ThemeRoles;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      <Text style={[styles.choice, { color: active ? colors.buttonPressed : colors.body }]}>{label}</Text>
    </Pressable>
  );
}

function ColorRow({ label, value, onCommit }: { label: string; value: string; onCommit: (value: string) => void }) {
  const colors = usePalette();
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);

  function commit() {
    const next = text.trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(next)) {
      setError('Use a color like #FF4D3A.');
      setText(value);
      return;
    }
    setError(null);
    onCommit(next);
  }

  return (
    <View style={styles.color}>
      <Text style={[styles.colorLabel, { color: colors.heading }]}>{label}</Text>
      <View style={styles.colorRow}>
        <View style={[styles.swatch, { backgroundColor: value, borderColor: colors.line }]} />
        <TextInput
          autoCapitalize="characters"
          onBlur={commit}
          onChangeText={setText}
          onSubmitEditing={commit}
          placeholder="#000000"
          placeholderTextColor={colors.fieldHint}
          style={[styles.hex, { color: colors.fieldText, backgroundColor: colors.card, borderColor: colors.line }]}
          value={text}
        />
      </View>
      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: {
    fontSize: 17,
    fontWeight: '700',
  },
  custom: {
    gap: 10,
  },
  input: {
    borderRadius: 18,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 14,
    fontSize: 16,
  },
  error: {
    fontSize: 14,
    fontWeight: '700',
  },
  color: {
    gap: 6,
  },
  colorLabel: {
    fontSize: 15,
    fontWeight: '800',
  },
  colorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  hex: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
  },
});
