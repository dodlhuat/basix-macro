<!-- Calories and macros of the amount being entered. -->
<template>
  <div class="nutrition-preview">
    <div class="nutrition-preview__item">
      <span class="nutrition-preview__value" :class="{ 'nutrition-preview__value--kcal': !plainCalories }">{{ formatNumber(calories, locale) }}</span>
      <span class="nutrition-preview__label">kcal</span>
    </div>
    <div class="nutrition-preview__item">
      <span class="nutrition-preview__value nutrition-preview__value--protein">{{ formatGrams(protein, locale) }}</span>
      <span class="nutrition-preview__label">{{ $t('common.protein') }}</span>
    </div>
    <div class="nutrition-preview__item">
      <span class="nutrition-preview__value nutrition-preview__value--carbs">{{ formatGrams(carbs, locale) }}</span>
      <span class="nutrition-preview__label">{{ $t(shortCarbs ? 'common.carbsShort' : 'common.carbs') }}</span>
    </div>
    <div class="nutrition-preview__item">
      <span class="nutrition-preview__value nutrition-preview__value--fat">{{ formatGrams(fat, locale) }}</span>
      <span class="nutrition-preview__label">{{ $t('common.fat') }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  calories: number
  protein: number
  carbs: number
  fat: number
  shortCarbs?: boolean
  plainCalories?: boolean
}>()

const { locale } = useI18n()
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.nutrition-preview {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(#{$spacing} * 0.5);
  background: var(--app-inset-bg);
  border-radius: var(--app-card-radius);
  padding: calc(#{$spacing} * 0.875);
  margin-bottom: calc(#{$spacing} * 0.5);
}

.nutrition-preview__item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.nutrition-preview__value {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  line-height: 1.1;

  &--kcal    { color: var(--macro-calories-text); }
  &--protein { color: var(--macro-protein-text); }
  &--carbs   { color: var(--macro-carbs-text); }
  &--fat     { color: var(--macro-fat-text); }
}

.nutrition-preview__label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-align: center;
}
</style>
