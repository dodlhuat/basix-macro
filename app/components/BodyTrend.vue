<!-- A body measurement over time (weight, body fat): period filter and chart. -->
<template>
  <section class="body-trend app-card" :aria-label="label">
    <div class="chips body-trend__periods" role="group" :aria-label="$t('chart.period')">
      <button
        v-for="option in PERIODS"
        :key="option.key"
        type="button"
        class="chip clickable"
        :class="{ selected: period === option.days }"
        :aria-pressed="period === option.days"
        @click="period = option.days"
      >
        {{ $t(`chart.periods.${option.key}`) }}
      </button>
    </div>

    <slot />

    <TrendChart
      v-if="shown.length"
      kind="line"
      :points="points"
      :average="averages"
      :max-gap-days="weekly ? 14 : undefined"
      :from="from"
      :to="today"
      :label="label"
      :summary="summary"
      :table="table"
    />
    <div v-else class="body-trend__empty">
      <AppIcon name="show_chart" size="1.5rem" />
      <span>{{ $t(entries.length ? 'chart.emptyPeriod' : 'chart.empty') }}</span>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { TrendPoint } from './TrendChart.vue'

const props = defineProps<{
  entries: { date: string, value: number }[]
  unit: string
  label: string
  /** Draws the weekly average over the single values. */
  weekly?: boolean
}>()

const PERIODS = [
  { key: '30', days: 30 },
  { key: '90', days: 90 },
  { key: 'year', days: 365 },
  { key: 'all', days: 0 },
] as const
/** Above this, the table for screen readers lists weekly averages instead of every value. */
const TABLE_LIMIT = 100

const { locale, t } = useI18n()
const today = toLocalDateStr(new Date())
const period = ref<number>(90)

const sorted = computed(() => [...props.entries].sort((a, b) => a.date.localeCompare(b.date)))
const from = computed(() => period.value
  ? shiftDate(today, 1 - period.value)
  : sorted.value[0]?.date ?? today)
const shown = computed(() => sorted.value.filter(e => e.date >= from.value && e.date <= today))

const value = (v: number) =>
  `${v.toLocaleString(locale.value === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${props.unit}`
const day = (date: string) => formatDay(date, locale.value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const shortDay = (date: string) => formatDay(date, locale.value, { day: 'numeric', month: 'short', year: 'numeric' })

// Averaged over all entries, so the first week of a period is not cut in half.
const weeks = computed(() => computeWeeklyAverages(sorted.value.map(e => ({ date: e.date, weight_kg: e.value })))
  .filter(w => shiftDate(w.weekStart, 6) >= from.value && w.weekStart <= today))

/** A week's value sits in its middle, inside the period. */
function middle(weekStart: string): string {
  const thursday = shiftDate(weekStart, 3)
  if (thursday < from.value) return from.value
  return thursday > today ? today : thursday
}

const averages = computed(() => props.weekly ? weeks.value.map(w => ({ date: middle(w.weekStart), value: w.avgWeight })) : undefined)

const points = computed<TrendPoint[]>(() => {
  const byWeek = new Map(weeks.value.map(w => [w.weekStart, w.avgWeight]))
  return shown.value.map((entry) => {
    const weekday = new Date(`${entry.date}T12:00:00`).getDay() || 7
    const average = byWeek.get(shiftDate(entry.date, 1 - weekday))
    return {
      date: entry.date,
      value: entry.value,
      title: day(entry.date),
      text: value(entry.value),
      details: props.weekly && average !== undefined ? [t('chart.weekAverage', { value: value(average) })] : [],
    }
  })
})

const summary = computed(() => {
  const list = shown.value
  if (!list.length) return ''
  let min = list[0]!.value
  let max = min
  for (const e of list) {
    min = Math.min(min, e.value)
    max = Math.max(max, e.value)
  }
  return t('chart.summary', {
    n: list.length,
    from: shortDay(list[0]!.date),
    to: shortDay(list.at(-1)!.date),
    last: value(list.at(-1)!.value),
    min: value(min),
    max: value(max),
  }, list.length)
})

const table = computed(() => props.weekly && shown.value.length > TABLE_LIMIT
  ? { head: [t('chart.weekFrom'), t('chart.weekly')], rows: weeks.value.map(w => [shortDay(w.weekStart), value(w.avgWeight)]) }
  : { head: [t('weight.dateLabel'), t('chart.value')], rows: shown.value.map(e => [shortDay(e.date), value(e.value)]) })
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.body-trend {
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 0.625) calc(#{$spacing} * 0.75);
}

.body-trend__periods {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem 0.25rem;
  margin-bottom: calc(#{$spacing} * 0.875);

  .chip {
    padding-inline: 0.625rem;
  }
}

.body-trend__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 0.5);
  min-height: 7rem;
  padding: 0 $spacing;
  text-align: center;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
}
</style>
