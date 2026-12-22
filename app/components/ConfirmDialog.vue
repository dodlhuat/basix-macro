<!--
  Confirmation dialog (end sessions, delete all data). Own component: Basix
  Modal is a vanilla JS controller without reactive busy/error state.
  Handles focus, Escape and the focus trap; the parent owns the action.
-->
<template>
  <Teleport to="body">
    <Transition name="confirm-modal">
      <div v-if="open" class="confirm-dialog" :class="`confirm-dialog--${tone}`" @click.self="close">
        <div
          ref="card"
          class="confirm-dialog__card"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="bodyId"
          :aria-busy="busy"
          tabindex="-1"
        >
          <div class="confirm-dialog__icon-wrap">
            <AppIcon :name="icon" size="2rem" />
          </div>
          <h2 :id="titleId" class="confirm-dialog__title">{{ title }}</h2>
          <div :id="bodyId" class="confirm-dialog__body">
            <slot />
          </div>
          <div v-if="errorMessage" class="alert alert-error confirm-dialog__error" role="alert">
            {{ errorMessage }}
          </div>
          <div class="confirm-dialog__actions">
            <button
              ref="cancelButton"
              type="button"
              class="button button-outline"
              :disabled="busy"
              @click="close"
            >
              {{ $t('common.cancel') }}
            </button>
            <button
              type="button"
              class="button"
              :class="[tone === 'danger' ? 'button-error' : 'button-primary', { 'is-loading': busy }]"
              :disabled="busy"
              @click="emit('confirm')"
            >
              {{ confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  open: boolean
  icon: string
  title: string
  confirmLabel: string
  tone?: 'primary' | 'danger'
  /** The confirmed action is running: nothing can be pressed or closed. */
  busy?: boolean
  errorMessage?: string
}>(), { tone: 'primary', busy: false, errorMessage: '' })

const emit = defineEmits<{ close: [], confirm: [] }>()

const titleId = useId()
const bodyId = useId()
const card = ref<HTMLElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
let trigger: HTMLElement | null = null

function close() {
  if (props.busy) return
  emit('close')
}

// Capture phase + stopPropagation: Escape must not also close a sheet underneath.
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close()
  } else if (event.key === 'Tab') {
    // Keep focus inside the dialog.
    const buttons = [...card.value?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []]
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const step = event.shiftKey ? -1 : 1
    const next = index === -1 ? 0 : (index + step + buttons.length) % buttons.length
    event.preventDefault()
    buttons[next]?.focus()
  }
}

watch(() => props.open, async (open) => {
  if (open) {
    trigger = document.activeElement as HTMLElement | null
    window.addEventListener('keydown', onKeydown, true)
    await nextTick()
    cancelButton.value?.focus()
  } else {
    window.removeEventListener('keydown', onKeydown, true)
    // The trigger is gone if the session expired on the settings page.
    if (trigger?.isConnected) trigger.focus()
  }
})

watch(() => props.busy, async (busy) => {
  if (!props.open) return
  // Disabled buttons drop focus, so park it on the dialog itself.
  if (busy) card.value?.focus()
  await nextTick()
  if (!busy && props.open) cancelButton.value?.focus()
})

onUnmounted(() => window.removeEventListener('keydown', onKeydown, true))
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.confirm-dialog {
  position: fixed;
  inset: 0;
  z-index: $z-modal; // above the bottom sheet ($z-overlay)
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: $spacing;
}

.confirm-dialog__card {
  background: var(--secondary-background);
  border-radius: var(--radius-xl);
  padding: calc($spacing * 1.5);
  width: 100%;
  max-width: 22rem;
  max-height: 100%;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc($spacing * 0.75);
  text-align: center;

  &:focus {
    outline: none;
  }
}

.confirm-dialog__icon-wrap {
  flex-shrink: 0;
  width: 3.25rem;
  height: 3.25rem;
  border-radius: var(--radius-full);
  background: var(--accent-color-tint);
  color: var(--app-accent-text);
  display: flex;
  align-items: center;
  justify-content: center;

  .confirm-dialog--danger & {
    background: var(--error-tint);
    color: var(--error);
  }
}

.confirm-dialog__title {
  font-size: var(--fs-lg);
  font-weight: 700;
  margin: 0;
  color: var(--primary-text);
}

.confirm-dialog__body {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc($spacing * 0.75);
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  line-height: 1.5;
}

.confirm-dialog__error {
  width: 100%;
  margin: 0;
  font-size: var(--fs-sm);
}

.confirm-dialog__actions {
  display: flex;
  gap: calc($spacing * 0.625);
  width: 100%;
  margin-top: calc($spacing * 0.25);

  // Long labels ("Löschen & abmelden") wrap to a second row instead of
  // overflowing the card.
  flex-wrap: wrap;

  .button {
    flex: 1 1 auto;
    min-height: 2.75rem;
  }
}

.confirm-modal-enter-active {
  transition: opacity $duration-slow $ease-standard;

  .confirm-dialog__card {
    transition: transform 0.32s $ease-spring, opacity $duration-slow $ease-standard;
  }
}

.confirm-modal-leave-active {
  transition: opacity $duration-base $ease-standard;

  .confirm-dialog__card {
    transition: transform $duration-base $ease-standard, opacity $duration-base $ease-standard;
  }
}

.confirm-modal-enter-from,
.confirm-modal-leave-to {
  opacity: 0;

  .confirm-dialog__card {
    transform: scale(0.9);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .confirm-modal-enter-active,
  .confirm-modal-leave-active {
    transition: opacity $duration-fast $ease-standard;

    .confirm-dialog__card {
      transition: opacity $duration-fast $ease-standard;
    }
  }

  .confirm-modal-enter-from .confirm-dialog__card,
  .confirm-modal-leave-to .confirm-dialog__card {
    transform: none;
  }
}
</style>
