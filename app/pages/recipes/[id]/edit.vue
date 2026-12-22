<template>
  <div class="recipe-edit page-content">

    <!-- Header -->
    <div class="recipe-edit__header">
      <button
        class="button button-icon recipe-edit__back"
        :aria-label="$t('common.back')"
        @click="navigateTo('/recipes')"
      >
        <AppIcon name="arrow_back" size="1.25rem" />
      </button>
      <div class="recipe-edit__title-group">
        <h1 class="recipe-edit__title">{{ recipe?.name ?? $t('recipes.edit.titleFallback') }}</h1>
        <p class="recipe-edit__subtitle">
          {{ $t('recipes.ingredientsCount', recipe?.ingredients.length ?? 0) }}
        </p>
      </div>
    </div>

    <!-- Loading state -->
    <div v-if="!recipe" class="recipe-edit__loading">
      <div class="spinner" :aria-label="$t('common.loading')" />
    </div>

    <template v-else>

      <!-- ── Edit form ──────────────────────────────────────── -->
      <section class="recipe-edit__section">
        <p class="recipe-edit__section-label">{{ $t('recipes.edit.details') }}</p>

        <div class="form-group recipe-edit__form-group">
          <label class="recipe-edit__label" for="edit-name">{{ $t('food.form.name') }}</label>
          <div class="input-group">
            <input
              id="edit-name"
              v-model="editName"
              type="text"
              enterkeyhint="next"
              class="recipe-edit__text-input"
              maxlength="100"
              autocomplete="off"
              @blur="handleSaveMeta"
            >
          </div>
        </div>

        <div class="form-group recipe-edit__form-group">
          <label class="recipe-edit__label" for="edit-servings">{{ $t('diary.sheet.servings') }}</label>
          <div class="recipe-edit__qty-row">
            <button
              class="button button-outline recipe-edit__qty-btn"
              :disabled="editServings <= 1"
              :aria-label="$t('diary.sheet.portionsLess')"
              type="button"
              @click="editServings = Math.max(1, editServings - 1)"
            >
              <AppIcon name="remove" size="1rem" />
            </button>
            <div class="input-group recipe-edit__qty-field">
              <input
                id="edit-servings"
                v-model.number="editServings"
                type="number"
                inputmode="numeric"
                enterkeyhint="done"
                min="1"
                max="99"
                class="recipe-edit__qty-input"
                :aria-label="$t('diary.sheet.portionsCount')"
                @blur="handleSaveMeta"
              >
              <span class="recipe-edit__qty-unit">{{ $t('diary.sheet.portion') }}</span>
            </div>
            <button
              class="button button-outline recipe-edit__qty-btn"
              :aria-label="$t('diary.sheet.portionsMore')"
              type="button"
              @click="editServings = Math.min(99, editServings + 1)"
            >
              <AppIcon name="add" size="1rem" />
            </button>
          </div>
        </div>

        <div class="form-group recipe-edit__form-group">
          <div class="recipe-edit__label-row">
            <label class="recipe-edit__label" for="edit-desc">{{ $t('recipes.description') }}</label>
            <span class="recipe-edit__optional">{{ $t('common.optional') }}</span>
          </div>
          <div class="input-group">
            <textarea
              id="edit-desc"
              v-model="editDescription"
              :placeholder="$t('recipes.descriptionPlaceholder')"
              class="recipe-edit__textarea"
              maxlength="200"
              rows="2"
              @blur="handleSaveMeta"
            />
          </div>
        </div>

        <div v-if="hasPendingChanges" class="recipe-edit__save-row">
          <button
            class="button button-primary recipe-edit__save-btn"
            :disabled="isSaving || !isServingsValid"
            type="button"
            @click="handleSaveMeta"
          >
            <span v-if="isSaving" class="loading" />
            <template v-else>
              <AppIcon name="check" size="1rem" />
              {{ $t('common.save') }}
            </template>
          </button>
        </div>
      </section>

      <!-- ── Nutrition overview ─────────────────────────────── -->
      <section class="recipe-edit__section" :aria-label="$t('recipes.edit.nutrition')">
        <p class="recipe-edit__section-label">{{ $t('recipes.edit.nutritionPerServing') }}</p>
        <div class="recipe-edit__nutrition card">
          <div class="recipe-edit__nutrition-grid">
            <div class="recipe-edit__nutrition-item">
              <span class="recipe-edit__nutrition-value recipe-edit__nutrition-value--cal">
                {{ Math.round(recipe.calories_per_serving) }}
              </span>
              <span class="recipe-edit__nutrition-label">kcal</span>
            </div>
            <div class="recipe-edit__nutrition-item">
              <span class="recipe-edit__nutrition-value recipe-edit__nutrition-value--protein">
                {{ recipe.protein_per_serving_g.toFixed(1) }}g
              </span>
              <span class="recipe-edit__nutrition-label">{{ $t('common.protein') }}</span>
            </div>
            <div class="recipe-edit__nutrition-item">
              <span class="recipe-edit__nutrition-value recipe-edit__nutrition-value--carbs">
                {{ recipe.carbs_per_serving_g.toFixed(1) }}g
              </span>
              <span class="recipe-edit__nutrition-label">{{ $t('common.carbsShort') }}</span>
            </div>
            <div class="recipe-edit__nutrition-item">
              <span class="recipe-edit__nutrition-value recipe-edit__nutrition-value--fat">
                {{ recipe.fat_per_serving_g.toFixed(1) }}g
              </span>
              <span class="recipe-edit__nutrition-label">{{ $t('common.fat') }}</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ── Ingredients ────────────────────────────────────── -->
      <section class="recipe-edit__section">
        <div class="recipe-edit__ing-header">
          <p class="recipe-edit__section-label">{{ $t('recipes.ingredients') }}</p>
          <button
            class="button button-outline recipe-edit__add-ing-btn"
            type="button"
            @click="openIngSheet"
          >
            <AppIcon name="add" size="1rem" />
            {{ $t('recipes.addIngredient') }}
          </button>
        </div>

        <ul
          v-if="recipe.ingredients.length"
          class="recipe-edit__ing-list"
          role="list"
        >
          <li
            v-for="ing in recipe.ingredients"
            :key="ing.id"
            class="recipe-edit__ing-item"
          >
            <div class="recipe-edit__ing-body">
              <span class="recipe-edit__ing-name">{{ ing.food.name }}</span>
              <span class="recipe-edit__ing-meta">
                {{ ing.amount_g }}g &middot; {{ Math.round(ing.food.calories_per_100g * ing.amount_g / 100) }} kcal
              </span>
            </div>
            <div class="recipe-edit__ing-actions">
              <button
                class="button button-icon recipe-edit__ing-edit"
                :aria-label="$t('recipes.edit.editAmount', { name: ing.food.name })"
                @click="openEditIngSheet(ing)"
              >
                <AppIcon name="edit" size="1rem" />
              </button>
              <button
                class="button button-icon recipe-edit__ing-delete"
                :aria-label="$t('recipes.removeIngredient', { name: ing.food.name })"
                @click="handleRemoveIngredient(ing)"
              >
                <AppIcon name="delete" size="1rem" />
              </button>
            </div>
          </li>
        </ul>

        <div v-else class="recipe-edit__ing-empty">
          <AppIcon name="add_shopping_cart" size="1.75rem" class="recipe-edit__ing-empty-icon" />
          <p class="recipe-edit__ing-empty-hint">{{ $t('recipes.edit.noIngredients') }}</p>
        </div>
      </section>

      <!-- ── Log to diary ───────────────────────────────────── -->
      <section class="recipe-edit__section">
        <button
          class="button button-primary recipe-edit__log-btn"
          type="button"
          @click="openLogSheet"
        >
          <AppIcon name="add_circle" size="1rem" />
          {{ $t('recipes.edit.logAsEntry') }}
        </button>
      </section>

      <!-- ── Danger zone ────────────────────────────────────── -->
      <section class="recipe-edit__section recipe-edit__danger">
        <button
          class="button button-error recipe-edit__delete-btn"
          type="button"
          aria-haspopup="dialog"
          @click="openDeleteDialog"
        >
          <AppIcon name="delete" size="1rem" />
          {{ $t('recipes.edit.delete') }}
        </button>
      </section>

    </template>
  </div>

  <!-- Ingredient: pick a food, then its amount -->
  <AppSheet
    :open="ingSheetVisible"
    :title="ingSheetPhase === 'search' ? $t('recipes.addIngredient') : selectedFood?.name ?? ''"
    :subtitle="ingSheetPhase === 'amount' && selectedFood ? `${Math.round(selectedFood.calories_per_100g)} kcal / 100g` : undefined"
    :initial-focus="ingSheetPhase === 'search' ? '.recipe-edit-sheet__search-input' : '.amount-stepper__input'"
    truncate
    :busy="isIngLoading"
    @close="ingSheetVisible = false"
    @submit="handleConfirmIngredient"
  >
    <template v-if="ingSheetPhase === 'search'">
      <!-- Search input -->
      <div class="recipe-edit-sheet__search">
        <div class="input-group recipe-edit-sheet__search-field">
          <AppIcon name="search" size="1.25rem" class="recipe-edit-sheet__search-icon" />
          <input
            ref="sheetSearchInput"
            v-model="query"
            type="search"
            enterkeyhint="search"
            class="recipe-edit-sheet__search-input"
            :placeholder="$t('diary.searchFood')"
            :aria-label="$t('diary.searchFood')"
            @input="search.search()"
            @search="search.search()"
          >
          <button
            v-if="query"
            type="button"
            class="button button-icon recipe-edit-sheet__search-clear"
            :aria-label="$t('diary.clearSearch')"
            @click="clearSearch"
          >
            <AppIcon name="close" size="1rem" />
          </button>
        </div>
      </div>
      <FoodResults :search="search" @pick="selectFoodFromSheet" @create="createFood">
        <template #empty>
          <p class="recipe-edit-sheet__empty">{{ $t('recipes.edit.searchHint') }}</p>
        </template>
      </FoodResults>
    </template>

    <template v-else>
      <SheetSection :label="$t('diary.sheet.amount')">
        <AmountStepper
          v-model="ingAmount"
          :step="10"
          :min="1"
          :max="9999"
          unit="g"
          :label="$t('diary.sheet.amountAria')"
          :decrease-label="$t('diary.sheet.decrease10')"
          :increase-label="$t('diary.sheet.increase10')"
        />
      </SheetSection>
      <NutritionPreview v-if="ingSheetNutrition" v-bind="ingSheetNutrition" plain-calories />
    </template>

    <template v-if="ingSheetPhase === 'amount'" #footer>
      <button type="button" class="button" :disabled="isIngLoading" @click="ingSheetVisible = false">{{ $t('common.cancel') }}</button>
      <button
        type="button"
        class="button button-primary"
        :disabled="isIngLoading || !isValidQuantity(ingAmount, 9999)"
        @click="handleConfirmIngredient"
      >
        <span v-if="isIngLoading" class="loading" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ editingIngredientId ? $t('recipes.edit.update') : $t('common.add') }}
        </template>
      </button>
    </template>
  </AppSheet>

  <!-- Log to diary -->
  <AppSheet
    :open="logSheetVisible"
    :title="$t('recipes.edit.logTitle')"
    :busy="isLogging"
    @close="logSheetVisible = false"
    @submit="handleLog"
  >
    <SheetSection :label="$t('weight.dateLabel')">
      <div class="form-group">
        <div class="input-group">
          <input
            v-model="logDate"
            type="date"
            class="recipe-log-sheet__date-input"
            :aria-label="$t('weight.dateLabel')"
          >
        </div>
      </div>
    </SheetSection>

    <SheetSection :label="$t('diary.sheet.meal')">
      <MealChips v-model="logMeal" />
    </SheetSection>

    <SheetSection :label="$t('diary.sheet.servings')">
      <AmountStepper
        v-model="logServings"
        :step="0.5"
        :min="0.5"
        :max="20"
        :unit="$t('diary.sheet.portion')"
        :label="$t('diary.sheet.portionsCount')"
        :decrease-label="$t('diary.sheet.portionsLess')"
        :increase-label="$t('diary.sheet.portionsMore')"
      />
    </SheetSection>

    <NutritionPreview
      v-if="recipe"
      :calories="Math.round(recipe.calories_per_serving * logServings)"
      :protein="(recipe.protein_per_serving_g * logServings).toFixed(1)"
      :carbs="(recipe.carbs_per_serving_g * logServings).toFixed(1)"
      :fat="(recipe.fat_per_serving_g * logServings).toFixed(1)"
      short-carbs
    />

    <template #footer>
      <button type="button" class="button" :disabled="isLogging" @click="logSheetVisible = false">{{ $t('common.cancel') }}</button>
      <button
        type="button"
        class="button button-primary"
        :disabled="isLogging || !isValidQuantity(logServings, 99)"
        @click="handleLog"
      >
        <span v-if="isLogging" class="loading" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ $t('recipes.edit.logConfirm') }}
        </template>
      </button>
    </template>
  </AppSheet>

  <ConfirmDialog
    :open="deleteDialogOpen"
    tone="danger"
    icon="delete_forever"
    :title="$t('recipes.edit.deleteTitle')"
    :confirm-label="$t('common.delete')"
    :busy="isDeleting"
    @close="deleteDialogOpen = false"
    @confirm="handleDeleteRecipe"
  >
    <p>{{ $t('recipes.edit.deleteBody', { name: recipe?.name ?? '' }) }}</p>
  </ConfirmDialog>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../../../db'

