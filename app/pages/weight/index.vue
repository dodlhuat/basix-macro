<template>
  <div class="weight page-content">
    <h1 class="visually-hidden">{{ $t('nav.weight') }}</h1>

    <!-- ─── Hero: current weight ─────────────────────────────────────────────── -->
    <section
      class="weight__hero"
      :class="heroBMIClass"
      :aria-label="$t('weight.currentLabel')"
    >
      <template v-if="latestEntry">
        <div class="weight__hero-body">
          <div class="weight__current">
            <span class="weight__current-value">{{ latestEntry.weight_kg.toFixed(1) }}</span>
            <span class="weight__current-unit">kg</span>
          </div>
          <div class="weight__hero-meta">
            <span
              v-if="bmi"
              class="badge"
              :class="bmiBadgeClass"
              :aria-label="$t('weight.bmiAria', { value: bmi.value, label: bmiLabel })"
            >
              BMI {{ bmi.value }} · {{ bmiLabel }}
            </span>
            <span
              v-if="heroDelta !== null"
              class="weight__delta"
              :class="deltaClass"
            >
              {{ deltaDisplay }}
            </span>
          </div>
        </div>
      </template>
      <template v-else>
        <div class="weight__hero-empty">
          <AppIcon name="monitor_weight" size="2rem" />
          <p>{{ $t('weight.noEntry') }}</p>
        </div>
      </template>
    </section>

    <!-- ─── Chart section: daily / weekly-average view toggle ───────────────── -->
    <section
      ref="tabsRef"
      class="weight__chart-section weight__view-toggle tabs-container tabs-pills"
      :aria-label="$t('weight.chartLabel')"
    >
      <div class="tabs-header">
        <ul class="tabs-list">
          <li class="tab-item">{{ $t('weight.dailyView') }}</li>
          <li class="tab-item">{{ $t('weight.weeklyView') }}</li>
        </ul>
      </div>

      <div class="tabs-content">
        <!-- Daily panel: raw entries, day-to-day noise -->
        <div class="tab-panel">
          <template v-if="chartData.length >= 2">
            <svg
              class="weight__chart"
              :viewBox="`0 0 ${W} ${H}`"
              preserveAspectRatio="none"
              aria-hidden="true"
              focusable="false"
            >
              <defs>
                <linearGradient id="weight-gradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--accent-color)" stop-opacity="0.22" />
                  <stop offset="100%" stop-color="var(--accent-color)" stop-opacity="0" />
                </linearGradient>
              </defs>
              <!-- Subtle grid lines -->
              <line
                v-for="gw in gridWeights"
                :key="gw"
                :x1="0"
                :y1="toY(gw)"
                :x2="W"
                :y2="toY(gw)"
                class="weight__chart-grid"
              />
              <!-- Area fill -->
              <path :d="areaPath" fill="url(#weight-gradient)" />
              <!-- Line -->
              <path :d="linePath" class="weight__chart-line" />
              <!-- Latest point highlight -->
              <circle
                :cx="toX(chartData.length - 1)"
                :cy="toY(chartData.at(-1)!.weight_kg)"
                r="4"
                class="weight__chart-dot"
              />
            </svg>
          </template>
          <div v-else class="weight__chart-placeholder">
            <AppIcon name="show_chart" size="1.5rem" />
            <span>{{ $t('weight.chartHint') }}</span>
          </div>
        </div>

        <!-- Weekly panel: ISO-week averages, long-term trend -->
        <div class="tab-panel">
          <template v-if="weeklyAverages.length >= 2">
            <div class="weight__weekly-trend">
              <span class="badge" :class="weeklyTrendBadgeClass">{{ weeklyTrendDisplay }}</span>
              <span class="weight__weekly-trend-label">{{ $t('weight.weeklyTrendVsPrev') }}</span>
            </div>
            <div ref="weeklyChartEl" class="weight__weekly-chart" />
          </template>
          <div v-else class="weight__chart-placeholder">
            <AppIcon name="show_chart" size="1.5rem" />
            <span>{{ $t('weight.weeklyChartHint') }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ─── Add entry form ───────────────────────────────────────────────────── -->
    <section class="weight__form">
      <p class="weight__section-label">{{ $t('weight.addEntry') }}</p>
      <div class="weight__form-row">
        <div class="form-group weight__form-group">
          <label class="weight__field-label" for="weight-input">{{ $t('weight.weightLabel') }}</label>
          <div class="input-group">
            <input
              id="weight-input"
              v-model="newWeightStr"
              type="number"
              enterkeyhint="next"
              step="0.1"
              min="20"
              max="300"
              inputmode="decimal"
              placeholder="82.5"
              :aria-label="$t('weight.weightAria')"
              class="weight__weight-input"
            >
            <span class="weight__input-unit">kg</span>
          </div>
        </div>
        <div class="form-group weight__form-group">
          <label class="weight__field-label" for="weight-date">{{ $t('weight.dateLabel') }}</label>
          <div class="input-group">
            <input
              id="weight-date"
              ref="dateInputRef"
              type="text"
              readonly
              :placeholder="$t('weight.datePlaceholder')"
              :aria-label="$t('weight.dateAria')"
              aria-haspopup="dialog"
              class="weight__date-input"
            >
          </div>
        </div>
      </div>
      <div class="form-group">
        <div class="input-group">
          <input
            v-model="newNote"
            type="text"
            enterkeyhint="done"
            :placeholder="$t('weight.notePlaceholder')"
            :aria-label="$t('weight.noteLabel')"
            maxlength="200"
          >
        </div>
      </div>
      <p v-if="willReplace" class="weight__replace-hint" role="status">
        <AppIcon name="info" size="0.9rem" />
        {{ willReplace }}
      </p>
      <button
        class="button button-primary weight__form-submit"
        :disabled="isSaving || !isWeightValid"
        :aria-busy="isSaving"
        @click="handleSave"
      >
        <span v-if="isSaving" class="loading" aria-hidden="true" />
        <template v-else>
          <AppIcon name="check" size="1rem" />
          {{ $t('common.save') }}
        </template>
      </button>
    </section>

    <!-- ─── History list ─────────────────────────────────────────────────────── -->
    <section class="weight__history" :aria-label="$t('weight.history')">
      <p class="weight__section-label">{{ $t('weight.history') }}</p>
      <ul
        v-if="recentEntries.length"
        class="weight__list"
        role="list"
        :aria-label="$t('weight.entriesLabel')"
      >
        <li
          v-for="(entry, idx) in recentEntries"
          :key="entry.id"
          class="weight__item"
          :style="{ animationDelay: `${Math.min(idx, 14) * 30}ms` }"
        >
          <button type="button" class="weight__item-open" aria-haspopup="dialog" @click="openEdit(entry)">
            <span class="weight__item-body">
              <span class="weight__item-date">{{ formatDate(entry.date) }}</span>
              <span v-if="entry.note" class="weight__item-note">{{ entry.note }}</span>
            </span>
            <span class="weight__item-weight">
              {{ entry.weight_kg.toFixed(1) }}<span class="weight__item-unit"> kg</span>
            </span>
            <span v-if="entryDelta(idx) !== null" class="badge" :class="entryDeltaBadgeClass(idx)">
              <span class="weight__sr">{{ $t('common.deltaVsPrevious') }}</span>
              {{ entryDeltaDisplay(idx) }}
            </span>
            <span class="weight__sr">{{ $t('common.edit') }}</span>
          </button>
          <div class="weight__item-meta">
            <button
              class="button button-icon weight__item-delete"
              :aria-label="$t('common.deleteEntryOn', { date: formatDate(entry.date) })"
              @click="handleDelete(entry)"
            >
              <AppIcon name="delete" size="1.125rem" />
            </button>
          </div>
        </li>
      </ul>
      <div v-else class="weight__empty">
        <AppIcon name="monitor_weight" size="2.5rem" class="weight__empty-icon" />
        <p class="weight__empty-title">{{ $t('weight.empty') }}</p>
        <p class="weight__empty-hint">{{ $t('weight.emptyHint') }}</p>
      </div>
    </section>

    <AppSheet :open="!!editing" :title="$t('weight.editTitle')" initial-focus="#weight-edit-value" @close="editing = null">
      <form id="weight-edit" class="weight__edit" @submit.prevent="saveEdit">
        <div class="weight__form-row">
          <div class="form-group weight__form-group">
            <label class="weight__field-label" for="weight-edit-value">{{ $t('weight.weightLabel') }}</label>
            <div class="input-group">
              <input id="weight-edit-value" v-model="editForm.weight" type="number" inputmode="decimal" step="0.1" min="20" max="300" class="weight__weight-input">
              <span class="weight__input-unit">kg</span>
            </div>
          </div>
          <div class="form-group weight__form-group">
            <label class="weight__field-label" for="weight-edit-date">{{ $t('weight.dateLabel') }}</label>
            <div class="input-group">
              <input id="weight-edit-date" v-model="editForm.date" type="date" :max="todayStr">
            </div>
          </div>
        </div>
        <div class="form-group">
          <label class="weight__field-label" for="weight-edit-note">{{ $t('weight.noteLabel') }}</label>
          <div class="input-group">
            <input id="weight-edit-note" v-model="editForm.note" type="text" maxlength="200" enterkeyhint="done">
          </div>
        </div>
        <p v-if="editWillReplace" class="weight__replace-hint" role="status">
          <AppIcon name="info" size="0.9rem" />
          {{ editWillReplace }}
        </p>
      </form>
      <template #footer>
        <button type="button" class="button" @click="editing = null">{{ $t('common.cancel') }}</button>
        <button type="submit" form="weight-edit" class="button button-primary" :disabled="!isEditValid">{{ $t('common.save') }}</button>
      </template>
    </AppSheet>

  </div>
</template>

<script setup lang="ts">
import type { ChartSeries } from '@dodlhuat/basix/js/chart.js'
import type { WeightEntry } from '../../../db'

definePageMeta({ title: 'Weight' })

const weightStore = useWeightStore()
const userStore = useUserStore()
const { calcBMI } = useBMI()
const { locale, t } = useI18n()

const { entries, latestEntry, chartData, weeklyAverages } = storeToRefs(weightStore)

// ─── BMI ──────────────────────────────────────────────────────────────────────

const bmi = computed(() => {
  if (!latestEntry.value || !userStore.user?.height_cm) return null
  return calcBMI(latestEntry.value.weight_kg, userStore.user.height_cm)
})

const bmiLabel = computed(() => (bmi.value ? t(`weight.bmiCategory.${bmi.value.category}`) : ''))

const bmiBadgeClass = computed(() => {
  if (!bmi.value) return ''
  switch (bmi.value.category) {
    case 'normal':     return 'badge-success'
    case 'overweight': return 'badge-warning'
    default:           return 'badge-error'
  }
})

const heroBMIClass = computed(() => {
  if (!bmi.value) return ''
  switch (bmi.value.category) {
    case 'normal':     return 'weight__hero--normal'
    case 'overweight': return 'weight__hero--overweight'
    default:           return 'weight__hero--critical'
  }
})

// ─── Hero delta ───────────────────────────────────────────────────────────────

const heroDelta = computed<number | null>(() => {
  if (entries.value.length < 2) return null
  return +(entries.value[0]!.weight_kg - entries.value[1]!.weight_kg).toFixed(1)
})

const deltaDisplay = computed(() => {
  const d = heroDelta.value
  if (d === null) return ''
  if (d === 0)    return '±0.0 kg'
  const sign = d > 0 ? '+' : '−'
  return `${sign}${Math.abs(d).toFixed(1)} kg`
})

const deltaClass = computed(() => {
  const d = heroDelta.value
  if (d === null || d === 0) return 'weight__delta--neutral'
  return d < 0 ? 'weight__delta--down' : 'weight__delta--up'
})

// ─── Chart constants and helpers ──────────────────────────────────────────────

const W = 400
const H = 160
const PAD = 20

const minW = computed(() =>
  chartData.value.length
    ? Math.min(...chartData.value.map(e => e.weight_kg)) - 1.5
    : 60,
)
const maxW = computed(() =>
  chartData.value.length
    ? Math.max(...chartData.value.map(e => e.weight_kg)) + 1.5
    : 100,
)

function toX(i: number): number {
  return (i / Math.max(chartData.value.length - 1, 1)) * W
}

function toY(w: number): number {
  const range = maxW.value - minW.value || 1
  return PAD + ((maxW.value - w) / range) * (H - PAD * 2)
}

// ─── Chart paths ──────────────────────────────────────────────────────────────

const linePath = computed(() => {
  if (chartData.value.length < 2) return ''
  return chartData.value
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(2)} ${toY(e.weight_kg).toFixed(2)}`)
    .join(' ')
})

const areaPath = computed(() => {
  if (chartData.value.length < 2) return ''
  const n = chartData.value.length
  const line = chartData.value
    .map((e, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(2)} ${toY(e.weight_kg).toFixed(2)}`)
    .join(' ')
  return `${line} L ${toX(n - 1).toFixed(2)} ${H} L 0 ${H} Z`
})

