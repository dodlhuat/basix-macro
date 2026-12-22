<template>
  <div class="food page-content">
    <!-- Search bar -->
    <div class="food__search">
      <div class="input-group food__search-field">
        <AppIcon name="search" size="1.25rem" class="food__search-icon" />
        <input
          ref="searchInput"
          v-model="query"
          type="search"
          enterkeyhint="search"
          class="food__search-input"
          :placeholder="$t('food.searchPlaceholder')"
          :aria-label="$t('food.searchPlaceholder')"
          @input="search.search()"
          @search="search.search()"
        >
        <button
          v-if="query"
          type="button"
          class="button button-icon food__search-clear"
          :aria-label="$t('food.clearSearch')"
          @click="clearSearch"
        >
          <AppIcon name="close" size="1rem" />
        </button>
      </div>
    </div>

    <!-- Filter chips -->
    <div class="chips food__filters" role="group" :aria-label="$t('common.filter')">
      <button
        v-for="f in FILTERS"
        :key="f.key"
        type="button"
        class="chip clickable"
        :class="{ selected: !hasQuery && foodStore.activeFilter === f.key }"
        :aria-pressed="!hasQuery && foodStore.activeFilter === f.key"
        @click="setFilter(f.key)"
      >
        {{ f.label }}
      </button>
    </div>

    <!-- Food list and search results -->
    <FoodResults :search="search" @pick="openSheet" @create="createFood">
      <template #actions="{ item }">
        <button
          type="button"
          class="food__item-star"
          :class="{ 'food__item-star--active': item.is_favorite }"
          :aria-label="item.is_favorite ? $t('food.star.remove') : $t('food.star.add')"
          :aria-pressed="item.is_favorite"
          @click="foodStore.toggleFavorite(item.id)"
        >
          <AppIcon name="star" size="1.125rem" />
        </button>
        <button
          type="button"
          class="food__item-edit button button-icon"
          :aria-label="`${item.name} ${$t('food.editItem')}`"
          @click="navigateTo(`/food/${item.id}/edit`)"
        >
          <AppIcon name="edit" size="1.125rem" />
        </button>
      </template>

      <template #empty>
        <div class="food__empty">
          <template v-if="foodStore.activeFilter === 'favorites'">
            <AppIcon name="star" size="2.5rem" class="food__empty-icon" />
            <p class="food__empty-title">{{ $t('food.empty.favorites') }}</p>
            <i18n-t keypath="food.empty.favoritesHint" tag="p" class="food__empty-hint">
              <template #icon>
                <AppIcon name="star" size="0.9rem" class="food__empty-hint-icon" />
              </template>
            </i18n-t>
          </template>

          <template v-else-if="foodStore.activeFilter === 'recent'">
            <AppIcon name="history" size="2.5rem" class="food__empty-icon" />
            <p class="food__empty-title">{{ $t('food.empty.recent') }}</p>
            <p class="food__empty-hint">{{ $t('food.empty.recentHint') }}</p>
          </template>

          <template v-else>
            <AppIcon name="restaurant" size="2.5rem" class="food__empty-icon" />
            <p class="food__empty-title">{{ $t('food.empty.food') }}</p>
            <p class="food__empty-hint">{{ $t('food.empty.foodHint') }}</p>
            <button type="button" class="button button-primary food__empty-action" @click="navigateTo('/food/add')">
              <AppIcon name="add" size="1rem" />
              {{ $t('food.empty.addNew') }}
            </button>
          </template>
        </div>
      </template>
    </FoodResults>

  </div>

  <FloatingAction class="food__fab" :aria-label="$t('food.empty.addNew')" @click="navigateTo('/food/add')" />

  <FoodAmountSheet
    v-model:amount="sheetAmount"
    v-model:meal="sheetMeal"
    :open="sheetVisible"
    :food="selectedFood"
    :busy="isAdding"
    @close="sheetVisible = false"
    @add="handleAdd"
  />
</template>

