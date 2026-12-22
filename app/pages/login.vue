<template>
  <div class="login">
    <NuxtLink :to="userStore.isOnboarded ? returnTo : '/onboarding'" class="button button-icon login__back" :aria-label="$t('common.back')" @click="handleBack">
      <AppIcon name="arrow_back" size="1.25rem" />
    </NuxtLink>

    <div class="login__content">
      <div class="login__panel">
        <div class="login__hero">
          <div class="login__icon-wrap">
            <AppIcon name="login" size="1.75rem" class="login__icon" />
          </div>
          <h1 class="login__title">{{ $t('auth.login.title') }}</h1>
          <p class="login__subtitle">{{ $t('auth.login.subtitle') }}</p>
        </div>

        <form class="login__form" novalidate @submit.prevent="handleSubmit">
          <div class="form-group">
            <label for="login-email">{{ $t('auth.email') }}</label>
            <div class="input-group">
              <input
                id="login-email"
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
            <div class="login__password-label">
              <label for="login-password">{{ $t('auth.password') }}</label>
              <NuxtLink to="/forgot-password" class="login__forgot-link">
                {{ $t('auth.forgotPassword.title') }}
              </NuxtLink>
            </div>
            <div class="input-group">
              <input
                id="login-password"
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
          <div v-if="syncFailed && !loggingIn" class="alert alert-warning" role="alert">
            {{ $t('auth.syncError') }}
          </div>

          <!-- A retry of the sync signs in nothing, so there is nothing to consent to. -->
          <HealthConsent
            v-if="!isSyncRetry"
            ref="consentField"
            v-model="healthConsent"
            v-model:error="consentMissing"
            :disabled="loggingIn"
          />

          <button
            type="submit"
            class="button button-primary login__submit"
            :class="{ 'is-loading': loggingIn }"
            :disabled="loggingIn"
          >
            {{ syncFailed ? $t('auth.syncRetry') : $t('auth.loginButton') }}
          </button>

          <Transition name="login-hint">
            <p v-if="loggingIn" class="login__sync-hint">
              <AppIcon name="cloud_sync" size="1rem" class="login__sync-hint-icon" />
              {{ $t('settings.account.syncingNow') }}
            </p>
          </Transition>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: false, title: 'auth.login.title' })

const authStore = useAuthStore()
const userStore = useUserStore()
const syncStore = useSyncStore()
const { t } = useI18n()

const route = useRoute()
// Set by the "session expired" sheet. Only in-app paths, no other origins.
const returnTo = computed(() => {
  const target = route?.query.redirect
  return typeof target === 'string' && /^\/(?![/\\])/.test(target) ? target : '/'
})

const loginEmail = ref('')
const loginPassword = ref('')
const loginError = ref<string | null>(null)
const loggingIn = ref(false)
// Logged in, but the first sync failed, so we don't know whether the account already has a
// profile. Going to onboarding now could make an existing user create a second one.
const syncFailed = ref(false)
const isSyncRetry = computed(() => syncFailed.value && authStore.isAuthenticated)

const healthConsent = ref(false)
const consentMissing = ref(false)
const consentField = ref<{ focus: () => void } | null>(null)

onMounted(async () => {
  if (!authStore.isAuthenticated) return
  if (!userStore.isOnboarded) await userStore.loadUser()

  if (userStore.isOnboarded) {
    await navigateTo(returnTo.value)
  } else if (authStore.initialSyncPending) {
    // Reloaded, or sent back here by the onboarding middleware: retry right away.
    syncFailed.value = true
    await handleSubmit()
  }
})

// Edited credentials mean a fresh login, not a retry of the sync.
watch([loginEmail, loginPassword], () => { syncFailed.value = false })

