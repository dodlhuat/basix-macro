<template>
  <div class="food-form page-content">

    <!-- Page header -->
    <div class="food-form__header">
      <button
        class="button button-icon food-form__back"
        :aria-label="$t('common.back')"
        @click="router.back()"
      >
        <AppIcon name="arrow_back" size="1.25rem" />
      </button>
      <div>
        <h1 class="food-form__title">{{ $t('food.addTitle') }}</h1>
        <p v-if="diaryContext" class="food-form__context">{{ diaryContext }}</p>
      </div>
    </div>

    <form class="food-form__body" novalidate @submit.prevent="handleSave">

      <!-- Name -->
      <div class="form-group" :class="{ 'food-form__field--error': errors.name }">
        <label for="name">{{ $t('food.form.name') }} <span class="food-form__required" aria-hidden="true">*</span></label>
        <div class="input-group">
          <input
            id="name"
            v-model.trim="form.name"
            type="text"
            enterkeyhint="next"
            :placeholder="$t('food.form.namePlaceholder')"
            autocomplete="off"
            :aria-invalid="!!errors.name"
            @blur="validateField('name')"
          >
        </div>
        <p v-if="errors.name" class="food-form__error-msg" role="alert">{{ errors.name }}</p>
      </div>

      <!-- Brand -->
      <div class="form-group">
        <label for="brand">{{ $t('food.form.brand') }} <span class="food-form__optional">({{ $t('common.optional') }})</span></label>
        <div class="input-group">
          <input
            id="brand"
            v-model.trim="form.brand"
            type="text"
            enterkeyhint="next"
            :placeholder="$t('food.form.brandPlaceholder')"
            autocomplete="off"
          >
        </div>
      </div>

      <p v-if="isMissingCalories" id="missing-calories" class="food-form__preview food-form__missing">
        <AppIcon name="info" size="1rem" class="food-form__preview-icon" />
        <span>{{ $t('food.form.missingCalories') }}</span>
      </p>

      <!-- Main macros grid -->
      <p class="food-form__section-title">{{ $t('food.form.nutrientsPer100') }}</p>

      <div class="food-form__macro-grid">

        <div class="form-group" :class="{ 'food-form__field--error': errors.calories_per_100g }">
          <label for="calories">
            <span class="food-form__macro-dot food-form__macro-dot--kcal" aria-hidden="true" />
            {{ $t('common.calories') }} <span class="food-form__unit">kcal</span>
            <span class="food-form__required" aria-hidden="true">*</span>
          </label>
          <div class="input-group">
            <input
              id="calories"
              v-model.number="form.calories_per_100g"
              type="number"
              inputmode="numeric"
              enterkeyhint="next"
              min="0"
              step="1"
              :placeholder="emptyHint"
              :aria-invalid="!!errors.calories_per_100g"
              :aria-describedby="isMissingCalories ? 'missing-calories' : undefined"
              @blur="validateField('calories_per_100g')"
            >
          </div>
          <p v-if="errors.calories_per_100g" class="food-form__error-msg" role="alert">
            {{ errors.calories_per_100g }}
          </p>
        </div>

        <div class="form-group" :class="{ 'food-form__field--error': errors.protein_per_100g }">
          <label for="protein">
            <span class="food-form__macro-dot food-form__macro-dot--protein" aria-hidden="true" />
            {{ $t('common.protein') }} <span class="food-form__unit">g</span>
            <span class="food-form__required" aria-hidden="true">*</span>
          </label>
          <div class="input-group">
            <input
              id="protein"
              v-model.number="form.protein_per_100g"
              type="number"
              inputmode="decimal"
              enterkeyhint="next"
              min="0"
              step="0.1"
              :placeholder="emptyHint"
              :aria-invalid="!!errors.protein_per_100g"
              @blur="validateField('protein_per_100g')"
            >
          </div>
          <p v-if="errors.protein_per_100g" class="food-form__error-msg" role="alert">
            {{ errors.protein_per_100g }}
          </p>
        </div>

        <div class="form-group" :class="{ 'food-form__field--error': errors.carbs_per_100g }">
          <label for="carbs">
            <span class="food-form__macro-dot food-form__macro-dot--carbs" aria-hidden="true" />
            {{ $t('common.carbs') }} <span class="food-form__unit">g</span>
            <span class="food-form__required" aria-hidden="true">*</span>
          </label>
          <div class="input-group">
            <input
              id="carbs"
              v-model.number="form.carbs_per_100g"
              type="number"
              inputmode="decimal"
              enterkeyhint="next"
              min="0"
              step="0.1"
              :placeholder="emptyHint"
              :aria-invalid="!!errors.carbs_per_100g"
              @blur="validateField('carbs_per_100g')"
            >
          </div>
          <p v-if="errors.carbs_per_100g" class="food-form__error-msg" role="alert">
            {{ errors.carbs_per_100g }}
          </p>
        </div>

        <div class="form-group" :class="{ 'food-form__field--error': errors.fat_per_100g }">
          <label for="fat">
            <span class="food-form__macro-dot food-form__macro-dot--fat" aria-hidden="true" />
            {{ $t('common.fat') }} <span class="food-form__unit">g</span>
            <span class="food-form__required" aria-hidden="true">*</span>
          </label>
          <div class="input-group">
            <input
              id="fat"
              v-model.number="form.fat_per_100g"
              type="number"
              inputmode="decimal"
              enterkeyhint="next"
              min="0"
              step="0.1"
              :placeholder="emptyHint"
              :aria-invalid="!!errors.fat_per_100g"
              @blur="validateField('fat_per_100g')"
            >
          </div>
          <p v-if="errors.fat_per_100g" class="food-form__error-msg" role="alert">
            {{ errors.fat_per_100g }}
          </p>
        </div>

      </div>

      <!-- Live calorie sanity check -->
      <div v-if="showMacroCheck" class="food-form__preview" role="status" aria-live="polite">
        <AppIcon name="info" size="0.9rem" class="food-form__preview-icon" />
        <span>
          {{ $t('food.form.macroCalc') }}
          <strong>{{ macroCalories }} kcal</strong>
          <template v-if="calorieDeviation > 15">
            — {{ $t('food.form.macroDeviation', { n: form.calories_per_100g || 0 }) }}
          </template>
        </span>
      </div>

      <!-- Optional fields -->
      <p class="food-form__section-title">{{ $t('food.form.optionalTitle') }} <span class="food-form__optional">({{ $t('common.optional') }})</span></p>

      <div class="food-form__macro-grid">
        <div class="form-group">
          <label for="fiber">{{ $t('food.form.fiber') }} <span class="food-form__unit">g</span></label>
          <div class="input-group">
            <input
              id="fiber"
              v-model.number="form.fiber_per_100g"
              type="number"
              inputmode="decimal"
              enterkeyhint="next"
              min="0"
              step="0.1"
              :placeholder="emptyHint"
            >
          </div>
        </div>

        <div class="form-group">
          <label for="sugar">{{ $t('food.form.sugar') }} <span class="food-form__unit">g</span></label>
          <div class="input-group">
            <input
              id="sugar"
              v-model.number="form.sugar_per_100g"
              type="number"
              inputmode="decimal"
              enterkeyhint="next"
              min="0"
              step="0.1"
              :placeholder="emptyHint"
            >
          </div>
        </div>
      </div>

      <div class="form-group">
        <label for="barcode">{{ $t('food.form.barcode') }}</label>
        <div class="food-form__barcode-row">
          <div class="input-group food-form__barcode-input">
            <input
              id="barcode"
              v-model.trim="form.barcode"
              type="text"
              enterkeyhint="done"
              inputmode="numeric"
              placeholder="EAN/GTIN"
              autocomplete="off"
            >
          </div>
          <button
            type="button"
            class="button button-icon food-form__scan-btn"
            :aria-label="$t('diary.scanBarcode')"
            @click="scanBarcode"
          >
            <AppIcon name="qr_code_scanner" size="1.25rem" />
          </button>
        </div>
      </div>

      <!-- Error summary -->
      <div v-if="submitError" class="alert alert-error food-form__alert" role="alert">
        {{ submitError }}
      </div>

      <!-- Actions -->
      <div class="food-form__actions">
        <button type="button" class="button food-form__cancel" @click="router.back()">
          {{ $t('common.cancel') }}
        </button>
        <button type="submit" class="button button-primary food-form__save" :disabled="isSaving">
          <span v-if="isSaving" class="loading" />
          <template v-else>
            <AppIcon name="check" size="1rem" />
            {{ $t('common.save') }}
          </template>
        </button>
      </div>

    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ title: 'Add Food' })

