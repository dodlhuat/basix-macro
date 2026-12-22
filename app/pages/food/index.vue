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
    <div class="chips food__filters" role="tablist">
      <button
        v-for="f in FILTERS"
        :key="f.key"
        role="tab"
        class="chip clickable"
        :class="{ selected: !hasQuery && foodStore.activeFilter === f.key }"
        :aria-selected="!hasQuery && foodStore.activeFilter === f.key"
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

  <!-- FAB -->
  <Teleport to="body">
    <button
      class="food__fab app-fab"
      :aria-label="$t('food.empty.addNew')"
      @click="navigateTo('/food/add')"
    >
      <AppIcon name="add" size="1.5rem" />
    </button>
  </Teleport>

  <!-- Quick-add bottom sheet -->
  <Teleport to="body">
    <div
      class="bottom-sheet-wrapper"
      :class="{ 'is-visible': sheetVisible }"
      :inert="!sheetVisible"
    >
      <div class="bottom-sheet-backdrop" @click="closeSheet" />

      <div
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('dashboard.addEntry')"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />

        <div class="bottom-sheet-header has-divider">
          <div class="food-sheet__title-group">
            <p class="title">{{ selectedFood?.name }}</p>
            <p class="subtitle">
              {{ selectedFood ? Math.round(selectedFood.calories_per_100g) : '—' }} kcal / 100g
            </p>
          </div>
          <button
            class="close button button-icon"
            :aria-label="$t('common.close')"
            @click="closeSheet"
          >
            <AppIcon name="close" size="1.25rem" />
          </button>
        </div>

        <div class="bottom-sheet-body">

          <!-- Meal chips -->
          <div class="food-sheet__section">
            <p class="food-sheet__section-label">{{ $t('diary.sheet.meal') }}</p>
            <div class="chips">
              <button
                v-for="meal in MEALS"
                :key="meal.type"
                class="chip clickable"
                :class="{ selected: sheetMeal === meal.type }"
                @click="sheetMeal = meal.type"
              >
                {{ meal.label }}
              </button>
            </div>
          </div>

          <!-- Amount control -->
          <div class="food-sheet__section">
            <p class="food-sheet__section-label">{{ $t('diary.sheet.amount') }}</p>
            <div class="food-sheet__amount">
              <button
                class="button button-outline food-sheet__amount-btn"
                :disabled="sheetAmount <= 10"
                :aria-label="$t('diary.sheet.decrease10')"
                @click="adjustAmount(-10)"
              >
                <AppIcon name="remove" size="1rem" />
              </button>
              <div class="form-group food-sheet__amount-group">
                <div class="input-group">
                  <input
                    v-model.number="sheetAmount"
                    type="number"
                    inputmode="decimal"
                    enterkeyhint="done"
                    min="1"
                    max="9999"
                    step="1"
                    :aria-label="$t('diary.sheet.amountAria')"
                    class="food-sheet__amount-input"
                  >
                  <span class="food-sheet__amount-unit">g</span>
                </div>
              </div>
              <button
                class="button button-outline food-sheet__amount-btn"
                :aria-label="$t('diary.sheet.increase10')"
                @click="adjustAmount(10)"
              >
                <AppIcon name="add" size="1rem" />
              </button>
            </div>
          </div>

          <!-- Nutrition preview -->
          <div v-if="sheetNutrition" class="food-sheet__nutrition">
            <div class="food-sheet__nutrition-item">
              <span
                class="food-sheet__nutrition-value food-sheet__nutrition-value--kcal"
              >{{ sheetNutrition.calories }}</span>
              <span class="food-sheet__nutrition-label">kcal</span>
            </div>
            <div class="food-sheet__nutrition-item">
              <span
                class="food-sheet__nutrition-value food-sheet__nutrition-value--protein"
              >{{ sheetNutrition.protein }}g</span>
              <span class="food-sheet__nutrition-label">{{ $t('common.protein') }}</span>
            </div>
            <div class="food-sheet__nutrition-item">
              <span
                class="food-sheet__nutrition-value food-sheet__nutrition-value--carbs"
              >{{ sheetNutrition.carbs }}g</span>
              <span class="food-sheet__nutrition-label">{{ $t('common.carbs') }}</span>
            </div>
            <div class="food-sheet__nutrition-item">
              <span
                class="food-sheet__nutrition-value food-sheet__nutrition-value--fat"
              >{{ sheetNutrition.fat }}g</span>
              <span class="food-sheet__nutrition-label">{{ $t('common.fat') }}</span>
            </div>
          </div>

        </div>

        <div class="bottom-sheet-footer">
          <div class="buttons">
            <button class="button" @click="closeSheet">{{ $t('common.cancel') }}</button>
            <button
              class="button button-primary"
              :disabled="isAdding || !isAmountValid"
              @click="handleAdd"
            >
              <span v-if="isAdding" class="loading" />
              <template v-else>
                <AppIcon name="check" size="1rem" />
                {{ $t('common.add') }}
              </template>
            </button>
          </div>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../../db'

definePageMeta({ title: 'Foods' })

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

