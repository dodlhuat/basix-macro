<template>
  <div class="page-content settings">
    <!-- Sektion 1: Profil -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.profile') }}</p>
      <div class="settings__section app-card">
        <NuxtLink to="/settings/profile" class="settings__row settings__row--link">
          <div class="settings__row-left">
            <AppIcon name="person" size="1.25rem" class="settings__row-icon" />
            <div class="settings__row-info">
              <span class="settings__row-label">{{ $t('settings.profileLabel') }}</span>
              <span v-if="user" class="settings__row-sub">{{ user.name }} · {{ formatUnit(user.calorie_goal, 'kcal', currentLocale) }}</span>
            </div>
          </div>
          <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
        </NuxtLink>

        <div class="settings__section-divider" />

        <div class="settings__row">
          <div class="settings__row-left">
            <AppIcon name="show_chart" size="1.25rem" class="settings__row-icon" />
            <div class="settings__row-info">
              <span id="adaptive-calories-label" class="settings__row-label">{{ $t('settings.adaptiveCalories') }}</span>
              <span class="settings__row-sub">{{ $t('settings.adaptiveCaloriesSub') }}</span>
            </div>
          </div>
          <div class="switch">
            <input
              id="adaptive-calories-toggle"
              type="checkbox"
              role="switch"
              aria-labelledby="adaptive-calories-label"
              :checked="user?.adaptive_calories_enabled ?? false"
              @change="userStore.updateSetting('adaptive_calories_enabled', ($event.target as HTMLInputElement).checked)"
            >
            <label for="adaptive-calories-toggle"/>
          </div>
        </div>

        <div v-if="user?.adaptive_calories_last_adjusted_at" class="settings__adaptive-hint">
          {{ $t('settings.lastAdjusted') }}: {{ formatDate(user.adaptive_calories_last_adjusted_at) }}
          <template v-if="user.adaptive_calories_last_delta_kcal">
            ({{ formatDelta(user.adaptive_calories_last_delta_kcal, currentLocale, 0) }}&nbsp;kcal)
          </template>
        </div>
      </div>
    </div>

    <!-- Sektion 2: Tägliche Ziele -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.dailyGoals') }}</p>
      <div class="settings__section app-card">
        <!-- Wasserziel -->
        <div class="settings__row">
          <div class="settings__row-left">
            <AppIcon name="water_drop" size="1.25rem" class="settings__row-icon settings__row-icon--water" />
            <div class="settings__row-info">
              <span id="water-goal-label" class="settings__row-label">{{ $t('settings.waterGoal') }}</span>
              <span class="settings__row-sub">{{ $t('settings.waterGoalSub') }}</span>
            </div>
          </div>
          <div class="input-group settings__water-field">
            <input
              v-model.number="waterGoalInput"
              type="number"
              inputmode="numeric"
              enterkeyhint="done"
              class="settings__water-input"
              aria-labelledby="water-goal-label"
              min="500"
              max="5000"
              step="100"
              @change="saveWaterGoal"
              @blur="saveWaterGoal"
            >
            <span class="input-addon">ml</span>
          </div>
        </div>
        <div class="chips settings__preset-chips" role="group" :aria-label="$t('settings.waterGoal')">
          <button
            v-for="ml in waterPresets"
            :key="ml"
            type="button"
            class="chip clickable"
            :class="{ 'selected': waterGoalInput === ml }"
            :aria-pressed="waterGoalInput === ml"
            @click="setWaterPreset(ml)"
          >
            {{ ml }}
          </button>
        </div>

        <div class="settings__section-divider" />

        <!-- Makroziele (read-only) -->
        <div class="settings__row settings__row--macro">
          <span class="settings__macro-name">{{ $t('common.protein') }}</span>
          <span class="settings__macro-value">{{ user?.protein_goal_g != null ? formatUnit(user.protein_goal_g, 'g', currentLocale) : '—' }}</span>
        </div>
        <div class="settings__row settings__row--macro settings__row--bordered">
          <span class="settings__macro-name">{{ $t('common.carbs') }}</span>
          <span class="settings__macro-value">{{ user?.carbs_goal_g != null ? formatUnit(user.carbs_goal_g, 'g', currentLocale) : '—' }}</span>
        </div>
        <div class="settings__row settings__row--macro settings__row--bordered">
          <span class="settings__macro-name">{{ $t('common.fat') }}</span>
          <span class="settings__macro-value">{{ user?.fat_goal_g != null ? formatUnit(user.fat_goal_g, 'g', currentLocale) : '—' }}</span>
        </div>
        <div class="settings__macro-hint">
          <NuxtLink to="/settings/profile" class="settings__macro-link">
            {{ $t('settings.adjustInProfile') }}
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Sektion 3: Account -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.account.title') }}</p>
      <div class="settings__section app-card">
        <!-- Ausgeloggt: Login-Formular -->
        <template v-if="!authStore.isAuthenticated">
          <button
            ref="loginRow"
            type="button"
            class="settings__row settings__row--action"
            :aria-expanded="loginOpen"
            aria-controls="account-login"
            @click="showLogin = !loginOpen"
          >
            <div class="settings__row-left">
              <AppIcon name="login" size="1.25rem" class="settings__row-icon" />
              <div class="settings__row-info">
                <span class="settings__row-label">{{ $t('settings.account.loginRow') }}</span>
                <span class="settings__row-sub">{{ $t('settings.account.loginIntro') }}</span>
              </div>
            </div>
            <AppIcon :name="loginOpen ? 'keyboard_arrow_up' : 'keyboard_arrow_down'" size="1.25rem" class="settings__row-chevron" />
          </button>

          <form v-if="loginOpen" id="account-login" class="settings__account-form" novalidate @submit.prevent="handleLogin">
            <p v-if="authStore.sessionExpired" class="alert alert-warning" role="status">
              {{ $t('auth.sessionExpired') }}
            </p>

            <div class="form-group">
              <label for="account-email">{{ $t('auth.email') }}</label>
              <div class="input-group">
                <input
                  id="account-email"
                  v-model.trim="loginEmail"
                  type="email"
                  enterkeyhint="next"
                  autocomplete="email"
                  inputmode="email"
                  :placeholder="$t('auth.emailPlaceholder')"
                  :disabled="loggingIn"
                  required
                >
              </div>
            </div>

            <div class="form-group">
              <div class="settings__account-password-label">
                <label for="account-password">{{ $t('auth.password') }}</label>
                <NuxtLink to="/forgot-password" class="settings__account-forgot-link">
                  {{ $t('auth.forgotPassword.title') }}
                </NuxtLink>
              </div>
              <div class="input-group">
                <input
                  id="account-password"
                  v-model="loginPassword"
                  type="password"
                  enterkeyhint="go"
                  autocomplete="current-password"
                  :placeholder="$t('auth.passwordPlaceholder')"
                  :disabled="loggingIn"
                  required
                >
              </div>
            </div>

            <div v-if="loginError" class="alert alert-error" role="alert">
              {{ loginError }}
            </div>

            <HealthConsent
              ref="consentField"
              v-model="healthConsent"
              v-model:error="consentMissing"
              :disabled="loggingIn"
            />

            <button
              type="submit"
              class="button button-primary settings__account-submit"
              :class="{ 'is-loading': loggingIn }"
              :disabled="loggingIn"
            >
              {{ $t('auth.loginButton') }}
            </button>
          </form>
        </template>

        <!-- Eingeloggt: Identität, Sync-Status, Logout -->
        <template v-else>
          <p class="settings__account-caption">{{ $t('settings.account.loggedInAs') }}</p>
          <div class="settings__row settings__row--identity">
            <div class="settings__row-left">
              <div class="settings__account-avatar" aria-hidden="true">{{ userInitials }}</div>
              <div class="settings__row-info">
                <span class="settings__row-label">{{ authStore.user?.name }}</span>
                <span class="settings__row-sub">{{ authStore.user?.email }}</span>
              </div>
            </div>
          </div>

          <div class="settings__section-divider" />

          <div class="settings__row settings__row--macro">
            <span class="settings__macro-name">{{ $t('settings.account.lastSynced') }}</span>
            <span class="settings__macro-value">{{ lastSyncedLabel }}</span>
          </div>

          <div class="settings__section-divider" />

          <button
            type="button"
            class="settings__row settings__row--action"
            :class="{ 'settings__row--disabled': syncStore.isSyncing }"
            :disabled="syncStore.isSyncing"
            :aria-busy="syncStore.isSyncing"
            @click="handleSyncNow"
          >
            <div class="settings__row-left">
              <AppIcon
                name="sync"
                size="1.25rem"
                class="settings__row-icon"
                :class="{ 'settings__row-icon--spinning': syncStore.isSyncing }"
              />
              <div class="settings__row-info">
                <span class="settings__row-label">{{ $t('settings.account.syncNow') }}</span>
                <span class="settings__row-sub">{{ syncNowSubtitle }}</span>
              </div>
            </div>
            <AppIcon v-if="!syncStore.isSyncing" name="chevron_right" size="1.25rem" class="settings__row-chevron" />
          </button>

          <template v-if="syncStore.syncError">
            <div class="settings__section-divider" />
            <div class="settings__account-sync-error">
              <div class="alert alert-error" role="alert">
                {{ $t(`syncStatus.errors.${syncStore.syncError}`) }}
              </div>
            </div>
          </template>

          <div class="settings__section-divider" />

          <button
            type="button"
            class="settings__row settings__row--action"
            aria-haspopup="dialog"
            @click="openSessionsDialog"
          >
            <div class="settings__row-left">
              <AppIcon name="devices" size="1.25rem" class="settings__row-icon" />
              <div class="settings__row-info">
                <span class="settings__row-label">{{ $t('settings.account.otherSessions.action') }}</span>
                <span class="settings__row-sub">{{ $t('settings.account.otherSessions.sub') }}</span>
              </div>
            </div>
            <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
          </button>

          <div class="settings__section-divider" />

          <button
            type="button"
            class="settings__row settings__row--action settings__row--danger"
            :class="{ 'is-loading': loggingOut }"
            :disabled="loggingOut"
            :aria-haspopup="syncStore.pendingCount ? 'dialog' : undefined"
            @click="handleLogout"
          >
            <div class="settings__row-left">
              <AppIcon name="logout" size="1.25rem" class="settings__row-icon" />
              <span class="settings__row-label">{{ $t('settings.account.logoutButton') }}</span>
            </div>
          </button>

          <div class="settings__section-divider" />

          <button
            type="button"
            class="settings__row settings__row--action settings__row--danger"
            aria-haspopup="dialog"
            @click="openDeleteAccountDialog"
          >
            <div class="settings__row-left">
              <AppIcon name="person_remove" size="1.25rem" class="settings__row-icon" />
              <div class="settings__row-info">
                <span class="settings__row-label">{{ $t('settings.deleteAccount.row') }}</span>
                <span class="settings__row-sub">{{ $t('settings.deleteAccount.rowSub') }}</span>
              </div>
            </div>
            <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
          </button>
        </template>
      </div>
    </div>

    <!-- Sektion 4: Darstellung -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.display') }}</p>
      <div class="settings__section app-card">
        <!-- Dunkelmodus -->
        <div class="settings__row">
          <div class="settings__row-left">
            <AppIcon name="dark_mode" size="1.25rem" class="settings__row-icon" />
            <span id="dark-mode-label" class="settings__row-label">{{ $t('settings.darkMode') }}</span>
          </div>
          <div class="switch">
            <input id="dark-mode-toggle" type="checkbox" role="switch" aria-labelledby="dark-mode-label" :checked="isDark" @change="toggleTheme" >
            <label for="dark-mode-toggle"/>
          </div>
        </div>

        <div class="settings__section-divider" />

        <!-- Sprache / Language -->
        <div class="settings__row settings__row--stacked">
          <div class="settings__row-left">
            <AppIcon name="language" size="1.25rem" class="settings__row-icon" />
            <span class="settings__row-label">{{ $t('settings.language') }}</span>
          </div>
          <div class="chips settings__unit-chips" role="group" :aria-label="$t('settings.language')">
            <button
              type="button"
              class="chip clickable"
              :class="{ 'selected': currentLocale === 'de' }"
              :aria-pressed="currentLocale === 'de'"
              @click="changeLocale('de')"
            >
              DE
            </button>
            <button
              type="button"
              class="chip clickable"
              :class="{ 'selected': currentLocale === 'en' }"
              :aria-pressed="currentLocale === 'en'"
              @click="changeLocale('en')"
            >
              EN
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Sektion 5: Daten -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.data') }}</p>
      <div class="settings__section app-card">
        <button type="button" class="settings__row settings__row--action" @click="exportJSON">
          <div class="settings__row-left">
            <AppIcon name="download" size="1.25rem" class="settings__row-icon" />
            <span class="settings__row-label">{{ $t('settings.exportJSON') }}</span>
          </div>
          <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
        </button>

        <div class="settings__section-divider" />

        <button type="button" class="settings__row settings__row--action" @click="exportCSV">
          <div class="settings__row-left">
            <AppIcon name="table_chart" size="1.25rem" class="settings__row-icon" />
            <span class="settings__row-label">{{ $t('settings.exportCSV') }}</span>
          </div>
          <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
        </button>

        <div class="settings__section-divider" />

        <button type="button" class="settings__row settings__row--action settings__row--danger" aria-haspopup="dialog" @click="openResetDialog">
          <div class="settings__row-left">
            <AppIcon name="delete_forever" size="1.25rem" class="settings__row-icon" />
            <div class="settings__row-info">
              <span class="settings__row-label">{{ $t('settings.deleteData') }}</span>
              <span class="settings__row-sub">{{ $t('settings.deleteDataSub') }}</span>
            </div>
          </div>
          <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
        </button>
      </div>
    </div>

    <!-- Sektion 6: Über die App -->
    <div class="settings__group">
      <p class="section-title">{{ $t('settings.about') }}</p>
      <div class="settings__section app-card">
        <div class="settings__row">
          <div class="settings__row-left">
            <AppIcon name="info" size="1.25rem" class="settings__row-icon" />
            <div class="settings__row-info">
              <span class="settings__row-label">BasixMacro</span>
              <span class="settings__row-sub">Version {{ appVersion }}</span>
            </div>
          </div>
        </div>

        <div class="settings__section-divider" />

        <NuxtLink to="/privacy" class="settings__row settings__row--link">
          <div class="settings__row-left">
            <AppIcon name="shield" size="1.25rem" class="settings__row-icon" />
            <span class="settings__row-label">{{ $t('privacy.link') }}</span>
          </div>
          <AppIcon name="chevron_right" size="1.25rem" class="settings__row-chevron" />
        </NuxtLink>
      </div>
    </div>

    <ConfirmDialog
      :open="showLogoutDialog"
      icon="logout"
      :title="$t('settings.account.logoutDialog.title')"
      :confirm-label="$t('settings.account.logoutDialog.confirm')"
      @close="showLogoutDialog = false"
      @confirm="logout"
    >
      <p class="settings__reset-text">{{ $t('settings.account.logoutDialog.body', { count: logoutCount }, logoutCount) }}</p>
    </ConfirmDialog>

    <SessionsConfirmDialog
      :open="showSessionsDialog"
      :title="$t('settings.account.otherSessions.title')"
      :body="$t('settings.account.otherSessions.body')"
      :confirm-label="$t('settings.account.otherSessions.confirm')"
      :failure-message="$t('settings.account.otherSessions.failed')"
      :action="authStore.endOtherSessions"
      :success-message="(count: number) => t('settings.account.otherSessions.success', count)"
      @close="showSessionsDialog = false"
    />

    <DeleteAccountDialog
      :open="showDeleteAccountDialog"
      @close="showDeleteAccountDialog = false"
      @deleted="focusLoginRow"
    />

    <ConfirmDialog
      :open="showResetModal"
      icon="delete_forever"
      tone="danger"
      :title="$t('settings.deleteModal.title')"
      :confirm-label="$t(shownResetVariant === 'account' ? 'settings.deleteModal.confirmAccount' : 'settings.deleteModal.confirm')"
      :busy="resetting"
      :error-message="resetError"
      @close="showResetModal = false"
      @confirm="confirmReset"
    >
      <p class="settings__reset-text">{{ $t(`settings.deleteModal.${shownResetVariant}`) }}</p>
      <div v-if="shownResetVariant !== 'guest' && unsyncedCount > 0" class="alert alert-warning settings__reset-warning" role="alert">
        {{ $t('settings.deleteModal.unsynced', { count: unsyncedCount }, unsyncedCount) }}
      </div>
      <button type="button" class="button button-outline settings__reset-export" :disabled="resetting" @click="exportJSON">
        <AppIcon name="download" size="1.125rem" />
        {{ $t('settings.deleteModal.export') }}
      </button>
    </ConfirmDialog>
  </div>
