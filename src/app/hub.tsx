import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CombinedPanel } from '@/components/combined-panel';
import { HomePanel } from '@/components/home-panel';
import { RecipesPanel } from '@/components/recipes-panel';
import { useProfile } from '@/context/profile-context';
import { usePalette } from '@/hooks/use-palette';

type Page = 'home' | 'recipes' | 'combined';

const LABELS: Record<Page, string> = {
  home: 'Home',
  recipes: 'Recipes',
  combined: 'Combined',
};

export default function HubScreen() {
  const colors = usePalette();
  const { retention } = useProfile();
  const insets = useSafeAreaInsets();
  const showCombined = retention.kind !== 'ephemeral';
  const pages: Page[] = showCombined ? ['home', 'recipes', 'combined'] : ['home', 'recipes'];
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const progress = useSharedValue(0);

  if (page > pages.length - 1) {
    setPage(pages.length - 1);
  }

  useEffect(() => {
    progress.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
  }, [progress]);

  useEffect(() => {
    if (frame.width === 0) {
      return;
    }
    scrollRef.current?.scrollTo({ x: page * frame.width, animated: false });
  }, [page, frame.width]);

  const entrance = useAnimatedStyle(() => ({
    flex: 1,
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * 18 }],
  }));

  function go(index: number) {
    if (frame.width === 0) {
      return;
    }
    scrollRef.current?.scrollTo({ x: index * frame.width, animated: true });
    setPage(index);
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <Animated.View style={entrance}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.fill}>
          <View
            style={styles.fill}
            onLayout={(event) => {
              setFrame({
                width: event.nativeEvent.layout.width,
                height: event.nativeEvent.layout.height,
              });
            }}>
            {frame.width > 0 ? (
              <ScrollView
                horizontal
                nestedScrollEnabled
                onMomentumScrollEnd={(event) => {
                  const index = Math.round(event.nativeEvent.contentOffset.x / frame.width);
                  setPage(Math.min(Math.max(index, 0), pages.length - 1));
                }}
                pagingEnabled
                ref={scrollRef}
                showsHorizontalScrollIndicator={false}
                style={{ width: frame.width, height: frame.height }}>
                {pages.map((name) => (
                  <View key={name} style={{ width: frame.width, height: frame.height }}>
                    {name === 'home' ? <HomePanel /> : null}
                    {name === 'recipes' ? <RecipesPanel /> : null}
                    {name === 'combined' ? <CombinedPanel /> : null}
                  </View>
                ))}
              </ScrollView>
            ) : null}
          </View>
          <View style={[styles.tabs, { borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 10) }]}>
            {pages.map((name, index) => {
              const active = page === index;
              return (
                <Pressable accessibilityRole="tab" key={name} onPress={() => go(index)} style={styles.tab}>
                  <View style={[styles.mark, { backgroundColor: active ? colors.buttonPressed : colors.background }]} />
                  <Text style={[styles.tabLabel, { color: active ? colors.buttonPressed : colors.fieldHint }]}>{LABELS[name]}</Text>
                </Pressable>
              );
            })}
          </View>
        </SafeAreaView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  tabs: {
    borderTopWidth: 1,
    flexDirection: 'row',
    paddingTop: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    minHeight: 44,
  },
  mark: {
    height: 3,
    width: 28,
    borderRadius: 2,
  },
  tabLabel: {
    fontSize: 13,
    fontWeight: '800',
  },
});
