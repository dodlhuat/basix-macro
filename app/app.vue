<template>
  <div class="app-layout" :class="{ 'app-layout--bare': isBare }">
    <AppPushMenu />
    <div class="push-menu-backdrop" @click="close" />

    <!-- Sibling of .push-content on purpose: Basix gives that one `will-change:
         transform`, which would make the fixed header scroll with the page.
         Anything else that must stick to the viewport is teleported to <body>. -->
    <AppHeader />

    <div class="push-content">
      <main>
        <NuxtPage />
      </main>
    </div>

    <UndoBar />

    <!-- Adaptive calories toast -->
    <Transition name="app-toast">
      <div v-if="adaptiveToast" class="app-toast" role="status" aria-live="polite">
        <AppIcon name="show_chart" size="1rem" class="app-toast__icon" />
        <span class="app-toast__text">{{ adaptiveToast }}</span>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
const { initPushMenu, close } = usePushMenu()
const { initTheme } = useTheme()
const userStore = useUserStore()
const { checkAndAdjust } = useAdaptiveCalories()
const { setLocale, t, locale } = useI18n()

// Pages with `layout: false` (onboarding, sign-in, scanner) show neither header nor menu.
// Both stay in the DOM: Basix wires the menu up once.
const route = useRoute()
// `bareForGuests` pages do the same for visitors without a profile.
const isBare = computed(() => route.meta.layout === false || (!!route.meta.bareForGuests && !userStore.isOnboarded))
watch(isBare, bare => bare && close())

useHead({
  title: () => route.meta.title ? `${t(route.meta.title as string)} · BasixMacro` : 'BasixMacro',
  htmlAttrs: { lang: () => locale.value },
})

const adaptiveToast = ref<string | null>(null)

function showToast(msg: string) {
  adaptiveToast.value = msg
  setTimeout(() => { adaptiveToast.value = null }, 5000)
}

onMounted(async () => {
  await userStore.loadUser()
  if (userStore.user?.locale) {
    await setLocale(userStore.user.locale)
  }
  initTheme()
  await initPushMenu()

  const result = await checkAndAdjust()
  if (result.adjusted && result.newGoal && result.deltaKcal) {
    const dir = t(result.deltaKcal > 0 ? 'adaptive.raised' : 'adaptive.lowered')
    const sign = result.deltaKcal > 0 ? '+' : ''
    showToast(t('adaptive.toast', { dir, goal: result.newGoal, delta: `${sign}${result.deltaKcal}` }))
  }
})
</script>

<style lang="scss">
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

// Desktop: nav is a permanent sidebar (see AppPushMenu.vue), there's nothing
// to scrim behind — the mobile overlay backdrop must never appear here.
@media (min-width: $breakpoint-desktop) {
  .push-menu-backdrop {
    display: none !important;
  }
}

.app-layout--bare {
  .push-menu,
  .push-menu-backdrop,
  .main-header {
    display: none;
  }

  .push-content {
    margin-left: 0;
    padding-top: env(safe-area-inset-top, 0px);
  }
}

// Pinned at the TOP (below the fixed header) rather than the bottom: the bottom
// edge is already taken by the FABs, UndoBar and bottom sheets. Top placement can never collide with them
// and does not cover the sync indicator, which lives inside the header itself.
// Informational only: pointer-events none so it never blocks a tap, and it
// auto-dismisses after 5s (see showToast).
.app-toast {
  position: fixed;
  top: calc(var(--app-header-height) + 0.5rem);
  left: 50%;
  transform: translateX(-50%);
  z-index: 1050;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  width: max-content;
  max-width: calc(100vw - 2rem);
  padding: 0.65rem 1rem;
  background: var(--primary-text);
  color: var(--background);
  border-radius: var(--radius-lg);
  font-size: var(--fs-base-sm);
  font-weight: 500;
  line-height: 1.35;
  overflow-wrap: anywhere;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  pointer-events: none;

  &__icon {
    flex-shrink: 0;
    margin-top: 0.1rem;
    opacity: 0.75;
  }

  &__text {
    min-width: 0;
  }
}

.app-toast-enter-active {
  transition: opacity $duration-slow $ease-standard, transform 0.35s $ease-spring;
}
.app-toast-leave-active {
  transition: opacity $duration-slow $ease-standard, transform $duration-base $ease-standard;
}
.app-toast-enter-from,
.app-toast-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-0.5rem);
}

@media (prefers-reduced-motion: reduce) {
  .app-toast-enter-active,
  .app-toast-leave-active {
    transition: opacity 0.15s linear;
  }
  .app-toast-enter-from,
  .app-toast-leave-to {
    transform: translateX(-50%);
  }
}
</style>