</template>

<script setup lang="ts">
const { appVersion } = useRuntimeConfig().public

definePageMeta({ title: 'nav.settings' })

const userStore = useUserStore()
const { user } = storeToRefs(userStore)
const authStore = useAuthStore()
const syncStore = useSyncStore()
const { isDark, toggleTheme } = useTheme()
const { exportJSON, exportCSV } = useDataExport()
const { locale: currentLocale, setLocale, t } = useI18n()

const waterPresets = [1500, 2000, 2500, 3000]
const waterGoalInput = ref(userStore.user?.water_goal_ml ?? 2000)
const showResetModal = ref(false)
const resetting = ref(false)
const resetError = ref('')

// What deleting means depends on whether there is an account holding a copy.
const resetVariant = computed(() => {
  if (authStore.isAuthenticated) return 'account'
  return authStore.sessionExpired ? 'expired' : 'guest'
})
// Frozen while running: resetAllData() logs out before the data is gone.
const shownResetVariant = ref<'account' | 'expired' | 'guest'>('guest')
const unsyncedCount = ref(0)

watch([resetVariant, () => syncStore.pendingCount], () => {
  if (!showResetModal.value || resetting.value) return
  shownResetVariant.value = resetVariant.value
  unsyncedCount.value = syncStore.pendingCount
})

