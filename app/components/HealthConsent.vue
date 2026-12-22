<!--
  Consent to keeping health data on the server, needed at every sign-in (login page and
  settings). Never ticked in advance.
-->
<template>
  <div class="health-consent" :class="{ 'health-consent--error': error }">
    <input
      :id="id"
      ref="box"
      v-model="checked"
      type="checkbox"
      class="styled-checkbox"
      :disabled="disabled"
      :aria-invalid="error"
      :aria-describedby="error ? `${id}-error ${id}-hint` : `${id}-hint`"
      @change="error = false"
    >
    <label :for="id" class="health-consent__label">{{ $t('auth.consent.label') }}</label>
    <p v-if="error" :id="`${id}-error`" class="health-consent__error" role="alert">
      {{ $t('auth.consent.required') }}
    </p>
    <!-- Outside the label: opening the text must not tick the box. -->
    <p class="health-consent__hint">
      <span :id="`${id}-hint`">{{ $t('auth.consent.hint') }}</span>
      {{ ' ' }}
      <PrivacyLink />
    </p>
  </div>
</template>

<script setup lang="ts">
defineProps<{ disabled?: boolean }>()

const checked = defineModel<boolean>({ required: true })
/** The form was submitted without the tick. */
const error = defineModel<boolean>('error', { default: false })

const id = useId()
const box = ref<HTMLInputElement | null>(null)

defineExpose({
  focus() {
    box.value?.focus({ preventScroll: true })
    // Box and message together, also on short screens.
    box.value?.parentElement?.scrollIntoView({ block: 'nearest' })
  },
})
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.health-consent {
  position: relative;

  &__label {
    min-height: 2.75rem;
    font-size: var(--fs-sm);
    line-height: 1.5;
    color: var(--primary-text);
  }

  // Basix' glow alone is too faint to show where the focus was moved to.
  .styled-checkbox:focus-visible + label::before {
    outline: 2px solid var(--app-focus-ring);
    outline-offset: 2px;
  }

  &--error .styled-checkbox + label::before {
    border-color: var(--error);
  }

  &__error {
    margin: 0 0 calc($spacing * 0.375);
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--error-text);
  }

  &__hint {
    margin: 0;
    font-size: var(--fs-xs);
    line-height: 1.5;
    color: var(--secondary-text);
  }
}
</style>
