<!--
  Bottom sheet on the Basix styles with the behaviour the older inline sheets lack: focus
  moves in and back, Escape closes, and a closed sheet is neither visible nor focusable.
-->
<template>
  <Teleport to="body">
    <div class="bottom-sheet-wrapper app-sheet" :class="{ 'is-visible': open }" :inert="!open">
      <div class="bottom-sheet-backdrop" @click="emit('close')" />
      <div
        ref="sheet"
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" />
        <div class="bottom-sheet-header has-divider">
          <div class="app-sheet__titles">
            <p :id="titleId" class="title">{{ title }}</p>
            <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
          </div>
          <button type="button" class="close button button-icon app-sheet__close" :aria-label="$t('common.close')" @click="emit('close')">
            <AppIcon name="close" size="1.25rem" />
          </button>
        </div>
        <div class="bottom-sheet-body">
          <slot />
        </div>
        <div v-if="$slots.footer" class="bottom-sheet-footer">
          <div class="buttons">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  open: boolean
  title: string
  subtitle?: string
  /** Selector of the element to focus; the close button otherwise. */
  initialFocus?: string
}>()

const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const sheet = ref<HTMLElement | null>(null)

useOverlayFocus(toRef(props, 'open'), sheet, () => emit('close'), () => props.initialFocus ?? '.app-sheet__close')
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

// Basix only slides a closed sheet out, which leaves its shadow on screen.
.app-sheet:not(.is-visible) {
  visibility: hidden;
  transition: visibility 0s $duration-slower;
}

.app-sheet__titles {
  flex: 1;
  min-width: 0;
}

@media (prefers-reduced-motion: reduce) {
  .app-sheet :deep(.bottom-sheet) { transition: none; }
}
</style>
