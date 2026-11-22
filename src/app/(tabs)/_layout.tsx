import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';

import { Palette } from '@/constants/palette';

export default function TabLayout() {
  const colors = useColorScheme() === 'dark' ? Palette.dark : Palette.light;
  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.sun}
      tintColor={colors.accent}
      labelStyle={{ selected: { color: colors.accent } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Tonight</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="fork.knife" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="recipes">
        <NativeTabs.Trigger.Label>Recipes</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="book.closed" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
