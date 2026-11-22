import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { usePalette } from '@/hooks/use-palette';

export function MissingAmountMark() {
  const palette = usePalette();
  const shift = useSharedValue(0);

  useEffect(() => {
    shift.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [shift]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 + shift.value * 6 }],
  }));

  return (
    <Animated.Text accessibilityLabel="No amount" style={[styles.mark, motion, { color: palette.missing }]}>
      !
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  mark: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 18,
  },
});