const gridWeights = computed(() => {
  if (chartData.value.length < 2) return []
  const range = maxW.value - minW.value
  const step = range > 10 ? 5 : range > 4 ? 2 : 1
  const first = Math.ceil(minW.value / step) * step
  const weights: number[] = []
  for (let w = first; w < maxW.value; w += step) {
    weights.push(w)
  }
  return weights.slice(0, 5)
})

// ─── View toggle (Basix Tabs, pills layout) ────────────────────────────────────

const tabsRef = ref<HTMLElement | null>(null)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let tabsCtrl: any = null

onMounted(async () => {
  if (!tabsRef.value) return
  const { Tabs } = await import('@dodlhuat/basix/js/tabs.js')
  tabsCtrl = new Tabs(tabsRef.value)
})

onUnmounted(() => {
  tabsCtrl?.destroy()
  tabsCtrl = null
})

// ─── Weekly-average chart (Basix Chart) ────────────────────────────────────────

function formatWeekLabel(weekKey: string): string {
  const weekNum = weekKey.split('-W')[1]
  return `${locale.value === 'en' ? 'Wk' : 'KW'} ${weekNum}`
}

const weeklySeries = computed<ChartSeries[]>(() => [{
  name: t('weight.weeklySeriesName'),
  data: weeklyAverages.value.map(w => ({
    label: formatWeekLabel(w.weekKey),
    value: w.avgWeight,
  })),
}])

