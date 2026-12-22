<template>
  <div class="diary-add page-content" :class="{ 'diary-add--with-summary': summary.count }">

    <!-- Page header -->
    <div class="diary-add__header">
      <button
        type="button"
        class="button button-icon diary-add__back"
        :aria-label="$t('common.back')"
        @click="leave"
      >
        <AppIcon name="arrow_back" size="1.25rem" />
      </button>
      <div class="diary-add__title-group">
        <h1 class="diary-add__title">{{ $t('diary.title') }}</h1>
        <p class="diary-add__subtitle">{{ mealLabel }} · {{ formattedDate }}</p>
      </div>
    </div>

    <!-- Search bar -->
    <div class="diary-add__search">
      <div class="input-group diary-add__search-field">
        <AppIcon name="search" size="1.25rem" class="diary-add__search-icon" />
        <input
          ref="searchInput"
          v-model="query"
          type="search"
          enterkeyhint="search"
          class="diary-add__search-input"
          :placeholder="activeFilter === 'recipes' ? $t('diary.searchRecipe') : $t('diary.searchFood')"
          :aria-label="activeFilter === 'recipes' ? $t('diary.searchRecipe') : $t('diary.searchFood')"
          autofocus
          @input="handleSearch"
          @search="handleSearch"
        >
        <button
          v-if="query"
          type="button"
          class="button button-icon diary-add__search-clear"
          :aria-label="$t('diary.clearSearch')"
          @click="clearSearch"
        >
          <AppIcon name="close" size="1rem" />
        </button>
      </div>
    </div>

    <!-- Shortcuts that do not go through the list -->
    <div class="diary-add__actions">
      <button type="button" class="diary-add__action" :aria-label="$t('diary.scanBarcode')" @click="openScanner">
        <AppIcon name="qr_code_scanner" size="1.5rem" />
        {{ $t('diary.action.scan') }}
      </button>
      <button type="button" class="diary-add__action" @click="openQuickAddSheet">
        <AppIcon name="bolt" size="1.5rem" />
        {{ $t('diary.quickAdd.title') }}
      </button>
      <button type="button" class="diary-add__action" :aria-label="$t('diary.action.createAria')" @click="createFood">
        <AppIcon name="add_circle" size="1.5rem" />
        {{ $t('diary.action.create') }}
      </button>
    </div>

    <!-- Filter chips. While a food search runs it covers everything, so none is selected. -->
    <div class="chips diary-add__filters" role="tablist">
      <button
        v-for="f in FILTERS"
        :key="f.key"
        type="button"
        role="tab"
        class="chip clickable"
        :class="{ selected: isFilterApplied(f.key) }"
        :aria-selected="isFilterApplied(f.key)"
        @click="setFilter(f.key)"
      >
        {{ f.label }}
      </button>
    </div>

    <!-- Food list and search results -->
    <FoodResults v-if="activeFilter !== 'recipes'" :search="search" @pick="openSheet" @create="createFood">
      <template #empty>
        <div class="diary-add__empty">
          <template v-if="activeFilter === 'favorites'">
            <AppIcon name="star" size="2.5rem" class="diary-add__empty-icon" />
            <p class="diary-add__empty-title">{{ $t('diary.empty.favorites') }}</p>
            <i18n-t keypath="diary.empty.favoritesHint" tag="p" class="diary-add__empty-hint">
              <template #icon>
                <AppIcon name="star" size="0.9rem" class="diary-add__empty-hint-icon" />
              </template>
            </i18n-t>
          </template>
          <template v-else-if="activeFilter === 'recent'">
            <AppIcon name="history" size="2.5rem" class="diary-add__empty-icon" />
            <p class="diary-add__empty-title">{{ $t('diary.empty.recent') }}</p>
            <p class="diary-add__empty-hint">{{ $t('diary.empty.recentHint') }}</p>
          </template>
          <template v-else>
            <AppIcon name="restaurant" size="2.5rem" class="diary-add__empty-icon" />
            <p class="diary-add__empty-title">{{ $t('diary.empty.food') }}</p>
            <p class="diary-add__empty-hint">{{ $t('diary.empty.foodHint') }}</p>
          </template>
        </div>
      </template>
    </FoodResults>

    <!-- Recipe list -->
    <ul
      v-else-if="filteredRecipes.length"
      class="diary-add__list"
      role="list"
      :aria-label="$t('diary.recipeList')"
    >
      <li v-for="recipe in filteredRecipes" :key="recipe.id" class="diary-add__item">
        <button type="button" class="diary-add__item-main" @click="openRecipeSheet(recipe.id)">
          <span class="diary-add__item-body">
            <span class="diary-add__item-name">{{ recipe.name }}</span>
            <span v-if="recipe.description" class="diary-add__item-brand">{{ recipe.description }}</span>
          </span>
          <span class="diary-add__item-meta">
            <span class="diary-add__item-kcal-wrap">
              <span class="diary-add__item-kcal">{{ recipe.servings }}</span>
              <span class="diary-add__item-kcal-unit">{{ $t('diary.sheet.portion') }}</span>
            </span>
            <AppIcon name="chevron_right" size="1.125rem" class="diary-add__item-arrow" />
          </span>
        </button>
      </li>
    </ul>

    <!-- Recipe empty state -->
    <div v-else class="diary-add__empty">
      <AppIcon name="menu_book" size="2.5rem" class="diary-add__empty-icon" />
      <p class="diary-add__empty-title">{{ query ? $t('diary.empty.recipeNotFound') : $t('diary.empty.recipes') }}</p>
      <p v-if="!query" class="diary-add__empty-hint">{{ $t('diary.empty.recipesHint') }}</p>
    </div>

  </div>

  <!-- Running total of this visit -->
  <Teleport to="body">
    <Transition name="add-summary">
      <div v-if="summary.count" class="add-summary">
        <div class="add-summary__text" role="status">
          <span class="add-summary__total">{{ $t('diary.summary.total', { n: summary.count, kcal: summary.kcal }, summary.count) }}</span>
          <span class="add-summary__meals">{{ summary.meals.map(m => $t(`meal.${m}`)).join(', ') }}</span>
        </div>
        <button type="button" class="button button-primary add-summary__done" @click="leave">
          <AppIcon name="check" size="1rem" />
          {{ $t('diary.summary.done') }}
        </button>
      </div>
    </Transition>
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
        :aria-label="$t('diary.title')"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />

        <div class="bottom-sheet-header has-divider">
          <div class="da-sheet__title-group">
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
          <div class="da-sheet__section">
            <p class="da-sheet__section-label">{{ $t('diary.sheet.meal') }}</p>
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
          <div class="da-sheet__section">
            <p class="da-sheet__section-label">{{ $t('diary.sheet.amount') }}</p>
            <div class="da-sheet__amount">
              <button
                class="button button-outline da-sheet__amount-btn"
                :disabled="sheetAmount <= 10"
                :aria-label="$t('diary.sheet.decrease10')"
                @click="adjustAmount(-10)"
              >
                <AppIcon name="remove" size="1rem" />
              </button>
              <div class="form-group da-sheet__amount-group">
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
                    class="da-sheet__amount-input"
                  >
                  <span class="da-sheet__amount-unit">g</span>
                </div>
              </div>
              <button
                class="button button-outline da-sheet__amount-btn"
                :aria-label="$t('diary.sheet.increase10')"
                @click="adjustAmount(10)"
              >
                <AppIcon name="add" size="1rem" />
              </button>
            </div>
          </div>

          <!-- Nutrition preview -->
          <div v-if="sheetNutrition" class="da-sheet__nutrition">
            <div class="da-sheet__nutrition-item">
              <span class="da-sheet__nutrition-value da-sheet__nutrition-value--kcal">{{ sheetNutrition.calories }}</span>
              <span class="da-sheet__nutrition-label">kcal</span>
            </div>
            <div class="da-sheet__nutrition-item">
              <span class="da-sheet__nutrition-value da-sheet__nutrition-value--protein">
                {{ sheetNutrition.protein }}g
              </span>
              <span class="da-sheet__nutrition-label">{{ $t('common.protein') }}</span>
            </div>
            <div class="da-sheet__nutrition-item">
              <span class="da-sheet__nutrition-value da-sheet__nutrition-value--carbs">
                {{ sheetNutrition.carbs }}g
              </span>
              <span class="da-sheet__nutrition-label">{{ $t('common.carbs') }}</span>
            </div>
            <div class="da-sheet__nutrition-item">
              <span class="da-sheet__nutrition-value da-sheet__nutrition-value--fat">
                {{ sheetNutrition.fat }}g
              </span>
              <span class="da-sheet__nutrition-label">{{ $t('common.fat') }}</span>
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

    <!-- Recipe bottom sheet -->
    <div
      class="bottom-sheet-wrapper"
      :class="{ 'is-visible': recipeSheetVisible }"
      :inert="!recipeSheetVisible"
    >
      <div class="bottom-sheet-backdrop" @click="closeRecipeSheet" />

      <div
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('diary.sheet.addRecipe')"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />

        <div v-if="isRecipeLoading" class="da-sheet__loading">
          <span class="loading" />
        </div>

        <template v-else-if="selectedRecipe">
          <div class="bottom-sheet-header has-divider">
            <div class="da-sheet__title-group">
              <p class="title">{{ selectedRecipe.name }}</p>
              <p class="subtitle">{{ $t('recipes.servings', selectedRecipe.servings) }} · {{ $t('recipes.ingredientsCount', { n: selectedRecipe.ingredients.length }, selectedRecipe.ingredients.length) }}</p>
            </div>
            <button class="close button button-icon" :aria-label="$t('common.close')" @click="closeRecipeSheet">
              <AppIcon name="close" size="1.25rem" />
            </button>
          </div>

          <div class="bottom-sheet-body">

            <div class="da-sheet__section">
              <p class="da-sheet__section-label">{{ $t('diary.sheet.logMode') }}</p>
              <div class="chips" role="group">
                <button
                  type="button"
                  class="chip clickable"
                  :class="{ selected: logMode === 'recipe' }"
                  @click="logMode = 'recipe'"
                >
                  {{ $t('diary.sheet.logModeRecipe') }}
                </button>
                <button
                  type="button"
                  class="chip clickable"
                  :class="{ selected: logMode === 'items' }"
                  @click="logMode = 'items'"
                >
                  {{ $t('diary.sheet.logModeItems') }}
                </button>
              </div>
            </div>

            <div class="da-sheet__section">
              <p class="da-sheet__section-label">{{ $t('diary.sheet.servings') }}</p>
              <div class="da-sheet__amount">
                <button
                  class="button button-outline da-sheet__amount-btn"
                  :disabled="!(recipePortions > 0.5)"
                  :aria-label="$t('diary.sheet.portionsLess')"
                  @click="adjustPortions(-0.5)"
                >
                  <AppIcon name="remove" size="1rem" />
                </button>
                <div class="form-group da-sheet__amount-group">
                  <div class="input-group">
                    <input
                      v-model.number="recipePortions"
                      type="number"
                      inputmode="decimal"
                      enterkeyhint="done"
                      min="0.5"
                      max="99"
                      step="0.5"
                      :aria-label="$t('diary.sheet.portionsCount')"
                      class="da-sheet__amount-input"
                    >
                    <span class="da-sheet__amount-unit">{{ $t('diary.sheet.portion') }}</span>
                  </div>
                </div>
                <button
                  class="button button-outline da-sheet__amount-btn"
                  :aria-label="$t('diary.sheet.portionsMore')"
                  @click="adjustPortions(0.5)"
                >
                  <AppIcon name="add" size="1rem" />
                </button>
              </div>
            </div>

            <div v-if="recipeSheetNutrition" class="da-sheet__nutrition">
              <div class="da-sheet__nutrition-item">
                <span class="da-sheet__nutrition-value da-sheet__nutrition-value--kcal">{{ recipeSheetNutrition.calories }}</span>
                <span class="da-sheet__nutrition-label">kcal</span>
              </div>
              <div class="da-sheet__nutrition-item">
                <span class="da-sheet__nutrition-value da-sheet__nutrition-value--protein">{{ recipeSheetNutrition.protein }}g</span>
                <span class="da-sheet__nutrition-label">{{ $t('common.protein') }}</span>
              </div>
              <div class="da-sheet__nutrition-item">
                <span class="da-sheet__nutrition-value da-sheet__nutrition-value--carbs">{{ recipeSheetNutrition.carbs }}g</span>
                <span class="da-sheet__nutrition-label">{{ $t('common.carbs') }}</span>
              </div>
              <div class="da-sheet__nutrition-item">
                <span class="da-sheet__nutrition-value da-sheet__nutrition-value--fat">{{ recipeSheetNutrition.fat }}g</span>
                <span class="da-sheet__nutrition-label">{{ $t('common.fat') }}</span>
              </div>
            </div>

          </div>

          <div class="bottom-sheet-footer">
            <div class="buttons">
              <button class="button" @click="closeRecipeSheet">{{ $t('common.cancel') }}</button>
              <button
                class="button button-primary"
                :disabled="isAddingRecipe || !isPortionsValid"
                @click="handleAddRecipe"
              >
                <span v-if="isAddingRecipe" class="loading" />
                <template v-else>
                  <AppIcon name="check" size="1rem" />
                  {{ $t('common.add') }}
                </template>
              </button>
            </div>
          </div>
        </template>

      </div>
    </div>

    <!-- Quick-add calories bottom sheet -->
    <div
      class="bottom-sheet-wrapper"
      :class="{ 'is-visible': quickAddVisible }"
      :inert="!quickAddVisible"
    >
      <div class="bottom-sheet-backdrop" @click="closeQuickAddSheet" />

      <div
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('diary.quickAdd.title')"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />

        <div class="bottom-sheet-header has-divider">
          <div class="da-sheet__title-group">
            <p class="title">{{ $t('diary.quickAdd.title') }}</p>
            <p class="subtitle">{{ mealLabel }} · {{ formattedDate }}</p>
          </div>
          <button
            class="close button button-icon"
            :aria-label="$t('common.close')"
            @click="closeQuickAddSheet"
          >
            <AppIcon name="close" size="1.25rem" />
          </button>
        </div>

        <div class="bottom-sheet-body">

          <!-- Calories (required) -->
          <div class="da-sheet__section">
            <p class="da-sheet__section-label">{{ $t('diary.quickAdd.caloriesLabel') }}</p>
            <div class="form-group qa-sheet__calories-group">
              <div class="input-group">
                <input
                  ref="quickCaloriesInput"
                  v-model="quickCaloriesStr"
                  type="number"
                  enterkeyhint="next"
                  inputmode="numeric"
                  min="1"
                  step="1"
                  placeholder="250"
                  :aria-label="$t('diary.quickAdd.caloriesLabel')"
                  class="qa-sheet__calories-input"
                >
                <span class="da-sheet__amount-unit">kcal</span>
              </div>
            </div>
          </div>

          <!-- Name (optional) -->
          <div class="da-sheet__section">
            <p class="da-sheet__section-label">
              {{ $t('diary.quickAdd.nameLabel') }}
              <span class="qa-sheet__optional">({{ $t('common.optional') }})</span>
            </p>
            <div class="form-group">
              <div class="input-group">
                <input
                  v-model="quickName"
                  type="text"
                  enterkeyhint="next"
                  :placeholder="$t('diary.quickAdd.namePlaceholder')"
                  :aria-label="$t('diary.quickAdd.nameLabel')"
                  maxlength="60"
                >
              </div>
            </div>
          </div>

          <!-- Macro details — collapsed by default, the 90% case is kcal-only -->
          <button
            type="button"
            class="qa-sheet__macro-toggle"
            :aria-expanded="showQuickMacros"
            @click="showQuickMacros = !showQuickMacros"
          >
            <AppIcon :name="showQuickMacros ? 'keyboard_arrow_up' : 'keyboard_arrow_down'" size="1.1rem" />
            {{ $t('diary.quickAdd.macrosToggle') }}
          </button>

          <Transition name="qa-macros">
            <div v-if="showQuickMacros" class="qa-sheet__macro-row">
              <div class="qa-sheet__macro-field">
                <label class="qa-sheet__macro-label qa-sheet__macro-label--protein">{{ $t('common.protein') }}</label>
                <div class="input-group">
                  <input
                    v-model="quickProteinStr"
                    type="number"
                    enterkeyhint="next"
                    inputmode="decimal"
                    min="0"
                    step="1"
                    placeholder="0"
                    :aria-label="$t('diary.quickAdd.proteinAria')"
                  >
                </div>
              </div>
              <div class="qa-sheet__macro-field">
                <label class="qa-sheet__macro-label qa-sheet__macro-label--carbs">{{ $t('common.carbs') }}</label>
                <div class="input-group">
                  <input
                    v-model="quickCarbsStr"
                    type="number"
                    enterkeyhint="next"
                    inputmode="decimal"
                    min="0"
                    step="1"
                    placeholder="0"
                    :aria-label="$t('diary.quickAdd.carbsAria')"
                  >
                </div>
              </div>
              <div class="qa-sheet__macro-field">
                <label class="qa-sheet__macro-label qa-sheet__macro-label--fat">{{ $t('common.fat') }}</label>
                <div class="input-group">
                  <input
                    v-model="quickFatStr"
                    type="number"
                    enterkeyhint="done"
                    inputmode="decimal"
                    min="0"
                    step="1"
                    placeholder="0"
                    :aria-label="$t('diary.quickAdd.fatAria')"
                  >
                </div>
              </div>
            </div>
          </Transition>

        </div>

        <div class="bottom-sheet-footer">
          <div class="buttons">
            <button class="button" @click="closeQuickAddSheet">{{ $t('common.cancel') }}</button>
            <button
              class="button button-primary"
              :disabled="!isQuickAddValid || isAddingQuick"
              @click="handleQuickAdd"
            >
              <span v-if="isAddingQuick" class="loading" />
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
import type { RecipeWithNutrition } from '../../stores/recipes'
import type { MealType } from '../../utils/mealClipboard'
import type { AddedEntry } from '../../utils/addVisit'