definePageMeta({ title: 'Edit Recipe' })

const route = useRoute()
const recipesStore = useRecipesStore()
const foodStore = useFoodStore()
const { takePendingFood } = useFoodCreation()
const diaryStore = useDiaryStore()

// ─── Recipe data ───────────────────────────────────────────────────────────────

const recipe = computed(() => recipesStore.activeRecipe)
const recipeId = computed(() => route.params.id as string)

// ─── Edit form state ───────────────────────────────────────────────────────────

const editName        = ref('')
const editServings    = ref(1)
const editDescription = ref('')
const isSaving        = ref(false)

const hasPendingChanges = computed(() =>
  recipe.value !== null && (
    editName.value        !== recipe.value.name ||
    editServings.value    !== recipe.value.servings ||
    editDescription.value !== (recipe.value.description ?? '')
  ),
)

// A recipe yields a whole number of servings.
const isServingsValid = computed(() =>
  isValidQuantity(editServings.value, 99) && Number.isInteger(editServings.value),
)

async function handleSaveMeta() {
  if (!recipe.value || !hasPendingChanges.value || isSaving.value || !isServingsValid.value) return
  isSaving.value = true
  try {
    await recipesStore.updateRecipe(recipe.value.id, {
      name:        editName.value.trim() || recipe.value.name,
      servings:    editServings.value,
      description: editDescription.value.trim() || undefined,
    })
    await recipesStore.loadRecipe(recipeId.value)
  } finally {
    isSaving.value = false
  }
}