const weeklyChartEl = ref<HTMLElement | null>(null)

useBasixChart(weeklyChartEl, weeklySeries, () => {
  const values = weeklyAverages.value.map(w => w.avgWeight)
  return {
    type: 'line',
    label: t('weight.chartLabel'),
    curve: 'smooth',
    height: 160,
    showLegend: false,
    showGrid: true,
    animate: true,
    emptyMessage: t('weight.weeklyChartHint'),
    yMin: values.length ? +(Math.min(...values) - 1).toFixed(1) : undefined,
    yMax: values.length ? +(Math.max(...values) + 1).toFixed(1) : undefined,
  }
})

// ─── Weekly trend indicator ─────────────────────────────────────────────────────

const weeklyTrendDelta = computed<{ kg: number; percent: number | null } | null>(() => {
  const last = weeklyAverages.value.at(-1)
  if (!last || last.deltaKg === null) return null
  return { kg: last.deltaKg, percent: last.deltaPercent }
})

const weeklyTrendDisplay = computed(() => {
  const d = weeklyTrendDelta.value
  if (!d) return ''
  if (d.kg === 0) return '±0.0 kg'
  const sign = d.kg > 0 ? '+' : '−'
  const pctStr = d.percent !== null
    ? ` (${d.percent > 0 ? '+' : d.percent < 0 ? '−' : '±'}${Math.abs(d.percent).toFixed(1)}%)`
    : ''
  return `${sign}${Math.abs(d.kg).toFixed(1)} kg${pctStr}`
})