definePageMeta({ title: 'Add entry' })

const foodStore = useFoodStore()
const diaryStore = useDiaryStore()
const recipesStore = useRecipesStore()
const route = useRoute()
const router = useRouter()
const { offerUndo } = useUndo()
const { visit, summary, start: startVisit, record, forget } = useAddVisit()
const { takePendingFood } = useFoodCreation()
const { t, locale } = useI18n()

// ─── Route params ──────────────────────────────────────────────────────────────

const today = toLocalDateStr(new Date())

function getDefaultMeal(): MealType {
  const h = new Date().getHours()
  if (h >= 6  && h < 11) return 'breakfast'
  if (h >= 11 && h < 15) return 'lunch'
  if (h >= 15 && h < 20) return 'dinner'
  return 'snack'
}

const paramMeal = (route.query.meal as MealType) || getDefaultMeal()
const paramDate = (route.query.date as string) || today

// ─── Meal label + date display ─────────────────────────────────────────────────

const MEALS = computed(() => [
  { type: 'breakfast' as const, label: t('meal.breakfast') },
  { type: 'lunch'     as const, label: t('meal.lunch') },
  { type: 'dinner'    as const, label: t('meal.dinner') },
  { type: 'snack'     as const, label: t('meal.snack') },
])

const mealLabel = computed(() =>
  MEALS.value.find(m => m.type === paramMeal)?.label ?? paramMeal,
)