// ─── Watch recipe to sync edit fields ──────────────────────────────────────────

watch(recipe, (r) => {
  if (r) {
    editName.value        = r.name
    editServings.value    = r.servings
    editDescription.value = r.description ?? ''
  }
}, { immediate: true })

// ─── Ingredient sheet ──────────────────────────────────────────────────────────

const ingSheetVisible      = ref(false)
const ingSheetPhase        = ref<'search' | 'amount'>('search')
const editingIngredientId  = ref<string | null>(null)
const selectedFood         = ref<FoodItem | null>(null)
const ingAmount            = ref(100)
const isIngLoading         = ref(false)
const sheetSearchInput     = ref<HTMLInputElement | null>(null)

const search = useFoodSearch(() => foodStore.loadRecent())
const { query } = search

const ingSheetNutrition = computed(() => {
  if (!selectedFood.value || ingAmount.value <= 0) return null
  const f = ingAmount.value / 100
  return {
    calories: Math.round(selectedFood.value.calories_per_100g * f),
    protein: +(selectedFood.value.protein_per_100g * f).toFixed(1),
    carbs:   +(selectedFood.value.carbs_per_100g   * f).toFixed(1),
    fat:     +(selectedFood.value.fat_per_100g     * f).toFixed(1),
  }
})

function openIngSheet() {
  ingSheetPhase.value       = 'search'
  editingIngredientId.value = null
  selectedFood.value        = null
  void search.clear()
  ingAmount.value           = 100
  ingSheetVisible.value     = true
}

