<template>
  <div class="history page-content">
    <!-- ─── Period tabs ─────────────────────────────────────────────────────── -->
    <section class="history__tabs">
      <div class="chips" role="group">
        <button
          class="chip clickable"
          :class="{ selected: period === 7 }"
          :aria-pressed="period === 7"
          @click="selectPeriod(7)"
        >
          {{ $t('history.period["7"]') }}
        </button>
        <button
          class="chip clickable"
          :class="{ selected: period === 30 }"
          :aria-pressed="period === 30"
          @click="selectPeriod(30)"
        >
          {{ $t('history.period["30"]') }}
        </button>
        <button
          class="chip clickable"
          :class="{ selected: period === 90 }"
          :aria-pressed="period === 90"
          @click="selectPeriod(90)"
        >
          {{ $t('history.period["90"]') }}
        </button>
      </div>
    </section>

    <!-- ─── Hero: days on target, average, streak ───────────────────────────── -->
    <section class="history__hero app-card" :aria-label="$t('history.keyStats')">
      <div v-if="isFirstLoad" class="history__target skeleton-delayed" aria-busy="true" role="status" :aria-label="$t('common.loading')">
        <SkeletonLine class="history__target-count" />
        <SkeletonLine v-for="line in 4" :key="line" class="history__explain" />
      </div>
      <div v-else class="history__target">
        <p v-if="adherence.total" class="history__target-line">
          <span class="history__target-count">{{ $t('history.onTargetCount', { on: adherence.onTarget, total: adherence.total }) }}</span>
          <span class="history__target-label">{{ $t('history.onTargetLabel', adherence.total) }}</span>
        </p>
        <p v-else class="history__target-none">{{ $t('history.noFinished') }}</p>
        <p class="history__explain">
          {{ adherence.total ? $t('history.explain') : $t(todayLogged ? 'history.startsTomorrow' : 'history.startsLater') }}
        </p>
      </div>

      <dl class="history__figures">
        <div class="history__figure">
          <dt class="history__stat-label">{{ $t('history.avgCalories') }}</dt>
          <dd class="history__stat-value">
            <SkeletonLine v-if="isFirstLoad" class="skeleton-delayed" />
            <template v-else-if="finished.length">{{ formatNumber(avg.calories, locale) }} <span class="history__stat-unit">kcal</span></template>
            <template v-else>–</template>
          </dd>
        </div>
        <div class="history__figure">
          <dt class="history__stat-label">{{ $t('history.streak') }}</dt>
          <dd class="history__stat-value" :class="{ 'history__stat-value--streak': streak > 0 }">
            <SkeletonLine v-if="isFirstLoad" class="history__skel-streak skeleton-delayed" />
            <template v-else>
              {{ streak }}
              <AppIcon v-if="streak > 0" name="local_fire_department" size="1.1rem" />
            </template>
          </dd>
        </div>
      </dl>
    </section>

    <!-- ─── Calorie chart ────────────────────────────────────────────────────── -->
    <section class="history__chart-section app-card" :aria-label="$t('history.chartLabel')">
      <div
        v-if="isLoading"
        class="history__chart-loader skeleton-delayed"
        aria-busy="true"
        :aria-label="$t('common.loading')"
      >
        <span class="loading" aria-hidden="true" />
      </div>

      <TrendChart
        v-else-if="loggedDays.length"
        :key="period"
        kind="bar"
        :points="points"
        :from="days[0]!.date"
        :to="days.at(-1)!.date"
        :label="$t(period === 90 ? 'history.chartLabelWeekly' : 'history.chartLabel')"
        :summary="summary"
        :table="table"
        :goal="{ value: calorieGoal, label: $t('history.goalLine', { n: calorieGoal }) }"
      />

      <div v-else class="history__chart-empty">
        <AppIcon name="bar_chart" size="1.5rem" />
        <span>{{ $t('history.noData') }}</span>
      </div>
    </section>

    <!-- ─── Macro averages ───────────────────────────────────────────────────── -->
    <section class="history__macros app-card" :aria-label="$t('history.macrosLabel')">
      <p class="section-title">{{ $t('history.avgMacros') }}</p>

      <div v-if="isFirstLoad" class="skeleton-delayed" aria-busy="true" role="status" :aria-label="$t('common.loading')">
        <div v-for="row in 3" :key="row" class="history__macro-row">
          <div class="history__macro-head">
            <SkeletonLine class="history__macro-name" />
            <SkeletonLine class="history__macro-amount" />
          </div>
          <span class="skeleton history__skel-bar" aria-hidden="true" />
        </div>
      </div>
      <p v-else-if="!finished.length" class="history__macro-none">{{ $t('history.macrosLater') }}</p>
      <template v-else>

      <div class="history__macro-row">
        <div class="history__macro-head">
          <span class="history__macro-name history__macro-name--protein">{{ $t('common.protein') }}</span>
          <span class="history__macro-amount">
            {{ formatGrams(avg.protein_g, locale) }}
            <span class="history__macro-detail">({{ formatUnit(Math.round(avg.protein_g * 4), 'kcal', locale) }} · {{ formatUnit(macroPerc.protein, '%', locale) }})</span>
          </span>
        </div>
        <div class="progress history__macro-progress" role="none">
          <div
            class="progress-bar history__macro-bar history__macro-bar--protein"
            :style="{ width: macroBarWidth(avg.protein_g) + '%' }"
            role="progressbar"
            :aria-valuenow="avg.protein_g"
            aria-valuemin="0"
            :aria-valuemax="maxMacro"
            :aria-label="$t('history.proteinShare')"
          />
        </div>
      </div>

      <div class="history__macro-row">
        <div class="history__macro-head">
          <span class="history__macro-name history__macro-name--carbs">{{ $t('common.carbs') }}</span>
          <span class="history__macro-amount">
            {{ formatGrams(avg.carbs_g, locale) }}
            <span class="history__macro-detail">({{ formatUnit(Math.round(avg.carbs_g * 4), 'kcal', locale) }} · {{ formatUnit(macroPerc.carbs, '%', locale) }})</span>
          </span>
        </div>
        <div class="progress history__macro-progress" role="none">
          <div
            class="progress-bar history__macro-bar history__macro-bar--carbs"
            :style="{ width: macroBarWidth(avg.carbs_g) + '%' }"
            role="progressbar"
            :aria-valuenow="avg.carbs_g"
            aria-valuemin="0"
            :aria-valuemax="maxMacro"
            :aria-label="$t('history.carbsShare')"
          />
        </div>
      </div>

      <div class="history__macro-row">
        <div class="history__macro-head">
          <span class="history__macro-name history__macro-name--fat">{{ $t('common.fat') }}</span>
          <span class="history__macro-amount">
            {{ formatGrams(avg.fat_g, locale) }}
            <span class="history__macro-detail">({{ formatUnit(Math.round(avg.fat_g * 9), 'kcal', locale) }} · {{ formatUnit(macroPerc.fat, '%', locale) }})</span>
          </span>
        </div>
        <div class="progress history__macro-progress" role="none">
          <div
            class="progress-bar history__macro-bar history__macro-bar--fat"
            :style="{ width: macroBarWidth(avg.fat_g) + '%' }"
            role="progressbar"
            :aria-valuenow="avg.fat_g"
            aria-valuemin="0"
            :aria-valuemax="maxMacro"
            :aria-label="$t('history.fatShare')"
          />
        </div>
      </div>
      </template>
    </section>

    <!-- ─── Day list ─────────────────────────────────────────────────────────── -->
    <section class="history__list-section" :aria-label="$t('history.dayList')">
      <p class="section-title">{{ $t('history.history') }}</p>

      <ListSkeleton v-if="isLoading && !loggedDays.length" class="history__list-skeleton" />

      <!-- Empty state -->
      <div
        v-else-if="loggedDays.length === 0"
        class="history__empty"
        aria-live="polite"
      >
        <AppIcon name="bar_chart" size="2.5rem" class="history__empty-icon" />
        <p class="history__empty-title">{{ $t('history.empty') }}</p>
        <p class="history__empty-hint">{{ $t('history.emptyHint') }}</p>
      </div>

      <!-- Day list -->
      <ul v-else class="history__list app-list" role="list">
        <li
          v-for="(day, idx) in displayDays"
          :key="day.date"
          class="history__list-row"
        >
          <NuxtLink
            :to="`/diary/${day.date}`"
            class="history__list-item"
            :style="{ animationDelay: `${Math.min(idx, 14) * 30}ms` }"
          >
            <span class="history__list-status" :class="`history__list-status--${statusOf(day)}`">
              <AppIcon :name="STATUS_ICON[statusOf(day)]" size="0.875rem" />
              <span class="visually-hidden">{{ $t(`status.${statusOf(day)}`) }}</span>
            </span>
            <div class="history__list-body">
              <span class="history__list-date">{{ formatDate(day.date) }}</span>
              <span class="history__list-macros">
                <span class="history__macro-pill history__macro-pill--protein">{{ $t('common.short.protein') }} {{ formatGrams(day.protein_g, locale) }}</span>
                <span class="history__macro-pill history__macro-pill--carbs">{{ $t('common.short.carbs') }} {{ formatGrams(day.carbs_g, locale) }}</span>
                <span class="history__macro-pill history__macro-pill--fat">{{ $t('common.short.fat') }} {{ formatGrams(day.fat_g, locale) }}</span>
              </span>
            </div>
            <div class="history__list-meta">
              <span class="history__list-cal">{{ formatNumber(day.calories, locale) }}</span>
              <span class="history__list-cal-unit">kcal</span>
              <AppIcon name="chevron_right" size="1rem" class="history__list-chevron" />
            </div>
          </NuxtLink>
        </li>
      </ul>
    </section>

  </div>
