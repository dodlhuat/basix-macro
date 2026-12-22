<!-- Log an activity for the day on screen (dashboard and diary). -->
<template>
  <AppSheet
    :open="open"
    :title="$t('activity.addEntry')"
    :subtitle="subtitle"
    initial-focus=".activity-sheet__name"
    truncate
    :busy="isAdding"
    @close="emit('close')"
    @submit="add"
  >
    <div class="activity-sheet__section">
      <label class="activity-sheet__label" :for="`${id}-name`">{{ $t('activity.nameLabel') }}</label>
      <div class="form-group activity-sheet__group">
        <div class="input-group">
          <input
            :id="`${id}-name`"
            v-model="name"
            type="text"
            class="activity-sheet__name"
            enterkeyhint="next"
            :placeholder="$t('activity.namePlaceholder')"
            maxlength="60"
          >
        </div>
      </div>
    </div>

    <div class="activity-sheet__row">
      <div class="activity-sheet__section activity-sheet__field">
        <label class="activity-sheet__label" :for="`${id}-calories`">{{ $t('activity.caloriesLabel') }}</label>
        <div class="form-group activity-sheet__group">
          <div class="input-group">
            <input
              :id="`${id}-calories`"
              v-model="calories"
              type="number"
              enterkeyhint="done"
              inputmode="numeric"
              min="1"
              step="1"
              placeholder="300"
              class="activity-sheet__number"
            >
            <span class="activity-sheet__unit">kcal</span>
          </div>
        </div>
      </div>
      <div class="activity-sheet__section activity-sheet__field">
        <label class="activity-sheet__label" :for="`${id}-duration`">
          {{ $t('activity.durationLabel') }}
          <span class="activity-sheet__optional">({{ $t('common.optional') }})</span>
        </label>
        <div class="form-group activity-sheet__group">
          <div class="input-group">
            <input
              :id="`${id}-duration`"
              v-model="duration"
              type="number"
              enterkeyhint="done"
              inputmode="numeric"
              min="0"
              step="1"
              placeholder="30"
              class="activity-sheet__number"
            >
            <span class="activity-sheet__unit">min</span>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <button type="button" class="button" :disabled="isAdding" @click="emit('close')">{{ $t('common.cancel') }}</button>
      <button type="button" class="button button-primary" :disabled="!isValid || isAdding" @click="add">
        <span v-if="isAdding" class="loading" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ $t('common.add') }}
        </template>
      </button>
    </template>
  </AppSheet>
</template>

<script setup lang="ts">
const props = defineProps<{ open: boolean, date: string, subtitle: string }>()
const emit = defineEmits<{ close: [] }>()

const activityStore = useActivityStore()
const id = useId()

const name = ref('')
const calories = ref('')
const duration = ref('')
const isAdding = ref(false)

const isValid = computed(() => {
  const value = parseFloat(calories.value)
  return name.value.trim().length > 0 && !isNaN(value) && value > 0
})

// Emptied on opening, not on closing: the values stay while the sheet slides out.
watch(() => props.open, (open) => {
  if (!open) return
  name.value = ''
  calories.value = ''
  duration.value = ''
})

async function add() {
  // `open` swallows a second tap while the sheet slides out.
  if (!props.open || !isValid.value || isAdding.value) return
  isAdding.value = true
  try {
    const minutes = duration.value ? parseFloat(duration.value) : NaN
    await activityStore.addEntry(name.value.trim(), parseFloat(calories.value), props.date, minutes > 0 ? minutes : undefined)
    emit('close')
  } finally {
    isAdding.value = false
  }
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.activity-sheet__section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: $spacing;
}

.activity-sheet__label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
}

.activity-sheet__optional {
  text-transform: none;
  font-weight: 500;
  letter-spacing: 0;
}

.activity-sheet__group {
  margin: 0;
}

.activity-sheet__row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(#{$spacing} * 0.75);
}

.activity-sheet__field {
  min-width: 0;
}

.activity-sheet__number {
  // Remove spinner arrows on number inputs
  -moz-appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
}

.activity-sheet__unit {
  padding: 0 calc(#{$spacing} * 0.625);
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  flex-shrink: 0;
  pointer-events: none;
  user-select: none;
}
</style>