async function handleSubmit() {
  loginError.value = null
  if (!isSyncRetry.value && !healthConsent.value) {
    consentMissing.value = true
    await nextTick()
    consentField.value?.focus()
    return
  }
  loggingIn.value = true
  try {
    const outcome = isSyncRetry.value
      ? await syncStore.syncNow({ full: true })
      : await authStore.login(loginEmail.value, loginPassword.value, { awaitSync: true, healthConsent: healthConsent.value })

    if (userStore.isOnboarded) {
      await navigateTo(returnTo.value)
    } else if (outcome?.ok) {
      await navigateTo('/onboarding')
    } else if (!authStore.isAuthenticated) {
      // A 401 during sync ends the session (see useApi), so a new login is needed.
      syncFailed.value = false
      loginError.value = t('auth.sessionExpired')
    } else {
      syncFailed.value = true
    }
  } catch (error) {
    syncFailed.value = false
    const err = error as { status: number | null, message: string }
    loginError.value = err.status === null ? t('auth.offlineError') : (err.message || t('auth.loginError'))
  } finally {
    loggingIn.value = false
  }
}

/** Leaving while the first sync is outstanding means continuing as a guest, so end the half-finished session. */
function handleBack() {
  if (authStore.isAuthenticated) void authStore.logout()
}
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

.login {
  position: relative;
  max-width: $app-max-width;
  margin: 0 auto;
  padding: calc($spacing * 1.5) $spacing calc($spacing * 2);
  min-height: calc(100dvh - $header-height);
  display: flex;
  flex-direction: column;

  // Auth screens stay a single centered reading column even on wide
  // viewports — just a wider one, matching forgot-password/onboarding.
  @media (min-width: $breakpoint-tablet) {
    max-width: 30rem;
  }

  &__back {
    align-self: flex-start;
    margin-bottom: calc($spacing * 0.75);
  }

  &__content {
    flex: 1;
    display: flex;
    align-items: center;
  }

  &__panel {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: calc($spacing * 1.5);
  }

  &__hero {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: calc($spacing * 0.6);
  }

  &__icon-wrap {
    width: 3.5rem;
    height: 3.5rem;
    border-radius: var(--radius-full);
    background: var(--accent-color-tint);
    display: flex;
    align-items: center;
    justify-content: center;
    animation: auth-hero-pop 0.5s $ease-spring both;
  }

  &__icon {
    color: var(--app-accent-text);
  }

  &__title {
    font-size: var(--fs-2xl);
    font-weight: 800;
    letter-spacing: -0.02em;
    margin: 0;
    animation: auth-fade-up 0.45s ease-out 0.08s both;
  }

  &__subtitle {
    font-size: var(--fs-base-sm);
    color: var(--secondary-text);
    line-height: 1.5;
    margin: 0;
    max-width: 26rem;
    animation: auth-fade-up 0.45s ease-out 0.14s both;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: calc($spacing * 0.85);
    animation: auth-fade-up 0.45s ease-out 0.2s both;
  }

  &__password-label {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: calc($spacing * 0.5);
  }

  &__forgot-link {
    font-size: var(--fs-sm);
    font-weight: 500;
    color: var(--app-accent-text);
    text-decoration: none;
    white-space: nowrap;

    &:active {
      opacity: 0.7;
    }
  }

  &__submit {
    width: 100%;
  }

  &__sync-hint {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: calc($spacing * 0.4);
    margin: 0;
    font-size: var(--fs-sm);
    color: var(--secondary-text);
  }

  &__sync-hint-icon {
    color: var(--app-accent-text);
    animation: login-sync-spin 1.1s linear infinite;
  }
}

@keyframes auth-hero-pop {
  0% { transform: scale(0.4); opacity: 0; }
  60% { transform: scale(1.12); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}

@keyframes auth-fade-up {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes login-sync-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

// ─── Sync-hint reveal ───────────────────────────────────────────────
.login-hint-enter-active {
  transition: opacity $duration-slow $ease-standard, transform $duration-slow $ease-standard;
}

.login-hint-leave-active {
  transition: opacity $duration-fast $ease-standard;
}

.login-hint-enter-from {
  opacity: 0;
  transform: translateY(-4px);
}

.login-hint-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .login__icon-wrap,
  .login__title,
  .login__subtitle,
  .login__form {
    animation: none;
  }

  .login__sync-hint-icon {
    animation: none;
  }

  .login-hint-enter-active,
  .login-hint-leave-active {
    transition: opacity $duration-fast $ease-standard;
  }

  .login-hint-enter-from,
  .login-hint-leave-to {
    transform: none;
  }
}
</style>
