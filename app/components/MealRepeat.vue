<!-- Offered in an empty meal: log again what was eaten for it the day before. -->
<template>
  <button type="button" class="meal-repeat" :disabled="busy" @click="emit('repeat')">
    <AppIcon name="history" size="1.25rem" class="meal-repeat__icon" />
    <span class="meal-repeat__text">
      <span class="meal-repeat__title">{{ $t(isToday ? 'repeat.yesterday' : 'repeat.previousDay') }}</span>
      <span aria-hidden="true"> · </span>
      <span class="meal-repeat__meta">{{ $t('repeat.meta', { n: entries.length, kcal }, entries.length) }}</span>
    </span>
  </button>
</template>

<script setup lang="ts">
const props = defineProps<{
  entries: { calories_total: number }[]
  isToday: boolean
  busy: boolean
}>()

const emit = defineEmits<{ repeat: [] }>()

const kcal = computed(() => Math.round(props.entries.reduce((sum, e) => sum + e.calories_total, 0)))
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.meal-repeat {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  width: 100%;
  min-height: 2.75rem;
  margin: 0.375rem 0 0;
  padding: 0.5rem 0.85rem;
  border: 0;
  border-radius: var(--app-control-radius);
  background: var(--fill-neutral);
  color: var(--primary-text);
  font: inherit;
  font-size: var(--fs-base-sm);
  text-align: left;
  white-space: normal;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard, transform $duration-fast $ease-standard;

  &:hover:not(:disabled) { background: var(--fill-neutral-strong); }
  &:active:not(:disabled) { transform: scale(0.985); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }

  &:disabled { opacity: 0.5; }
}

.meal-repeat__icon { color: var(--app-accent-text); }

.meal-repeat__title { font-weight: 700; }

.meal-repeat__meta { font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  .meal-repeat { transition: none; }
}
</style>
