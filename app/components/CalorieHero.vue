<!-- Calories of a day: what is left (or over), activity, and the bar with today's pace zone. -->
<template>
  <section
    class="calorie-hero"
    :class="{ 'calorie-hero--over': isOver, 'calorie-hero--future': isFuture }"
    :aria-label="$t('day.calorieSummary')"
    :aria-busy="loading"
  >
    <template v-if="loading">
      <div class="calorie-hero__body">
        <div class="calorie-hero__remaining">
          <span class="skeleton calorie-hero__skel-number" />
          <span class="skeleton-text calorie-hero__skel-label" />
        </div>
        <div class="calorie-hero__stats">
          <div class="calorie-hero__skel-activity">
            <span class="skeleton-text calorie-hero__skel-stat" />
            <span class="skeleton-text calorie-hero__skel-stat" />
          </div>
        </div>
      </div>
      <div class="skeleton calorie-hero__skel-hero-bar" />
      <div class="calorie-hero__scale">
        <span class="skeleton-text calorie-hero__skel-scale" />
        <span class="skeleton-text calorie-hero__skel-scale" />
      </div>
      <!-- Most views of today have entries, so reserve the caption line too -->
      <div v-if="isToday" class="calorie-hero__pace-caption">
        <span class="skeleton-text calorie-hero__skel-caption" />
      </div>
    </template>

    <template v-else>
      <div class="calorie-hero__body">
        <p class="calorie-hero__remaining">
          <span class="calorie-hero__remaining-number" :class="{ 'calorie-hero__remaining-number--over': isOver }">
            {{ Math.abs(remaining) }}
          </span>
          <span class="calorie-hero__remaining-label">{{ remainingLabel }}</span>
        </p>

        <div class="calorie-hero__stats">
          <!-- The whole tile is the button, so the tap target is well above 44px -->
          <component
            :is="isFuture ? 'div' : 'button'"
            :type="isFuture ? undefined : 'button'"
            class="calorie-hero__activity"
            :class="{ 'calorie-hero__activity--static': isFuture }"
            :aria-label="isFuture ? undefined : $t('dashboard.activityButton', { n: burnedRounded })"
            :aria-haspopup="isFuture ? undefined : 'dialog'"
            @click="!isFuture && emit('add-activity')"
          >
            <span class="calorie-hero__activity-value-row">
              <span class="calorie-hero__activity-value">{{ burnedRounded }}</span>
              <AppIcon v-if="!isFuture" name="add" size="1rem" />
            </span>
            <span class="calorie-hero__stat-label">{{ $t('dashboard.consumed') }}</span>
          </component>
        </div>
      </div>

      <!-- Track = goal + activity. Hatched zone = even-pace reference up to now
           (today only), solid fill = eaten, edge = end of the zone. -->
      <div
        class="progress calorie-hero__progress"
        role="progressbar"
        :aria-label="$t('dashboard.calorieProgress')"
        :aria-valuemin="0"
        :aria-valuemax="Math.round(total)"
        :aria-valuenow="Math.round(Math.min(eaten, total))"
        :aria-valuetext="valueText"
      >
        <div v-if="paceVisible" class="calorie-hero__pace-zone" :style="{ '--pace': pacePercent + '%' }" />
        <div class="progress-bar calorie-hero__fill" :class="isOver ? 'error' : 'accent'" :style="{ '--fill': percent + '%' }" />
        <div
          v-if="paceVisible"
          class="calorie-hero__pace-edge"
          :class="{ 'calorie-hero__pace-edge--covered': percent >= pacePercent }"
          :style="{ '--pace': pacePercent + '%' }"
        />
      </div>

      <div class="calorie-hero__scale">
        <span class="calorie-hero__scale-label">
          {{ $t(isFuture ? 'day.planned' : 'dashboard.eaten', { n: Math.round(eaten) }) }}
        </span>
        <span class="calorie-hero__scale-label calorie-hero__scale-label--goal">{{ goalText }}</span>
      </div>

      <p v-if="paceVisible" class="calorie-hero__pace-caption">
        <span class="calorie-hero__pace-swatch" aria-hidden="true" />
        <span>{{ $t('dashboard.paceTypical', { n: typical }) }}</span>
      </p>
    </template>
  </section>
</template>

<script setup lang="ts">
const props = defineProps<{
  date: string
  eaten: number
  /** The goal without activity. */
  goal: number
  burned: number
  loading: boolean
}>()

