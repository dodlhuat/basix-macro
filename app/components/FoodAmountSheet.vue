<!-- How much of a food: preview, amount and, when logging, the meal. -->
<template>
  <AppSheet
    :open="open"
    :title="food?.name ?? ''"
    :subtitle="food ? `${formatUnit(Math.round(food.calories_per_100g), 'kcal', locale)} / 100\u00a0g` : undefined"
    initial-focus=".amount-stepper__input"
    truncate
    :busy="busy"
    @close="emit('close')"
    @submit="submit"
  >
    <SheetSection v-if="meal" :label="$t('diary.sheet.meal')">
      <MealChips :model-value="meal" @update:model-value="emit('update:meal', $event)" />
    </SheetSection>

    <SheetSection :label="$t('diary.sheet.amount')">
      <AmountStepper
        v-model="amount"
        :step="10"
        :min="1"
        :max="9999"
        unit="g"
        :label="$t('diary.sheet.amountAria')"
        :decrease-label="$t('diary.sheet.decrease10')"
        :increase-label="$t('diary.sheet.increase10')"
      />
    </SheetSection>

    <NutritionPreview v-if="nutrition" v-bind="nutrition" :plain-calories="plainCalories" />

    <template #footer>
      <button type="button" class="button" :disabled="busy" @click="emit('close')">{{ $t('common.cancel') }}</button>
      <button type="button" class="button button-primary" :disabled="busy || !isValid" @click="submit">
        <span v-if="busy" class="loading" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ $t('common.add') }}
        </template>
      </button>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../db'
import type { MealType } from '../utils/mealClipboard'

const props = defineProps<{
  open: boolean
  food: FoodItem | null
  /** Without a meal there is no choice of one (recipe ingredients). */
  meal?: MealType
  busy?: boolean
  plainCalories?: boolean
}>()

const amount = defineModel<number>('amount', { required: true })

const emit = defineEmits<{ close: [], add: [], 'update:meal': [meal: MealType] }>()

const isValid = computed(() => isValidQuantity(amount.value, 9999))

const { locale } = useI18n()

const nutrition = computed(() => {
  if (!props.food || !(amount.value > 0)) return null
  const factor = amount.value / 100
  return {
    calories: Math.round(props.food.calories_per_100g * factor),
    protein: props.food.protein_per_100g * factor,
    carbs: props.food.carbs_per_100g * factor,
    fat: props.food.fat_per_100g * factor,
  }
})

function submit() {
  if (props.open && !props.busy && isValid.value) emit('add')
}
</script>
