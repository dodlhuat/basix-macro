<template>
  <div class="dashboard page-content">

    <!-- Date navigation -->
    <nav class="dashboard__date-nav" :aria-label="$t('dashboard.dateNav')">
      <button
        class="button button-icon dashboard__date-btn"
        :aria-label="$t('dashboard.prevDay')"
        @click="prevDay"
      >
        <AppIcon name="chevron_left" />
      </button>

      <div class="dashboard__date-center">
        <span class="dashboard__date-label">{{ formattedDate }}</span>
        <span v-if="streak > 0" class="chip dashboard__streak-chip">
          <AppIcon name="local_fire_department" size="0.9rem" class="dashboard__streak-icon" />
          {{ streak }} {{ streak === 1 ? $t('dashboard.streakDay') : $t('dashboard.streakDays') }}
        </span>
      </div>

      <button
        class="button button-icon dashboard__date-btn"
        :aria-label="$t('dashboard.nextDay')"
        :disabled="isToday"
        @click="nextDay"
      >
        <AppIcon name="chevron_right" />
      </button>

      <Transition name="heute-fade">
        <button
          v-if="!isToday"
          class="chip clickable dashboard__heute-chip"
          @click="goToToday"
        >
          {{ $t('common.today') }}
        </button>
      </Transition>
    </nav>

    <!-- Calorie hero -->
    <section class="dashboard__hero" :class="{ 'dashboard__hero--over': isOverGoal }" :aria-busy="isLoading">
      <template v-if="isLoading">
        <div class="dashboard__hero-body">
          <div class="dashboard__remaining">
            <span class="skeleton dashboard__skel-number" />
            <span class="skeleton-text dashboard__skel-label" />
          </div>
          <div class="dashboard__hero-stats">
            <div class="dashboard__skel-activity">
              <span class="skeleton-text dashboard__skel-stat" />
              <span class="skeleton-text dashboard__skel-stat" />
            </div>
          </div>
        </div>
        <div class="skeleton dashboard__skel-hero-bar" />
        <div class="dashboard__hero-scale">
          <span class="skeleton-text dashboard__skel-scale" />
          <span class="skeleton-text dashboard__skel-scale" />
        </div>
        <!-- Most views of today have entries, so reserve the caption line too -->
        <div v-if="isToday" class="dashboard__pace-caption">
          <span class="skeleton-text dashboard__skel-caption" />
        </div>
      </template>

      <template v-else>
        <div class="dashboard__hero-body">
          <div class="dashboard__remaining">
            <span class="dashboard__remaining-number" :class="{ 'dashboard__remaining-number--over': isOverGoal }">
              {{ remainingCalories }}
            </span>
            <span class="dashboard__remaining-label">{{ $t('dashboard.remaining') }}</span>
          </div>

          <div class="dashboard__hero-stats">
            <!-- The whole tile is the button, so the tap target is well above 44px -->
            <button
              type="button"
              class="dashboard__activity"
              :aria-label="$t('dashboard.activityButton', { n: burnedCalories })"
              @click="openActivitySheet"
            >
              <span class="dashboard__activity-value-row">
                <span class="dashboard__activity-value">{{ burnedCalories }}</span>
                <AppIcon name="add" size="1rem" />
              </span>
              <span class="dashboard__stat-label">{{ $t('dashboard.consumed') }}</span>
            </button>
          </div>
        </div>

        <!-- Track = goal + activity. Hatched zone = even-pace reference up to now
             (today only), solid fill = eaten, edge = end of the zone. -->
        <div
          class="progress dashboard__hero-progress"
          role="progressbar"
          :aria-label="$t('dashboard.calorieProgress')"
          :aria-valuemin="0"
          :aria-valuemax="Math.round(effectiveCalorieGoal)"
          :aria-valuenow="Math.round(Math.min(totalCalories, effectiveCalorieGoal))"
          :aria-valuetext="calorieValueText"
        >
          <div
            v-if="paceVisible"
            class="dashboard__pace-zone"
            :style="{ width: expectedCaloriePercent + '%' }"
          />
          <div
            class="progress-bar dashboard__hero-fill"
            :class="isOverGoal ? 'error' : 'accent'"
            :style="{ width: caloriePercent + '%' }"
          />
          <div
            v-if="paceVisible"
            class="dashboard__pace-edge"
            :class="{ 'dashboard__pace-edge--covered': isPaceCovered }"
            :style="{ left: expectedCaloriePercent + '%' }"
          />
        </div>

        <div class="dashboard__hero-scale">
          <span class="dashboard__scale-label">
            {{ $t('dashboard.eaten', { n: Math.round(totalCalories) }) }}
          </span>
          <span class="dashboard__scale-label dashboard__scale-label--goal">{{ goalText }}</span>
        </div>

        <p v-if="paceVisible" class="dashboard__pace-caption">
          <span class="dashboard__pace-swatch" aria-hidden="true" />
          <span>{{ $t('dashboard.paceTypical', { n: typicalCalories }) }}</span>
        </p>
      </template>
    </section>

    <!-- Macro bars -->
    <section class="dashboard__macros" :aria-busy="isLoading">
      <template v-if="isLoading">
        <div v-for="n in 3" :key="n" class="dashboard__macro">
          <div class="dashboard__macro-header">
            <span class="skeleton dashboard__skel-dot" />
            <span class="skeleton-text dashboard__skel-macro-label" />
          </div>
          <div class="skeleton dashboard__skel-macro-bar" />
        </div>
      </template>

      <template v-else>
        <div
          v-for="macro in macros"
          :key="macro.key"
          class="dashboard__macro"
        >
          <div class="dashboard__macro-header">
            <span class="dashboard__macro-dot" :style="{ backgroundColor: macro.color }" aria-hidden="true" />
            <span class="dashboard__macro-label">{{ macro.label }}</span>
            <span class="dashboard__macro-value">
              {{ Math.round(macro.current) }}<span class="dashboard__macro-unit">g</span>
              <span class="dashboard__macro-goal">/ {{ macro.goal }}g</span>
            </span>
          </div>
          <div class="progress dashboard__macro-bar">
            <div
              class="progress-bar"
              :style="{ width: macro.percent + '%', backgroundColor: macro.color }"
              role="progressbar"
              :aria-valuenow="Math.round(macro.current)"
              :aria-valuemax="macro.goal"
            />
          </div>
        </div>
      </template>
    </section>

    <!-- Water tracker -->
    <section class="dashboard__water" :aria-busy="isLoading">
      <template v-if="isLoading">
        <div class="dashboard__water-header">
          <span class="skeleton dashboard__skel-dot" />
          <span class="skeleton-text dashboard__skel-water-title" />
        </div>
        <div class="skeleton dashboard__skel-progress" />
      </template>

      <template v-else>
        <button
          type="button"
          class="dashboard__water-header dashboard__water-open"
          :aria-label="$t('water.open', { total: totalWater, goal: waterGoal })"
          aria-haspopup="dialog"
          @click="waterSheetOpen = true"
        >
          <AppIcon name="water_drop" class="dashboard__water-icon" />
          <span class="dashboard__water-title">{{ $t('dashboard.water') }}</span>
          <span class="dashboard__water-amount">
            {{ totalWater }}<span class="dashboard__water-unit">ml</span>
          </span>
          <span class="dashboard__water-goal">/ {{ waterGoal }} ml</span>
          <AppIcon name="chevron_right" size="1.125rem" class="dashboard__water-chevron" />
        </button>
        <div class="progress dashboard__water-progress">
          <div
            class="progress-bar accent"
            :style="{ width: waterPercent + '%' }"
            role="progressbar"
            :aria-valuenow="Math.min(totalWater, waterGoal)"
            aria-valuemin="0"
            :aria-valuemax="waterGoal"
            :aria-valuetext="`${totalWater} / ${waterGoal} ml`"
            :aria-label="$t('diary.diaryPage.waterProgress')"
          />
        </div>
        <div class="dashboard__water-actions">
          <button
            class="button button-outline button-sm dashboard__water-btn"
            :aria-label="$t('common.waterAdd', { amount: '250 ml' })"
            @click="addWaterAmount(250)"
          >
            +250 ml
          </button>
          <button
            class="button button-outline button-sm dashboard__water-btn"
            :aria-label="$t('common.waterAdd', { amount: '500 ml' })"
            @click="addWaterAmount(500)"
          >
            +500 ml
          </button>
          <button
            class="button button-outline button-sm dashboard__water-btn"
            :aria-label="$t('common.waterAdd', { amount: '1 L' })"
            @click="addWaterAmount(1000)"
          >
            +1 L
          </button>
        </div>
      </template>
    </section>

    <!-- Meal sections -->
    <section class="dashboard__meals" :aria-busy="isLoading">
      <template v-if="isLoading">
        <div v-for="n in 4" :key="n" class="dashboard__meal">
          <span class="skeleton-text dashboard__skel-meal-label" />
          <div class="skeleton dashboard__skel-meal-entry" />
        </div>
      </template>

      <template v-else>
        <div
          v-for="meal in mealSections"
          :key="meal.type"
          class="dashboard__meal"
          data-meal
          :class="[
            `dashboard__meal--${meal.type}`,
            { 'dashboard__meal--current': meal.type === currentMealType },
            { 'dashboard__meal--pasted': pastedMeal === meal.type },
          ]"
        >
          <div class="dashboard__meal-header">
            <span class="dashboard__meal-name">{{ meal.label }}</span>
            <span v-if="meal.type === currentMealType" class="dashboard__meal-now">
              {{ $t('dashboard.now') }}
            </span>
            <span
              v-if="meal.entries.length"
              class="dashboard__meal-kcal"
            >
              {{ Math.round(meal.totalKcal) }} kcal
            </span>
            <MealMenu
              :label="meal.label"
              :can-copy="meal.entries.length > 0"
              :is-source="isSource(meal.type)"
              @copy="copy(meal.entries, meal.type)"
              @discard="clipboard.clear()"
            />
            <button
              class="button button-icon button-sm dashboard__meal-add"
              data-meal-focus
              :aria-label="$t('entry.addTo', { meal: meal.label })"
              @click="addEntry(meal.type)"
            >
              <AppIcon name="add" />
            </button>
          </div>
          <MealPasteBar :label="meal.label" :busy="pastingMeal !== null" @paste="paste(meal.type)" />

          <ul v-if="meal.entries.length" class="dashboard__entries" role="list">
            <MealEntryRow
              v-for="entry in meal.entries"
              :key="entry.id"
              :entry="entry"
              :date="currentDate"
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
          <p v-else class="dashboard__meal-empty">{{ $t('dashboard.emptyEntry') }}</p>
        </div>
      </template>
    </section>

  </div>


  <QuickMenu :items="quickActions" :subtitle="isToday ? undefined : formattedDate" @pick="runQuickAction" />

  <WaterSheet :open="waterSheetOpen" :date="currentDate" :goal="waterGoal" @close="waterSheetOpen = false" />

  <!-- Quick-add activity bottom sheet -->
  <Teleport to="body">
    <div
      class="bottom-sheet-wrapper"
      :class="{ 'is-visible': activitySheetVisible }"
      :aria-hidden="!activitySheetVisible"
    >
      <div class="bottom-sheet-backdrop" @click="closeActivitySheet" />

      <div
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="$t('activity.addEntry')"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />

        <div class="bottom-sheet-header has-divider">
          <div class="act-sheet__title-group">
            <p class="title">{{ $t('activity.addEntry') }}</p>
            <p class="subtitle">{{ formattedDate }}</p>
          </div>
          <button
            class="close button button-icon"
            :aria-label="$t('common.close')"
            @click="closeActivitySheet"
          >
            <AppIcon name="close" size="1.25rem" />
          </button>
        </div>

        <div class="bottom-sheet-body">

          <!-- Name -->
          <div class="act-sheet__section">
            <label class="act-sheet__section-label" for="act-sheet-name">
              {{ $t('activity.nameLabel') }}
            </label>
            <div class="form-group act-sheet__field-group">
              <div class="input-group">
                <input
                  id="act-sheet-name"
                  v-model="activityName"
                  type="text"
                  enterkeyhint="next"
                  :placeholder="$t('activity.namePlaceholder')"
                  :aria-label="$t('activity.nameLabel')"
                  maxlength="60"
                  autofocus
                >
              </div>
            </div>
          </div>

          <!-- Calories + duration -->
          <div class="act-sheet__row">
            <div class="act-sheet__section act-sheet__field">
              <label class="act-sheet__section-label" for="act-sheet-calories">
                {{ $t('activity.caloriesLabel') }}
              </label>
              <div class="form-group act-sheet__field-group">
                <div class="input-group">
                  <input
                    id="act-sheet-calories"
                    v-model="activityCaloriesStr"
                    type="number"
                    enterkeyhint="next"
                    inputmode="numeric"
                    min="1"
                    step="1"
                    placeholder="300"
                    :aria-label="$t('activity.caloriesLabel')"
                    class="act-sheet__num-input"
                  >
                  <span class="act-sheet__input-unit">kcal</span>
                </div>
              </div>
            </div>
            <div class="act-sheet__section act-sheet__field">
              <label class="act-sheet__section-label" for="act-sheet-duration">
                {{ $t('activity.durationLabel') }}
                <span class="act-sheet__optional">({{ $t('common.optional') }})</span>
              </label>
              <div class="form-group act-sheet__field-group">
                <div class="input-group">
                  <input
                    id="act-sheet-duration"
                    v-model="activityDurationStr"
                    type="number"
                    enterkeyhint="done"
                    inputmode="numeric"
                    min="0"
                    step="1"
                    placeholder="30"
                    :aria-label="$t('activity.durationLabel')"
                    class="act-sheet__num-input"
                  >
                  <span class="act-sheet__input-unit">min</span>
                </div>
              </div>
            </div>
          </div>

        </div>

        <div class="bottom-sheet-footer">
          <div class="buttons">
            <button class="button" @click="closeActivitySheet">{{ $t('common.cancel') }}</button>
            <button
              class="button button-primary"
              :disabled="!isActivityFormValid || isAddingActivity"
              @click="handleAddActivity"
            >
              <span v-if="isAddingActivity" class="loading" />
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
import type { MealType } from '../utils/mealClipboard'