function openResetDialog(event: MouseEvent) {
  // Safari does not focus buttons on click; the dialog returns focus to this one.
  ;(event.currentTarget as HTMLElement).focus()
  resetError.value = ''
  shownResetVariant.value = resetVariant.value
  unsyncedCount.value = syncStore.pendingCount
  showResetModal.value = true
}
const showSessionsDialog = ref(false)

function openSessionsDialog(event: MouseEvent) {
  // Safari does not focus buttons on click; the dialog returns focus to this one.
  ;(event.currentTarget as HTMLElement).focus()
  showSessionsDialog.value = true
}

const showDeleteAccountDialog = ref(false)
const loginRow = ref<HTMLButtonElement | null>(null)

function openDeleteAccountDialog(event: MouseEvent) {
  // Safari does not focus buttons on click; the dialog returns focus to this one.
  ;(event.currentTarget as HTMLElement).focus()
  showDeleteAccountDialog.value = true
}

// The row that opened the dialog is gone with the account.
async function focusLoginRow() {
  await nextTick()
  loginRow.value?.focus()
}

// ─── Account / Login ────────────────────────────────────────────────
const loginEmail = ref('')
const loginPassword = ref('')
const loginError = ref<string | null>(null)
const loggingIn = ref(false)
const loggingOut = ref(false)
const healthConsent = ref(false)
const consentMissing = ref(false)
const consentField = ref<{ focus: () => void } | null>(null)

