<!-- A body measurement (weight, body fat) in one card: the current value, then its history. -->
<template>
  <section class="body-trend app-card" :aria-label="label">
    <div class="body-trend__current" role="group" :aria-label="currentLabel">
      <slot name="current" />
    </div>

    <div v-if="entries.length || loading" class="body-trend__history">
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
        :idle="overview"
      />
      <div v-else-if="loading" class="body-trend__loading skeleton-delayed" :class="{ 'body-trend__loading--weekly': weekly }" aria-busy="true" role="status" :aria-label="$t('common.loading')">
        <span class="skeleton body-trend__skeleton" aria-hidden="true" />
      </div>
      <div v-else class="body-trend__empty">
        <AppIcon name="show_chart" size="1.5rem" />
        <span>{{ $t('chart.emptyPeriod') }}</span>
      </div>
    </div>
    <p v-else class="body-trend__hint">{{ $t('chart.empty') }}</p>
  </section>
</template>

<script setup lang="ts">
import type { TrendPoint } from './TrendChart.vue'

const props = defineProps<{
  entries: { date: string, value: number }[]
  unit: string
  label: string
  /** Names the block with the current value. */
  currentLabel: string
  /** Draws the weekly average over the single values. */
  weekly?: boolean
  /** The entries are on their way: no entries does not mean there are none. */
  loading?: boolean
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

const value = (v: number) => formatUnit(v, props.unit, locale.value, 1)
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

/** What the chart covers, until a point is chosen: the current value stands above. */
const overview = computed(() => ({
  title: from.value === today ? shortDay(today) : `${shortDay(from.value)} – ${shortDay(today)}`,
  text: t('chart.count', { n: shown.value.length }, shown.value.length),
}))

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
  // Less at the sides: the chart and the period chips need the width. Text gets the
  // rest back through --inset, so everything starts on one line.
  --inset: calc(var(--app-card-pad) * 0.375);
  padding: var(--app-card-pad) calc(var(--app-card-pad) * 0.625);
}

.body-trend__current {
  padding-inline: var(--inset);
  container: body-current / inline-size;
}

.body-trend__history {
  margin-top: var(--app-card-pad);
  padding-top: calc(#{$spacing} * 0.875);
  border-top: 1px solid var(--divider);
}

.body-trend__periods {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.25rem;
  margin-bottom: calc(#{$spacing} * 0.875);
  padding-inline: var(--inset);

  .chip {
    margin: 0;
    padding-inline: 0.625rem;
  }
}

// About as tall as the chart with its readout (and legend).
.body-trend__loading {
  display: flex;
  min-height: 15.125rem;
  padding: 0 var(--inset);

  &--weekly { min-height: 16.75rem; }
}

.body-trend__skeleton { flex: 1; }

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

.body-trend__hint {
  margin: calc(#{$spacing} * 0.625) 0 0;
  padding-inline: var(--inset);
  font-size: var(--fs-sm);
  line-height: 1.5;
  color: var(--secondary-text);
}
</style>
