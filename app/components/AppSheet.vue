<!--
  The app's bottom sheet, on the Basix styles (Basix' own BottomSheet is a vanilla JS
  controller that cannot hold Vue content). Focus moves in and back; Escape, "back", the
  backdrop and a swipe down close it; a closed sheet is neither visible nor focusable.
  It stays mounted: keep the content's data until the next opening, so it does not vanish
  while the sheet slides out.
-->
<template>
  <Teleport to="body">
    <div
      class="bottom-sheet-wrapper app-sheet"
      :class="{ 'is-visible': open, 'app-sheet--truncate': truncate, 'app-sheet--footer-stack': footerStack }"
      :inert="!open"
    >
      <!-- mousedown: a click beside the sheet must not take the focus out of it -->
      <div class="bottom-sheet-backdrop" @mousedown.prevent @click="requestClose" />
      <div
        ref="sheet"
        class="bottom-sheet"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-busy="busy || undefined"
        v-on="swipe"
        @keydown.enter="onEnter"
      >
        <div class="bottom-sheet-handle" aria-hidden="true" data-sheet-drag />
        <div class="bottom-sheet-header has-divider" data-sheet-drag>
          <div class="app-sheet__titles">
            <p :id="titleId" class="title">{{ title }}</p>
            <p v-if="subtitle" class="subtitle">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            class="close button button-icon app-sheet__close"
            :aria-label="$t('common.close')"
            :disabled="busy"
            @click="requestClose"
          >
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
  /** An action is running: nothing closes the sheet. */
  busy?: boolean
  /** Cut off a long title (names of foods and recipes) instead of wrapping it. */
  truncate?: boolean
  /** Footer buttons below each other, over the full width. */
  footerStack?: boolean
}>()

const emit = defineEmits<{
  close: []
  /** Enter in one of the fields; the listener checks whether the form is valid. */
  submit: []
}>()

const titleId = useId()
const sheet = ref<HTMLElement | null>(null)
const open = toRef(props, 'open')

function requestClose() {
  if (!props.busy) emit('close')
}

useOverlayFocus(open, sheet, requestClose, () => props.initialFocus ?? '.app-sheet__close')
const swipe = useSheetSwipe(sheet, requestClose, () => !!props.busy)

const NOT_SUBMITTING = ['button', 'submit', 'checkbox', 'radio', 'search']

function onEnter(event: KeyboardEvent) {
  const field = event.target
  // `repeat`: the key that opened the sheet may still be held down.
  if (!(field instanceof HTMLInputElement) || NOT_SUBMITTING.includes(field.type) || event.isComposing || event.repeat) return
  event.preventDefault()
  emit('submit')
}

// The on-screen keyboard covers the bottom of the page: lift the sheet above it.
function fitKeyboard() {
  const viewport = window.visualViewport
  if (!viewport || !sheet.value) return
  const covered = Math.round(window.innerHeight - viewport.height - viewport.offsetTop)
  // Small differences are the browser's own bars; a zoomed page is not a keyboard.
  const keyboard = Math.abs(viewport.scale - 1) < 0.01 && covered > 80 ? covered : 0
  sheet.value.style.setProperty('--sheet-keyboard', `${keyboard}px`)
}

function followKeyboard(follow: boolean) {
  const method = follow ? 'addEventListener' : 'removeEventListener'
  window.visualViewport?.[method]('resize', fitKeyboard)
  window.visualViewport?.[method]('scroll', fitKeyboard)
}

watch(open, (isOpen) => {
  followKeyboard(isOpen)
  if (isOpen) fitKeyboard()
}, { flush: 'post' })

onBeforeUnmount(() => followKeyboard(false))
</script>

<style lang="scss" scoped>
@use '@dodlhuat/basix/css/parameters' as *;

// Basix only slides a closed sheet out, which leaves its shadow on screen.
.app-sheet:not(.is-visible) {
  visibility: hidden;
  transition: visibility 0s $duration-slower;
}

.app-sheet .bottom-sheet {
  bottom: var(--sheet-keyboard, 0px);
  max-height: calc(90vh - var(--sheet-keyboard, 0px));

  &.is-dragging {
    transition: none;
    transform: translateY(var(--sheet-drag, 0px));
  }
}

@media (min-width: $bp-md) {
  .app-sheet .bottom-sheet {
    bottom: calc($spacing + var(--sheet-keyboard, 0px));
    max-height: calc(80vh - var(--sheet-keyboard, 0px));

    &.is-dragging {
      transform: translateX(-50%) translateY(var(--sheet-drag, 0px));
    }
  }
}

// Vertical drags here move the sheet, not the page.
[data-sheet-drag] {
  touch-action: none;
}

.app-sheet__titles {
  flex: 1;
  min-width: 0;
}

.app-sheet--truncate .title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.app-sheet--footer-stack .buttons {
  flex-direction: column;
  width: 100%;
  gap: 0;
}

@media (prefers-reduced-motion: reduce) {
  .app-sheet .bottom-sheet { transition: none; }
}
</style>