const formattedDate = computed(() => {
  const loc = locale.value === 'en' ? 'en-US' : 'de-DE'
  const d = new Date(paramDate + 'T00:00:00')
  const isToday = paramDate === today
  if (isToday) return t('common.today')
  return d.toLocaleDateString(loc, { day: 'numeric', month: 'long' })
})

// ─── Filter config ─────────────────────────────────────────────────────────────

type Filter = 'all' | 'favorites' | 'recent' | 'recipes'

const FILTERS = computed(() => [
  { key: 'all' as const,       label: t('diary.filter.all') },
  { key: 'favorites' as const, label: t('diary.filter.favorites') },
  { key: 'recent' as const,    label: t('diary.filter.recent') },
  { key: 'recipes' as const,   label: t('diary.filter.recipes') },
])

const activeFilter = ref<Filter>('recent')

async function loadFiltered() {
  if (activeFilter.value === 'favorites') await foodStore.loadFavorites()
  else if (activeFilter.value === 'recent') await foodStore.loadRecent()
  else if (activeFilter.value === 'recipes') await recipesStore.loadAll()
  else await foodStore.loadAll()
}

// ─── Search ────────────────────────────────────────────────────────────────────

const search = useFoodSearch(loadFiltered)
const { query, hasQuery } = search
const searchInput = ref<HTMLInputElement | null>(null)