</template>

<script setup lang="ts">
import type { DayTotal } from '~/composables/useStats'
import type { TrendPoint } from '~/components/TrendChart.vue'

definePageMeta({ title: 'nav.statistics' })

const statsStore = useStatsStore()
const userStore = useUserStore()
const { calcAverage, calcMacroPercentages, calcAdherence, finishedDays, dayStatus, goalOf, groupByWeek } = useStats()
const { streak } = useStreak()
const { locale, t } = useI18n()

const { period, days, loggedDays, isLoading } = storeToRefs(statsStore)

const today = toLocalDateStr(new Date())

// Nothing to show yet. Later loads keep the figures on screen until the new ones are there.
const isFirstLoad = computed(() => isLoading.value && !days.value.length)

// ─── Calorie goal ─────────────────────────────────────────────────────────────

const calorieGoal = computed(() => userStore.user?.calorie_goal ?? 2000)

// ─── Derived stats ────────────────────────────────────────────────────────────
// Averages and the goal count look at finished days with entries only: today is
// still running, and days without entries say nothing.

const finished = computed(() => finishedDays(days.value, today))
const todayLogged = computed(() => loggedDays.value.some(d => d.date === today))
const avg = computed(() => calcAverage(finished.value))
const adherence = computed(() => calcAdherence(days.value, calorieGoal.value, today))
const macroPerc = computed(() => calcMacroPercentages(avg.value.protein_g, avg.value.carbs_g, avg.value.fat_g))
const maxMacro = computed(() => Math.max(avg.value.protein_g, avg.value.carbs_g, avg.value.fat_g, 1))