const weeklyTrendBadgeClass = computed(() => {
  const d = weeklyTrendDelta.value
  if (!d || d.kg === 0) return ''
  return d.kg < 0 ? 'badge-success' : 'badge-error'
})

// ─── Form state ───────────────────────────────────────────────────────────────

const todayStr: string = toLocalDateStr(new Date())
const newWeightStr = ref('')
// The dashboard's quick menu asks for the day it was showing.
const route = useRoute()
const { showToast } = useToast()
const queryDate = String(route.query.date ?? '')
const newDate = ref(/^\d{4}-\d{2}-\d{2}$/.test(queryDate) && queryDate <= todayStr ? queryDate : todayStr)
const dateInputRef = ref<HTMLInputElement | null>(null)
useBasixDatepicker(dateInputRef, newDate)

// The picker allows any day, but nobody weighs in tomorrow. Deferred so the picker
// takes over the corrected value.
watch(newDate, (date) => {
  if (date <= todayStr) return
  setTimeout(() => {
    newDate.value = todayStr
    showToast(t('weight.noFuture'), 'warning')
  })
})
const newNote = ref('')
const isSaving = ref(false)

const inRange = (value: string | number) => Number(value) >= 20 && Number(value) <= 300
const isWeightValid = computed(() => inRange(newWeightStr.value))

