<!-- The four meals of a day: entries, adding, repeating, copying, saving as recipe. -->
<template>
  <section class="meal-list" :aria-label="$t('day.mealsLabel')" :aria-busy="loading">
    <template v-if="loading">
      <div v-for="n in 4" :key="n" class="meal-list__meal">
        <span class="skeleton-text meal-list__skel-label" />
        <div class="skeleton meal-list__skel-entry" />
      </div>
    </template>

    <template v-else>
        <div
          v-for="meal in mealSections"
          :key="meal.type"
          class="meal-list__meal"
          data-meal
          :class="[
            `meal-list__meal--${meal.type}`,
            { 'meal-list__meal--current': meal.type === currentMealType },
            { 'meal-list__meal--pasted': pastedMeal === meal.type },
          ]"
        >
          <div class="meal-list__meal-header">
            <span class="meal-list__meal-name">{{ meal.label }}</span>
            <span v-if="meal.type === currentMealType" class="meal-list__meal-now">
              {{ $t('dashboard.now') }}
            </span>
            <span
              v-if="meal.entries.length"
              class="meal-list__meal-kcal"
            >
              {{ Math.round(meal.totalKcal) }} kcal
            </span>
            <MealMenu
              :label="meal.label"
              :can-copy="meal.entries.length > 0"
              :can-save-recipe="meal.entries.length > 0"
              :is-source="isSource(meal.type)"
              @copy="copy(meal.entries, meal.type)"
              @save-recipe="openSaveRecipeSheet(meal)"
              @discard="clipboard.clear()"
            />
            <button
              class="button button-icon button-sm meal-list__meal-add"
              data-meal-focus
              :aria-label="$t('entry.addTo', { meal: meal.label })"
              @click="addEntry(meal.type)"
            >
              <AppIcon name="add" />
            </button>
          </div>
          <MealPasteBar :label="meal.label" :busy="pastingMeal !== null" @paste="paste(meal.type)" />

          <ul v-if="meal.entries.length" class="meal-list__entries" role="list">
            <MealEntryRow
              v-for="entry in meal.entries"
              :key="entry.id"
              :entry="entry"
              :date="date"
              :editing="editingEntryId === entry.id"
              @open="editingEntryId = entry.id"
              @close="editingEntryId = null"
            />
          </ul>

          <MealRepeat
            v-else-if="previousMeal(meal.type).length"
            :entries="previousMeal(meal.type)"
            :is-today="isToday"
            :busy="pastingMeal !== null"
            @repeat="repeat(meal.type)"
          />
          <p v-else class="meal-list__meal-empty">{{ $t('dashboard.emptyEntry') }}</p>
        </div>
    </template>
  </section>

  <AppSheet
    :open="saveRecipeSheetVisible"
    :title="$t('diary.diaryPage.saveAsRecipe')"
    initial-focus=".meal-list__recipe-name"
    :busy="isSavingRecipe"
    @close="saveRecipeSheetVisible = false"
    @submit="handleSaveAsRecipe"
  >
    <div class="form-group">
      <label for="recipe-name">{{ $t('diary.diaryPage.saveAsRecipeName') }}</label>
      <div class="input-group">
        <input
          id="recipe-name"
          v-model.trim="newRecipeName"
          class="meal-list__recipe-name"
          type="text"
          enterkeyhint="done"
          maxlength="100"
          :disabled="isSavingRecipe"
        >
      </div>
    </div>

    <template #footer>
      <button type="button" class="button" :disabled="isSavingRecipe" @click="saveRecipeSheetVisible = false">{{ $t('common.cancel') }}</button>
      <button
        type="button"
        class="button button-primary"
        :disabled="isSavingRecipe || !newRecipeName.trim()"
        @click="handleSaveAsRecipe"
      >
        <span v-if="isSavingRecipe" class="loading" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ $t('common.save') }}
        </template>
      </button>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { DiaryEntryWithName } from '~/stores/diary'
import type { MealType } from '../utils/mealClipboard'

const props = defineProps<{ date: string, loading: boolean }>()