// The recipe filter does apply to a search; the food filters do not.
const isFilterApplied = (key: Filter) =>
  activeFilter.value === key && (key === 'recipes' || !hasQuery.value)

async function setFilter(key: Filter) {
  activeFilter.value = key
  await search.clear()
}

function handleSearch() {
  // Recipes are filtered right here, nothing to look up.
  if (activeFilter.value !== 'recipes') search.search()
}

const filteredRecipes = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return recipesStore.recipes
  return recipesStore.recipes.filter(r => r.name.toLowerCase().includes(q))
})

async function clearSearch() {
  await search.clear()
  searchInput.value?.focus()
}

// ─── Ways out of this page ─────────────────────────────────────────────────────

/** "Back" and "Done": to where this visit came from. */
function leave() {
  if (window.history.state?.back) router.back()
  else navigateTo(paramDate === today ? '/' : `/diary/${paramDate}`, { replace: true })
}

function openScanner() {
  navigateTo({ path: '/scan', query: { date: paramDate, meal: paramMeal } })
}

function createFood() {
  navigateTo({
    path: '/food/add',
    query: { date: paramDate, meal: paramMeal, name: query.value.trim() || undefined, back: '1' },
  })
}

// ─── After logging ─────────────────────────────────────────────────────────────

/** Stays on the page: counts the entry, offers undo and returns to the default list. */
async function confirmAdded(name: string, added: AddedEntry[]) {
  record(added)
  const ids = added.map(entry => entry.id)
  offerUndo(t('diary.added', { name }), t('diary.addUndone'), async () => {
    await diaryStore.removeEntries(ids, paramDate)
    forget(ids)
  })
  await search.clear()
}

