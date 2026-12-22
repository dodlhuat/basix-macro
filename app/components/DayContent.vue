<!-- Everything logged on one day. Dashboard and diary show exactly this. -->
<template>
  <div class="day-content">
    <CalorieHero
      class="day-content__hero"
      :date="date"
      :eaten="diaryStore.totalCalories"
      :goal="userStore.user?.calorie_goal ?? 2000"
      :burned="activityStore.totalBurnedForDate(date)"
      :loading="isLoading"
      @add-activity="activitySheetOpen = true"
    />
    <MacroBars class="day-content__macros" :loading="isLoading" />
    <!-- Wrapped: both also hold a sheet, and Vue passes classes only to a single root element. -->
    <div class="day-content__water">
      <WaterCard ref="water" :date="date" :loading="isLoading" />
    </div>
    <div class="day-content__meals">
      <MealList :date="date" :loading="isLoading" />
    </div>

    <ActivitySheet :open="activitySheetOpen" :date="date" :subtitle="subtitle" @close="activitySheetOpen = false" />
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{ date: string }>()

const diaryStore = useDiaryStore()
const userStore = useUserStore()
const activityStore = useActivityStore()
const { locale } = useI18n()

const activitySheetOpen = ref(false)
const water = ref<{ open: () => void }>()
const subtitle = computed(() => formatDay(props.date, locale.value, { weekday: 'short', day: 'numeric', month: 'long' }))

const isLoading = ref(true)

async function loadDate(date: string) {
  isLoading.value = true
  await diaryStore.loadForDate(date)
  if (props.date === date) isLoading.value = false
}

onMounted(() => {
  loadDate(props.date)
  activityStore.loadEntries()
})
watch(() => props.date, loadDate)

defineExpose({ openWater: () => water.value?.open() })
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.day-content {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 1.25);
}

// Desktop: the day at a glance side by side, the meals below in full width.
@media (min-width: $breakpoint-desktop) {
  .day-content {
    display: grid;
    grid-template-columns: 1.7fr 1fr;
    grid-template-areas:
      "hero   macros"
      "water  macros"
      "meals  meals";
    align-items: start;
  }

  .day-content__hero { grid-area: hero; }
  .day-content__macros { grid-area: macros; height: 100%; }
  .day-content__water { grid-area: water; }
  .day-content__meals { grid-area: meals; }
}
</style>