const formatKg = (kg: number) =>
  kg.toLocaleString(locale.value === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

// One weight per day: say so before saving replaces one.
function replaceHint(date: string, ownId?: string): string {
  const other = entries.value.find(e => e.date === date && e.id !== ownId)
  return other ? t('weight.willReplace', { kg: formatKg(other.weight_kg) }) : ''
}
const willReplace = computed(() => replaceHint(newDate.value))

const { offerUndo } = useUndo()

async function saveWeight(input: { id?: string, weight_kg: number, date: string, note?: string }) {
  const { replaced, undo } = await weightStore.saveEntry(input)
  if (replaced[0]) offerUndo(t('weight.replaced', { kg: formatKg(replaced[0].weight_kg) }), t('weight.replaceUndone'), undo)
}

async function handleSave() {
  if (!isWeightValid.value || isSaving.value) return
  isSaving.value = true
  try {
    await saveWeight({
      weight_kg: Number(newWeightStr.value),
      date: newDate.value,
      note: newNote.value.trim() || undefined,
    })
    newWeightStr.value = ''
    newNote.value = ''
    newDate.value = todayStr
  }
  finally {
    isSaving.value = false
  }
}

// ─── Editing an entry ─────────────────────────────────────────────────────────

const editing = ref<string | null>(null)
const editForm = reactive({ weight: '' as string | number, date: todayStr, note: '' })
const isEditValid = computed(() => inRange(editForm.weight) && !!editForm.date && editForm.date <= todayStr)
const editWillReplace = computed(() => editing.value ? replaceHint(editForm.date, editing.value) : '')

function openEdit(entry: WeightEntry) {
  editForm.weight = entry.weight_kg
  editForm.date = entry.date
  editForm.note = entry.note ?? ''
  editing.value = entry.id
}

async function saveEdit() {
  const id = editing.value
  if (!id || !isEditValid.value) return
  editing.value = null
  await saveWeight({ id, weight_kg: Number(editForm.weight), date: editForm.date, note: editForm.note.trim() || undefined })
}

// ─── History list ─────────────────────────────────────────────────────────────

const recentEntries = computed(() => entries.value.slice(0, 30))

function entryDelta(idx: number): number | null {
  const curr = recentEntries.value[idx]
  const prev = recentEntries.value[idx + 1]
  if (!curr || !prev) return null
  return +(curr.weight_kg - prev.weight_kg).toFixed(1)
}

function entryDeltaDisplay(idx: number): string {
  const d = entryDelta(idx)
  if (d === null) return ''
  if (d === 0)    return '±0'
  const sign = d > 0 ? '+' : '−'
  return `${sign}${Math.abs(d).toFixed(1)}`
}

function entryDeltaBadgeClass(idx: number): string {
  const d = entryDelta(idx)
  if (d === null || d === 0) return ''
  return d < 0 ? 'badge-success' : 'badge-error'
}

async function handleDelete(entry: WeightEntry) {
  await weightStore.deleteEntry(entry.id)
  offerUndo(t('weight.deleted', { date: formatDate(entry.date) }), t('entry.restored'), () => weightStore.restoreEntry(entry.id))
}

// ─── Formatting ───────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const loc = locale.value === 'en' ? 'en-US' : 'de-DE'
  return new Date(dateStr + 'T12:00:00').toLocaleDateString(loc, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

onMounted(async () => {
  await Promise.all([userStore.loadUser(), weightStore.loadEntries()])
  if (route.query.log) {
    await nextTick()
    const input = document.getElementById('weight-input')
    input?.scrollIntoView({ block: 'center' })
    input?.focus({ preventScroll: true })
  }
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
  .weight__hero,
  .weight__chart-section,
  .weight__form,
  .weight__history,
  .weight__item {
    animation: none !important;
  }
}

// ─── Page layout ──────────────────────────────────────────────────────────────

.weight {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 1.25);
  padding-bottom: calc(#{$spacing} * 3);
}

// ─── Hero ─────────────────────────────────────────────────────────────────────

.weight__hero {
  border-radius: var(--radius-xl);
  background: linear-gradient(135deg, var(--primary-bg) 0%, var(--accent-color-tint) 100%);
  padding: calc(#{$spacing} * 1.5) calc(#{$spacing} * 1.25) calc(#{$spacing} * 1.25);
  animation: fadeSlideUp 500ms $ease-out-soft both;

  // BMI-driven gradient tints
  &--normal {
    background: linear-gradient(135deg, var(--primary-bg) 0%, var(--success-tint) 100%);
  }
  &--overweight {
    background: linear-gradient(135deg, var(--primary-bg) 0%, var(--warning-tint) 100%);
  }
  &--critical {
    background: linear-gradient(135deg, var(--primary-bg) 0%, var(--error-tint) 100%);
  }
}

.weight__hero-body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $spacing;
}

.weight__current {
  display: flex;
  align-items: baseline;
  gap: 0.3rem;
  min-width: 0;
}

.weight__current-value {
  font-size: var(--fs-display);
  font-weight: 800;
  letter-spacing: -0.04em;
  color: var(--primary-text);
  line-height: 1;
}

.weight__current-unit {
  font-size: var(--fs-xl);
  font-weight: 600;
  color: var(--secondary-text);
  letter-spacing: -0.02em;
  align-self: flex-end;
  padding-bottom: 0.3rem;
  flex-shrink: 0;
}

.weight__hero-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: calc(#{$spacing} * 0.5);
  padding-top: 0.25rem;
  flex-shrink: 0;
}

.weight__delta {
  font-size: var(--fs-base-sm);
  font-weight: 700;
  letter-spacing: -0.02em;

  &--down    { color: var(--app-success-text); }
  &--up      { color: var(--error); }
  &--neutral { color: var(--secondary-text); }
}

.weight__hero-empty {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  color: var(--secondary-text);

  p {
    font-size: var(--fs-base);
    font-weight: 600;
    margin: 0;
  }
}

// ─── Chart section ────────────────────────────────────────────────────────────

.weight__chart-section {
  background: var(--primary-bg);
  border-radius: var(--radius-xl);
  padding: calc(#{$spacing} * 1) calc(#{$spacing} * 0.5) calc(#{$spacing} * 0.625);
  animation: fadeSlideUp 500ms $ease-out-soft 120ms both;
  overflow: hidden;
}

.weight__chart {
  display: block;
  width: 100%;
  height: 160px;
}

.weight__chart-grid {
  stroke: var(--divider);
  stroke-width: 1;
  opacity: 0.6;
}

.weight__chart-line {
  fill: none;
  stroke: var(--accent-color);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.weight__chart-dot {
  fill: var(--accent-color);
  stroke: var(--primary-bg);
  stroke-width: 2.5;
}

.weight__chart-placeholder {
  height: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 0.5);
  color: var(--secondary-text);
  font-size: var(--fs-sm);
}

// ─── View toggle (daily / weekly-average) ──────────────────────────────────────
// Basix Tabs, pills layout — re-tuned spacing so the header/content padding
// the component ships with folds into this card instead of stacking on top
// of .weight__chart-section's own padding.

.weight__view-toggle {
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 0.625) calc(#{$spacing} * 0.625);

  .tabs-header {
    padding: 0 0 calc(#{$spacing} * 0.75);
  }

  .tabs-list {
    gap: calc(#{$spacing} * 0.375);
  }

  // Basix raises .tab-item to 44px on touch screens; keep the label centred
  .tab-item {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .tabs-content {
    padding: 0;
  }
}

.weight__weekly-trend {
  display: flex;
  align-items: baseline;
  gap: calc(#{$spacing} * 0.5);
  padding: 0 calc(#{$spacing} * 0.375) calc(#{$spacing} * 0.75);
}

.weight__weekly-trend-label {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

.weight__weekly-chart {
  width: 100%;
}

// ─── Section label ────────────────────────────────────────────────────────────

.weight__section-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: var(--secondary-text);
  margin: 0 0 calc(#{$spacing} * 0.75);
}

// ─── Form ─────────────────────────────────────────────────────────────────────

.weight__form {
  background: var(--primary-bg);
  border-radius: var(--radius-xl);
  padding: calc(#{$spacing} * 1.25);
  animation: fadeSlideUp 500ms $ease-out-soft 240ms both;
}

.weight__form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: calc(#{$spacing} * 0.75);
  margin-bottom: calc(#{$spacing} * 0.75);
}

.weight__form-group {
  margin-bottom: 0;
  min-width: 0;
}

.weight__field-label {
  display: block;
  font-size: var(--fs-xs);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--secondary-text);
  margin-bottom: calc(#{$spacing} * 0.35);
}

.weight__date-input {
  cursor: pointer;
}

.weight__weight-input {
  // Remove spinner arrows on number inputs
  -moz-appearance: textfield;

  &::-webkit-inner-spin-button,
  &::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
}

.weight__input-unit {
  padding: 0 calc(#{$spacing} * 0.625);
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--secondary-text);
  flex-shrink: 0;
  pointer-events: none;
  user-select: none;
}

.weight__form-submit {
  width: 100%;
  margin-top: calc(#{$spacing} * 0.875);
  justify-content: center;
  gap: 0.4rem;
  min-height: 2.75rem;
}

// ─── History ──────────────────────────────────────────────────────────────────

.weight__history {
  animation: fadeSlideUp 500ms $ease-out-soft 360ms both;
}

.weight__list {
  list-style: none;
  padding: 0;
  margin: 0;
  border-radius: var(--radius-xl);
  overflow: hidden;
  background: var(--divider);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.weight__item {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  padding: calc(#{$spacing} * 0.75) calc(#{$spacing} * 1);
  background: var(--primary-bg);
  animation: itemIn 400ms $ease-out-soft both;

  &:first-child { border-radius: var(--radius-xl) var(--radius-xl) 0 0; }
  &:last-child  { border-radius: 0 0 var(--radius-xl) var(--radius-xl); }
  &:only-child  { border-radius: var(--radius-xl); }
}

.weight__item-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.weight__item-date {
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
  letter-spacing: -0.01em;
}

.weight__item-note {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.weight__item-meta {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.375);
  flex-shrink: 0;
}

.weight__item-weight {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  white-space: nowrap;
}

.weight__item-unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  letter-spacing: 0;
}

.weight__item-delete {
  // 44px tap area; negative margin keeps the row footprint at 32px
  color: var(--secondary-text);
  width: 2.75rem;
  height: 2.75rem;
  margin: -0.375rem;
  padding: 0;
  flex-shrink: 0;
  transition: color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible {
    color: var(--error);
  }
}

.weight__item-open {
  flex: 1;
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.375);
  min-width: 0;
  min-height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  text-align: left;
  white-space: normal;
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

.weight__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

.weight__replace-hint {
  display: flex;
  align-items: flex-start;
  gap: 0.35rem;
  margin: calc(#{$spacing} * 0.5) 0 0;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
}

// ─── Empty state ──────────────────────────────────────────────────────────────

.weight__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  padding: calc(#{$spacing} * 3) $spacing;
  text-align: center;
}

.weight__empty-icon {
  color: var(--secondary-text);
  opacity: 0.35;
  margin-bottom: calc(#{$spacing} * 0.25);
}

.weight__empty-title {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  margin: 0;
}

.weight__empty-hint {
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
  max-width: 26ch;
  line-height: 1.5;
  margin: 0;
}
</style>
