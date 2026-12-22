<!--
  Food list and search results for every place that picks a food: own foods, community
  foods and Open Food Facts, plus the "no hits" and "online search unreachable" states.
-->
<template>
  <div class="food-results">
    <p v-if="state.hasQuery && state.onlineFailed" class="food-results__notice" role="status">
      <AppIcon name="cloud_off" size="1.125rem" />
      <span>{{ $t('foodSearch.offline') }}</span>
    </p>

    <ul v-if="foodStore.items.length" class="food-results__list" role="list" :aria-label="$t('food.listLabel')">
      <li
        v-for="(item, idx) in foodStore.items"
        :key="item.id"
        class="food-results__item"
        :style="{ animationDelay: `${Math.min(idx, 9) * 35}ms` }"
      >
        <button type="button" class="food-results__main" @click="emit('pick', item)">
          <span class="food-results__body">
            <span class="food-results__name">{{ item.name }}</span>
            <span v-if="item.brand" class="food-results__brand">{{ item.brand }}</span>
          </span>
          <span class="food-results__energy">
            <span class="food-results__kcal">{{ Math.round(item.calories_per_100g) }}</span>
            <span class="food-results__unit">kcal</span>
          </span>
          <AppIcon v-if="!$slots.actions" name="chevron_right" size="1.125rem" class="food-results__arrow" />
        </button>
        <slot name="actions" :item="item" />
      </li>
    </ul>

    <slot v-else-if="!state.hasQuery" name="empty" />

    <section v-for="group in onlineGroups" :key="group.key" class="food-results__group">
      <h2 class="food-results__heading" :class="`food-results__heading--${group.key}`">
        <AppIcon :name="group.icon" size="0.875rem" />
        {{ group.label }}
      </h2>
      <ul class="food-results__list" role="list">
        <li v-for="hit in group.hits" :key="hit.key" class="food-results__item">
          <button type="button" class="food-results__main" :disabled="isSaving" @click="pickOnline(hit)">
            <span class="food-results__body">
              <span class="food-results__name">{{ hit.name }}</span>
              <span v-if="hit.brand" class="food-results__brand">{{ hit.brand }}</span>
            </span>
            <span class="food-results__energy">
              <span class="food-results__kcal">{{ Math.round(hit.calories_per_100g) }}</span>
              <span class="food-results__unit">kcal</span>
            </span>
            <AppIcon name="add" size="1.125rem" class="food-results__add" />
          </button>
        </li>
      </ul>
    </section>

    <p v-if="state.hasQuery && state.isOnlineLoading" class="food-results__loading" role="status">
      <span class="loading food-results__spinner" aria-hidden="true" />
      {{ $t('common.searchOnline') }}
    </p>

    <div v-if="state.isEmpty" class="food-results__none">
      <AppIcon name="search_off" size="2rem" class="food-results__none-icon" />
      <p class="food-results__none-title" role="status">{{ $t('foodSearch.noHits', { query: state.query.trim() }) }}</p>
      <button type="button" class="button button-primary food-results__create" @click="emit('create')">
        <AppIcon name="add" size="1rem" />
        {{ $t('foodSearch.create') }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../db'
import type { OnlineFood, useFoodSearch } from '../composables/useFoodSearch'

const props = defineProps<{ search: ReturnType<typeof useFoodSearch> }>()

const emit = defineEmits<{
  pick: [food: FoodItem]
  create: []
}>()

const foodStore = useFoodStore()
const { t } = useI18n()
// The composable hands out refs; reactive() unwraps them for the template.
const state = reactive(props.search)

const onlineGroups = computed(() => [
  { key: 'community', icon: 'verified', label: t('food.global.header'), hits: state.community },
  { key: 'off', icon: 'public', label: 'Open Food Facts', hits: state.openFoodFacts },
].filter(group => group.hits.length))

const isSaving = ref(false)

async function pickOnline(hit: OnlineFood) {
  if (isSaving.value) return
  isSaving.value = true
  try {
    emit('pick', await state.saveOnlineFood(hit))
  }
  finally {
    isSaving.value = false
  }
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.food-results {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.875);

  &:empty { display: none; }
}

.food-results__notice {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.65rem 0.85rem;
  border-radius: var(--radius-lg);
  background: var(--fill-neutral);
  font-size: var(--fs-sm);
  line-height: 1.4;
  color: var(--primary-text);
}

.food-results__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 1px;
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--divider);
}

.food-results__item {
  list-style: none;
  display: flex;
  align-items: center;
  background: var(--primary-bg);
  animation: food-results-in 400ms $ease-out-soft both;

  > :deep(:last-child:not(.food-results__main)) { margin-right: 0.5rem; }
}

.food-results__main {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: $spacing;
  min-height: 3.25rem;
  margin: 0;
  padding: calc(#{$spacing} * 0.75) $spacing;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  text-align: left;
  white-space: normal;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard;

  &:hover:not(:disabled) { background: var(--hover); }
  &:active:not(:disabled) { background: var(--fill-neutral); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
  }
}

.food-results__body {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.food-results__name,
.food-results__brand {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.food-results__name {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  letter-spacing: -0.01em;
}

.food-results__brand {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

.food-results__energy {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  flex-shrink: 0;
  min-width: 3rem;
}

.food-results__kcal {
  font-size: var(--fs-base);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.food-results__unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  line-height: 1;
}

.food-results__arrow {
  flex-shrink: 0;
  color: var(--secondary-text);
  margin-left: calc(#{$spacing} * -0.5);
}

.food-results__add {
  flex-shrink: 0;
  color: var(--app-accent-text);
  margin-left: calc(#{$spacing} * -0.5);
}

.food-results__group {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
}

.food-results__heading {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin: 0;
  padding: 0 calc(#{$spacing} * 0.25);
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);

  &--community { color: var(--app-accent-text); }
}

.food-results__loading {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  padding: 0 calc(#{$spacing} * 0.25);
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
}

.food-results__spinner {
  width: 1rem;
  height: 1rem;
  border-width: 2px;
  flex-shrink: 0;
}

.food-results__none {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  padding: calc(#{$spacing} * 1.5) 0;
  text-align: center;
}

.food-results__none-icon { color: var(--secondary-text); }

.food-results__none-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  overflow-wrap: anywhere;
}

.food-results__create {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  min-height: 2.75rem;
}

@keyframes food-results-in {
  from { opacity: 0; transform: translateY(10px); }
  to   { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .food-results__item { animation: none; }
}
</style>
