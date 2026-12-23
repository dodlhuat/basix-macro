<!--
  Protein, carbs and fat of the day in grams against their goals, also beyond them.
  Desktop: the card is as tall as its neighbours, so the three share the height, with
  larger values and what is still left.
-->
<template>
  <section class="macro-bars app-card" :aria-label="$t('day.macrosLabel')" :aria-busy="loading">
    <template v-if="loading">
      <div v-for="n in 3" :key="n" class="macro-bars__macro">
        <span class="skeleton-text macro-bars__skel-label" />
        <div class="skeleton macro-bars__skel-bar" />
      </div>
    </template>

    <template v-else>
      <div v-for="macro in macros" :key="macro.key" class="macro-bars__macro">
        <div class="macro-bars__header">
          <span class="macro-bars__dot" :class="`macro-bars__dot--${macro.key}`" aria-hidden="true" />
          <span class="macro-bars__label">{{ macro.label }}</span>
          <span class="macro-bars__value">
            {{ macro.value }}<span class="macro-bars__goal">{{ macro.rest }}</span>
          </span>
        </div>
        <div
          class="progress macro-bars__bar"
          role="progressbar"
          :aria-label="macro.label"
          aria-valuemin="0"
          :aria-valuemax="Math.max(macro.goal, macro.current)"
          :aria-valuenow="macro.current"
          :aria-valuetext="macro.valueText"
        >
          <div class="progress-bar" :class="`macro-bars__fill--${macro.key}`" :style="{ '--fill': macro.percent + '%' }" />
          <!-- Over goal the bar stands for what was eaten; this marks where the goal was -->
          <div v-if="macro.over > 0" class="macro-bars__marker" :style="{ '--goal': macro.goalAt + '%' }" />
        </div>
        <p v-if="macro.over > 0" class="macro-bars__note">{{ $t('day.macroOver', { n: macro.over }) }}</p>
        <p v-else class="macro-bars__note macro-bars__note--left">{{ $t('day.macroLeft', { n: -macro.over }) }}</p>
      </div>
    </template>
  </section>
</template>

<script setup lang="ts">
defineProps<{ loading: boolean }>()

const diaryStore = useDiaryStore()
const userStore = useUserStore()
const { t, locale } = useI18n()

const macros = computed(() => [
  { key: 'protein', current: diaryStore.totalProtein, goal: userStore.user?.protein_goal_g ?? 150 },
  { key: 'carbs', current: diaryStore.totalCarbs, goal: userStore.user?.carbs_goal_g ?? 250 },
  { key: 'fat', current: diaryStore.totalFat, goal: userStore.user?.fat_goal_g ?? 65 },
].map((macro) => {
  const current = Math.round(macro.current)
  const scale = Math.max(macro.goal, current) || 1
  const over = current - macro.goal
  const text = formatOfGoal(current, macro.goal, 'g', locale.value)
  // The eaten amount stands out; goal and unit follow it quietly.
  const value = formatNumber(current, locale.value)
  return {
    ...macro,
    current,
    value,
    rest: text.slice(value.length),
    over,
    label: t(`common.${macro.key}`),
    percent: (current / scale) * 100,
    goalAt: (macro.goal / scale) * 100,
    valueText: over > 0 ? `${text}, ${t('day.macroOver', { n: over })}` : text,
  }
}))
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.macro-bars {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: calc(#{$spacing} * 0.9);
  padding: var(--app-card-pad);
  animation: fadeSlideUp 500ms $ease-out-soft 80ms both;
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

.macro-bars__macro {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.macro-bars__header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.macro-bars__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-full);
  flex-shrink: 0;

  &--protein { background: var(--macro-protein); }
  &--carbs { background: var(--macro-carbs); }
  &--fat { background: var(--macro-fat); }
}

.macro-bars__label {
  flex: 1;
  font-size: var(--fs-base-sm);
  font-weight: 500;
  color: var(--primary-text);
}

.macro-bars__value {
  font-size: var(--fs-base-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--primary-text);
}

.macro-bars__goal {
  font-weight: 400;
  color: var(--secondary-text);
}

.macro-bars__bar {
  position: relative;
  height: 0.375rem;
  overflow: hidden;
  border-radius: var(--radius-full);

  .progress-bar {
    width: var(--fill);
    border-radius: var(--radius-full);
    transition: width 700ms $ease-out-soft 100ms;
  }
}

.macro-bars__fill--protein { background-color: var(--macro-protein); }
.macro-bars__fill--carbs { background-color: var(--macro-carbs); }
.macro-bars__fill--fat { background-color: var(--macro-fat); }

// A gap in the bar with a dark tick: visible on every macro colour, light and dark.
.macro-bars__marker {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--goal);
  width: 2px;
  margin-left: -1px;
  background: var(--primary-text);
  box-shadow: 0 0 0 2px var(--app-card-bg);
}

.macro-bars__note {
  margin: 0;
  font-size: var(--fs-xs);
  font-weight: 600;
  text-align: right;
  color: var(--secondary-text);
}

// Phones only say when a goal is passed.
.macro-bars__note--left {
  display: none;
}

.macro-bars__skel-label {
  width: 45%;
}

.macro-bars__skel-bar {
  width: 100%;
  height: 0.375rem;
}

@media (min-width: $breakpoint-desktop) {
  .macro-bars {
    gap: 0;
  }

  // Equal thirds, set apart by hairlines.
  .macro-bars__macro {
    flex: 1;
    justify-content: center;
    gap: 0.5rem;

    & + & {
      border-top: 1px solid var(--app-card-border);
    }
  }

  .macro-bars__header {
    align-items: baseline;
  }

  .macro-bars__dot {
    align-self: center;
  }

  .macro-bars__label {
    font-size: var(--fs-base);
    font-weight: 600;
  }

  .macro-bars__value {
    font-size: var(--fs-2xl);
    line-height: 1.1;
    letter-spacing: -0.02em;
    white-space: nowrap;
  }

  .macro-bars__goal {
    font-size: var(--fs-base-sm);
    letter-spacing: 0;
  }

  .macro-bars__bar,
  .macro-bars__skel-bar {
    height: 0.75rem; // as the calorie bar next to it
  }

  .macro-bars__note--left {
    display: block;
  }
}

@media (prefers-reduced-motion: reduce) {
  .macro-bars,
  .skeleton,
  .skeleton-text {
    animation: none !important;
  }

  .macro-bars__bar .progress-bar {
    transition: none;
  }
}
</style>