function openEditIngSheet(ing: { id: string; amount_g: number; food: FoodItem }) {
  editingIngredientId.value = ing.id
  selectedFood.value        = ing.food
  ingAmount.value           = ing.amount_g
  ingSheetPhase.value       = 'amount'
  ingSheetVisible.value     = true
}

async function clearSearch() {
  await search.clear()
  sheetSearchInput.value?.focus()
}

function createFood() {
  navigateTo({ path: '/food/add', query: { name: query.value.trim(), back: '1' } })
}

function selectFoodFromSheet(food: FoodItem) {
  selectedFood.value  = food
  ingAmount.value     = 100
  ingSheetPhase.value = 'amount'
  // The sheet is already open: move on to the next thing to type, within the tap.
  nextTick(() => document.querySelector<HTMLElement>('.app-sheet.is-visible .amount-stepper__input')?.focus())
}

async function handleConfirmIngredient() {
  // `ingSheetVisible` swallows a second tap while the sheet slides out.
  if (!ingSheetVisible.value || ingSheetPhase.value !== 'amount' || !selectedFood.value || isIngLoading.value || !isValidQuantity(ingAmount.value, 9999)) return
  isIngLoading.value = true
  try {
    if (editingIngredientId.value) {
      // Update existing ingredient
      await recipesStore.updateIngredient(editingIngredientId.value, ingAmount.value)
    } else {
      // Add new ingredient
      await recipesStore.addIngredient(recipeId.value, selectedFood.value.id, ingAmount.value)
    }
    await recipesStore.loadRecipe(recipeId.value)
    ingSheetVisible.value = false
  } finally {
    isIngLoading.value = false
  }
}