const foodStore = useFoodStore()
const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n()
const { showToast } = useToast()
const { pendingFoodId } = useFoodCreation()

// ─── Form state ───────────────────────────────────────────────────────────────

const form = reactive({
  name:              '',
  brand:             '',
  barcode:           '',
  calories_per_100g: null as number | null,
  protein_per_100g:  null as number | null,
  carbs_per_100g:    null as number | null,
  fat_per_100g:      null as number | null,
  fiber_per_100g:    null as number | null,
  sugar_per_100g:    null as number | null,
})

const errors = reactive<Record<string, string>>({})
const isSaving = ref(false)
const submitError = ref('')

// ─── Where this form was opened from ──────────────────────────────────────────

const queryDate = route.query.date as string | undefined
const queryMeal = route.query.meal as string | undefined

/** "Lunch · Today" when the food is being created for a diary entry. */
const diaryContext = computed(() => {
  if (!queryDate || !queryMeal) return ''
  const day = queryDate === toLocalDateStr(new Date())
    ? t('common.today')
    : new Date(`${queryDate}T12:00:00`).toLocaleDateString(locale.value === 'en' ? 'en-US' : 'de-DE', { day: 'numeric', month: 'long' })
  return `${t(`meal.${queryMeal}`)} · ${day}`
})

