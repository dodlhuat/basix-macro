<!-- Confirmation for ending login sessions (settings and admin users). -->
<template>
  <ConfirmDialog
    :open="open"
    icon="devices"
    :title="title"
    :confirm-label="confirmLabel"
    :busy="busy"
    :error-message="errorMessage"
    @close="emit('close')"
    @confirm="confirm"
  >
    {{ body }}
  </ConfirmDialog>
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

const busy = ref(false)
const errorMessage = ref('')

watch(() => props.open, (open) => { if (open) errorMessage.value = '' })

async function confirm() {
  if (busy.value) return
  busy.value = true
  errorMessage.value = ''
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
    }
  } finally {
    busy.value = false
  }
}
</script>