definePageMeta({ title: 'Dashboard' })

const diaryStore = useDiaryStore()
const userStore = useUserStore()
const activityStore = useActivityStore()
const { streak } = useStreak()
const { t, locale } = useI18n()

// ─── Date state ───────────────────────────────────────────────────────────────

// Remembered with the history entry: coming back from adding something shows the same day.
const currentDate = ref<string>((window.history.state?.dashboardDate as string) || toLocalDateStr(new Date()))

watch(currentDate, (date) => {
  const dashboardDate = date === toLocalDateStr(new Date()) ? null : date
  window.history.replaceState({ ...window.history.state, dashboardDate }, '')
})

const isToday = computed(() =>
  currentDate.value === toLocalDateStr(new Date())
)

function toDateStr(d: Date): string {
  return toLocalDateStr(d)
}

const formattedDate = computed(() => {
  const loc = locale.value === 'en' ? 'en-US' : 'de-DE'
  const d = new Date(currentDate.value + 'T00:00:00')
  const weekday = d.toLocaleDateString(loc, { weekday: 'short' })
  const day = d.getDate()
  const month = d.toLocaleDateString(loc, { month: 'long' })
  return locale.value === 'en' ? `${weekday} ${month} ${day}` : `${weekday} ${day}. ${month}`
})

