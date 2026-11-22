import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BackBar } from '@/components/back-bar';
import { DishChip } from '@/components/dish-chip';
import { MissingAmountMark } from '@/components/missing-amount-mark';
import { Screen } from '@/components/screen';
import { SectionHeading } from '@/components/section-heading';
import { dishColor } from '@/constants/palette';
import { useKitchen } from '@/context/kitchen-context';
import { usePalette } from '@/hooks/use-palette';
import { buildCookPlan, formatClock, hasMeasurement } from '@/lib/plan';

export default function CookScreen() {
  const palette = usePalette();
  const kitchen = useKitchen();
  const plan = buildCookPlan(kitchen.tonight);
  const colorFor = (recipeId: string) => {
    const index = kitchen.tonight.findIndex((recipe) => recipe.id === recipeId);
    return dishColor(index < 0 ? 0 : index);
  };

  return (
    <Screen scroll>
      <BackBar onBack={() => router.back()} title="The board" />
      <Text style={[styles.motto, { color: palette.accent }]}>Dinner, in sync.</Text>

      {kitchen.tonight.length === 0 ? (
        <Text style={[styles.body, { color: palette.muted }]}>Add a dish to tonight before cooking.</Text>
      ) : (
        <>
          <View style={[styles.clock, { backgroundColor: palette.accent }]}>
            <Text style={styles.clockLabel}>Ready in</Text>
            <Text style={styles.clockTime}>{formatClock(plan.totalMinutes)}</Text>
            <View style={styles.finishList}>
              {plan.dishes.map((dish) => (
                <Text key={dish.id} style={styles.finish}>
                  {dish.title} · {formatClock(dish.end)}
                </Text>
              ))}
            </View>
          </View>

          <SectionHeading
            detail="Same items are combined. Anything used by more than one dish is marked Once."
            title="Ingredients"
          />
          <View style={styles.list}>
            {plan.ingredients.map((ingredient, index) => {
              const shared = ingredient.dishes.length > 1;
              return (
                <View key={`${ingredient.label}-${index}`} style={[styles.card, { backgroundColor: palette.card, borderColor: palette.line }]}>
                  <View style={styles.cardTop}>
                    <View style={styles.labelRow}>
                      <Text style={[styles.item, { color: palette.text }]}>{ingredient.label}</Text>
                      {hasMeasurement(ingredient.label) ? null : <MissingAmountMark />}
                    </View>
                    {shared ? <Text style={[styles.once, { color: palette.herb }]}>Once</Text> : null}
                  </View>
                  <View style={styles.chips}>
                    {ingredient.dishes.map((dish) => (
                      <DishChip color={colorFor(dish.id)} key={dish.id} label={dish.title} />
                    ))}
                  </View>
                </View>
              );
            })}
          </View>

          <SectionHeading
            detail="Long waits start first. Only one hands-on step happens at a time."
            title="Steps"
          />
          <View style={styles.list}>
            {plan.steps.length === 0 ? (
              <Text style={[styles.body, { color: palette.muted }]}>These dishes don’t have steps yet.</Text>
            ) : (
              plan.steps.map((step) => (
                <View key={step.id} style={[styles.card, { backgroundColor: palette.card, borderColor: palette.line }]}>
                  <View style={styles.cardTop}>
                    <DishChip color={colorFor(step.recipeId)} label={step.recipeTitle} />
                    <Text style={[styles.when, { color: palette.muted }]}>Start at {formatClock(step.start)}</Text>
                  </View>
                  <Text style={[styles.item, { color: palette.text }]}>{step.text}</Text>
                  <Text style={[styles.meta, { color: step.kind === 'wait' ? palette.herb : palette.accent }]}>
                    {step.kind === 'wait' ? 'Waiting' : 'Hands on'} · {step.stated ? formatClock(step.minutes) : `about ${formatClock(step.minutes)}`}
                  </Text>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  motto: {
    fontSize: 18,
    fontWeight: '800',
    marginTop: -8,
  },
  body: {
    fontSize: 16,
    lineHeight: 23,
  },
  clock: {
    borderRadius: 28,
    padding: 20,
    gap: 4,
  },
  clockLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  clockTime: {
    color: '#FFFFFF',
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  finishList: {
    marginTop: 8,
    gap: 2,
  },
  finish: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  list: {
    gap: 10,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    gap: 8,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  labelRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  item: {
    flex: 1,
    fontSize: 16,
    lineHeight: 23,
    fontWeight: '600',
  },
  once: {
    fontSize: 13,
    fontWeight: '800',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  when: {
    fontSize: 13,
    fontWeight: '700',
  },
  meta: {
    fontSize: 13,
    fontWeight: '800',
  },
});