function macroBarWidth(val: number): number {
  return Math.round((val / maxMacro.value) * 100)
}

const statusOf = (day: DayTotal) => dayStatus(day, calorieGoal.value, today)

// ─── Chart ────────────────────────────────────────────────────────────────────

const kcal = (n: number) => formatUnit(n, 'kcal', locale.value)
const longDay = (date: string) => formatDay(date, locale.value, { weekday: 'short', day: 'numeric', month: 'short' })
const shortDay = (date: string) => formatDay(date, locale.value, { day: 'numeric', month: 'short' })

function dayPoint(day: DayTotal): TrendPoint {
  const status = statusOf(day)
  const goal = goalOf(day, calorieGoal.value)
  return {
    date: day.date,
    value: day.calories,
    status,
    title: day.date === today ? `${t('common.today')}, ${shortDay(day.date)}` : longDay(day.date),
    text: status === 'empty' ? '–' : kcal(day.calories),
    details: [day.burned_kcal
      ? t('history.dayGoalActivity', { goal, base: calorieGoal.value, activity: day.burned_kcal })
      : t('history.dayGoal', { goal })],
    href: `/diary/${day.date}`,
  }
}

const weeks = computed(() => groupByWeek(days.value, calorieGoal.value, today))

const weekTitle = (from: string, to: string) => from === to ? shortDay(from) : `${shortDay(from)} – ${shortDay(to)}`

const points = computed<TrendPoint[]>(() => {
  if (period.value !== 90) return days.value.map(dayPoint)
  return weeks.value.map(week => ({
    date: week.from,
    until: week.to,
    value: week.calories,
    // The week is judged like a day, by its averages.
    status: week.calories === null
      ? 'empty'
      : dayStatus({ date: week.from, calories: week.calories, protein_g: 0, carbs_g: 0, fat_g: 0, water_ml: 0, burned_kcal: week.goal! - calorieGoal.value }, calorieGoal.value, today),
    title: weekTitle(week.from, week.to),
    text: week.calories === null ? '–' : t('history.average', { value: kcal(week.calories) }),
    details: week.calories === null
      ? [t('history.noFinished')]
      : [t('history.weekGoal', { goal: week.goal }), t('history.weekDays', week.loggedDays)],
  }))
})