// ─── Recipe bottom sheet ──────────────────────────────────────────────────────

const recipeSheetVisible = ref(false)
const selectedRecipe = ref<RecipeWithNutrition | null>(null)
const recipePortions = ref(1)
const isRecipeLoading = ref(false)
const isAddingRecipe = ref(false)

// 'recipe' = one combined diary_entries row (recipe_id, servings, totals) via
// addRecipeEntry(). 'items' = the recipe exploded into one row per ingredient
// via addEntry() — matches this page's pre-existing (only) behavior, kept for
// anyone who wants per-ingredient editing/deletion in the diary.
const logMode = ref<'recipe' | 'items'>('recipe')

const recipeSheetNutrition = computed(() => {
  if (!selectedRecipe.value) return null
  const f = recipePortions.value / selectedRecipe.value.servings
  return {
    calories: Math.round(selectedRecipe.value.total_calories * f),
    protein:  +(selectedRecipe.value.total_protein_g * f).toFixed(1),
    carbs:    +(selectedRecipe.value.total_carbs_g   * f).toFixed(1),
    fat:      +(selectedRecipe.value.total_fat_g     * f).toFixed(1),
  }
})

async function openRecipeSheet(id: string) {
  sheetMeal.value = paramMeal
  isRecipeLoading.value = true
  recipeSheetVisible.value = true
  document.body.style.overflow = 'hidden'
  const recipe = await recipesStore.loadRecipe(id)
  selectedRecipe.value = recipe
  recipePortions.value = 1
  logMode.value = 'recipe'
  isRecipeLoading.value = false
}

function closeRecipeSheet() {
  recipeSheetVisible.value = false
  document.body.style.overflow = ''
  setTimeout(() => { selectedRecipe.value = null }, 420)
}

const isPortionsValid = computed(() => isValidQuantity(recipePortions.value, 99))

function adjustPortions(delta: number) {
  recipePortions.value = Math.min(99, Math.max(0.5, (Number(recipePortions.value) || 0) + delta))
}