const diaryStore = useDiaryStore()
const recipesStore = useRecipesStore()
const { t, locale } = useI18n()
const { showToast } = useToast()

const date = computed(() => props.date)
const isToday = computed(() => props.date === toLocalDateStr(new Date()))

// ─── Meal sections ────────────────────────────────────────────────────────────

interface MealSection {
  type: MealType
  label: string
  entries: DiaryEntryWithName[]
  totalKcal: number
}

const mealSections = computed<MealSection[]>(() => MEAL_TYPES.map((type) => {
  const entries = diaryStore.entryDetails.filter(e => e.meal_type === type)
  return { type, label: t(`meal.${type}`), entries, totalKcal: entries.reduce((sum, e) => sum + e.calories_total, 0) }
}))

// The meal of the hour is highlighted; on other days there is no "now".
const currentMealType = computed(() => isToday.value ? mealTypeForHour(new Date().getHours()) : null)

// ─── Meal clipboard (copy / paste / undo) ───────────────────────────────────────
const { clipboard, pastedMeal, pastingMeal, isSource, copy, paste, previousMeal, repeatPreviousMeal } = useMealClipboard(date)

// The button disappears with the first pasted entry: keep focus in this meal.
async function repeat(type: MealType) {
  const meal = document.activeElement?.closest('[data-meal]')
  await repeatPreviousMeal(type)
  meal?.querySelector<HTMLElement>('[data-meal-focus]')?.focus()
}

function addEntry(mealType: MealType) {
  navigateTo(`/diary/add?meal=${mealType}&date=${props.date}`)
}

// Which entry's edit panel is open (one at a time); the panel itself lives in MealEntryRow.
const editingEntryId = ref<string | null>(null)

// ─── Save meal as recipe ────────────────────────────────────────────────────────
// Converts every entry in a meal section into ingredients of a new recipe.
// food_item_id entries map 1:1; recipe_id entries (logged via the "as recipe"
// mode) get resolved by loading the underlying recipe and scaling its
// ingredient amounts by entry.servings / recipe.servings — RecipeIngredient
// has no concept of a nested recipe reference, so this is the only way to
// represent "a recipe that was itself logged as part of this meal" as plain
// ingredients. Same food_item_id appearing more than once (as two direct
// entries, or once direct + once via a resolved recipe) gets summed into a
// single ingredient row rather than duplicated.

const saveRecipeSheetVisible = ref(false)
const savingMeal = ref<MealSection | null>(null)
const newRecipeName = ref('')
const isSavingRecipe = ref(false)

function openSaveRecipeSheet(meal: MealSection): void {
  savingMeal.value = meal
  newRecipeName.value = `${meal.label} ${formatDay(props.date, locale.value, { day: 'numeric', month: 'long', year: 'numeric' })}`
  saveRecipeSheetVisible.value = true
}

async function handleSaveAsRecipe(): Promise<void> {
  // `saveRecipeSheetVisible` swallows a second tap while the sheet slides out.
  if (!saveRecipeSheetVisible.value || !savingMeal.value || isSavingRecipe.value || !newRecipeName.value.trim()) return
  isSavingRecipe.value = true
  try {
    const merged = new Map<string, number>() // food_item_id -> summed amount_g

    for (const entry of savingMeal.value.entries) {
      if (entry.food_item_id) {
        merged.set(entry.food_item_id, (merged.get(entry.food_item_id) ?? 0) + entry.amount_g)
      } else if (entry.recipe_id) {
        const recipe = await recipesStore.loadRecipe(entry.recipe_id)
        if (!recipe) continue
        const factor = entry.servings / recipe.servings
        for (const ing of recipe.ingredients) {
          const amount = Math.round(ing.amount_g * factor)
          merged.set(ing.food_item_id, (merged.get(ing.food_item_id) ?? 0) + amount)
        }
      }
    }

    const ingredients = Array.from(merged.entries()).map(([food_item_id, amount_g]) => ({ food_item_id, amount_g }))
    await recipesStore.createRecipeWithIngredients(newRecipeName.value.trim(), ingredients)

    showToast(t('diary.diaryPage.saveAsRecipeToast'))
    saveRecipeSheetVisible.value = false
  } finally {
    isSavingRecipe.value = false
  }
}
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

