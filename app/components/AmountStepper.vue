<!-- A number with its unit between a minus and a plus button (grams, servings). -->
<template>
  <div class="amount-stepper">
    <button
      type="button"
      class="button button-outline amount-stepper__button"
      :disabled="!(Number(model) > step)"
      :aria-label="decreaseLabel"
      @click="change(-step)"
    >
      <AppIcon name="remove" size="1rem" />
    </button>
    <div class="form-group amount-stepper__group">
      <div class="input-group">
        <input
          ref="input"
          v-model.number="model"
          type="number"
          inputmode="decimal"
          enterkeyhint="done"
          :min="min"
          :max="max"
          :step="min < 1 ? step : 1"
          :aria-label="label"
          class="amount-stepper__input"
          @focus="selectAll"
          @beforeinput="typed = true"
        >
        <span class="amount-stepper__unit">{{ unit }}</span>
      </div>
    </div>
    <button type="button" class="button button-outline amount-stepper__button" :aria-label="increaseLabel" @click="change(step)">
      <AppIcon name="add" size="1rem" />
    </button>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  step: number
  min: number
  max: number
  unit: string
  label: string
  decreaseLabel: string
  increaseLabel: string
}>()

const model = defineModel<number>({ required: true })

const input = ref<HTMLInputElement | null>(null)
let typed = false

// The current value is selected, so that typing replaces it.
function selectAll() {
  typed = false
  input.value?.select()
}

// The last used amount arrives after the field already has the focus.
watch(model, async () => {
  if (typed || document.activeElement !== input.value) return
  await nextTick()
  input.value?.select()
})

function change(delta: number) {
  model.value = Math.min(props.max, Math.max(props.min, (Number(model.value) || 0) + delta))
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.amount-stepper {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
}

.amount-stepper__button {
  width: 2.5rem;
  height: 2.5rem;
  flex-shrink: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
}

.amount-stepper__group {
  flex: 1;
  margin: 0;

  .input-group {
    display: flex;
    align-items: center;
  }
}

.amount-stepper__input {
  flex: 1;
  text-align: center;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

.amount-stepper__unit {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  padding-right: calc(#{$spacing} * 0.5);
  flex-shrink: 0;
}
</style>