// The scanner found the product, but without calories: those are asked for here.
const isMissingCalories = route.query.missing === 'calories'
/** An empty field must not look like a 0 when the value is simply unknown. */
const emptyHint = computed(() => isMissingCalories ? t('food.form.unknown') : '0')

// ─── Pre-fill ─────────────────────────────────────────────────────────────────

// What was typed survives the trip to the scanner.
const draft = useState<typeof form | null>('foodFormDraft', () => null)
const capturedBarcode = useState<string | null>('capturedBarcode', () => null)

onMounted(() => {
  if (draft.value) Object.assign(form, draft.value)
  else {
    form.name = String(route.query.name ?? '')
    form.barcode = String(route.query.barcode ?? '')
    form.brand = String(route.query.brand ?? '')
    const known = (key: string) => route.query[key] === undefined ? null : Number(route.query[key])
    form.protein_per_100g = known('protein')
    form.carbs_per_100g = known('carbs')
    form.fat_per_100g = known('fat')
    form.fiber_per_100g = known('fiber')
    form.sugar_per_100g = known('sugar')
  }
  if (capturedBarcode.value) form.barcode = capturedBarcode.value
  if (isMissingCalories && !draft.value) nextTick(() => document.getElementById('calories')?.focus())
  draft.value = null
  capturedBarcode.value = null
})

function scanBarcode() {
  draft.value = { ...form }
  navigateTo('/scan?returnTo=/food/add')
}

/** Back to the page that asked for a new food; the form leaves the history. */
async function finish(id: string) {
  // Opened by the diary, the scanner or a recipe: that page is right behind us.
  if (route.query.back && window.history.state?.back) {
    pendingFoodId.value = id
    router.back()
  }
  else if (queryDate && queryMeal) {
    await navigateTo({ path: '/diary/add', query: { date: queryDate, meal: queryMeal, food_id: id } }, { replace: true })
  }
  else {
    showToast(t('food.created', { name: form.name }))
    await navigateTo('/food')
  }
}

// ─── Live calorie preview ─────────────────────────────────────────────────────

const macroCalories = computed(() => {
  const p = Number(form.protein_per_100g) || 0
  const c = Number(form.carbs_per_100g)   || 0
  const f = Number(form.fat_per_100g)     || 0
  return Math.round(p * 4 + c * 4 + f * 9)
})

// With an unknown macro counted as 0 the sum would be misleading.
const showMacroCheck = computed(() => macroCalories.value > 0
  && !(isMissingCalories && [form.protein_per_100g, form.carbs_per_100g, form.fat_per_100g].some(v => !isFilled(v))))

const calorieDeviation = computed(() => {
  const entered = Number(form.calories_per_100g) || 0
  if (!entered || !macroCalories.value) return 0
  return Math.abs(((macroCalories.value - entered) / entered) * 100)
})

// ─── Validation ───────────────────────────────────────────────────────────────

const REQUIRED_FIELDS = ['name', 'calories_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g'] as const

const isFilled = (val: unknown) => val !== null && val !== undefined && val !== ''

function validateField(field: string) {
  if (field === 'name') {
    errors.name = form.name.trim() ? '' : t('food.form.errorName')
  } else {
    const val = (form as Record<string, unknown>)[field]
    // A cleared number input yields '', which is not a 0.
    errors[field] = isFilled(val) && Number(val) >= 0
      ? ''
      : t('food.form.errorValue')
  }
}

function validateAll(): boolean {
  let valid = true
  for (const f of REQUIRED_FIELDS) {
    validateField(f)
    if (errors[f]) valid = false
  }
  return valid
}