const table = computed(() => {
  const head = [t(period.value === 90 ? 'history.week' : 'weight.dateLabel'), t('common.calories'), t('history.goal'), t('history.status')]
  if (period.value !== 90) {
    return {
      head,
      rows: days.value.map(d => [longDay(d.date), d.calories ? kcal(d.calories) : '–', kcal(goalOf(d, calorieGoal.value)), t(`status.${statusOf(d)}`)]),
    }
  }
  return {
    head,
    rows: points.value.map((p, i) => [p.title, p.text, weeks.value[i]!.goal === null ? '–' : kcal(weeks.value[i]!.goal!), t(`status.${p.status}`)]),
  }
})

const summary = computed(() => [
  t('history.summaryLogged', { n: loggedDays.value.length, total: days.value.length }, days.value.length),
  adherence.value.total ? t('history.summaryTarget', { on: adherence.value.onTarget, total: adherence.value.total }, adherence.value.total) : '',
  t('history.goalLine', { n: calorieGoal.value }),
].filter(Boolean).join('. '))

// ─── Day list helpers ─────────────────────────────────────────────────────────

const displayDays = computed(() =>
  loggedDays.value.slice().reverse().slice(0, 30),
)

const formatDate = longDay

// ─── Period selection ─────────────────────────────────────────────────────────

async function selectPeriod(p: 7 | 30 | 90) {
  await statsStore.loadPeriod(p)
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

onMounted(async () => {
  await Promise.all([userStore.loadUser(), statsStore.loadPeriod(7)])
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes itemIn {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@media (prefers-reduced-motion: reduce) {
  .history__tabs,
  .history__hero,
  .history__chart-section,
  .history__macros,
  .history__list-section,
  .history__list-item {
    animation: none !important;
  }
}

// ─── Page layout ──────────────────────────────────────────────────────────────

.history {
  display: flex;
  flex-direction: column;
  gap: var(--app-section-gap);
  padding-bottom: calc(#{$spacing} * 3);
}

// ─── Period tabs ──────────────────────────────────────────────────────────────

.history__tabs {
  animation: fadeSlideUp 400ms $ease-out-soft both;
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

.history__hero {
  padding: var(--app-card-pad);
  animation: fadeSlideUp 500ms $ease-out-soft 60ms both;

  p,
  dl,
  dd {
    margin: 0;
    padding: 0;
  }
}

.history__target-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.5rem;
}

.history__target-count {
  font-size: var(--fs-display-sm);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--primary-text);
  white-space: nowrap;
}

.history__target-label {
  font-size: var(--fs-lg);
  font-weight: 700;
  color: var(--primary-text);
}

.history__target-none {
  font-size: var(--fs-xl);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--primary-text);
}

.history__explain {
  font-size: var(--fs-xs);
  line-height: 1.5;
  color: var(--secondary-text);
}

.history__target .history__explain {
  margin-top: 0.5rem;
}

.history__figures {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.5rem $spacing;
  padding-top: calc(#{$spacing} * 0.75);
  border-top: 1px solid var(--divider);
}

.history__hero .history__figures {
  margin-top: calc(#{$spacing} * 0.875);
}

.history__figure:last-child {
  text-align: right;
}

.history__stat-label {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--secondary-text);
}

.history__stat-value {
  font-size: var(--fs-xl);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--primary-text);

  &--streak { color: var(--app-accent-text); }
}

.history__stat-unit {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--secondary-text);
  letter-spacing: 0;
}

// ─── Chart section ────────────────────────────────────────────────────────────

.history__chart-section {
  // Less at the sides: the chart needs the width.
  padding: var(--app-card-pad) calc(var(--app-card-pad) * 0.625);
  animation: fadeSlideUp 500ms $ease-out-soft 120ms both;
}

// As tall as the chart with its detail line and legend, so nothing below moves.
.history__chart-loader {
  height: 20.25rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.history__chart-empty {
  height: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 0.4);
  color: var(--secondary-text);
  font-size: var(--fs-sm);
}

.history__macro-none {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.5;
  color: var(--secondary-text);
}

// ─── Section label ────────────────────────────────────────────────────────────

// ─── Macro section ────────────────────────────────────────────────────────────

.history__macros {
  padding: var(--app-card-pad);
  animation: fadeSlideUp 500ms $ease-out-soft 180ms both;
}

.history__macro-row {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.35);
  margin-bottom: calc(#{$spacing} * 0.875);

  &:last-child {
    margin-bottom: 0;
  }
}

.history__macro-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: calc(#{$spacing} * 0.5);
}

.history__macro-name {
  font-size: var(--fs-sm);
  font-weight: 700;
  letter-spacing: -0.01em;
  flex-shrink: 0;

  &--protein { color: var(--macro-protein-text); }
  &--carbs   { color: var(--macro-carbs-text); }
  &--fat     { color: var(--macro-fat-text); }
}

.history__macro-amount {
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--primary-text);
  text-align: right;
  min-width: 0;
}

.history__macro-detail {
  font-size: var(--fs-xs);
  font-weight: 400;
  color: var(--secondary-text);
}

.history__macro-progress {
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--divider);
}