const emit = defineEmits<{ 'add-activity': [] }>()

const { t } = useI18n()

const today = computed(() => toLocalDateStr(new Date()))
const isToday = computed(() => props.date === today.value)
// A day ahead is planned, not judged: no red, no "over goal".
const isFuture = computed(() => props.date > today.value)

// Exercise earns extra calories: it raises the day's total, while the goal keeps showing as set.
const total = computed(() => props.goal + props.burned)
const remaining = computed(() => Math.round(total.value - props.eaten))
const percent = computed(() => Math.min(100, (props.eaten / total.value) * 100))
const isOver = computed(() => !isFuture.value && remaining.value < 0)
const burnedRounded = computed(() => Math.round(props.burned))

const remainingLabel = computed(() => {
  if (isFuture.value) return t(remaining.value < 0 ? 'day.kcalBeyond' : 'day.kcalFree')
  return t(remaining.value < 0 ? 'day.kcalOver' : 'day.kcalLeft')
})

// ─── Pace reference ───────────────────────────────────────────────────────────
// Where a steady, evenly-paced day would be "by this hour" — only meaningful
// for today (a past day is already decided). The eating window is a deliberately
// simple 07:00–22:00 model rather than spreading intake across 24h. Purely
// descriptive: no ahead/behind judgement.
const PACE_WINDOW_START_HOUR = 7
const PACE_WINDOW_END_HOUR = 22

const pacePercent = computed(() => {
  if (!isToday.value) return 0
  const now = new Date()
  const progress = (now.getHours() + now.getMinutes() / 60 - PACE_WINDOW_START_HOUR) / (PACE_WINDOW_END_HOUR - PACE_WINDOW_START_HOUR)
  return Math.min(100, Math.max(0, progress * 100))
})

// Zone and caption always appear together, so the zone is never left unexplained: not
// before the eating window opens, before anything is logged, or once over goal.
const paceVisible = computed(() => pacePercent.value > 0 && props.eaten > 0 && !isOver.value)

// Rounded to 10 — the model is far too coarse for single kcal.
const typical = computed(() => Math.round((pacePercent.value / 100) * total.value / 10) * 10)

// ─── Labels ───────────────────────────────────────────────────────────────────

const goalText = computed(() => burnedRounded.value > 0
  ? t('dashboard.goalWithActivity', { goal: props.goal, activity: burnedRounded.value })
  : t('dashboard.goalOnly', { goal: props.goal }))