function prevDay() {
  const d = new Date(currentDate.value + 'T00:00:00')
  d.setDate(d.getDate() - 1)
  currentDate.value = toDateStr(d)
}

function nextDay() {
  const d = new Date(currentDate.value + 'T00:00:00')
  d.setDate(d.getDate() + 1)
  currentDate.value = toDateStr(d)
}

function goToToday() {
  currentDate.value = toLocalDateStr(new Date())
}

// ─── Store data ───────────────────────────────────────────────────────────────

const { totalCalories, totalProtein, totalCarbs, totalFat, totalWater, entryDetails } =
  storeToRefs(diaryStore)

// ─── Goals ────────────────────────────────────────────────────────────────────

const calorieGoal = computed(() => userStore.user?.calorie_goal ?? 2000)
const proteinGoal = computed(() => userStore.user?.protein_goal_g ?? 150)
const carbsGoal   = computed(() => userStore.user?.carbs_goal_g ?? 250)
const fatGoal     = computed(() => userStore.user?.fat_goal_g ?? 65)
const waterGoal   = computed(() => userStore.user?.water_goal_ml || 2000)

// ─── Calorie hero ─────────────────────────────────────────────────────────────

// Exercise "earns" extra calories rather than reducing what's shown as
// consumed (totalCalories feeds "remaining"/the progress bar, no longer a
// standalone hero stat — see the activity tile's own value-row for burned
// kcal). effectiveCalorieGoal is used only for the remaining/percent/over-goal math
// (and the pace baseline below) — the raw calorieGoal keeps showing as-is
// everywhere it's labelled "Ziel", so that number never silently shifts.
// On a day with no activity entries, totalBurned is 0 and this is a no-op.
const totalBurned = computed(() => activityStore.totalBurnedForDate(currentDate.value))
const effectiveCalorieGoal = computed(() => calorieGoal.value + totalBurned.value)

