<template>
  <div class="food-form page-content">

    <!-- Loading state -->
    <div v-if="isLoading" class="food-form__loading">
      <span class="spinner" :aria-label="$t('common.loading')" />
    </div>

    <!-- Not found -->
    <div v-else-if="!food" class="food-form__not-found">
      <AppIcon name="error" size="2.5rem" class="food-form__not-found-icon" />
      <p>{{ $t('food.edit.notFound') }}</p>
      <button class="button button-outline" @click="navigateTo('/food')">{{ $t('common.back') }}</button>
    </div>

    <template v-else>

      <form class="food-form__body" novalidate @submit.prevent="handleSave">

        <div class="app-card form-card">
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
        </div>

        <section class="app-card form-card">
          <!-- Main macros grid -->
          <h2 class="section-title">{{ $t('food.form.nutrientsPer100') }}</h2>

          <div class="food-form__macro-grid">

            <div class="form-group" :class="{ 'food-form__field--error': errors.calories_per_100g }">
              <label for="calories">
                <span class="food-form__macro-dot food-form__macro-dot--kcal" aria-hidden="true" />
                {{ $t('common.calories') }}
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
                  placeholder="0"
                  :aria-invalid="!!errors.calories_per_100g"
                  @blur="validateField('calories_per_100g')"
                >
                <span class="input-addon">kcal</span>
              </div>
              <p v-if="errors.calories_per_100g" class="food-form__error-msg" role="alert">
                {{ errors.calories_per_100g }}
              </p>
            </div>

            <div class="form-group" :class="{ 'food-form__field--error': errors.protein_per_100g }">
              <label for="protein">
                <span class="food-form__macro-dot food-form__macro-dot--protein" aria-hidden="true" />
                {{ $t('common.protein') }}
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
                  placeholder="0"
                  :aria-invalid="!!errors.protein_per_100g"
                  @blur="validateField('protein_per_100g')"
                >
                <span class="input-addon">g</span>
              </div>
              <p v-if="errors.protein_per_100g" class="food-form__error-msg" role="alert">
                {{ errors.protein_per_100g }}
              </p>
            </div>

            <div class="form-group" :class="{ 'food-form__field--error': errors.carbs_per_100g }">
              <label for="carbs">
                <span class="food-form__macro-dot food-form__macro-dot--carbs" aria-hidden="true" />
                {{ $t('common.carbs') }}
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
                  placeholder="0"
                  :aria-invalid="!!errors.carbs_per_100g"
                  @blur="validateField('carbs_per_100g')"
                >
                <span class="input-addon">g</span>
              </div>
              <p v-if="errors.carbs_per_100g" class="food-form__error-msg" role="alert">
                {{ errors.carbs_per_100g }}
              </p>
            </div>

            <div class="form-group" :class="{ 'food-form__field--error': errors.fat_per_100g }">
              <label for="fat">
                <span class="food-form__macro-dot food-form__macro-dot--fat" aria-hidden="true" />
                {{ $t('common.fat') }}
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
                  placeholder="0"
                  :aria-invalid="!!errors.fat_per_100g"
                  @blur="validateField('fat_per_100g')"
                >
                <span class="input-addon">g</span>
              </div>
              <p v-if="errors.fat_per_100g" class="food-form__error-msg" role="alert">
                {{ errors.fat_per_100g }}
              </p>
            </div>

          </div>

          <!-- Live calorie sanity check -->
          <div v-if="macroCalories > 0" class="food-form__preview food-form__preview--inset" role="status" aria-live="polite">
            <AppIcon name="info" size="0.9rem" class="food-form__preview-icon" />
            <span>
              {{ $t('food.form.macroCalc') }}
              <strong>{{ formatUnit(macroCalories, 'kcal', locale) }}</strong>
              <template v-if="calorieDeviation > 15">
                — {{ $t('food.form.macroDeviation', { n: form.calories_per_100g || 0 }) }}
              </template>
            </span>
          </div>
        </section>

        <section class="app-card form-card">
          <!-- Optional fields -->
          <h2 class="section-title">{{ $t('food.form.optionalTitle') }} <span class="food-form__optional">({{ $t('common.optional') }})</span></h2>

          <div class="food-form__macro-grid">
            <div class="form-group">
              <label for="fiber">{{ $t('food.form.fiber') }}</label>
              <div class="input-group">
                <input
                  id="fiber"
                  v-model.number="form.fiber_per_100g"
                  type="number"
                  inputmode="decimal"
                  enterkeyhint="next"
                  min="0"
                  step="0.1"
                  placeholder="0"
                >
                <span class="input-addon">g</span>
              </div>
            </div>

            <div class="form-group">
              <label for="sugar">{{ $t('food.form.sugar') }}</label>
              <div class="input-group">
                <input
                  id="sugar"
                  v-model.number="form.sugar_per_100g"
                  type="number"
                  inputmode="decimal"
                  enterkeyhint="next"
                  min="0"
                  step="0.1"
                  placeholder="0"
                >
                <span class="input-addon">g</span>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label for="barcode">{{ $t('food.form.barcode') }}</label>
            <div class="input-group">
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
          </div>
        </section>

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

      <button
        type="button"
        class="button app-delete food-form__delete-btn"
        aria-haspopup="dialog"
        @click="($event.currentTarget as HTMLElement).focus(); showDeleteModal = true"
      >
        <AppIcon name="delete" size="1.125rem" />
        {{ $t('food.edit.deleteItem') }}
      </button>

    </template>

  </div>

  <ConfirmDialog
    :open="showDeleteModal"
    tone="danger"
    icon="delete_forever"
    :title="$t('food.edit.deleteTitle')"
    :confirm-label="$t('common.delete')"
    :busy="isDeleting"
    @close="showDeleteModal = false"
    @confirm="handleDelete"
  >
    <i18n-t keypath="food.edit.deleteBody" scope="global" tag="p">
      <template #name><strong>{{ food?.name }}</strong></template>
    </i18n-t>
  </ConfirmDialog>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../../../db'