// Whoever signs in next on this device decides anew.
watch(() => authStore.isAuthenticated, () => {
  healthConsent.value = false
  consentMissing.value = false
})

// An expired session opens the form by itself: signing in again is what is needed then.
const showLogin = ref<boolean | null>(null)
const loginOpen = computed(() => showLogin.value ?? authStore.sessionExpired)

const userInitials = computed(() => {
  const name = authStore.user?.name?.trim() ?? ''
  if (!name) return '?'
  const parts = name.split(/\s+/)
  const first = parts[0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1] ?? '') : ''
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
})

const lastSyncedLabel = computed(() => {
  return syncStore.lastSyncedAt ? formatDateTime(syncStore.lastSyncedAt) : '—'
})

const syncNowSubtitle = computed(() => {
  if (syncStore.isSyncing) return t('settings.account.syncingNow')
  if (syncStore.pendingCount > 0) {
    return t('settings.account.pendingChanges', { count: syncStore.pendingCount }, syncStore.pendingCount)
  }
  return t('settings.account.syncNowHint')
})

async function handleSyncNow() {
  await syncStore.syncNow()
}

async function handleLogin() {
  loginError.value = null
  if (!healthConsent.value) {
    consentMissing.value = true
    await nextTick()
    consentField.value?.focus()
    return
  }
  loggingIn.value = true
  try {
    await authStore.login(loginEmail.value, loginPassword.value, { healthConsent: true })
    loginPassword.value = ''
  } catch (error) {
    const err = error as { status: number | null, message: string }
    loginError.value = err.status === null ? t('auth.offlineError') : (err.message || t('auth.loginError'))
  } finally {
    loggingIn.value = false
  }
}