// Signed — negative once over goal (e.g. "-180"), replacing the old
// clamp-to-0 + separate red caption with a single headline number.
const remainingCalories = computed(() =>
  Math.round(effectiveCalorieGoal.value - totalCalories.value)
)
const caloriePercent = computed(() =>
  Math.min(100, (totalCalories.value / effectiveCalorieGoal.value) * 100)
)
const isOverGoal = computed(() => totalCalories.value > effectiveCalorieGoal.value)

// ─── Pace reference ───────────────────────────────────────────────────────────
// Where a steady, evenly-paced day would be "by this hour" — only meaningful
// for today (a past day is already decided). The eating window is a deliberately
// simple 07:00–22:00 model rather than spreading intake across 24h. Purely
// descriptive: no ahead/behind judgement.
const PACE_WINDOW_START_HOUR = 7
const PACE_WINDOW_END_HOUR = 22

const expectedCaloriePercent = computed<number | null>(() => {
  if (!isToday.value) return null
  const now = new Date()
  const hourFraction = now.getHours() + now.getMinutes() / 60
  const span = PACE_WINDOW_END_HOUR - PACE_WINDOW_START_HOUR
  const progress = (hourFraction - PACE_WINDOW_START_HOUR) / span
  return Math.min(100, Math.max(0, progress * 100))
})

// Zone and caption always appear together, so the zone is never left unexplained: not
// before the eating window opens, before anything is logged, or once over goal.
const paceVisible = computed(() =>
  (expectedCaloriePercent.value ?? 0) > 0 && totalCalories.value > 0 && !isOverGoal.value,
)
const isPaceCovered = computed(() => caloriePercent.value >= (expectedCaloriePercent.value ?? 0))

// Rounded to 10 — the model is far too coarse for single kcal.
const typicalCalories = computed(() =>
  Math.round(((expectedCaloriePercent.value ?? 0) / 100) * effectiveCalorieGoal.value / 10) * 10
)

// ─── Hero labels ──────────────────────────────────────────────────────────────

const burnedCalories = computed(() => Math.round(totalBurned.value))

const goalText = computed(() =>
  burnedCalories.value > 0
    ? t('dashboard.goalWithActivity', { goal: calorieGoal.value, activity: burnedCalories.value })
    : t('dashboard.goalOnly', { goal: calorieGoal.value })
)

const calorieValueText = computed(() => {
  const parts = [
    t(burnedCalories.value > 0 ? 'dashboard.progressValueActivity' : 'dashboard.progressValue', {
      eaten: Math.round(totalCalories.value),
      max: Math.round(effectiveCalorieGoal.value),
      goal: calorieGoal.value,
      activity: burnedCalories.value,
    }),
  ]
  if (isOverGoal.value) parts.push(t('dashboard.overGoal'))
  return parts.join('. ')
})

// ─── Macros ───────────────────────────────────────────────────────────────────

// Colors read from the --macro-* custom properties (app/assets/scss/main.scss),
// which are themselves generated from the single canonical $macro-* SCSS vars
// in _variables.scss — no hex re-typed here.
const macros = computed(() => [
  {
    key: 'protein',
    label: t('common.protein'),
    current: totalProtein.value,
    goal: proteinGoal.value,
    color: 'var(--macro-protein)',
    percent: Math.min(100, (totalProtein.value / proteinGoal.value) * 100),
  },
  {
    key: 'carbs',
    label: t('common.carbs'),
    current: totalCarbs.value,
    goal: carbsGoal.value,
    color: 'var(--macro-carbs)',
    percent: Math.min(100, (totalCarbs.value / carbsGoal.value) * 100),
  },
  {
    key: 'fat',
    label: t('common.fat'),
    current: totalFat.value,
    goal: fatGoal.value,
    color: 'var(--macro-fat)',
    percent: Math.min(100, (totalFat.value / fatGoal.value) * 100),
  },
])

