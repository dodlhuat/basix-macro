<template>
  <div class="dashboard page-content">
    <DayNav :date="currentDate" @go="currentDate = $event">
      <span v-if="streak > 0" class="chip dashboard__streak-chip">
        <AppIcon name="local_fire_department" size="0.9rem" />
        {{ $t('dashboard.streak', { n: streak }, streak) }}
      </span>
    </DayNav>

    <DayContent ref="content" :date="currentDate" />
  </div>

  <QuickMenu :items="quickActions" :subtitle="isToday ? undefined : subtitle" @pick="runQuickAction" />
</template>

<script setup lang="ts">
definePageMeta({ title: 'nav.dashboard' })

const diaryStore = useDiaryStore()
const { streak } = useStreak()
const { t, locale } = useI18n()

// Always today, except when coming back from adding something: that is remembered
// with the history entry.
const currentDate = ref<string>((window.history.state?.dashboardDate as string) || toLocalDateStr(new Date()))

watch(currentDate, (date) => {
  const dashboardDate = date === toLocalDateStr(new Date()) ? null : date
  window.history.replaceState({ ...window.history.state, dashboardDate }, '')
})

const isToday = computed(() => currentDate.value === toLocalDateStr(new Date()))
const subtitle = computed(() => formatDay(currentDate.value, locale.value, { weekday: 'short', day: 'numeric', month: 'long' }))

// ─── Quick menu ────────────────────────────────────────────────────────────────

const content = ref<{ openWater: () => void }>()

// Top to bottom on phones, where the last one is closest to the thumb; desktop reverses it.
const quickActions = computed(() => [
  { key: 'weight', icon: 'monitor_weight', label: t('nav.weight') },
  { key: 'water', icon: 'water_drop', label: t('dashboard.water') },
  { key: 'scan', icon: 'qr_code_scanner', label: t('diary.scanBarcode') },
  { key: 'quick', icon: 'bolt', label: t('diary.quickAdd.title') },
  { key: 'food', icon: 'restaurant', label: t('quickMenu.food'), primary: true },
])

function runQuickAction(key: string) {
  const target = { date: currentDate.value, meal: suggestMeal(isToday.value, diaryStore.entryDetails) }
  if (key === 'food') navigateTo({ path: '/diary/add', query: target })
  else if (key === 'quick') navigateTo({ path: '/diary/add', query: { ...target, quick: '1' } })
  else if (key === 'scan') navigateTo({ path: '/scan', query: target })
  else if (key === 'weight') navigateTo({ path: '/weight', query: { date: currentDate.value, log: '1' } })
  else content.value?.openWater()
}
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.dashboard {
  display: flex;
  flex-direction: column;
  gap: var(--app-section-gap);
  padding-bottom: calc(#{$spacing} * 2);
}

.dashboard__streak-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  padding: 0.15rem 0.55rem;
  border-radius: var(--radius-full);
  background: var(--accent-color-tint);
  color: var(--app-accent-text);
  font-size: var(--fs-xs);
  font-weight: 600;
  pointer-events: none;
}

@media (min-width: $breakpoint-desktop) {
  .dashboard {
    max-width: 1080px;
  }
}
</style>