const showLogoutDialog = ref(false)
// Kept while the dialog fades out: signing out changes the live count.
const logoutCount = ref(0)

async function handleLogout(event: MouseEvent) {
  if (syncStore.pendingCount > 0) {
    // Safari does not focus buttons on click; the dialog returns focus to this one.
    ;(event.currentTarget as HTMLElement).focus()
    logoutCount.value = syncStore.pendingCount
    showLogoutDialog.value = true
    return
  }
  await logout()
}

async function logout() {
  showLogoutDialog.value = false
  loggingOut.value = true
  await authStore.logout()
  loggingOut.value = false
}

watch(() => userStore.user?.water_goal_ml, (v) => {
  if (v) waterGoalInput.value = v
})

async function saveWaterGoal() {
  const val = Number(waterGoalInput.value)
  if (val >= 500 && val <= 5000) {
    await userStore.updateSetting('water_goal_ml', val)
  }
}

async function setWaterPreset(ml: number) {
  waterGoalInput.value = ml
  await userStore.updateSetting('water_goal_ml', ml)
}

function formatDate(iso: string): string {
  const loc = currentLocale.value === 'en' ? 'en-US' : 'de-DE'
  return new Date(iso).toLocaleDateString(loc, { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function formatDateTime(iso: string): string {
  return formatLocalDateTime(iso, currentLocale.value)
}

async function changeLocale(lang: 'de' | 'en') {
  await setLocale(lang)
  await userStore.updateLocale(lang)
}

async function confirmReset() {
  if (resetting.value) return
  resetting.value = true
  resetError.value = ''
  try {
    await userStore.resetAllData()
  } catch {
    resetError.value = t('settings.deleteModal.failed')
    resetting.value = false
    return
  }
  showResetModal.value = false
  await navigateTo('/onboarding')
}

onMounted(() => userStore.loadUser())
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

// ─── Page layout ──────────────────────────────────────────────────
.settings {
  padding-bottom: calc($spacing * 3);

}

// ─── Group (label + card) ─────────────────────────────────────────
.settings__group {
  display: flex;
  flex-direction: column;
  margin-bottom: var(--app-section-gap);
  animation: settings-slide-in 0.45s ease-out both;

  &:nth-child(2) { animation-delay: 0.04s; }
  &:nth-child(3) { animation-delay: 0.09s; }
  &:nth-child(4) { animation-delay: 0.14s; }
  &:nth-child(5) { animation-delay: 0.19s; }
  &:nth-child(6) { animation-delay: 0.24s; }
  &:nth-child(7) { animation-delay: 0.29s; }
}

// ─── Section title (above card) ───────────────────────────────────

// ─── Section card ─────────────────────────────────────────────────
.settings__section {
  overflow: hidden;
}

// ─── Generic row ──────────────────────────────────────────────────
.settings__row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: calc($spacing * 0.875) $spacing;
  min-height: 3.25rem;
  color: var(--primary-text);
  text-decoration: none;
  background: transparent;
  border: none;
  width: 100%;
  text-align: left;
  font-family: inherit;
  font-size: inherit;
  white-space: normal;
  cursor: default;

  // Link / action rows: tap feedback
  &--link,
  &--action {
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background $duration-fast $ease-standard;

    &:active {
      background: var(--hover);
    }
  }

  // Bordered top divider (between macro rows)
  &--bordered {
    border-top: 1px solid var(--divider);
  }

  // Danger row
  &--danger {
    color: var(--error-text);

    .settings__row-icon {
      color: var(--error-text);
    }
  }

  // Stacked layout: label above chips
  &--stacked {
    flex-direction: column;
    align-items: flex-start;
    gap: calc($spacing * 0.6);
    padding-bottom: calc($spacing * 0.875);
  }

  // Macro rows: tighter padding
  &--macro {
    padding: calc($spacing * 0.65) $spacing;
  }

  // Identity row (account avatar + name/email): no tap feedback
  &--identity {
    cursor: default;
  }

  // Disabled action row (sync-now placeholder): dimmed, no tap feedback
  &--disabled {
    cursor: not-allowed;
    opacity: 0.6;

    &:active {
      background: transparent;
    }
  }
}

// ─── Row internals ────────────────────────────────────────────────
.settings__row-left {
  display: flex;
  align-items: center;
  gap: calc($spacing * 0.7);
  flex: 1;
  min-width: 0;
}

.settings__row-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.settings__row-label {
  font-size: var(--fs-base-sm);
  font-weight: 500;
  color: var(--primary-text);
  overflow-wrap: anywhere;
}

.settings__row-sub {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  line-height: 1.3;
}

.settings__row-icon {
  color: var(--secondary-text);
  flex-shrink: 0;

  &--water {
    color: var(--water-color-text);
  }
}

.settings__row-chevron {
  color: var(--secondary-text);
  flex-shrink: 0;
  opacity: 0.8;
}

// ─── Section divider ──────────────────────────────────────────────
.settings__section-divider {
  height: 1px;
  background: var(--divider);
  margin: 0 $spacing;
}

// ─── Water goal input ─────────────────────────────────────────────
.settings__water-field {
  width: 7.5rem;
  flex-shrink: 0;
}

.settings__water-input {
  text-align: right;
  font-weight: 600;
  appearance: textfield;

  &::-webkit-outer-spin-button,
  &::-webkit-inner-spin-button {
    appearance: none;
    margin: 0;
  }
}

// ─── Preset water chips ───────────────────────────────────────────
.settings__preset-chips {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: calc($spacing * 0.375);
  padding: 0 $spacing calc($spacing * 0.875);

  .chip {
    justify-content: center;
    min-width: 0;
    font-size: var(--fs-base-sm);

    @media (pointer: coarse) {
      min-height: 2.75rem;
    }
  }
}

// ─── Macro info rows ──────────────────────────────────────────────
.settings__macro-name {
  font-size: var(--fs-base-sm);
  color: var(--primary-text);
}

.settings__macro-value {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
}

.settings__macro-hint {
  padding: 0 $spacing;
}

.settings__macro-link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  font-size: var(--fs-sm);
  color: var(--app-accent-text);
  text-decoration: none;
  font-weight: 500;

  &:active {
    opacity: 0.7;
  }
}

// ─── Unit chips ───────────────────────────────────────────────────
.settings__unit-chips {
  display: flex;
  gap: calc($spacing * 0.375);
  margin-left: calc(1.25rem + 0.7 * $spacing); // align with label (icon + gap)
}

// ─── Adaptive hint ────────────────────────────────────────────────
.settings__adaptive-hint {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  padding: 0 $spacing calc($spacing * 0.75);
}

// ─── Account section ──────────────────────────────────────────────
.settings__account-form {
  display: flex;
  flex-direction: column;
  gap: calc($spacing * 0.85);
  padding: $spacing;
}

.settings__account-submit {
  width: 100%;
  margin-top: calc($spacing * 0.15);
}

.settings__account-password-label {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: calc($spacing * 0.5);

  label {
    margin: 0;
  }
}

.settings__account-forgot-link {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--app-accent-text);
  text-decoration: none;
  white-space: nowrap;

  &:active {
    opacity: 0.7;
  }
}

.settings__account-caption {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--secondary-text);
  padding: calc($spacing * 0.875) $spacing 0;
  margin: 0;
}

.settings__account-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: var(--radius-full);
  background: var(--accent-color-tint);
  color: var(--app-accent-text);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fs-sm);
  font-weight: 700;
  letter-spacing: 0.02em;
  flex-shrink: 0;
}

.settings__account-sync-error {
  padding: calc($spacing * 0.625) $spacing calc($spacing * 0.875);

  .alert {
    margin: 0;
  }
}

// Spin the sync icon while a sync round-trip is in flight
.settings__row-icon--spinning {
  animation: settings-sync-spin 0.9s linear infinite;
}

@keyframes settings-sync-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

// ─── Reset dialog content ────────────────────────────────────────
.settings__reset-text,
.settings__reset-warning {
  width: 100%;
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: 600;
}

.settings__reset-export {
  width: 100%;
  min-height: 2.75rem;
  white-space: normal;
}

// ─── Entrance animation ───────────────────────────────────────────
@keyframes settings-slide-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .settings__group {
    animation: none;
  }

  .settings__row-icon--spinning {
    animation: none;
    opacity: 0.5;
  }
}
</style>