// ─── Water ────────────────────────────────────────────────────────────────────

const waterPercent = computed(() =>
  Math.min(100, (totalWater.value / waterGoal.value) * 100)
)

const { addWater } = useWaterLog()
const addWaterAmount = (amount: number) => addWater(amount, currentDate.value)
const waterSheetOpen = ref(false)

// ─── Meal sections ────────────────────────────────────────────────────────────

const mealSections = computed(() => {
  const MEALS = [
    { type: 'breakfast' as const, label: t('meal.breakfast') },
    { type: 'lunch'     as const, label: t('meal.lunch') },
    { type: 'dinner'    as const, label: t('meal.dinner') },
    { type: 'snack'     as const, label: t('meal.snack') },
  ]
  return MEALS.map(m => {
    const entries = entryDetails.value.filter(e => e.meal_type === m.type)
    return {
      ...m,
      entries,
      totalKcal: entries.reduce((s, e) => s + e.calories_total, 0),
    }
  })
})

// ─── Meal clipboard (copy / paste / undo) ───────────────────────────────────────
const { clipboard, pastedMeal, pastingMeal, isSource, copy, paste, previousMeal, repeatPreviousMeal } = useMealClipboard(currentDate)

// The button disappears with the first pasted entry: keep focus in this meal.
async function repeat(type: MealType) {
  const meal = document.activeElement?.closest('[data-meal]')
  await repeatPreviousMeal(type)
  meal?.querySelector<HTMLElement>('[data-meal-focus]')?.focus()
}

function addEntry(mealType: string) {
  navigateTo(`/diary/add?meal=${mealType}&date=${currentDate.value}`)
}

// ─── Inline entry edit ─────────────────────────────────────────────────────────
// Which entry's edit panel is open (one at a time); the panel itself lives in MealEntryRow.

const editingEntryId = ref<string | null>(null)

// ─── Current / suggested meal (time-of-day heuristic) ─────────────────────────

function mealTypeForHour(h: number): string {
  if (h >= 6  && h < 11) return 'breakfast'
  if (h >= 11 && h < 15) return 'lunch'
  if (h >= 15 && h < 20) return 'dinner'
  return 'snack'
}

// The "current" meal by real-world clock time — only meaningful while
// viewing today. Drives both the meal-list highlight below and the FAB
// suggestion. On a past/future day there is no "now", so this is null.
const currentMealType = computed<string | null>(() =>
  isToday.value ? mealTypeForHour(new Date().getHours()) : null
)

function getMealSuggestion(): string {
  if (currentMealType.value) return currentMealType.value
  // Viewing a day that isn't today: real-world clock time tells us nothing
  // useful about that day, so suggest the first meal that has no entries yet.
  const firstEmpty = mealSections.value.find(m => m.entries.length === 0)
  return firstEmpty ? firstEmpty.type : 'snack'
}

// ─── Quick menu ────────────────────────────────────────────────────────────────

// Top to bottom; the last one is the closest to the thumb.
const quickActions = computed(() => [
  { key: 'weight', icon: 'monitor_weight', label: t('nav.weight') },
  { key: 'water', icon: 'water_drop', label: t('dashboard.water') },
  { key: 'scan', icon: 'qr_code_scanner', label: t('diary.scanBarcode') },
  { key: 'quick', icon: 'bolt', label: t('diary.quickAdd.title') },
  { key: 'food', icon: 'restaurant', label: t('quickMenu.food'), primary: true },
])

function runQuickAction(key: string) {
  const target = { date: currentDate.value, meal: getMealSuggestion() }
  if (key === 'food') navigateTo({ path: '/diary/add', query: target })
  else if (key === 'quick') navigateTo({ path: '/diary/add', query: { ...target, quick: '1' } })
  else if (key === 'scan') navigateTo({ path: '/scan', query: target })
  else if (key === 'weight') navigateTo({ path: '/weight', query: { date: currentDate.value, log: '1' } })
  else waterSheetOpen.value = true
}

// ─── Quick-add activity bottom sheet ───────────────────────────────────────────
// Entry point is the small `dashboard__activity-add` button next to the
// "consumed" hero tile, always visible (no separate stat slot needed) —
// unlike the food/recipe sheets in diary/add.vue, there is no underlying
// entity to pick first, so this opens directly. Logs against `currentDate`
// (the day being viewed), not always "today" like the standalone /activity
// page's form.

const activitySheetVisible = ref(false)
const activityName = ref('')
const activityCaloriesStr = ref('')
const activityDurationStr = ref('')
const isAddingActivity = ref(false)

const isActivityFormValid = computed(() => {
  const cal = parseFloat(activityCaloriesStr.value)
  return activityName.value.trim().length > 0 && !isNaN(cal) && cal > 0
})

function openActivitySheet() {
  activityName.value = ''
  activityCaloriesStr.value = ''
  activityDurationStr.value = ''
  activitySheetVisible.value = true
  document.body.style.overflow = 'hidden'
}

function closeActivitySheet() {
  activitySheetVisible.value = false
  document.body.style.overflow = ''
}