<script setup lang="ts">
import type { FoodItem } from '../../../db'

definePageMeta({ title: 'nav.food' })

const foodStore = useFoodStore()
const diaryStore = useDiaryStore()
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// ─── Filter config ─────────────────────────────────────────────────────────────

const FILTERS = computed(() => [
  { key: 'all' as const,       label: t('food.filter.all') },
  { key: 'favorites' as const, label: t('food.filter.favorites') },
  { key: 'recent' as const,    label: t('food.filter.recent') },
])

// ─── Search ────────────────────────────────────────────────────────────────────

async function loadFiltered() {
  if (foodStore.activeFilter === 'favorites') await foodStore.loadFavorites()
  else if (foodStore.activeFilter === 'recent') await foodStore.loadRecent()
  else await foodStore.loadAll()
}

const search = useFoodSearch(loadFiltered)
const { query, hasQuery } = search
const searchInput = ref<HTMLInputElement | null>(null)

async function clearSearch() {
  await search.clear()
  searchInput.value?.focus()
}

function createFood() {
  navigateTo({ path: '/food/add', query: { name: query.value.trim() || undefined } })
}

// ─── Filter switching ──────────────────────────────────────────────────────────

async function setFilter(key: 'all' | 'favorites' | 'recent') {
  foodStore.activeFilter = key
  foodStore.searchQuery = ''
  await search.clear()
}

// ─── Quick-add bottom sheet ────────────────────────────────────────────────────

const sheetVisible = ref(false)
const selectedFood = ref<FoodItem | null>(null)
const sheetAmount = ref(100)
const isAdding = ref(false)

// Pre-fill from URL params (set by dashboard or diary/add)
const paramMeal = (route.query.meal as string) || null
const paramDate = (route.query.date as string) || null

function getDefaultMeal(): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  const h = new Date().getHours()
  if (h >= 6  && h < 11) return 'breakfast'
  if (h >= 11 && h < 15) return 'lunch'
  if (h >= 15 && h < 20) return 'dinner'
  return 'snack'
}

const sheetMeal = ref<'breakfast' | 'lunch' | 'dinner' | 'snack'>(
  (paramMeal as 'breakfast' | 'lunch' | 'dinner' | 'snack') || getDefaultMeal(),
)
const sheetDate = ref<string>(
  paramDate || toLocalDateStr(new Date()),
)

async function openSheet(food: FoodItem) {
  selectedFood.value = food
  sheetAmount.value = 100
  sheetVisible.value = true
  const lastAmount = await diaryStore.getLastAmountForFood(food.id)
  // Not over something typed or stepped in the meantime.
  if (lastAmount && sheetAmount.value === 100 && selectedFood.value?.id === food.id) sheetAmount.value = lastAmount
}

const isAmountValid = computed(() => isValidQuantity(sheetAmount.value, 9999))

async function handleAdd() {
  // `sheetVisible` swallows a second tap while the sheet slides out.
  if (!sheetVisible.value || !selectedFood.value || isAdding.value || !isAmountValid.value) return
  isAdding.value = true
  try {
    await diaryStore.addEntry({
      date:         sheetDate.value,
      meal_type:    sheetMeal.value,
      food_item_id: selectedFood.value.id,
      amount_g:     sheetAmount.value,
      food:         selectedFood.value,
    })
    sheetVisible.value = false
    // If we came from the diary flow, go back
    if (paramDate || paramMeal) {
      router.back()
    }
  } finally {
    isAdding.value = false
  }
}

// ─── Lifecycle ─────────────────────────────────────────────────────────────────