async function handleRemoveIngredient(ing: { id: string; recipe_id: string }) {
  await recipesStore.removeIngredient(ing.id, ing.recipe_id)
  await recipesStore.loadRecipe(recipeId.value)
}

// ─── Log to diary sheet ────────────────────────────────────────────────────────

function getDefaultMeal(): 'breakfast' | 'lunch' | 'dinner' | 'snack' {
  const h = new Date().getHours()
  if (h >= 6  && h < 11) return 'breakfast'
  if (h >= 11 && h < 15) return 'lunch'
  if (h >= 15 && h < 20) return 'dinner'
  return 'snack'
}

const logSheetVisible = ref(false)
const logDate         = ref(toLocalDateStr(new Date()))
const logMeal         = ref<'breakfast' | 'lunch' | 'dinner' | 'snack'>(getDefaultMeal())
const logServings     = ref(1)
const isLogging       = ref(false)

function openLogSheet() {
  logDate.value         = toLocalDateStr(new Date())
  logMeal.value         = getDefaultMeal()
  logServings.value     = 1
  logSheetVisible.value = true
}

async function handleLog() {
  if (!logSheetVisible.value || !recipe.value || isLogging.value || !isValidQuantity(logServings.value, 99)) return
  isLogging.value = true
  try {
    await diaryStore.addRecipeEntry({
      date:                   logDate.value,
      meal_type:              logMeal.value,
      recipe_id:              recipe.value.id,
      servings:               logServings.value,
      calories_per_serving:   recipe.value.calories_per_serving,
      protein_per_serving_g:  recipe.value.protein_per_serving_g,
      carbs_per_serving_g:    recipe.value.carbs_per_serving_g,
      fat_per_serving_g:      recipe.value.fat_per_serving_g,
    })
    logSheetVisible.value = false
    navigateTo('/')
  } finally {
    isLogging.value = false
  }
}