async function handleAddActivity() {
  if (!isActivityFormValid.value || isAddingActivity.value) return
  isAddingActivity.value = true
  try {
    const duration = activityDurationStr.value ? parseFloat(activityDurationStr.value) : NaN
    await activityStore.addEntry(
      activityName.value.trim(),
      parseFloat(activityCaloriesStr.value),
      currentDate.value,
      !isNaN(duration) && duration > 0 ? duration : undefined,
    )
    closeActivitySheet()
  } finally {
    isAddingActivity.value = false
  }
}

function onActivitySheetKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && activitySheetVisible.value) closeActivitySheet()
}

// ─── Load data ────────────────────────────────────────────────────────────────

const isLoading = ref(true)

async function loadDate(date: string) {
  isLoading.value = true
  await diaryStore.loadForDate(date)
  isLoading.value = false
}

onMounted(() => {
  loadDate(currentDate.value)
  activityStore.loadEntries()
  window.addEventListener('keydown', onActivitySheetKeydown)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onActivitySheetKeydown)
  document.body.style.overflow = ''
})
watch(currentDate, date => loadDate(date))
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

// The overshoot (0% → 70% past-full-scale → 100% settle) is the textbook use
// case for Basix 1.5's $ease-spring — kept as a keyframe (rather than a plain
// transition) since the mid-point overshoot needs an explicit frame.
@media (prefers-reduced-motion: reduce) {
  .dashboard__hero,
  .dashboard__macros,
  .dashboard__water,
  .dashboard__meals {
    animation: none !important;
  }

  .progress-bar,
  .skeleton,
  .skeleton-text {
    transition: none !important;
    animation: none !important;
  }
}

// ─── Layout ───────────────────────────────────────────────────────────────────

.dashboard {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 1.25);
  padding-bottom: calc(#{$spacing} * 4 + 3.5rem); // room for FAB
}

// ─── Date nav ─────────────────────────────────────────────────────────────────

.dashboard__date-nav {
  display: flex;
  align-items: center;
  gap: $spacing * 0.25;
}

.dashboard__date-btn {
  flex-shrink: 0;
}

.dashboard__date-center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
}

.dashboard__date-label {
  font-weight: 600;
  font-size: var(--fs-base);
  letter-spacing: -0.01em;
  color: var(--primary-text);
}

.dashboard__streak-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  font-size: var(--fs-xs);
  font-weight: 600;
  padding: 0.15rem 0.55rem;
  background: var(--accent-color-tint);
  color: var(--app-accent-text);
  border-radius: var(--radius-full);
  pointer-events: none;
}

.dashboard__streak-icon {
  color: var(--app-accent-text);
}

.dashboard__heute-chip {
  flex-shrink: 0;
  font-size: var(--fs-xs);
  font-weight: 600;
  margin-left: auto;
}

// ─── Today chip transition ─────────────────────────────────────────────────────

.heute-fade-enter-active,
.heute-fade-leave-active {
  transition: opacity $duration-base $ease-standard, transform $duration-base $ease-standard;
}

.heute-fade-enter-from,
.heute-fade-leave-to {
  opacity: 0;
  transform: scale(0.85);
}

// ─── Hero section ─────────────────────────────────────────────────────────────

.dashboard__hero {
  background: linear-gradient(
    135deg,
    var(--primary-bg) 0%,
    var(--accent-color-tint) 100%
  );
  border-radius: var(--radius-xl);
  padding: calc(#{$spacing} * 1.25) calc(#{$spacing} * 1.5);
  animation: fadeSlideUp 500ms $ease-out-soft both;

  &--over {
    background: linear-gradient(
      135deg,
      var(--primary-bg) 0%,
      var(--error-tint) 100%
    );
  }
}

.dashboard__hero-body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $spacing;
  margin-bottom: calc(#{$spacing} * 0.875);
}

.dashboard__remaining {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.dashboard__remaining-number {
  font-size: var(--fs-display-sm);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--primary-text);
  transition: color $duration-base $ease-standard;

  // Over goal: the number itself goes negative and red (e.g. "-180") instead
  // of clamping to 0 with a separate caption below — one signed headline
  // number reads faster than two disjoint pieces of text.
  &--over {
    color: var(--error);
  }
}

.dashboard__remaining-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.dashboard__hero-stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  padding-top: 0.4rem;
  flex-shrink: 0;
}

.dashboard__stat-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

// Activity tile = quick-add button. The padding is cancelled by the negative
// margin, so it looks like a plain stat but is comfortably tappable.
.dashboard__activity {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.1rem;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.25rem 0.5rem;
  margin: -0.25rem -0.5rem;
  background: none;
  border: none;
  border-radius: var(--radius-md);
  font-family: inherit;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard;

  &:hover,
  &:active {
    background: var(--success-tint);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }
}

.dashboard__activity-value-row {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--app-success-text);
}

// --success = "credit", matching the app's "down/back is good" polarity.
.dashboard__activity-value {
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

// ─── Calorie bar ──────────────────────────────────────────────────────────────

.dashboard__hero-progress {
  position: relative; // anchors zone and edge; Basix `.progress` already clips
  height: 0.75rem;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--primary-text) 6%, var(--primary-bg));
}

// Neutral and hatched on purpose: it must never read as "already eaten", which
// is always a solid colour.
@mixin pace-hatch {
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--primary-text) 20%, var(--primary-bg)) 0 2px,
    color-mix(in srgb, var(--primary-text) 10%, var(--primary-bg)) 2px 4px
  );
}