onMounted(async () => {
  await foodStore.loadAll()
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@media (prefers-reduced-motion: reduce) {
}

// ─── Layout ───────────────────────────────────────────────────────────────────

.food {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.875);
}

// ─── Search ───────────────────────────────────────────────────────────────────

.food__search {
  position: sticky;
  top: var(--app-header-height);
  z-index: 10;
  padding: calc(#{$spacing} * 0.5) 0 calc(#{$spacing} * 0.25);
  background: var(--app-page-bg);
}

.food__search-field {
  position: relative;
  display: flex;
  align-items: center;

  // Override input-group defaults for search pill
  border-radius: var(--radius-full) !important;
  overflow: hidden;
  background: var(--app-card-bg);
  border: 1px solid var(--app-input-border);
  padding: 0 calc(#{$spacing} * 0.75);
  gap: calc(#{$spacing} * 0.5);
  height: 2.5rem;

  &:focus-within {
    border-color: var(--accent-color);
    box-shadow: 0 0 0 2px var(--accent-color-tint);
  }
}

.food__search-icon {
  color: var(--secondary-text);
  flex-shrink: 0;
  font-size: var(--fs-lg);
}

.food__search-input {
  flex: 1;
  border: none;
  box-shadow: none;
  background: transparent;
  color: var(--primary-text);
  font-family: inherit;
  font-size: var(--fs-base-sm);
  outline: none;
  min-width: 0;

  // Focus ring is handled by .food__search-field :focus-within — suppress input-level styles
  &:hover,
  &:focus {
    border-color: transparent;
    box-shadow: none;
  }

  &::placeholder {
    color: var(--secondary-text);
  }

  // Remove native search cancel button
  &::-webkit-search-cancel-button { display: none; }
}

.food__search-clear {
  flex-shrink: 0;
  color: var(--secondary-text);
  padding: 0.2rem;
  margin: -0.2rem;
  transition: color $duration-fast $ease-standard;

  &:hover { color: var(--primary-text); }
}

// ─── Filter chips ─────────────────────────────────────────────────────────────

.food__filters {
  // Overrides chips row gap
  gap: calc(#{$spacing} * 0.5);
}

// ─── Food list ────────────────────────────────────────────────────────────────

.food__item-star {
  @include tap-target;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: none;
  background: transparent;
  cursor: pointer;
  border-radius: var(--radius-full);
  color: var(--secondary-text);
  transition: color $duration-base $ease-standard, transform 180ms $ease-spring;
  padding: 0;

  &--active {
    color: var(--app-star);
  }

  &:active {
    transform: scale(0.8);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }
}

.food__item-edit {
  color: var(--secondary-text);
  width: 2.75rem;
  height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  transition: color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible {
    color: var(--primary-text);
  }
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.food__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 0.5);
  padding: calc(#{$spacing} * 3) $spacing;
  text-align: center;
}

.food__empty-icon {
  color: var(--secondary-text);
  opacity: 0.4;
  margin-bottom: calc(#{$spacing} * 0.25);
}

.food__empty-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
}

.food__empty-hint {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  max-width: 22ch;
  line-height: 1.5;
}

.food__empty-hint-icon {
  color: var(--app-star);
  vertical-align: -0.15em;
}

.food__empty-action {
  margin-top: calc(#{$spacing} * 0.5);
  display: flex;
  align-items: center;
  gap: 0.4rem;
}


// ─── Global/community section ─────────────────────────────────────────────────

// ─── OFF section ──────────────────────────────────────────────────────────────

// ─── Desktop: connected list → card grid ───────────────────────────────────
// The single-column "connected list" (hairline dividers, shared rounded
// outer corners) is a mobile-idiomatic pattern that reads as a wasted,
// overly-tall column at desktop widths. At this breakpoint each item
// becomes its own independent rounded card in a responsive grid instead —
// the divider/seam background and first/last-child corner-rounding rules
// stay untouched (and unused) below $breakpoint-desktop.
@media (min-width: $breakpoint-desktop) {
  .food {
    max-width: 1080px;
  }

  .food :deep(.food-results__list) {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: calc(#{$spacing} * 0.75);
    overflow: visible;
    border: 0;
    background: transparent;
  }

  .food :deep(.food-results__item) {
    border: 1px solid var(--app-card-border);
    border-radius: var(--app-card-radius);
    overflow: hidden;
  }
}
</style>