// ─── Delete ───────────────────────────────────────────────────────────────────

const deleteDialogOpen = ref(false)
const isDeleting       = ref(false)

function openDeleteDialog(event: MouseEvent) {
  // Safari does not focus buttons on click; the dialog returns focus to this one.
  ;(event.currentTarget as HTMLElement).focus()
  deleteDialogOpen.value = true
}

async function handleDeleteRecipe() {
  if (!recipe.value || isDeleting.value) return
  isDeleting.value = true
  try {
    await recipesStore.deleteRecipe(recipe.value.id)
    navigateTo('/recipes')
  } finally {
    isDeleting.value = false
  }
}

// ─── Lifecycle ─────────────────────────────────────────────────────────────────

onMounted(async () => {
  await recipesStore.loadRecipe(recipeId.value)
  await foodStore.loadRecent()

  // Back from creating a food for this recipe.
  const pending = takePendingFood()
  if (pending) {
    const { db } = await import('../../../../db')
    const food = await db.food_items.get(pending)
    if (food) {
      openIngSheet()
      selectFoodFromSheet(food)
    }
  }
})

</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Layout ───────────────────────────────────────────────────────────────────

.recipe-edit {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 1.25);
  padding-bottom: calc(#{$spacing} * 3);
}

// ─── Header ───────────────────────────────────────────────────────────────────

.recipe-edit__header {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.recipe-edit__back {
  flex-shrink: 0;
  margin-left: calc(#{$spacing} * -0.5);
}

.recipe-edit__title-group {
  min-width: 0;
}

.recipe-edit__title {
  font-size: var(--fs-xl);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--primary-text);
  line-height: 1.1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-edit__subtitle {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  margin-top: 0.15rem;
}

// ─── Loading ──────────────────────────────────────────────────────────────────

.recipe-edit__loading {
  display: flex;
  justify-content: center;
  padding: calc(#{$spacing} * 3);
}

// ─── Sections ─────────────────────────────────────────────────────────────────

.recipe-edit__section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.75);
}

.recipe-edit__section-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
}

// ─── Edit form ────────────────────────────────────────────────────────────────

.recipe-edit__form-group {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.4);
  margin: 0;
}

.recipe-edit__label-row {
  display: flex;
  align-items: baseline;
  gap: calc(#{$spacing} * 0.5);
}

.recipe-edit__label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--secondary-text);
}