.dashboard__pace-zone {
  @include pace-hatch;
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
}

.dashboard__hero-fill {
  position: relative; // paints above the zone
  border-radius: var(--radius-full);
  transition: width 700ms $ease-out-soft;

  // The text variant of the accent keeps >=3:1 against the zone in dark mode,
  // where the plain accent does not.
  &.accent {
    background: var(--app-accent-text);
  }
}

// Ends exactly where the zone ends: dark on the open track, page-coloured once
// the fill has passed it.
.dashboard__pace-edge {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  margin-left: -2px;
  background: color-mix(in srgb, var(--primary-text) 60%, var(--primary-bg));

  &--covered {
    background: var(--primary-bg);
  }
}

.dashboard__hero-scale {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.15rem $spacing;
  margin-top: calc(#{$spacing} * 0.4);
}

.dashboard__scale-label {
  font-size: var(--fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--primary-text);
  white-space: nowrap;

  &--goal {
    margin-left: auto;
    font-weight: 500;
    color: var(--secondary-text);
  }
}

// A descriptive hint, never a judgment: no status colours. The swatch ties the
// sentence to the hatched zone in the bar.
.dashboard__pace-caption {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: calc(#{$spacing} * 0.4) 0 0; // overrides the Basix <p> bottom margin
  font-size: var(--fs-xs);
  line-height: 1.4;
  color: var(--secondary-text);
}

.dashboard__pace-swatch {
  @include pace-hatch;
  flex-shrink: 0;
  width: 1rem;
  height: 0.625rem;
  border-right: 2px solid color-mix(in srgb, var(--primary-text) 60%, var(--primary-bg));
}

@media (prefers-reduced-motion: reduce) {
  .dashboard__hero-progress .dashboard__hero-fill {
    transition: none;
  }
}

// ─── Macro bars ───────────────────────────────────────────────────────────────

.dashboard__macros {
  background: var(--primary-bg);
  border-radius: var(--radius-xl);
  padding: $spacing calc(#{$spacing} * 1.25);
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.9);
  animation: fadeSlideUp 500ms $ease-out-soft 80ms both;
}

.dashboard__macro {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.dashboard__macro-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dashboard__macro-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dashboard__macro-label {
  font-size: var(--fs-base-sm);
  font-weight: 500;
  color: var(--primary-text);
  flex: 1;
}

.dashboard__macro-value {
  font-size: var(--fs-base-sm);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.01em;
}

.dashboard__macro-unit {
  font-weight: 500;
  color: var(--secondary-text);
}

.dashboard__macro-goal {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--secondary-text);
}

.dashboard__macro-bar {
  height: 5px;
  border-radius: var(--radius-full);
  overflow: hidden;

  .progress-bar {
    transition: width 700ms $ease-out-soft 100ms;
    border-radius: var(--radius-full);
  }
}

// ─── Water tracker ────────────────────────────────────────────────────────────
// Plain panel matching .dashboard__macros — was the one boxy `.card
// .card-bordered` leftover on an otherwise card-grid-free dashboard.

.dashboard__water {
  background: var(--primary-bg);
  border-radius: var(--radius-xl);
  padding: $spacing calc(#{$spacing} * 1.25);
  animation: fadeSlideUp 500ms $ease-out-soft 160ms both;
}

.dashboard__water-header {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin-bottom: calc(#{$spacing} * 0.6);
}

.dashboard__water-icon {
  color: var(--water-color-text);
  flex-shrink: 0;
}

.dashboard__water-title {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
  flex: 1;
}

.dashboard__water-amount {
  font-size: var(--fs-base-sm);
  font-weight: 700;
  color: var(--primary-text);
}

.dashboard__water-unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  margin-left: 1px;
}

.dashboard__water-goal {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--secondary-text);
}

.dashboard__water-progress {
  height: 5px;
  border-radius: var(--radius-full);
  overflow: hidden;
  margin-bottom: calc(#{$spacing} * 0.875);

  .progress-bar {
    transition: width 700ms $ease-out-soft 200ms;
  }
}

.dashboard__water-actions {
  display: flex;
  gap: calc(#{$spacing} * 0.5);
}

.dashboard__water-btn {
  flex: 1;
  font-weight: 600;
  font-size: var(--fs-sm);
}

// ─── Meal sections ────────────────────────────────────────────────────────────

.dashboard__meals {
  display: flex;
  flex-direction: column;
  gap: 1px;
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--divider);
  animation: fadeSlideUp 500ms $ease-out-soft 240ms both;
}

.dashboard__meal {
  background: var(--primary-bg);
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 1.125);
  transition: background-color $duration-base $ease-standard;

  &:first-child { border-radius: var(--radius-xl) var(--radius-xl) 0 0; }
  &:last-child  { border-radius: 0 0 var(--radius-xl) var(--radius-xl); }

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

    .dashboard__meal-name {
      color: var(--entry-meta-rest);
    }
  }
}

.dashboard__meal-header {
  display: flex;
  align-items: center;
  gap: $spacing * 0.25;
  min-height: 2rem;
}

.dashboard__meal-name {
  font-size: var(--fs-sm);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--secondary-text);
  flex: 1;
  // Header row is crowded (name + "Jetzt" chip + kcal + menu + add): the name
  // gives way (ellipsis) so kcal and chip never wrap onto two lines.
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dashboard__meal-now {
  flex-shrink: 0;
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: var(--app-accent-text);
  background: var(--primary-bg);
  border: 1px solid var(--accent-color);
  border-radius: var(--radius-full);
  padding: 0.1rem 0.4rem;
}

.dashboard__meal-kcal {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--primary-text);
}

