<!-- Water of the day: total, quick amounts, and the sheet with every entry. -->
<template>
  <section class="water-card app-card" :aria-label="$t('day.waterLabel')" :aria-busy="loading">
    <template v-if="loading">
      <span class="skeleton-text water-card__skel-title" />
      <div class="skeleton water-card__skel-bar" />
    </template>

    <template v-else>
      <button
        type="button"
        class="water-card__open"
        :aria-label="$t('water.open', { total, goal })"
        aria-haspopup="dialog"
        @click="sheetOpen = true"
      >
        <AppIcon name="water_drop" class="water-card__icon" />
        <span class="water-card__title">{{ $t('dashboard.water') }}</span>
        <span class="water-card__amount">{{ total }}<span class="water-card__unit">ml</span></span>
        <span class="water-card__goal">/ {{ goal }} ml</span>
        <AppIcon name="chevron_right" size="1.125rem" class="water-card__chevron" />
      </button>

      <div
        class="progress water-card__progress"
        role="progressbar"
        :aria-label="$t('day.waterProgress')"
        aria-valuemin="0"
        :aria-valuemax="goal"
        :aria-valuenow="Math.min(total, goal)"
        :aria-valuetext="`${total} / ${goal} ml`"
      >
        <div class="progress-bar accent" :style="{ '--fill': Math.min(100, (total / goal) * 100) + '%' }" />
      </div>

      <div class="water-card__actions">
        <button
          v-for="amount in WATER_AMOUNTS"
          :key="amount"
          type="button"
          class="water-card__add"
          :aria-label="$t('common.waterAdd', { amount: `${amount} ml` })"
          @click="addWater(amount, date)"
        >
          +{{ amount }}<span class="water-card__add-unit">ml</span>
        </button>
      </div>
    </template>
  </section>

  <WaterSheet :open="sheetOpen" :date="date" :goal="goal" @close="sheetOpen = false" />
</template>

<script setup lang="ts">
defineProps<{ date: string, loading: boolean }>()

const diaryStore = useDiaryStore()
const userStore = useUserStore()
const { addWater } = useWaterLog()

const total = computed(() => diaryStore.totalWater)
const goal = computed(() => userStore.user?.water_goal_ml || 2000)
const sheetOpen = ref(false)

defineExpose({ open: () => { sheetOpen.value = true } })
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.water-card {
  padding: $spacing calc(#{$spacing} * 1.25);
  animation: fadeSlideUp 500ms $ease-out-soft 160ms both;
}

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

.water-card__open {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.75rem;
  margin: 0 0 calc(#{$spacing} * 0.25);
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  text-align: left;
  white-space: normal;
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

.water-card__icon {
  color: var(--water-color-text);
  flex-shrink: 0;
}

.water-card__title {
  flex: 1;
  font-size: var(--fs-base-sm);
  font-weight: 600;
}

.water-card__amount {
  font-size: var(--fs-base-sm);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.water-card__unit {
  margin-left: 1px;
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

.water-card__goal {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

.water-card__chevron {
  color: var(--secondary-text);
}

.water-card__progress {
  height: 0.375rem;
  margin-bottom: calc(#{$spacing} * 0.875);
  overflow: hidden;
  border-radius: var(--radius-full);

  .progress-bar {
    width: var(--fill);
    transition: width 700ms $ease-out-soft 200ms;
  }
}

.water-card__actions {
  display: flex;
  gap: 0.375rem;
}

.water-card__add {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-width: 0;
  min-height: 2.75rem;
  margin: 0;
  padding: 0.25rem 0;
  border: 0;
  border-radius: var(--radius-md);
  background: var(--fill-neutral);
  color: var(--primary-text);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard, transform $duration-fast $ease-standard;

  &:hover:not(:disabled) { background: var(--fill-neutral-strong); }
  &:active:not(:disabled) { transform: scale(0.95); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

.water-card__add-unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

.water-card__skel-title {
  display: block;
  width: 35%;
}

.water-card__skel-bar {
  width: 100%;
  height: 0.375rem;
  margin-top: calc(#{$spacing} * 0.875);
}

@media (prefers-reduced-motion: reduce) {
  .water-card,
  .skeleton,
  .skeleton-text {
    animation: none !important;
  }

  .water-card__progress .progress-bar,
  .water-card__add {
    transition: none;
  }
}
</style>
