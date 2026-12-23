<!--
  The one chart of the app (statistics, weight, body fat): bars or daily values with a
  weekly line, on a date-proportional axis, with a selectable day.

  Own SVG instead of the Basix Chart, which spaces points evenly, has no goal line,
  cannot put a strong line over daily values and gives every point its own tab stop
  (a thousand of them for three years of weights). Drawn in real pixels, so nothing
  is ever stretched.
-->
<template>
  <div class="trend-chart" :class="[`trend-chart--${kind}`, { 'trend-chart--quiet': idle }]">
    <!-- Always the same height, so choosing a day never moves the chart -->
    <div class="trend-chart__readout">
      <template v-if="readout">
        <p class="trend-chart__when">
          <span>{{ readout.title }}</span>
          <span v-if="readout.status" class="trend-chart__status" :class="`trend-chart__status--${readout.status}`">
            <AppIcon :name="STATUS_ICON[readout.status]" size="0.875rem" />
            {{ $t(`status.${readout.status}`) }}
          </span>
        </p>
        <p class="trend-chart__value" :class="{ 'trend-chart__value--idle': !chosen }">{{ readout.text }}</p>
        <div class="trend-chart__foot">
          <p v-for="line in readout.details" :key="line" class="trend-chart__detail">{{ line }}</p>
          <NuxtLink v-if="readout.href" :to="readout.href" class="trend-chart__link">
            {{ $t('chart.showDay') }}
            <AppIcon name="chevron_right" size="1rem" />
          </NuxtLink>
        </div>
      </template>
    </div>

    <div
      ref="plot"
      class="trend-chart__plot"
      role="slider"
      tabindex="0"
      :aria-label="label"
      :aria-describedby="`${id}-summary`"
      :aria-valuemin="1"
      :aria-valuemax="points.length"
      :aria-valuenow="activeIndex + 1"
      :aria-valuetext="valueText"
      @keydown="onKeydown"
      @pointermove="onPointerMove"
      @pointerleave="hovered = null"
      @click="select"
    >
      <svg v-if="width" :width="width" :height="HEIGHT" :viewBox="`0 0 ${width} ${HEIGHT}`" aria-hidden="true" focusable="false">
        <defs>
          <pattern :id="`${id}-over`" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" class="trend-chart__hatch-bg" />
            <rect width="2" height="5" class="trend-chart__hatch" />
          </pattern>
        </defs>

        <g v-for="tick in ticks" :key="tick.value">
          <line :x1="left" :x2="width" :y1="tick.y" :y2="tick.y" class="trend-chart__grid" />
          <text :x="left - 6" :y="tick.y" class="trend-chart__axis trend-chart__axis--y">{{ tick.text }}</text>
        </g>
        <text v-for="tick in dateTicks" :key="tick.date" :x="tick.x" :y="HEIGHT - 4" class="trend-chart__axis trend-chart__axis--x">{{ tick.text }}</text>

        <rect v-if="cursor && chosen" :x="cursor.x - cursor.w / 2" :y="TOP" :width="cursor.w" :height="BOTTOM - TOP" rx="3" class="trend-chart__cursor" />

        <g v-if="kind === 'bar'" :key="`${from}-${points.length}`" class="trend-chart__bars">
          <rect
            v-for="bar in bars"
            :key="bar.key"
            :x="bar.x"
            :y="bar.y"
            :width="bar.w"
            :height="bar.h"
            :rx="bar.rx"
            :class="`trend-chart__bar trend-chart__bar--${bar.status}`"
            :fill="bar.status === 'over' ? `url(#${id}-over)` : undefined"
          />
        </g>
        <g v-else class="trend-chart__lines">
          <path :d="dailyPath" :class="average ? 'trend-chart__daily' : 'trend-chart__average'" />
          <circle v-for="dot in dots" :key="dot.key" :cx="dot.x" :cy="dot.y" r="2.5" :class="average ? 'trend-chart__dot' : 'trend-chart__average-dot'" />
          <path :d="averagePath" class="trend-chart__average" />
          <circle v-for="dot in loneAverages" :key="dot.date" :cx="dot.x" :cy="dot.y" r="3.5" class="trend-chart__average-dot" />
          <circle v-if="cursor && cursor.y !== null" :cx="cursor.x" :cy="cursor.y" r="5" class="trend-chart__marker" />
        </g>

        <g v-if="goalLine">
          <line :x1="left" :x2="width" :y1="goalLine.y" :y2="goalLine.y" class="trend-chart__goal" />
          <text :x="width" :y="goalLine.y - 5" class="trend-chart__goal-label">{{ goalLine.label }}</text>
        </g>
      </svg>
    </div>

    <ul class="trend-chart__legend" role="list">
      <li v-for="item in legend" :key="item.key" class="trend-chart__key">
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false">
          <line v-if="item.key === 'daily'" x1="0" x2="14" y1="7" y2="7" class="trend-chart__daily" />
          <line v-else-if="item.key === 'weekly'" x1="0" x2="14" y1="7" y2="7" class="trend-chart__average" />
          <rect
            v-else
            x="2"
            y="2"
            width="10"
            height="10"
            rx="2"
            :class="`trend-chart__bar trend-chart__bar--${item.key}`"
            :fill="item.key === 'over' ? `url(#${id}-over)` : undefined"
          />
        </svg>
        {{ item.label }}
      </li>
    </ul>

    <p :id="`${id}-summary`" class="visually-hidden">{{ summary }}</p>
    <div class="visually-hidden">
      <table>
        <caption>{{ label }}</caption>
        <thead>
          <tr><th v-for="head in table.head" :key="head" scope="col">{{ head }}</th></tr>
        </thead>
        <tbody>
          <tr v-for="row in table.rows" :key="row[0]">
            <th scope="row">{{ row[0] }}</th>
            <td v-for="(cell, i) in row.slice(1)" :key="i">{{ cell }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { DayStatus } from '~/composables/useStats'

export interface TrendPoint {
  /** First day the point stands for. */
  date: string
  /** Last day, for points that stand for a week. */
  until?: string
  value: number | null
  status?: DayStatus
  /** Readout of the selected point. */
  title: string
  text: string
  details?: string[]
  href?: string
}

const props = defineProps<{
  kind: 'bar' | 'line'
  /** Ordered by date. */
  points: TrendPoint[]
  from: string
  to: string
  label: string
  summary: string
  table: { head: string[], rows: string[][] }
  goal?: { value: number, label: string }
  /** Shown until the user picks a point. Without it the latest point is read out. */
  idle?: { title: string, text: string }
  /** Weekly averages, drawn as the strong line over the daily values. */
  average?: { date: string, value: number }[]
  /** Lines are not drawn across longer breaks than this, so that gaps show. */
  maxGapDays?: number
}>()

const HEIGHT = 190
const TOP = 16
const BOTTOM = HEIGHT - 22
/** Keeps dots of the first and last day inside the plot. */
const INSET = 6

const { locale, t } = useI18n()
const id = useId()

// ─── Size ───────────────────────────────────────────────────────────────────

const plot = ref<HTMLElement>()
const width = ref(0)
let observer: ResizeObserver | undefined

onMounted(() => {
  observer = new ResizeObserver(([entry]) => { width.value = Math.floor(entry!.contentRect.width) })
  observer.observe(plot.value!)
})
onBeforeUnmount(() => observer?.disconnect())

// ─── Scales ─────────────────────────────────────────────────────────────────

const number = (value: number) => formatNumber(value, locale.value)

const values = computed(() => {
  const all = props.points.flatMap(p => p.value === null ? [] : [p.value])
  for (const a of props.average ?? []) all.push(a.value)
  if (props.goal) all.push(props.goal.value)
  return all
})

const scale = computed(() => {
  // A loop, not Math.min(...spread): years of entries would exceed the argument limit.
  let min = Infinity
  let max = -Infinity
  for (const v of values.value) {
    if (v < min) min = v
    if (v > max) max = v
  }
  if (min === Infinity) return [0, 1]
  if (props.kind === 'bar') return axisValues(0, max || 1)
  return min === max ? axisValues(min - 1, max + 1) : axisValues(min, max)
})

const toY = (value: number) => {
  const min = scale.value[0]!
  const max = scale.value.at(-1)!
  return BOTTOM - ((value - min) / (max - min)) * (BOTTOM - TOP)
}

const left = computed(() => Math.max(...scale.value.map(v => number(v).length)) * 7 + 8)

const slots = computed(() => daysBetween(props.from, props.to) + 1)
const slotWidth = computed(() => (width.value - left.value) / slots.value)

/** Bars own a slot per day; line values sit exactly on their date. */
function toX(date: string): number {
  if (props.kind === 'bar') return left.value + (daysBetween(props.from, date) + 0.5) * slotWidth.value
  return left.value + INSET + datePosition(date, props.from, props.to) * (width.value - left.value - INSET * 2)
}

const positions = computed(() => props.points.map(p =>
  p.until ? (toX(p.date) + toX(p.until)) / 2 : toX(p.date),
))

const ticks = computed(() => scale.value.map(value => ({ value, y: toY(value), text: number(value) })))

const dateTicks = computed(() => {
  if (!width.value) return []
  const span = daysBetween(props.from, props.to)
  const format: Intl.DateTimeFormatOptions = span < 7
    ? { weekday: 'short' }
    : span > 200 ? { month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }
  const labelWidth = span < 7 ? 22 : span > 200 ? 58 : 50
  const count = span < 7 ? 7 : Math.min(5, Math.floor((width.value - left.value) / (labelWidth + 12)))
  const labels = axisDates(props.from, props.to, Math.max(count, 2))
    .map(date => ({ date, x: toX(date), text: formatDay(date, locale.value, format) }))
  return fitLabels(labels, labelWidth, left.value, width.value)
})

const goalLine = computed(() => props.goal && { y: toY(props.goal.value), label: props.goal.label })

// ─── Bars ───────────────────────────────────────────────────────────────────

const bars = computed(() => props.points.map((p, i) => {
  const days = p.until ? daysBetween(p.date, p.until) + 1 : 1
  const full = days * slotWidth.value
  const w = Math.max(1, Math.min(full * 0.72, p.until ? full - 2 : 28))
  const empty = p.value === null || p.status === 'empty'
  const h = empty ? 2 : Math.max(BOTTOM - toY(p.value!), 3)
  return {
    key: p.date,
    status: empty ? 'empty' : p.status,
    x: positions.value[i]! - w / 2,
    y: BOTTOM - h,
    w,
    h,
    rx: Math.min(3, w / 4),
  }
}))

// ─── Lines ──────────────────────────────────────────────────────────────────

const path = (runs: { x: number, y: number }[][]) =>
  runs.map(run => run.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('')).join('')

const daily = computed(() => props.points.flatMap((p, i) =>
  p.value === null ? [] : [{ key: p.date, date: p.date, x: positions.value[i]!, y: toY(p.value) }],
))

const isGap = (a: { date: string }, b: { date: string }) => daysBetween(a.date, b.date) > (props.maxGapDays ?? Infinity)
const dailyRuns = computed(() => splitAtGaps(daily.value, isGap))
const dailyPath = computed(() => props.kind === 'line' ? path(dailyRuns.value) : '')

/** Dots while there is room for them; lonely values always get one, or they would vanish. */
const dots = computed(() => daily.value.length <= (width.value - left.value) / 7
  ? daily.value
  : dailyRuns.value.filter(run => run.length === 1).map(run => run[0]!))

const averageDots = computed(() => (props.average ?? []).map(a => ({ date: a.date, x: toX(a.date), y: toY(a.value) })))
const averageRuns = computed(() => splitAtGaps(averageDots.value, isGap))
const averagePath = computed(() => path(averageRuns.value))
const loneAverages = computed(() => averageRuns.value.filter(run => run.length === 1).map(run => run[0]!))

// ─── Selection ──────────────────────────────────────────────────────────────

const selected = ref<number | null>(null)
const hovered = ref<number | null>(null)

// The latest value is selected until the user picks another one.
const latest = computed(() => {
  const index = props.points.findLastIndex(p => p.value !== null)
  return index < 0 ? props.points.length - 1 : index
})

watch(() => [props.from, props.to, props.points.length], () => {
  selected.value = null
  hovered.value = null
})

const activeIndex = computed(() => Math.min(hovered.value ?? selected.value ?? latest.value, props.points.length - 1))
const active = computed(() => props.points[activeIndex.value])

const chosen = computed(() => !props.idle || hovered.value !== null || selected.value !== null)
const readout = computed<Partial<TrendPoint> | undefined>(() => chosen.value ? active.value : props.idle)

const valueText = computed(() => {
  const p = active.value
  if (!p) return ''
  return [p.title, p.text, p.status ? t(`status.${p.status}`) : '', ...(p.details ?? [])].filter(Boolean).join(', ')
})

const cursor = computed(() => {
  const p = active.value
  if (!p || !width.value) return null
  const days = p.until ? daysBetween(p.date, p.until) + 1 : 1
  const w = props.kind === 'bar' ? Math.max(4, days * slotWidth.value) : 2
  return { x: positions.value[activeIndex.value]!, w, y: p.value === null ? null : toY(p.value) }
})

function indexAt(event: MouseEvent): number {
  return nearestIndex(positions.value, event.clientX - plot.value!.getBoundingClientRect().left)
}

function select(event: MouseEvent) {
  selected.value = indexAt(event)
}

// A mouse previews; a finger or pen dragged across the chart selects.
function onPointerMove(event: PointerEvent) {
  if (event.pointerType === 'mouse') hovered.value = indexAt(event)
  else if (event.buttons) select(event)
}

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -7, PageUp: 7 }