async function handleAddRecipe() {
  const recipe = selectedRecipe.value
  // The visibility check swallows a second tap while the sheet slides out.
  if (!recipeSheetVisible.value || !recipe || isAddingRecipe.value || !isPortionsValid.value) return
  isAddingRecipe.value = true
  try {
    const meal = sheetMeal.value
    const added: AddedEntry[] = []
    const factor = recipePortions.value / recipe.servings
    if (logMode.value === 'recipe') {
      const id = await diaryStore.addRecipeEntry({
        date:                   paramDate,
        meal_type:              meal,
        recipe_id:              recipe.id,
        servings:               recipePortions.value,
        calories_per_serving:   recipe.calories_per_serving,
        protein_per_serving_g:  recipe.protein_per_serving_g,
        carbs_per_serving_g:    recipe.carbs_per_serving_g,
        fat_per_serving_g:      recipe.fat_per_serving_g,
      })
      added.push({ id, meal, kcal: recipe.calories_per_serving * recipePortions.value })
    } else {
      for (const ing of recipe.ingredients) {
        const amount = Math.round(ing.amount_g * factor)
        const id = await diaryStore.addEntry({
          date:         paramDate,
          meal_type:    meal,
          food_item_id: ing.food_item_id,
          amount_g:     amount,
          food:         ing.food,
        })
        added.push({ id, meal, kcal: ing.food.calories_per_100g * amount / 100 })
      }
    }
    closeRecipeSheet()
    await confirmAdded(recipe.name, added)
  }
  finally {
    isAddingRecipe.value = false
  }
}

// ─── Quick-add bottom sheet ────────────────────────────────────────────────────

const sheetVisible = ref(false)
const selectedFood = ref<FoodItem | null>(null)
const sheetAmount = ref(100)
const isAdding = ref(false)
const sheetMeal = ref<MealType>(paramMeal)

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
  sheetMeal.value = paramMeal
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
  const food = selectedFood.value
  if (!sheetVisible.value || !food || isAdding.value || !isAmountValid.value) return
  isAdding.value = true
  try {
    const meal = sheetMeal.value
    const amount = sheetAmount.value
    const id = await diaryStore.addEntry({
      date:         paramDate,
      meal_type:    meal,
      food_item_id: food.id,
      amount_g:     amount,
      food,
    })
    closeSheet()
    await confirmAdded(food.name, [{ id, meal, kcal: food.calories_per_100g * amount / 100 }])
  } finally {
    isAdding.value = false
  }
}

// ─── Quick-add calories bottom sheet ───────────────────────────────────────────
// Unlike the food/recipe sheets above, this has no underlying entity to
// select first — it's a direct "just log the number" shortcut, so it opens
// immediately from the action row (or with ?quick=1 from the dashboard).

const quickAddVisible = ref(false)
const quickCaloriesInput = ref<HTMLInputElement | null>(null)
const quickCaloriesStr = ref('')
const quickName = ref('')
const quickProteinStr = ref('')
const quickCarbsStr = ref('')
const quickFatStr = ref('')
const showQuickMacros = ref(false)
const isAddingQuick = ref(false)

const isQuickAddValid = computed(() => {
  const v = parseFloat(quickCaloriesStr.value)
  return !isNaN(v) && v > 0
})

function openQuickAddSheet() {
  quickCaloriesStr.value = ''
  quickName.value = ''
  quickProteinStr.value = ''
  quickCarbsStr.value = ''
  quickFatStr.value = ''
  showQuickMacros.value = false
  quickAddVisible.value = true
  document.body.style.overflow = 'hidden'
  // Still inside the tap, so phones open the keyboard.
  nextTick(() => quickCaloriesInput.value?.focus({ preventScroll: true }))
}

function closeQuickAddSheet() {
  quickAddVisible.value = false
  document.body.style.overflow = ''
}

async function handleQuickAdd() {
  if (!quickAddVisible.value || !isQuickAddValid.value || isAddingQuick.value) return
  isAddingQuick.value = true
  try {
    const calories = parseFloat(quickCaloriesStr.value)
    const name = quickName.value.trim()
    const id = await diaryStore.addQuickEntry({
      date:       paramDate,
      meal_type:  paramMeal,
      calories,
      name:       name || undefined,
      protein_g:  quickProteinStr.value ? parseFloat(quickProteinStr.value) : undefined,
      carbs_g:    quickCarbsStr.value ? parseFloat(quickCarbsStr.value) : undefined,
      fat_g:      quickFatStr.value ? parseFloat(quickFatStr.value) : undefined,
    })
    closeQuickAddSheet()
    await confirmAdded(name || t('diary.quickAdd.title'), [{ id, meal: paramMeal, kcal: calories }])
  } finally {
    isAddingQuick.value = false
  }
}

// ─── Keyboard handler ──────────────────────────────────────────────────────────

function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') {
    if (quickAddVisible.value) closeQuickAddSheet()
    else if (recipeSheetVisible.value) closeRecipeSheet()
    else if (sheetVisible.value) closeSheet()
  }
}

// ─── Lifecycle ─────────────────────────────────────────────────────────────────

async function openFood(id: string) {
  const { db } = await import('../../../db')
  const food = await db.food_items.get(id)
  if (food) openSheet(food)
}