// ─── Meal sections ────────────────────────────────────────────────────────────

.meal-list {
  display: flex;
  flex-direction: column;
  gap: 1px;
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--divider);
  animation: fadeSlideUp 500ms $ease-out-soft 240ms both;
}

.meal-list__meal {
  background: var(--secondary-background);
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 1.125);
  transition: background-color $duration-base $ease-standard;

  // Meal type accent — left border strip
  border-left: 3px solid transparent;

  &--breakfast { border-left-color: var(--meal-breakfast); }
  &--lunch     { border-left-color: var(--meal-lunch); }
  &--dinner    { border-left-color: var(--meal-dinner); }
  &--snack     { border-left-color: var(--meal-snack); }

  // Today's active meal (by time-of-day, see `currentMealType`) — a subtle
  // accent wash rather than a loud badge, so it reads at a glance without
  // competing with the entries themselves.
  &--current {
    background: var(--accent-color-tint);
    // The wash is drawn over the (divider-coloured) list container, which puts
    // plain --secondary-text at only 3.7:1 (light). Darken the secondary text
    // inside this section 50% toward --primary-text: 6.3:1 light / 6.7:1 dark
    // at rest. MealEntryRow reads --entry-meta-rest for its amount/chevron.
    --entry-meta-rest: color-mix(in srgb, var(--secondary-text) 50%, var(--primary-text));

    .meal-list__meal-name {
      color: var(--entry-meta-rest);
    }
  }
}

// Narrowest phones: "Mittagessen", "Jetzt", kcal and two buttons share one line.
@media (max-width: 359px) {
  .meal-list__meal {
    padding-inline: calc(#{$spacing} * 0.625);
  }
}

.meal-list__meal-header {
  display: flex;
  align-items: center;
  gap: $spacing * 0.25;
  min-height: 2rem;
}

.meal-list__meal-name {
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--secondary-text);
  flex: 1;
  // Header row is crowded (name + "Jetzt" chip + kcal + menu + add): the name
  // gives way (ellipsis) so kcal and chip never wrap onto two lines.
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.meal-list__meal-now {
  flex-shrink: 0;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--app-accent-text);
  background: var(--primary-bg);
  border: 1px solid var(--accent-color);
  border-radius: var(--radius-full);
  padding: 0.1rem 0.4rem;
}

.meal-list__meal-kcal {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--primary-text);
}

// Brief accent wash after a paste so the new entries are easy to spot.
.meal-list__meal--pasted {
  animation: mealPasted 900ms $ease-out-soft;
}

@keyframes mealPasted {
  0%   { box-shadow: inset 0 0 0 2px var(--accent-color); }
  100% { box-shadow: inset 0 0 0 2px transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .meal-list__meal--pasted { animation: none; }
}

.meal-list__meal-add {
  color: var(--app-accent-text);
  width: 2.75rem;
  height: 2.75rem;
  margin: -0.5rem -0.35rem -0.5rem 0;
  flex-shrink: 0;
  transition: transform $duration-base $ease-standard;

  &:hover,
  &:focus-visible {
    transform: scale(1.15);
  }
}

// ─── Meal entries ─────────────────────────────────────────────────────────────
// Row + inline edit panel styles live in components/MealEntryRow.vue.

.meal-list__entries {
  list-style: none;
  padding: 0;
  margin: 0.4rem 0 0;
  display: flex;
  flex-direction: column;
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.meal-list__meal-empty {
  margin: 0.35rem 0 0;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  font-style: italic;
}

.meal-list__skel-label {
  display: block;
  width: 30%;
  height: 0.7rem;
  margin-bottom: 0.6rem;
}

.meal-list__skel-entry {
  width: 100%;
  height: 2rem;
}

@media (prefers-reduced-motion: reduce) {
  .meal-list,
  .skeleton,
  .skeleton-text {
    animation: none !important;
  }
}
</style>