function onKeydown(event: KeyboardEvent) {
  // Back to the overview.
  if (event.key === 'Escape' && props.idle && chosen.value) {
    event.preventDefault()
    selected.value = hovered.value = null
    return
  }
  const last = props.points.length - 1
  let next: number
  if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = last
  else if (event.key in STEPS) next = activeIndex.value + STEPS[event.key]!
  else return
  event.preventDefault()
  hovered.value = null
  selected.value = Math.min(Math.max(next, 0), last)
}

// ─── Legend ─────────────────────────────────────────────────────────────────

const legend = computed(() => {
  if (props.kind === 'line') {
    return props.average?.length
      ? [{ key: 'daily', label: t('chart.daily') }, { key: 'weekly', label: t('chart.weekly') }]
      : []
  }
  const present = new Set(bars.value.map(b => b.status))
  return (['on', 'below', 'over', 'running'] as const)
    .filter(status => present.has(status))
    .map(status => ({ key: status, label: t(`status.${status}`) }))
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.trend-chart__readout {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-height: 6.5rem;
  padding: 0 calc(#{$spacing} * 0.375) calc(#{$spacing} * 0.5);

  p {
    margin: 0;
  }
}

// No status and no link here, so less room is needed.
.trend-chart--line .trend-chart__readout {
  min-height: 4.25rem;
}

// Next to a headline value: two compact lines, value and details side by side.
.trend-chart--line.trend-chart--quiet .trend-chart__readout {
  flex-direction: row;
  flex-wrap: wrap;
  align-content: flex-start;
  align-items: baseline;
  gap: 0 0.625rem;
  min-height: 3.25rem;

  .trend-chart__when {
    flex-basis: 100%;
    line-height: 1.25rem;
  }

  .trend-chart__value {
    font-size: var(--fs-lg);
    line-height: 1.5rem;
    letter-spacing: -0.02em;
  }

  .trend-chart__value--idle {
    font-size: var(--fs-xs);
    font-weight: 400;
    letter-spacing: 0;
    color: var(--secondary-text);
  }
}

.trend-chart__when {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.25rem 0.5rem;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--secondary-text);
}

.trend-chart__status {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  color: var(--primary-text);

  &--on { color: var(--app-success-text); }
  &--over { color: var(--app-warning-text); }
}

.trend-chart__value {
  font-size: var(--fs-2xl);
  font-weight: 800;
  line-height: 1.15;
  letter-spacing: -0.03em;
  font-variant-numeric: tabular-nums;
  color: var(--primary-text);
}

.trend-chart__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 0.75rem;
}

.trend-chart__detail {
  font-size: var(--fs-xs);
  line-height: 1.5;
  color: var(--secondary-text);
}

.trend-chart__link {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  margin-block: -0.5rem;
  margin-left: auto;
  font-size: var(--fs-sm);
  font-weight: 700;
  color: var(--app-accent-text);

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
  }
}

