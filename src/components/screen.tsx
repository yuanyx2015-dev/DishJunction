import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edges } from 'react-native-safe-area-context';

import { BottomTabInset } from '@/constants/theme';
import { usePalette } from '@/hooks/use-palette';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  tab?: boolean;
};

export function Screen({ children, scroll = false, tab = false }: ScreenProps) {
  const palette = usePalette();
  const edges: Edges = tab ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom'];
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.content, tab && styles.tabContent]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.content, styles.fill]}>{children}</View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: palette.background }]}>
      <SafeAreaView edges={edges} style={styles.fill}>
        {body}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 16,
  },
  tabContent: {
    paddingBottom: BottomTabInset + 36,
  },
});