// ─── Save ─────────────────────────────────────────────────────────────────────

async function handleSave() {
  submitError.value = ''
  if (!validateAll()) return
  isSaving.value = true
  try {
    const id = await foodStore.addItem({
      name:              form.name,
      brand:             form.brand || undefined,
      barcode:           form.barcode || undefined,
      calories_per_100g: Number(form.calories_per_100g),
      protein_per_100g:  Number(form.protein_per_100g),
      carbs_per_100g:    Number(form.carbs_per_100g),
      fat_per_100g:      Number(form.fat_per_100g),
      fiber_per_100g:    isFilled(form.fiber_per_100g) ? Number(form.fiber_per_100g) : undefined,
      sugar_per_100g:    isFilled(form.sugar_per_100g) ? Number(form.sugar_per_100g) : undefined,
      source:            'manual',
      is_favorite:       false,
    })
    await finish(id)
  } catch {
    submitError.value = t('food.form.errorSave')
  } finally {
    isSaving.value = false
  }
}
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Layout ───────────────────────────────────────────────────────────────────

.food-form {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.food-form__header {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: calc(#{$spacing} * 1.25);
}

.food-form__back {
  flex-shrink: 0;
  margin-left: calc(#{$spacing} * -0.5);
}

.food-form__title {
  font-size: var(--fs-xl);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--primary-text);
  line-height: 1.1;
}

.food-form__context {
  margin-top: 0.15rem;
  font-size: var(--fs-sm);
  font-weight: 500;
  color: var(--secondary-text);
}

.food-form__missing { margin: 0; }

.food-form__body {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.75);
}

// ─── Section title ────────────────────────────────────────────────────────────

.food-form__section-title {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
  margin-top: calc(#{$spacing} * 0.5);
  margin-bottom: calc(#{$spacing} * -0.25);
}

// ─── Macro grid (2 columns) ───────────────────────────────────────────────────

.food-form__macro-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(#{$spacing} * 0.75);
}

// ─── Labels & helpers ─────────────────────────────────────────────────────────

.food-form__unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  margin-left: 0.15rem;
}

.food-form__optional {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--secondary-text);
}

.food-form__required {
  color: var(--error);
  margin-left: 0.1rem;
}

// ─── Macro colored dots ───────────────────────────────────────────────────────

.food-form__macro-dot {
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  margin-right: 0.3rem;
  vertical-align: middle;

  &--kcal    { background: var(--macro-calories); }
  &--protein { background: var(--macro-protein); }
  &--carbs   { background: var(--macro-carbs); }
  &--fat     { background: var(--macro-fat); }
}

// ─── Barcode field + scan button ──────────────────────────────────────────────

.food-form__barcode-row {
  display: flex;
  align-items: flex-start;
  gap: $spacing;
}

.food-form__barcode-input {
  flex: 1;
}

.food-form__scan-btn {
  flex-shrink: 0;
  color: var(--app-accent-text);
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  transition: background $duration-fast $ease-standard, transform $duration-base $ease-standard;

  &:hover,
  &:focus-visible {
    background: var(--accent-color-tint);
    transform: scale(1.08);
  }

  &:active {
    transform: scale(0.93);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }
}

// ─── Error state ──────────────────────────────────────────────────────────────

.food-form__field--error {
  label { color: var(--error); }

  .input-group {
    border-color: var(--error);
    box-shadow: 0 0 0 2px var(--error-tint);
  }
}

.food-form__error-msg {
  font-size: var(--fs-xs);
  color: var(--error);
  margin-top: 0.2rem;
}

// ─── Live calorie preview ─────────────────────────────────────────────────────

.food-form__preview {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.4);
  background: var(--secondary-background);
  border-radius: var(--radius-md);
  padding: calc(#{$spacing} * 0.6) calc(#{$spacing} * 0.75);
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  line-height: 1.4;

  strong {
    color: var(--primary-text);
    font-weight: 700;
  }
}

.food-form__preview-icon {
  flex-shrink: 0;
  color: var(--app-accent-text);
}

// ─── Alert ────────────────────────────────────────────────────────────────────

.food-form__alert {
  margin-top: calc(#{$spacing} * 0.25);
}

// ─── Actions ──────────────────────────────────────────────────────────────────

.food-form__actions {
  display: flex;
  gap: calc(#{$spacing} * 0.75);
  margin-top: calc(#{$spacing} * 0.5);
  padding-bottom: calc(#{$spacing} * 2);
}

.food-form__cancel {
  flex: 0 0 auto;
}

.food-form__save {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  font-weight: 600;
}
</style>