onMounted(async () => {
  startVisit()
  window.addEventListener('keydown', onKeydown)
  // Default to recent for diary flow
  await foodStore.loadRecent()

  // A food just created or scanned, else what the URL asks for (once per visit).
  const pending = takePendingFood()
  if (pending) return openFood(pending)
  if (visit.value.opened) return
  visit.value.opened = true
  if (route.query.food_id) await openFood(String(route.query.food_id))
  else if (route.query.quick) openQuickAddSheet()
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@keyframes itemIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .diary-add__item { animation: none !important; }
}

// ─── Layout ───────────────────────────────────────────────────────────────────

.diary-add {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.875);
  padding-bottom: calc(#{$spacing} * 3);
}

// ─── Header ───────────────────────────────────────────────────────────────────

.diary-add__header {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.diary-add__back {
  flex-shrink: 0;
  margin-left: calc(#{$spacing} * -0.5);
}

.diary-add__title-group {
  min-width: 0;
}

.diary-add__title {
  font-size: var(--fs-xl);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--primary-text);
  line-height: 1.1;
}

.diary-add__subtitle {
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  font-weight: 500;
  margin-top: 0.15rem;
}

// ─── Search ───────────────────────────────────────────────────────────────────

.diary-add__search {
  position: sticky;
  top: var(--app-header-height);
  z-index: 10;
  padding: calc(#{$spacing} * 0.25) 0;
  background: var(--background);
}

.diary-add__search-field {
  position: relative;
  display: flex;
  align-items: center;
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

.diary-add__search-icon {
  color: var(--secondary-text);
  flex-shrink: 0;
  font-size: var(--fs-lg);
}

.diary-add__search-input {
  flex: 1;
  border: none;
  box-shadow: none;
  background: transparent;
  color: var(--primary-text);
  font-family: inherit;
  font-size: var(--fs-base-sm);
  outline: none;
  min-width: 0;
  padding: 0;

  &:hover,
  &:focus {
    border-color: transparent;
    box-shadow: none;
  }

  &::placeholder {
    color: var(--secondary-text);
  }

  &::-webkit-search-cancel-button { display: none; }
}

.diary-add__search-clear {
  @include tap-target;
  flex-shrink: 0;
  width: 1.125rem;
  height: 1.125rem;
  min-width: unset;
  min-height: unset;
  padding: 0;
  border-radius: 50%;
  // Solid tints instead of element opacity: the old 45% fade left the glyph
  // at ~1.9:1 against its disc. Rest 80% secondary-text (>=4:1), hover 100%.
  background: color-mix(in srgb, var(--secondary-text) 80%, var(--primary-bg));
  color: var(--primary-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  transition: background-color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible {
    background: var(--secondary-text);
  }
}

// ─── Action row ───────────────────────────────────────────────────────────────

.diary-add__actions {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: calc(#{$spacing} * 0.5);
}

.diary-add__action {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-height: 3.75rem;
  margin: 0;
  padding: 0.4rem 0.25rem;
  border: 0;
  border-radius: var(--radius-lg);
  background: var(--accent-color-tint);
  color: var(--primary-text);
  font: inherit;
  font-size: var(--fs-sm);
  font-weight: 600;
  line-height: 1.2;
  white-space: normal;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard, transform $duration-fast $ease-standard;

  .app-icon { color: var(--app-accent-text); }

  &:hover:not(:disabled) { background: color-mix(in srgb, var(--accent-color) 20%, transparent); }
  &:active:not(:disabled) { transform: scale(0.96); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

// ─── Filter chips ─────────────────────────────────────────────────────────────

.diary-add__filters {
  gap: calc(#{$spacing} * 0.5);
}

// ─── Food list ────────────────────────────────────────────────────────────────

.diary-add__list {
  list-style: none;
  padding: 0;
  margin: 0;
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--divider);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.diary-add__item {
  list-style: none;
  background: var(--primary-bg);
  animation: itemIn 400ms $ease-out-soft both;
}

.diary-add__item-main {
  display: flex;
  align-items: center;
  gap: $spacing;
  width: 100%;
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

  &:hover:not(:disabled),
  &:active:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
  }
}

.diary-add__item-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.diary-add__item-name {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  letter-spacing: -0.01em;
}

.diary-add__item-brand {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.diary-add__item-meta {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.35);
  flex-shrink: 0;
}

.diary-add__item-kcal-wrap {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  min-width: 3rem;
  text-align: right;
}

.diary-add__item-kcal {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  line-height: 1.1;
}

.diary-add__item-kcal-unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  letter-spacing: 0.03em;
  line-height: 1;
}

.diary-add__item-arrow {
  color: var(--secondary-text);
  opacity: 0.8;
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.diary-add__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  padding: calc(#{$spacing} * 3) $spacing;
  text-align: center;
}

.diary-add__empty-icon {

  color: var(--secondary-text);
  opacity: 0.4;
  margin-bottom: calc(#{$spacing} * 0.25);
}

.diary-add__empty-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
}

.diary-add__empty-hint {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  max-width: 22ch;
  line-height: 1.5;
}

.diary-add__empty-hint-icon {
  color: var(--app-star);
  vertical-align: -0.15em;
}

// ─── Summary bar ──────────────────────────────────────────────────────────────

// Room for the bar (and the undo bar above it) under the last row.
.diary-add--with-summary {
  padding-bottom: calc(#{$spacing} * 10);
}

.add-summary {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 7; // like the FABs, see "Bottom-edge stacking" in main.scss
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  max-width: 480px;
  margin: 0 auto;
  padding: calc(#{$spacing} * 0.75) $spacing calc(#{$spacing} * 0.75 + env(safe-area-inset-bottom, 0px));
  background: var(--primary-bg);
  border-top: 2px solid var(--accent-color);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: 0 -8px 28px rgb(0 0 0 / 0.14);

  @media (min-width: $breakpoint-tablet) {
    bottom: $spacing;
    border-radius: var(--radius-xl);
  }

  @media (min-width: $breakpoint-desktop) {
    left: $sidebar-width;
  }
}

.add-summary__text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.add-summary__total {
  font-size: var(--fs-base);
  font-weight: 800;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--primary-text);
}

.add-summary__meals {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  line-height: 1.3;
}

.add-summary__done {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  flex-shrink: 0;
  min-height: 2.75rem;
}

.add-summary-enter-active,
.add-summary-leave-active {
  transition: opacity $duration-base $ease-standard, transform $duration-slow $ease-out-soft;
}

.add-summary-enter-from,
.add-summary-leave-to {
  opacity: 0;
  transform: translateY(100%);
}

@media (prefers-reduced-motion: reduce) {
  .add-summary-enter-active,
  .add-summary-leave-active { transition: opacity $duration-fast linear; }
  .add-summary-enter-from,
  .add-summary-leave-to { transform: none; }
  .diary-add__action { transition: none; }
}

// ─── Quick-add sheet content ──────────────────────────────────────────────────

.da-sheet__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: calc(#{$spacing} * 2);
}

.da-sheet__title-group {
  flex: 1;
  min-width: 0;

  .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.da-sheet__section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: $spacing;
}

.da-sheet__section-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
}

.da-sheet__amount {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.da-sheet__amount-btn {
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
}

.da-sheet__amount-group {
  flex: 1;
  margin: 0;

  .input-group {
    display: flex;
    align-items: center;
  }
}

.da-sheet__amount-input {
  flex: 1;
  text-align: center;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.da-sheet__amount-unit {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  padding-right: calc(#{$spacing} * 0.5);
  flex-shrink: 0;
}

.da-sheet__nutrition {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(#{$spacing} * 0.5);
  background: var(--secondary-background);
  border-radius: var(--radius-lg);
  padding: calc(#{$spacing} * 0.875);
  margin-bottom: calc(#{$spacing} * 0.5);
}

.da-sheet__nutrition-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.da-sheet__nutrition-value {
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

.da-sheet__nutrition-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  text-align: center;
}

// ─── Quick-add sheet content ──────────────────────────────────────────────────

.qa-sheet__calories-group {
  margin: 0;
}

.qa-sheet__calories-input {
  text-align: center;
  font-size: var(--fs-2xl);
  font-weight: 800;
  letter-spacing: -0.02em;

  // Remove spinner arrows on number inputs
  -moz-appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
}

.qa-sheet__optional {
  text-transform: none;
  font-weight: 500;
  letter-spacing: 0;
}

.qa-sheet__macro-toggle {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  background: none;
  border: none;
  font-family: inherit;
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--app-accent-text);
  cursor: pointer;
  padding: calc(#{$spacing} * 0.25) 0;
  margin-bottom: calc(#{$spacing} * 0.25);

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
    border-radius: var(--radius-sm);
  }
}

.qa-sheet__macro-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: calc(#{$spacing} * 0.625);
  overflow: hidden;
}

.qa-sheet__macro-field {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.3);
  min-width: 0;

  .input-group input {
    text-align: center;
  }
}

.qa-sheet__macro-label {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--secondary-text);

  // Colored dot carries the macro hue; the text stays neutral for contrast
  &::before {
    content: "";
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--qa-macro-dot, currentColor);
    flex-shrink: 0;
  }

  &--protein { --qa-macro-dot: var(--macro-protein); }
  &--carbs { --qa-macro-dot: var(--macro-carbs); }
  &--fat { --qa-macro-dot: var(--macro-fat); }
}

// Macro row expand/collapse
.qa-macros-enter-active {
  transition: opacity 220ms ease, transform 220ms $ease-out-soft, max-height 220ms $ease-out-soft;
  max-height: 4rem;
}

.qa-macros-leave-active {
  transition: opacity $duration-fast $ease-standard, transform $duration-fast $ease-standard, max-height $duration-fast $ease-standard;
  max-height: 4rem;
}

.qa-macros-enter-from,
.qa-macros-leave-to {
  opacity: 0;
  transform: translateY(-6px);
  max-height: 0;
}

@media (prefers-reduced-motion: reduce) {
  .qa-macros-enter-active,
  .qa-macros-leave-active {
    transition: none !important;
  }
}
</style>
