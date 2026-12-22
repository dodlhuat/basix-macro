<!--
  Deleting the account (settings). The server part and the optional deletion of the data on
  this device are separate steps: once the account is gone, only the second one is retried.
-->
<template>
  <ConfirmDialog
    :open="open"
    :icon="accountDeleted ? 'warning' : 'person_remove'"
    tone="danger"
    :title="$t(accountDeleted ? 'settings.deleteAccount.done' : 'settings.deleteAccount.title')"
    :confirm-label="$t(accountDeleted ? 'settings.deleteAccount.retryLocal' : 'settings.deleteAccount.confirm')"
    :cancel-label="accountDeleted ? $t('settings.deleteAccount.keepData') : ''"
    :confirm-disabled="!accountDeleted && !password"
    :form-id="accountDeleted ? undefined : formId"
    :retry-focus="`#${formId}-password`"
    :busy="busy"
    :error-message="errorMessage"
    @close="close"
    @confirm="deleteLocalData"
  >
    <p v-if="accountDeleted" class="delete-account__text" role="alert">
      {{ $t('settings.deleteAccount.localFailed') }}
    </p>
    <form v-else :id="formId" class="delete-account" novalidate @submit.prevent="submit">
      <p class="delete-account__text">{{ $t('settings.deleteAccount.body') }}</p>

      <button type="button" class="button button-outline delete-account__export" :disabled="busy" @click="exportJSON">
        <AppIcon name="download" size="1.125rem" />
        {{ $t('settings.deleteModal.export') }}
      </button>

      <fieldset class="delete-account__choice" :disabled="busy">
        <legend class="delete-account__label">{{ $t('settings.deleteAccount.deviceLegend') }}</legend>
        <label v-for="option in (['keep', 'delete'] as const)" :key="option" class="radio-button-container">
          <span class="delete-account__option">{{ $t(`settings.deleteAccount.${option}`) }}</span>
          <span class="delete-account__option-sub">{{ $t(`settings.deleteAccount.${option}Sub`) }}</span>
          <input v-model="deviceData" type="radio" :name="`${formId}-device`" :value="option">
          <span class="checkmark" />
        </label>
      </fieldset>

      <!-- Tells password managers which account the password belongs to. -->
      <input type="email" autocomplete="username" :value="authStore.user?.email" readonly hidden>

      <div class="delete-account__password">
        <label :for="`${formId}-password`" class="delete-account__label">{{ $t('settings.deleteAccount.password') }}</label>
        <input
          :id="`${formId}-password`"
          v-model="password"
          type="password"
          autocomplete="current-password"
          enterkeyhint="go"
          :readonly="busy"
          :aria-invalid="wrongPassword"
          :aria-describedby="wrongPassword ? `${formId}-error` : undefined"
          @input="wrongPassword = false"
        >
        <p v-if="wrongPassword" :id="`${formId}-error`" class="delete-account__error" role="alert">
          {{ $t('settings.deleteAccount.wrongPassword') }}
        </p>
      </div>
    </form>
  </ConfirmDialog>
</template>

<script setup lang="ts">
const props = defineProps<{ open: boolean }>()

const emit = defineEmits<{
  close: []
  /** The account is gone and the user stays on this page. */
  deleted: []
}>()

const { t } = useI18n()
const { showToast } = useToast()
const { exportJSON } = useDataExport()
const authStore = useAuthStore()
const userStore = useUserStore()

const formId = useId()
const password = ref('')
const deviceData = ref<'keep' | 'delete'>('keep')
const busy = ref(false)
/** Only the data on this device is left to delete, because that failed. */
const accountDeleted = ref(false)
const wrongPassword = ref(false)
const errorMessage = ref('')

// Reset on opening, not on closing: the content stays as it is while the dialog fades out.
// The password is the exception and goes right away.
watch(() => props.open, (open) => {
  password.value = ''
  if (!open) return
  deviceData.value = 'keep'
  accountDeleted.value = false
  wrongPassword.value = false
  errorMessage.value = ''
})

function close() {
  emit('close')
  if (accountDeleted.value) emit('deleted')
}

async function submit() {
  if (busy.value || !password.value) return
  busy.value = true
  wrongPassword.value = false
  errorMessage.value = ''
  try {
    await authStore.deleteAccount(password.value)
  } catch (error) {
    busy.value = false
    await handleError((error as { status: number | null }).status)
    return
  }
  password.value = ''

  if (deviceData.value === 'delete') return removeLocalData()

  busy.value = false
  emit('close')
  emit('deleted')
  await showToast(t('settings.deleteAccount.done'))
}

async function handleError(status: number | null) {
  if (status === 401) {
    // The auth store has already cleared the session.
    emit('close')
    emit('deleted')
    await showToast(t('auth.sessionExpired'), 'error')
  } else if (status === 422) {
    wrongPassword.value = true
  } else if (status === 409) {
    errorMessage.value = t('settings.deleteAccount.lastAdmin')
  } else if (status === 429) {
    errorMessage.value = t('settings.deleteAccount.tooMany')
  } else {
    errorMessage.value = status === null ? t('auth.offlineError') : t('settings.deleteAccount.failed')
  }
}

async function deleteLocalData() {
  if (busy.value) return
  busy.value = true
  await removeLocalData()
}

/** `busy` is already set. On failure the dialog shows that only this part is left. */
async function removeLocalData() {
  try {
    await userStore.resetAllData()
  } catch {
    accountDeleted.value = true
    busy.value = false
    return
  }
  emit('close')
  await navigateTo('/onboarding')
}
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.delete-account {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc($spacing * 0.875);
  text-align: left;

  &__text {
    width: 100%;
    margin: 0;
    font-size: var(--fs-base-sm);
    line-height: 1.5;
    text-align: center;
  }

  &__export {
    width: 100%;
    min-height: 2.75rem;
    white-space: normal;
  }

  &__choice {
    margin: 0;
    padding: 0;
    border: none;
    min-width: 0;

    .radio-button-container {
      min-height: 2.75rem;
      margin: 0;
      padding-block: calc($spacing * 0.25);
      line-height: 1.35;
    }

    // Basix places the ring for a single line of body text.
    .checkmark {
      top: calc($spacing * 0.25);
    }
  }

  &__label {
    display: block;
    margin: 0 0 calc($spacing * 0.375);
    padding: 0;
    font-size: var(--fs-sm);
    font-weight: 700;
    color: var(--primary-text);
  }

  &__option,
  &__option-sub {
    display: block;
  }

  &__option {
    font-size: var(--fs-base-sm);
    font-weight: 500;
    color: var(--primary-text);
  }

  &__option-sub {
    font-size: var(--fs-xs);
    color: var(--secondary-text);
  }

  &__password input {
    width: 100%;
    margin: 0;
  }

  &__error {
    margin: calc($spacing * 0.375) 0 0;
    font-size: var(--fs-sm);
    font-weight: 600;
    color: var(--error-text);
  }
}
</style>