const valueText = computed(() => {
  const params = { eaten: Math.round(props.eaten), max: Math.round(total.value), goal: props.goal, activity: burnedRounded.value }
  const text = t(burnedRounded.value > 0 ? 'dashboard.progressValueActivity' : 'dashboard.progressValue', params)
  return isOver.value ? `${text}. ${t('dashboard.overGoal')}` : text
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

@keyframes fadeSlideUp {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

// ─── Hero section ─────────────────────────────────────────────────────────────

.calorie-hero {
  background: linear-gradient(
    135deg,
    var(--primary-bg) 0%,
    var(--accent-color-tint) 100%
  );
  border-radius: var(--radius-xl);
  padding: calc(#{$spacing} * 1.25) calc(#{$spacing} * 1.5);
  animation: fadeSlideUp 500ms $ease-out-soft both;

  // Planned, not eaten yet.
  &--future {
    outline: 1.5px dashed color-mix(in srgb, var(--accent-color) 55%, transparent);
    outline-offset: -1.5px;
  }

  &--over {
    background: linear-gradient(
      135deg,
      var(--primary-bg) 0%,
      var(--error-tint) 100%
    );
  }
}

.calorie-hero__body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: $spacing;
  margin-bottom: calc(#{$spacing} * 0.875);
}

.calorie-hero__remaining {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.calorie-hero__remaining-number {
  font-size: var(--fs-display-sm);
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.04em;
  color: var(--primary-text);
  transition: color $duration-base $ease-standard;

  // Over goal: the number itself goes negative and red (e.g. "-180") instead
  // of clamping to 0 with a separate caption below — one signed headline
  // number reads faster than two disjoint pieces of text.
  &--over {
    color: var(--error);
  }
}

.calorie-hero__remaining-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

.calorie-hero__stats {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  padding-top: 0.4rem;
  flex-shrink: 0;
}

.calorie-hero__stat-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

// Days ahead take no activity: the tile is a plain stat then.
.calorie-hero__activity--static {
  cursor: default;

  &:hover,
  &:active {
    background: none;
  }
}

// Activity tile = quick-add button. The padding is cancelled by the negative
// margin, so it looks like a plain stat but is comfortably tappable.
.calorie-hero__activity {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.1rem;
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0.25rem 0.5rem;
  margin: -0.25rem -0.5rem;
  background: none;
  border: none;
  border-radius: var(--radius-md);
  font-family: inherit;
  cursor: pointer;
  transition: background-color $duration-fast $ease-standard;

  &:hover,
  &:active {
    background: var(--success-tint);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }
}

.calorie-hero__activity-value-row {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--app-success-text);
}

// --success = "credit", matching the app's "down/back is good" polarity.
.calorie-hero__activity-value {
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
}

// ─── Calorie bar ──────────────────────────────────────────────────────────────

.calorie-hero__progress {
  position: relative; // anchors zone and edge; Basix `.progress` already clips
  height: 0.75rem;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--primary-text) 6%, var(--primary-bg));
}

// Neutral and hatched on purpose: it must never read as "already eaten", which
// is always a solid colour.
@mixin pace-hatch {
  background: repeating-linear-gradient(
    -45deg,
    color-mix(in srgb, var(--primary-text) 20%, var(--primary-bg)) 0 2px,
    color-mix(in srgb, var(--primary-text) 10%, var(--primary-bg)) 2px 4px
  );
}

.calorie-hero__pace-zone {
  @include pace-hatch;
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--pace);
}

.calorie-hero__fill {
  position: relative; // paints above the zone
  width: var(--fill);
  border-radius: var(--radius-full);
  transition: width 700ms $ease-out-soft;

  // The text variant of the accent keeps >=3:1 against the zone in dark mode,
  // where the plain accent does not.
  &.accent {
    background: var(--app-accent-text);
  }
}

// Ends exactly where the zone ends: dark on the open track, page-coloured once
// the fill has passed it.
.calorie-hero__pace-edge {
  position: absolute;
  top: 0;
  bottom: 0;
  left: var(--pace);
  width: 2px;
  margin-left: -2px;
  background: color-mix(in srgb, var(--primary-text) 60%, var(--primary-bg));

  &--covered {
    background: var(--primary-bg);
  }
}

.calorie-hero__scale {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.15rem $spacing;
  margin-top: calc(#{$spacing} * 0.4);
}

.calorie-hero__scale-label {
  font-size: var(--fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--primary-text);
  white-space: nowrap;

  &--goal {
    margin-left: auto;
    font-weight: 500;
    color: var(--secondary-text);
  }
}

// A descriptive hint, never a judgment: no status colours. The swatch ties the
// sentence to the hatched zone in the bar.
.calorie-hero__pace-caption {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  margin: calc(#{$spacing} * 0.4) 0 0; // overrides the Basix <p> bottom margin
  font-size: var(--fs-xs);
  line-height: 1.4;
  color: var(--secondary-text);
}

.calorie-hero__pace-swatch {
  @include pace-hatch;
  flex-shrink: 0;
  width: 1rem;
  height: 0.625rem;
  border-right: 2px solid color-mix(in srgb, var(--primary-text) 60%, var(--primary-bg));
}

@media (prefers-reduced-motion: reduce) {
  .calorie-hero__progress .calorie-hero__fill {
    transition: none;
  }
}


.calorie-hero__remaining {
  margin: 0;
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

.calorie-hero__skel-number {
  width: 8rem; // fixed: the column has no width of its own to take a % of
  height: clamp(2.6rem, 12vw, 3.5rem);
  border-radius: var(--radius-md);
}

.calorie-hero__skel-label {
  width: 6rem;
  height: 0.75rem;
  margin-block: 0.25rem;
}

.calorie-hero__skel-activity {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: center;
  gap: 0.6rem;
  min-height: 2.25rem;
}

.calorie-hero__skel-stat {
  width: 3rem;
}

.calorie-hero__skel-hero-bar {
  width: 100%;
  height: 0.75rem;
  border-radius: var(--radius-full);
}

.calorie-hero__skel-scale {
  width: 30%;
  height: 0.75rem;
  margin-block: 0.25rem;
}

.calorie-hero__skel-caption {
  width: 60%;
  height: 0.75rem;
  margin-block: 0.15rem;
}

@media (prefers-reduced-motion: reduce) {
  .calorie-hero,
  .skeleton,
  .skeleton-text {
    animation: none !important;
  }
}
</style>
