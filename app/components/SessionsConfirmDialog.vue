<!--
  Confirmation dialog for ending login sessions (settings and admin users).
  Own component: Basix Modal is a vanilla JS controller without reactive
  busy/error state, so this follows the pages' Vue-native confirm modal.
-->
<template>
  <Teleport to="body">
    <Transition name="sessions-modal">
      <div v-if="open" class="sessions-dialog" @click.self="close">
        <div
          ref="card"
          class="sessions-dialog__card"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="bodyId"
          :aria-busy="busy"
          tabindex="-1"
        >
          <div class="sessions-dialog__icon-wrap">
            <AppIcon name="devices" size="2rem" />
          </div>
          <h2 :id="titleId" class="sessions-dialog__title">{{ title }}</h2>
          <p :id="bodyId" class="sessions-dialog__body">{{ body }}</p>
          <div v-if="errorMessage" class="alert alert-error sessions-dialog__error" role="alert">
            {{ errorMessage }}
          </div>
          <div class="sessions-dialog__actions">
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
              class="button button-primary"
              :class="{ 'is-loading': busy }"
              :disabled="busy"
              @click="confirm"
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
const props = defineProps<{
  open: boolean
  title: string
  body: string
  confirmLabel: string
  failureMessage: string
  /** Ends the sessions and resolves with their number. */
  action: () => Promise<number>
  successMessage: (count: number) => string
}>()

const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()
const { showToast } = useToast()

const titleId = useId()
const bodyId = useId()
const card = ref<HTMLElement | null>(null)
const cancelButton = ref<HTMLButtonElement | null>(null)
const busy = ref(false)
const errorMessage = ref('')
let trigger: HTMLElement | null = null

function close() {
  if (busy.value) return
  emit('close')
}

async function confirm() {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''
  // Disabled buttons drop focus, so park it on the dialog itself.
  card.value?.focus()
  try {
    const count = await props.action()
    emit('close')
    await showToast(props.successMessage(count))
  } catch (error) {
    const { status } = error as { status: number | null }
    if (status === 401) {
      // The auth store has already cleared the session.
      emit('close')
      await showToast(t('auth.sessionExpired'), 'error')
    } else {
      errorMessage.value = status === null ? t('auth.offlineError') : props.failureMessage
      busy.value = false
      await nextTick()
      cancelButton.value?.focus()
    }
  } finally {
    busy.value = false
  }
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
    errorMessage.value = ''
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

onUnmounted(() => window.removeEventListener('keydown', onKeydown, true))
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.sessions-dialog {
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

.sessions-dialog__card {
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

.sessions-dialog__icon-wrap {
  flex-shrink: 0;
  width: 3.25rem;
  height: 3.25rem;
  border-radius: var(--radius-full);
  background: var(--accent-color-tint);
  color: var(--app-accent-text);
  display: flex;
  align-items: center;
  justify-content: center;
}

.sessions-dialog__title {
  font-size: var(--fs-lg);
  font-weight: 700;
  margin: 0;
  color: var(--primary-text);
}

.sessions-dialog__body {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  line-height: 1.5;
  margin: 0;
}

.sessions-dialog__error {
  width: 100%;
  margin: 0;
  font-size: var(--fs-sm);
}

.sessions-dialog__actions {
  display: flex;
  gap: calc($spacing * 0.625);
  width: 100%;
  margin-top: calc($spacing * 0.25);

  .button {
    flex: 1;
    min-height: 2.75rem;
  }
}

.sessions-modal-enter-active {
  transition: opacity $duration-slow $ease-standard;

  .sessions-dialog__card {
    transition: transform 0.32s $ease-spring, opacity $duration-slow $ease-standard;
  }
}

.sessions-modal-leave-active {
  transition: opacity $duration-base $ease-standard;

  .sessions-dialog__card {
    transition: transform $duration-base $ease-standard, opacity $duration-base $ease-standard;
  }
}

.sessions-modal-enter-from,
.sessions-modal-leave-to {
  opacity: 0;

  .sessions-dialog__card {
    transform: scale(0.9);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sessions-modal-enter-active,
  .sessions-modal-leave-active {
    transition: opacity $duration-fast $ease-standard;

    .sessions-dialog__card {
      transition: opacity $duration-fast $ease-standard;
    }
  }

  .sessions-modal-enter-from .sessions-dialog__card,
  .sessions-modal-leave-to .sessions-dialog__card {
    transform: none;
  }
}
</style>
