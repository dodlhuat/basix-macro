<template>
  <div class="weight page-content">
    <!-- ─── Current weight, daily values and weekly average ──────────────────── -->
    <BodyTrend
      class="weight__overview"
      :entries="trendEntries"
      unit="kg"
      :label="$t('weight.chartLabel')"
      :current-label="$t('weight.currentLabel')"
      :loading="isLoading"
      weekly
    >
      <template #current>
        <template v-if="latestEntry">
          <p class="weight__eyebrow">{{ currentDate }}</p>
          <div class="weight__hero-body">
            <div class="weight__current">
              <span class="weight__current-value">{{ formatNumber(latestEntry.weight_kg, locale, 1) }}</span>
              <span class="weight__current-unit">kg</span>
            </div>
            <div class="weight__hero-meta">
              <span
                v-if="bmi"
                class="badge"
                :class="bmiBadgeClass"
                :aria-label="$t('weight.bmiAria', { value: formatNumber(bmi.value, locale, 1), label: bmiLabel })"
              >
                BMI {{ formatNumber(bmi.value, locale, 1) }} · {{ bmiLabel }}
              </span>
              <WeightDelta v-if="heroDelta !== null" :delta-kg="heroDelta" :text="deltaDisplay" />
            </div>
          </div>
          <div v-if="weeklyTrendDelta" class="weight__weekly-trend">
            <WeightDelta :delta-kg="weeklyTrendDelta.kg" :text="weeklyTrendDisplay" />
            <span class="weight__weekly-trend-label">{{ $t('weight.weeklyTrendVsPrev') }}</span>
          </div>
        </template>
        <template v-else-if="isLoading">
          <p class="weight__eyebrow skeleton-delayed" aria-hidden="true"><SkeletonLine class="weight__eyebrow-skel" /></p>
          <div class="weight__hero-body skeleton-delayed" aria-busy="true" role="status" :aria-label="$t('common.loading')">
            <div class="weight__current">
              <SkeletonLine class="weight__current-value" />
            </div>
            <div class="weight__hero-meta">
              <SkeletonLine v-for="line in 2" :key="line" class="weight__skel-meta" />
            </div>
          </div>
        </template>
        <template v-else>
          <div class="weight__hero-empty">
            <AppIcon name="monitor_weight" size="2rem" />
            <p>{{ $t('weight.noEntry') }}</p>
          </div>
        </template>
      </template>
    </BodyTrend>

    <!-- ─── Add entry form ───────────────────────────────────────────────────── -->
    <section class="weight__form app-card form-card">
      <p class="section-title">{{ $t('weight.addEntry') }}</p>
      <div class="weight__form-row">
        <div class="form-group weight__form-group">
          <label for="weight-input">{{ $t('weight.weightLabel') }}</label>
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
              :placeholder="formatNumber(82.5, locale)"
              :aria-label="$t('weight.weightAria')"
              class="weight__weight-input"
            >
            <span class="input-addon">kg</span>
          </div>
        </div>
        <div class="form-group weight__form-group">
          <label for="weight-date">{{ $t('weight.dateLabel') }}</label>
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
            <span class="input-addon" aria-hidden="true"><AppIcon name="calendar_today" size="1.125rem" /></span>
          </div>
        </div>
      </div>
      <div class="form-group weight__form-group">
        <label for="weight-note">{{ $t('weight.noteLabel') }}</label>
        <div class="input-group">
          <input
            id="weight-note"
            v-model="newNote"
            type="text"
            enterkeyhint="done"
            :placeholder="$t('weight.notePlaceholder')"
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
      <p class="section-title">{{ $t('weight.history') }}</p>
      <ul
        v-if="recentEntries.length"
        class="weight__list app-list"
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
              {{ formatNumber(entry.weight_kg, locale, 1) }}<span class="weight__item-unit">&nbsp;kg</span>
            </span>
            <WeightDelta
              v-if="entryDelta(idx) !== null"
              :delta-kg="entryDelta(idx)!"
              :text="entryDeltaDisplay(idx)"
              :prefix="$t('common.deltaVsPrevious')"
            />
            <span class="weight__sr">{{ $t('common.edit') }}</span>
          </button>
        </li>
      </ul>
      <ListSkeleton v-else-if="isLoading" class="weight__skeleton" />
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
            <label for="weight-edit-value">{{ $t('weight.weightLabel') }}</label>
            <div class="input-group">
              <input id="weight-edit-value" v-model="editForm.weight" type="number" inputmode="decimal" step="0.1" min="20" max="300" class="weight__weight-input">
              <span class="input-addon">kg</span>
            </div>
          </div>
          <div class="form-group weight__form-group">
            <label for="weight-edit-date">{{ $t('weight.dateLabel') }}</label>
            <div class="input-group">
              <input id="weight-edit-date" v-model="editForm.date" type="date" :max="todayStr">
            </div>
          </div>
        </div>
        <div class="form-group">
          <label for="weight-edit-note">{{ $t('weight.noteLabel') }}</label>
          <div class="input-group">
            <input id="weight-edit-note" v-model="editForm.note" type="text" maxlength="200" enterkeyhint="done">
          </div>
        </div>
        <p v-if="editWillReplace" class="weight__replace-hint" role="status">
          <AppIcon name="info" size="0.9rem" />
          {{ editWillReplace }}
        </p>
        <button type="button" class="button app-delete" @click="deleteEditing">
          <AppIcon name="delete" size="1.125rem" />
          {{ $t('common.deleteEntry') }}
        </button>
      </form>
      <template #footer>
        <button type="button" class="button" @click="editing = null">{{ $t('common.cancel') }}</button>
        <button type="submit" form="weight-edit" class="button button-primary" :disabled="!isEditValid">{{ $t('common.save') }}</button>
      </template>
    </AppSheet>

  </div>