definePageMeta({ title: 'food.edit.title' })
usePageHeader({ fallback: '/food' })

const { t, locale } = useI18n()

const route = useRoute()
const router = useRouter()
const foodStore = useFoodStore()

const foodId = computed(() => route.params.id as string)

// ─── Load food ────────────────────────────────────────────────────────────────

const food = ref<FoodItem | null>(null)
const isLoading = ref(true)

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

onMounted(async () => {
  const { db } = await import('../../../../db')
  food.value = await db.food_items.get(foodId.value) ?? null
  if (food.value) {
    form.name              = food.value.name
    form.brand             = food.value.brand ?? ''
    form.barcode           = food.value.barcode ?? ''
    form.calories_per_100g = food.value.calories_per_100g
    form.protein_per_100g  = food.value.protein_per_100g
    form.carbs_per_100g    = food.value.carbs_per_100g
    form.fat_per_100g      = food.value.fat_per_100g
    form.fiber_per_100g    = food.value.fiber_per_100g ?? null
    form.sugar_per_100g    = food.value.sugar_per_100g ?? null
  }
  isLoading.value = false
})

// ─── Live calorie preview ─────────────────────────────────────────────────────

const macroCalories = computed(() => {
  const p = Number(form.protein_per_100g) || 0
  const c = Number(form.carbs_per_100g)   || 0
  const f = Number(form.fat_per_100g)     || 0
  return Math.round(p * 4 + c * 4 + f * 9)
})

const calorieDeviation = computed(() => {
  const entered = Number(form.calories_per_100g) || 0
  if (!entered || !macroCalories.value) return 0
  return Math.abs(((macroCalories.value - entered) / entered) * 100)
})

// ─── Validation ───────────────────────────────────────────────────────────────

const REQUIRED_FIELDS = ['name', 'calories_per_100g', 'protein_per_100g', 'carbs_per_100g', 'fat_per_100g'] as const
const errors = reactive<Record<string, string>>({})
const submitError = ref('')

function validateField(field: string) {
  if (field === 'name') {
    errors.name = form.name.trim() ? '' : t('food.form.errorName')
  } else {
    const val = (form as Record<string, unknown>)[field]
    errors[field] = val !== null && val !== undefined && Number(val) >= 0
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

const isSaving = ref(false)

async function handleSave() {
  submitError.value = ''
  if (!validateAll()) return
  isSaving.value = true
  try {
    await foodStore.updateItem(foodId.value, {
      name:              form.name,
      brand:             form.brand || undefined,
      barcode:           form.barcode || undefined,
      calories_per_100g: Number(form.calories_per_100g),
      protein_per_100g:  Number(form.protein_per_100g),
      carbs_per_100g:    Number(form.carbs_per_100g),
      fat_per_100g:      Number(form.fat_per_100g),
      fiber_per_100g:    form.fiber_per_100g != null ? Number(form.fiber_per_100g) : undefined,
      sugar_per_100g:    form.sugar_per_100g != null ? Number(form.sugar_per_100g) : undefined,
    })
    navigateTo('/food')
  } catch {
    submitError.value = t('food.form.errorSave')
  } finally {
    isSaving.value = false
  }
}

// ─── Delete ───────────────────────────────────────────────────────────────────

const showDeleteModal = ref(false)
const isDeleting = ref(false)

async function handleDelete() {
  if (!showDeleteModal.value || isDeleting.value) return
  isDeleting.value = true
  try {
    await foodStore.deleteItem(foodId.value)
    showDeleteModal.value = false
    navigateTo('/food')
  } catch {
    submitError.value = t('food.form.errorDelete')
    showDeleteModal.value = false
  } finally {
    isDeleting.value = false
  }
}

</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Layout ───────────────────────────────────────────────────────────────────

.food-form {
  display: flex;
  flex-direction: column;
}

.food-form__body {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.75);
}

// ─── Loading / not found ──────────────────────────────────────────────────────

.food-form__loading,
.food-form__not-found {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: $spacing;
  padding: calc(#{$spacing} * 4) $spacing;
  text-align: center;
  color: var(--secondary-text);
}

.food-form__not-found-icon {
  opacity: 0.4;
}

// ─── Macro grid ───────────────────────────────────────────────────────────────

.food-form__macro-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(#{$spacing} * 0.75);
}

// ─── Labels & helpers ─────────────────────────────────────────────────────────

.food-form__optional {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--secondary-text);
}

.food-form__required {
  color: var(--error-text);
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

// ─── Error state ──────────────────────────────────────────────────────────────

.food-form__field--error label {
  color: var(--error-text);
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
  padding: calc(#{$spacing} * 0.75) var(--app-card-pad);
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  line-height: 1.4;

  strong {
    color: var(--primary-text);
    font-weight: 700;
  }
}

// Inside the nutrition card: a tinted area instead of a card in a card.
.food-form__preview--inset {
  margin: 0;
  padding: calc(#{$spacing} * 0.625) calc(#{$spacing} * 0.75);
  border-radius: var(--app-control-radius);
  background: var(--app-inset-bg);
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