// Brief accent wash after a paste so the new entries are easy to spot.
.dashboard__meal--pasted {
  animation: mealPasted 900ms $ease-out-soft;
}

@keyframes mealPasted {
  0%   { box-shadow: inset 0 0 0 2px var(--accent-color); }
  100% { box-shadow: inset 0 0 0 2px transparent; }
}

@media (prefers-reduced-motion: reduce) {
  .dashboard__meal--pasted { animation: none; }
}

.dashboard__meal-add {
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

.dashboard__entries {
  list-style: none;
  padding: 0;
  margin: 0.4rem 0 0;
  display: flex;
  flex-direction: column;
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.dashboard__meal-empty {
  margin: 0.35rem 0 0;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  font-style: italic;
}

// ─── FAB ──────────────────────────────────────────────────────────────────────

// ─── Activity quick-add sheet ──────────────────────────────────────────────
// Mirrors diary/add.vue's `da-sheet__*` sheet-body pattern (same bottom-sheet
// shell classes, same section/field structure) so the two entry points feel
// like one family — kept as its own `act-sheet__*` block since scoped styles
// can't be shared across SFCs.

.act-sheet__title-group {
  flex: 1;
  min-width: 0;

  .title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.act-sheet__section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: $spacing;
}

.act-sheet__section-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
}

.act-sheet__optional {
  text-transform: none;
  font-weight: 500;
  letter-spacing: 0;
}

.act-sheet__field-group {
  margin: 0;
}

.act-sheet__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(#{$spacing} * 0.75);
}

.act-sheet__field {
  min-width: 0;
}

.act-sheet__num-input {
  // Remove spinner arrows on number inputs
  -moz-appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
}

.act-sheet__input-unit {
  padding: 0 calc(#{$spacing} * 0.625);
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  flex-shrink: 0;
  pointer-events: none;
  user-select: none;
}

// ─── Skeleton loading state ────────────────────────────────────────────────
// Shown while `diaryStore.loadForDate()` is in flight (initial mount and any
// date change), sized to roughly match each section's real content so
// nothing visibly jumps once the data lands. Uses Basix's `.skeleton` /
// `.skeleton-text` shimmer classes (progress.scss) — only the width/height
// per placeholder is custom.

.dashboard__skel-number {
  width: 8rem; // fixed: the column has no width of its own to take a % of
  height: clamp(2.6rem, 12vw, 3.5rem);
  border-radius: var(--radius-md);
}

.dashboard__skel-label {
  width: 6rem;
  height: 0.75rem;
  margin-block: 0.25rem;
}

.dashboard__skel-activity {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.6rem;
  min-height: 2.25rem;
}

.dashboard__skel-stat {
  width: 3rem;
}

.dashboard__skel-hero-bar {
  width: 100%;
  height: 0.75rem;
  border-radius: var(--radius-full);
}

.dashboard__skel-scale {
  width: 30%;
  height: 0.75rem;
  margin-block: 0.25rem;
}

.dashboard__skel-caption {
  width: 60%;
  height: 0.75rem;
  margin-block: 0.15rem;
}

.dashboard__skel-progress {
  width: 100%;
  height: 6px;
  margin-top: calc(#{$spacing} * 0.875);
}

.dashboard__skel-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dashboard__skel-macro-label {
  width: 45%;
}

.dashboard__skel-macro-bar {
  width: 100%;
  height: 5px;
  margin-top: 0.35rem;
}

.dashboard__skel-water-title {
  width: 35%;
}

.dashboard__skel-meal-label {
  display: block;
  width: 30%;
  height: 0.7rem;
  margin-bottom: 0.6rem;
}

.dashboard__skel-meal-entry {
  width: 100%;
  height: 2rem;
}

// ─── Desktop: asymmetric 2-column grid ─────────────────────────────────────
// The stacked mobile order (date nav → hero → macros → water → meals) is a
// poor fit for a wide viewport — it leaves the page reading as one long,
// oddly-wide column. Instead: a wide primary column (today's calories +
// meals, the two things you actually scan first) and a narrower "at a
// glance" rail (macros + water) beside it. `.dashboard.page-content` beats
// the shared `.page-content` max-width via scoped-attribute specificity.
// Placed at the end of the stylesheet so it reliably wins the cascade over
// any of the unconditional per-section rules above.
@media (min-width: $breakpoint-desktop) {
  .dashboard {
    max-width: 1080px;
    display: grid;
    grid-template-columns: 1.7fr 1fr;
    grid-template-areas:
      "nav    nav"
      "hero   macros"
      "water  macros"
      "meals  meals";
    align-items: start;
    gap: calc(#{$spacing} * 1.25);
  }

  .dashboard__date-nav { grid-area: nav; }
  .dashboard__hero     { grid-area: hero; }
  .dashboard__macros   { grid-area: macros; height: 100%; }
  .dashboard__water    { grid-area: water; }
  .dashboard__meals    { grid-area: meals; }
}
.dashboard__water-open {
  width: 100%;
  min-height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  text-align: left;
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

.dashboard__water-chevron { color: var(--secondary-text); }
</style>