</template>

<script setup lang="ts">
import type { WeightEntry } from '../../../db'

definePageMeta({ title: 'nav.weight' })

const weightStore = useWeightStore()
const { isLoading, track } = useLoading()
const userStore = useUserStore()
const { calcBMI } = useBMI()
const { locale, t } = useI18n()

const { entries, latestEntry, weeklyAverages } = storeToRefs(weightStore)

const trendEntries = computed(() => entries.value.map(e => ({ date: e.date, value: e.weight_kg })))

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

// ─── Hero delta ───────────────────────────────────────────────────────────────

const heroDelta = computed<number | null>(() => {
  if (entries.value.length < 2) return null
  return +(entries.value[0]!.weight_kg - entries.value[1]!.weight_kg).toFixed(1)
})

const deltaDisplay = computed(() => heroDelta.value === null ? '' : formatKgDelta(heroDelta.value))

const formatKgDelta = (kg: number) => `${formatDelta(kg, locale.value)}\u00a0kg`

const currentDate = computed(() => latestEntry.value
  ? formatDay(latestEntry.value.date, locale.value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
  : '')

// ─── Weekly trend indicator ─────────────────────────────────────────────────────

const weeklyTrendDelta = computed<{ kg: number; percent: number | null } | null>(() => {
  const last = weeklyAverages.value.at(-1)
  if (!last || last.deltaKg === null) return null
  return { kg: last.deltaKg, percent: last.deltaPercent }
})

const weeklyTrendDisplay = computed(() => {
  const d = weeklyTrendDelta.value
  if (!d) return ''
  const percent = d.kg !== 0 && d.percent !== null ? ` (${formatDelta(d.percent, locale.value)}\u00a0%)` : ''
  return `${formatKgDelta(d.kg)}${percent}`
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

const formatKg = (kg: number) => formatNumber(kg, locale.value, 1)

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

// Closed first: the undo bar sits below the sheet.
async function deleteEditing() {
  const entry = entries.value.find(e => e.id === editing.value)
  editing.value = null
  if (entry) await handleDelete(entry)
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
  return d === null ? '' : formatDelta(d, locale.value)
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
  await track(() => Promise.all([userStore.loadUser(), weightStore.loadEntries()]))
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
  .weight__overview,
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
  gap: var(--app-section-gap);
  padding-bottom: calc(#{$spacing} * 3);
}

// ─── Current value ────────────────────────────────────────────────────────────

.weight__overview {
  animation: fadeSlideUp 500ms $ease-out-soft both;
}

.weight__eyebrow {
  margin: 0 0 0.25rem;
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--secondary-text);
}

.weight__eyebrow-skel {
  --skeleton-width: 8rem;
}

// BMI and change drop below the weight when both do not fit beside it.
.weight__hero-body {
  display: flex;
  flex-wrap: wrap;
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
  margin-left: auto;
  padding-top: 0.25rem;
}

// Too narrow for two columns: the badges follow the value in one row.
@container body-current (max-width: 19rem) {
  .weight__hero-meta {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    width: 100%;
    margin-left: 0;
    padding-top: 0;
  }

  .weight__hero-body {
    gap: calc(#{$spacing} * 0.625);
  }
}

.weight__current-value.skeleton-line {
  --skeleton-width: 2.75em;
}

// As wide as the BMI badge, so it wraps below the weight where the badge does.
.weight__skel-meta {
  --skeleton-width: 9.75rem;
  font-size: var(--fs-base);
}

.weight__skeleton {
  --skeleton-row-pad: 0.5rem;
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

.weight__weekly-trend {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: calc(#{$spacing} * 0.5);
  margin-top: calc(#{$spacing} * 0.75);
}

.weight__weekly-trend-label {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
}

// ─── Section label ────────────────────────────────────────────────────────────

// ─── Form ─────────────────────────────────────────────────────────────────────

// One rhythm from the heading to the button.
.weight__form {
  animation: fadeSlideUp 500ms $ease-out-soft 120ms both;
}

.weight__form-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: end;
  gap: 0.75rem;
}

// In the edit sheet, which has no flex column of its own.
.weight__edit .weight__form-row,
.weight__edit > .form-group {
  margin-bottom: 0.75rem;
}

.weight__form-group {
  margin: 0;
  min-width: 0;
}

.weight__date-input {
  cursor: pointer;
}

// Narrowest phones: weight and date below each other.
@media (max-width: 359px) {
  .weight__form-row {
    grid-template-columns: 1fr;
  }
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

.weight__form-submit {
  width: 100%;
  margin: 0;
  justify-content: center;
  gap: 0.4rem;
  min-height: 2.75rem;
}

// ─── History ──────────────────────────────────────────────────────────────────

.weight__history {
  animation: fadeSlideUp 500ms $ease-out-soft 240ms both;
}



.weight__item {
  display: flex;
  animation: itemIn 400ms $ease-out-soft both;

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
  overflow-wrap: anywhere;
}

.weight__item-weight {
  font-variant-numeric: tabular-nums;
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

.weight__item-open {
  flex: 1;
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.375);
  min-width: 0;
  min-height: 3.25rem;
  margin: 0;
  padding: calc(#{$spacing} * 0.75) $spacing;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  text-align: left;
  white-space: normal;
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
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
  margin: 0;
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