.trend-chart__plot {
  // Explicit height: the SVG is only drawn once the width is known.
  height: 190px;
  overflow: hidden;
  border-radius: var(--radius-md);
  cursor: crosshair;
  // Vertical swipes still scroll the page, horizontal ones move the selection.
  touch-action: pan-y;
  user-select: none;
  -webkit-tap-highlight-color: transparent;

  svg {
    display: block;
  }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

.trend-chart__grid {
  stroke: var(--divider);
  stroke-width: 1;
}

.trend-chart__axis {
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  fill: var(--secondary-text);

  &--y { text-anchor: end; dominant-baseline: central; }
  &--x { text-anchor: middle; }
}

.trend-chart__cursor {
  fill: var(--primary-text);
  opacity: 0.1;
}

.trend-chart__bar {
  &--on { fill: var(--success); }

  // Hollow: less than the goal.
  &--below {
    fill: color-mix(in srgb, var(--secondary-text) 22%, transparent);
    stroke: var(--secondary-text);
    stroke-width: 1;
  }

  // Dashed outline: not finished yet.
  &--running {
    fill: var(--accent-color-tint);
    stroke: var(--app-accent-text);
    stroke-width: 1.5;
    stroke-dasharray: 3 2;
  }

  &--empty { fill: var(--secondary-text); opacity: 0.45; }
}

// Hatched: more than the goal. The pattern is the bar's fill.
.trend-chart__hatch-bg { fill: var(--warning); }
.trend-chart__hatch { fill: color-mix(in srgb, var(--warning) 45%, black); }

.trend-chart__goal {
  stroke: var(--primary-text);
  stroke-width: 1.5;
  stroke-dasharray: 5 4;
  opacity: 0.75;
}

.trend-chart__goal-label {
  font-size: var(--fs-xs);
  font-weight: 700;
  text-anchor: end;
  fill: var(--primary-text);
  // Halo in the card colour keeps the label readable over bars.
  stroke: var(--app-card-bg);
  stroke-width: 4;
  stroke-linejoin: round;
  paint-order: stroke;
}

.trend-chart__daily {
  fill: none;
  stroke: var(--secondary-text);
  stroke-width: 1;
}

.trend-chart__dot {
  fill: var(--secondary-text);
}

.trend-chart__average {
  fill: none;
  stroke: var(--app-accent-text);
  stroke-width: 3;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.trend-chart__average-dot {
  fill: var(--app-accent-text);
}

.trend-chart__marker {
  fill: var(--app-card-bg);
  stroke: var(--app-accent-text);
  stroke-width: 3;
}

.trend-chart__legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.25rem 0.875rem;
  margin: calc(#{$spacing} * 0.5) 0 0;
  padding: 0;
  list-style: none;

  &:empty {
    display: none;
  }
}

.trend-chart__key {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

// One entrance: the bars rise from the baseline.
.trend-chart__bars {
  transform-box: fill-box;
  transform-origin: bottom;
  animation: trend-rise 500ms $ease-out-soft both;
}

@keyframes trend-rise {
  from { transform: scaleY(0); }
}

@media (prefers-reduced-motion: reduce) {
  .trend-chart__bars { animation: none; }
}
</style>
