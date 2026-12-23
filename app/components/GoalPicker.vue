<!--
  The goal as a list of rows (onboarding and profile). Native radios, so arrow keys and
  screen readers work by themselves; Basix' radio button is a single inline line and
  has no room for a row with a description.
-->
<template>
  <div class="goal-picker" role="radiogroup" :aria-labelledby="labelledby">
    <label
      v-for="option in OPTIONS"
      :key="option.value"
      class="goal-picker__option"
      :class="{ 'goal-picker__option--selected': goal === option.value }"
    >
      <input
        v-model="goal"
        type="radio"
        class="goal-picker__input visually-hidden"
        :name="id"
        :value="option.value"
        :aria-labelledby="`${id}-${option.value}`"
        :aria-describedby="`${id}-${option.value}-desc`"
      >
      <span class="goal-picker__mark" aria-hidden="true" />
      <span class="goal-picker__text">
        <span :id="`${id}-${option.value}`" class="goal-picker__title">{{ $t(`profile.goals.${option.key}`) }}</span>
        <span :id="`${id}-${option.value}-desc`" class="goal-picker__desc">{{ $t(`profile.goalDesc.${option.key}`) }}</span>
      </span>
    </label>
  </div>
</template>

<script setup lang="ts">
import type { User } from '../../db'

defineProps<{
  /** Id of the heading that names the group. */
  labelledby: string
}>()
const goal = defineModel<User['goal']>({ required: true })
const id = useId()

const OPTIONS = [
  { value: 'cut', key: 'cut' },
  { value: 'light_cut', key: 'lightCut' },
  { value: 'maintain', key: 'maintain' },
  { value: 'lean_bulk', key: 'leanBulk' },
  { value: 'bulk', key: 'bulk' },
] as const
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.goal-picker {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.375);
}

.goal-picker__option {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: calc(#{$spacing} * 0.625);
  min-height: 2.75rem;
  margin: 0;
  padding: calc(#{$spacing} * 0.5) calc(#{$spacing} * 0.75);
  border: 1px solid var(--app-input-border);
  border-radius: var(--app-control-radius);
  background: var(--background);
  text-align: left;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: border-color $duration-base $ease-standard, background-color $duration-base $ease-standard;

  &--selected {
    border-color: var(--app-accent-text);
    background: var(--accent-color-tint);
    box-shadow: inset 0 0 0 1px var(--app-accent-text);
  }

  &:has(:focus-visible) {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

// A radio ring: the selected row does not rest on colour alone.
.goal-picker__mark {
  flex-shrink: 0;
  width: 1.125rem;
  height: 1.125rem;
  margin-top: 0.0625rem;
  border: 2px solid var(--app-input-border);
  border-radius: 50%;

  .goal-picker__option--selected & {
    border: 0.3125rem solid var(--app-accent-text);
  }
}

.goal-picker__text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.goal-picker__title {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  line-height: 1.25rem;
  color: var(--primary-text);
}

.goal-picker__desc {
  font-size: var(--fs-xs);
  font-weight: 400;
  line-height: 1.4;
  color: var(--secondary-text);
}

@media (prefers-reduced-motion: reduce) {
  .goal-picker__option { transition: none; }
}
</style>