.recipe-edit__optional {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

.recipe-edit__text-input {
  width: 100%;
  font-size: var(--fs-base);
  font-weight: 600;
}

.recipe-edit__textarea {
  width: 100%;
  resize: none;
  font-size: var(--fs-base-sm);
  line-height: 1.5;
}

.recipe-edit__qty-row {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.recipe-edit__qty-btn {
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
}

.recipe-edit__qty-field {
  flex: 1;
  margin: 0;
  display: flex;
  align-items: center;
}

.recipe-edit__qty-input {
  flex: 1;
  text-align: center;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.recipe-edit__qty-unit {
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--secondary-text);
  padding-right: calc(#{$spacing} * 0.5);
  white-space: nowrap;
}

.recipe-edit__save-row {
  display: flex;
  justify-content: flex-end;
}

.recipe-edit__save-btn {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

// ─── Nutrition card ───────────────────────────────────────────────────────────

.recipe-edit__nutrition {
  padding: calc(#{$spacing} * 0.875) $spacing;
  background: var(--primary-bg);
}

.recipe-edit__nutrition-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(#{$spacing} * 0.5);
}

.recipe-edit__nutrition-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.recipe-edit__nutrition-value {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  line-height: 1.1;

  &--cal     { color: var(--macro-calories-text); }
  &--protein { color: var(--macro-protein-text); }
  &--carbs   { color: var(--macro-carbs-text); }
  &--fat     { color: var(--macro-fat-text); }
}

.recipe-edit__nutrition-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  text-align: center;
}

// ─── Ingredients section ──────────────────────────────────────────────────────

.recipe-edit__ing-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing;
}

.recipe-edit__add-ing-btn {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: var(--fs-sm);
  flex-shrink: 0;
}

.recipe-edit__ing-list {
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

.recipe-edit__ing-item {
  display: flex;
  align-items: center;
  gap: $spacing;
  padding: calc(#{$spacing} * 0.75) $spacing;
  background: var(--primary-bg);

  &:first-child { border-radius: var(--radius-xl) var(--radius-xl) 0 0; }
  &:last-child  { border-radius: 0 0 var(--radius-xl) var(--radius-xl); }
  &:only-child  { border-radius: var(--radius-xl); }
}

.recipe-edit__ing-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.recipe-edit__ing-name {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.recipe-edit__ing-meta {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

.recipe-edit__ing-actions {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
}

.recipe-edit__ing-edit {
  // 44px tap area; negative margin keeps footprint at 36px (8px gap between targets)
  color: var(--secondary-text);
  width: 2.75rem;
  height: 2.75rem;
  margin: -0.25rem;
  padding: 0;
  transition: color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible { color: var(--primary-text); }
}

.recipe-edit__ing-delete {
  // 44px tap area; negative margin keeps the row footprint at 36px
  flex-shrink: 0;
  color: var(--secondary-text);
  width: 2.75rem;
  height: 2.75rem;
  margin: -0.25rem;
  padding: 0;
  transition: color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible { color: var(--error); }
}

.recipe-edit__ing-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: calc(#{$spacing} * 1.5) 0;
  text-align: center;
}

.recipe-edit__ing-empty-icon {
  color: var(--secondary-text);
  opacity: 0.35;
}

.recipe-edit__ing-empty-hint {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
}

// ─── Log / Danger buttons ─────────────────────────────────────────────────────

.recipe-edit__log-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
}

.recipe-edit__danger {
  margin-top: calc(#{$spacing} * 0.5);
  padding-top: calc(#{$spacing} * 1);
  border-top: 1px solid var(--divider);
}

.recipe-edit__delete-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
}

// ─── Ingredient sheet: search phase ──────────────────────────────────────────

.recipe-edit-sheet__search {
  margin-bottom: $spacing;
}

.recipe-edit-sheet__search-field {
  display: flex;
  align-items: center;
  border-radius: var(--radius-full) !important;
  overflow: hidden;
  background: var(--secondary-background);
  border: 1px solid var(--app-input-border);
  padding: 0 calc(#{$spacing} * 0.75);
  gap: calc(#{$spacing} * 0.5);
  height: 2.5rem;

  &:focus-within {
    border-color: var(--accent-color);
    box-shadow: 0 0 0 2px var(--accent-color-tint);
  }
}

.recipe-edit-sheet__search-icon {
  color: var(--secondary-text);
  flex-shrink: 0;
}

.recipe-edit-sheet__search-input {
  flex: 1;
  border: none;
  background: transparent;
  color: var(--primary-text);
  font-family: inherit;
  font-size: var(--fs-base-sm);
  outline: none;
  min-width: 0;
  box-shadow: none;

  &::placeholder {
    color: var(--secondary-text);
  }

  &::-webkit-search-cancel-button { display: none; }
}

.recipe-edit-sheet__search-clear {
  flex-shrink: 0;
  color: var(--secondary-text);
  padding: 0.2rem;
  margin: -0.2rem;
  transition: color $duration-fast $ease-standard;

  &:hover { color: var(--primary-text); }
}

// ─── OFF section ──────────────────────────────────────────────────────────────

.recipe-edit-sheet__empty {
  padding: $spacing 0;
  text-align: center;
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
}

// ─── Log sheet ────────────────────────────────────────────────────────────────

.recipe-log-sheet__date-input {
  width: 100%;
  font-size: var(--fs-base-sm);
}

</style>
