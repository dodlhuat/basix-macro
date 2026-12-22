<!-- Choice of the meal. A group of toggle buttons: it picks a value, it is not a tab list. -->
<template>
  <div class="chips" role="group" :aria-label="$t('diary.sheet.meal')">
    <button
      v-for="meal in MEALS"
      :key="meal"
      type="button"
      class="chip clickable"
      :class="{ selected: model === meal }"
      :aria-pressed="model === meal"
      @click="model = meal"
    >
      {{ $t(`meal.${meal}`) }}
    </button>
  </div>
</template>

<script setup lang="ts">
import type { MealType } from '../utils/mealClipboard'

const model = defineModel<MealType>({ required: true })

const MEALS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
</script>