.history__macro-bar {
  height: 6px;
  border-radius: var(--radius-full);
  transition: width 400ms $ease-out-soft;
  min-width: 0;

  &--protein { background-color: var(--macro-protein); }
  &--carbs   { background-color: var(--macro-carbs); }
  &--fat     { background-color: var(--macro-fat); }
}

// ─── List section ─────────────────────────────────────────────────────────────

.history__list-section {
  animation: fadeSlideUp 500ms $ease-out-soft 240ms both;
}



.history__list-item {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  padding: calc(#{$spacing} * 0.75) calc(#{$spacing} * 1);
  cursor: pointer;
  animation: itemIn 400ms $ease-out-soft both;
  transition: background $duration-fast $ease-standard;
  color: inherit;
  text-decoration: none;

  &:hover {
    background: var(--hover);
  }

  &:focus-visible {
    background: var(--hover);
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
  }
}

.history__target .skeleton-line {
  --skeleton-width: 80%;
}

.history__target .skeleton-line.history__explain + .history__explain {
  margin-top: 0;
}

// The fourth line of the explanation is only there on the narrowest phones.
@media (min-width: 360px) {
  .history__target .skeleton-line:nth-child(5) { display: none; }
}

.history__target .history__target-count {
  --skeleton-width: 9em;
}

.history__macro-head .skeleton-line {
  --skeleton-width: 4rem;
}

.history__macro-head .history__macro-amount {
  --skeleton-width: 9rem;
}

.history__skel-bar {
  height: 6px;
}

.history__list-skeleton {
  --skeleton-row-height: 4.35rem;
}

.history__skel-streak {
  --skeleton-width: 2rem;
}

.history__figure:last-child .skeleton-line {
  margin-left: auto;
}

.history__list-row {
  list-style: none;
}

.history__list-status {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  border-radius: var(--radius-full);
  border: 1.5px solid var(--secondary-text);
  color: var(--secondary-text);

  &--on { border-color: var(--app-success-text); color: var(--app-success-text); }
  &--over { border-color: var(--app-warning-text); color: var(--app-warning-text); }
  &--running { border-style: dashed; border-color: var(--app-accent-text); color: var(--app-accent-text); }
}

.history__list-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
  min-width: 0;
}

.history__list-date {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
  letter-spacing: -0.01em;
}

.history__list-macros {
  display: flex;
  gap: calc(#{$spacing} * 0.25);
  flex-wrap: wrap;
}

.history__macro-pill {
  font-size: var(--fs-xs);
  font-weight: 700;
  padding: 0.1rem 0.35rem;
  border-radius: var(--radius-sm);
  line-height: 1.4;
  flex-shrink: 0;
  background: var(--app-inset-bg);

  &--protein { color: var(--macro-protein-text); }
  &--carbs   { color: var(--macro-carbs-text); }
  &--fat     { color: var(--macro-fat-text); }
}

.history__list-meta {
  display: flex;
  align-items: center;
  gap: 0.2rem;
  flex-shrink: 0;
}

.history__list-cal {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
}

.history__list-cal-unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  padding-bottom: 0.05rem;
}

.history__list-chevron {
  color: var(--secondary-text);
  opacity: 0.4;
  margin-left: 0.15rem;
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.history__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  padding: calc(#{$spacing} * 3) $spacing;
  text-align: center;
}

.history__empty-icon {
  color: var(--secondary-text);
  opacity: 0.35;
  margin-bottom: calc(#{$spacing} * 0.25);
}

.history__empty-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  margin: 0;
}

.history__empty-hint {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  max-width: 26ch;
  line-height: 1.5;
  margin: 0;
}
</style>