const MEALS = computed(() => [
  { type: 'breakfast' as const, label: t('meal.breakfast') },
  { type: 'lunch'     as const, label: t('meal.lunch') },
  { type: 'dinner'    as const, label: t('meal.dinner') },
  { type: 'snack'     as const, label: t('meal.snack') },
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

const sheetNutrition = computed(() => {
  if (!selectedFood.value || sheetAmount.value <= 0) return null
  const f = sheetAmount.value / 100
  return {
    calories: Math.round(selectedFood.value.calories_per_100g * f),
    protein:  +(selectedFood.value.protein_per_100g * f).toFixed(1),
    carbs:    +(selectedFood.value.carbs_per_100g * f).toFixed(1),
    fat:      +(selectedFood.value.fat_per_100g * f).toFixed(1),
  }
})

async function openSheet(food: FoodItem) {
  selectedFood.value = food
  sheetAmount.value = 100
  sheetVisible.value = true
  document.body.style.overflow = 'hidden'
  const lastAmount = await diaryStore.getLastAmountForFood(food.id)
  if (lastAmount && selectedFood.value?.id === food.id) sheetAmount.value = lastAmount
}

function closeSheet() {
  sheetVisible.value = false
  document.body.style.overflow = ''
  setTimeout(() => { selectedFood.value = null }, 420)
}

function adjustAmount(delta: number) {
  sheetAmount.value = Math.max(1, (sheetAmount.value || 0) + delta)
}

const isAmountValid = computed(() => isValidQuantity(sheetAmount.value, 9999))

async function handleAdd() {
  if (!selectedFood.value || isAdding.value || !isAmountValid.value) return
  isAdding.value = true
  try {
    await diaryStore.addEntry({
      date:         sheetDate.value,
      meal_type:    sheetMeal.value,
      food_item_id: selectedFood.value.id,
      amount_g:     sheetAmount.value,
      food:         selectedFood.value,
    })
    closeSheet()
    // If we came from the diary flow, go back
    if (paramDate || paramMeal) {
      router.back()
    }
  } finally {
    isAdding.value = false
  }
}

// ─── Keyboard handler ──────────────────────────────────────────────────────────

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && sheetVisible.value) closeSheet()
}

// ─── Lifecycle ─────────────────────────────────────────────────────────────────

onMounted(async () => {
  await foodStore.loadAll()
  window.addEventListener('keydown', onKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@keyframes fabPop {
  0%   { opacity: 0; transform: scale(0.6); }
  70%  { transform: scale(1.08); }
  100% { opacity: 1; transform: scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .food__fab {
    animation: none !important;
  }
}

// ─── Layout ───────────────────────────────────────────────────────────────────

.food {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.875);
  padding-bottom: calc(#{$spacing} * 4 + 3.5rem);
}

// ─── Search ───────────────────────────────────────────────────────────────────

.food__search {
  position: sticky;
  top: var(--app-header-height);
  z-index: 10;
  padding: calc(#{$spacing} * 0.5) 0 calc(#{$spacing} * 0.25);
  background: var(--background);
}

.food__search-field {
  position: relative;
  display: flex;
  align-items: center;

  // Override input-group defaults for search pill
  border-radius: var(--radius-full) !important;
  overflow: hidden;
  background: var(--primary-bg);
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

// ─── FAB ──────────────────────────────────────────────────────────────────────

.food__fab {
  position: fixed;
  right: 1.25rem;
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--accent-color);
  color: var(--on-accent);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.18),
    0 1px 4px rgba(0, 0, 0, 0.12);
  animation: fabPop 400ms $ease-out-soft 200ms both;
  transition: transform $duration-base $ease-standard, box-shadow $duration-base $ease-standard;
  z-index: 7;

  &:hover,
  &:focus-visible {
    transform: scale(1.08);
    box-shadow:
      0 6px 20px rgba(0, 0, 0, 0.22),
      0 2px 6px rgba(0, 0, 0, 0.14);
  }

  &:active {
    transform: scale(0.96);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 3px;
  }
}

// ─── Quick-add sheet content ──────────────────────────────────────────────────

.food-sheet__title-group {
  flex: 1;
  min-width: 0;

  .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.food-sheet__section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: $spacing;
}

.food-sheet__section-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
}

.food-sheet__amount {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.food-sheet__amount-btn {
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
}

.food-sheet__amount-group {
  flex: 1;
  margin: 0;

  .input-group {
    display: flex;
    align-items: center;
  }
}

.food-sheet__amount-input {
  flex: 1;
  text-align: center;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.food-sheet__amount-unit {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  padding-right: calc(#{$spacing} * 0.5);
  flex-shrink: 0;
}

.food-sheet__nutrition {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(#{$spacing} * 0.5);
  background: var(--secondary-background);
  border-radius: var(--radius-lg);
  padding: calc(#{$spacing} * 0.875);
  margin-bottom: calc(#{$spacing} * 0.5);
}

.food-sheet__nutrition-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.food-sheet__nutrition-value {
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

.food-sheet__nutrition-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-align: center;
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
    background: transparent;
  }

  .food :deep(.food-results__item) {
    border-radius: var(--radius-lg);
    overflow: hidden;
    box-shadow: $shadow;
  }
}
</style>
