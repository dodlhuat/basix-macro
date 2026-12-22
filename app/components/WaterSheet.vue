<!-- Water of the day on screen: quick amounts, and every entry to correct or delete. -->
<template>
  <AppSheet :open="open" :title="$t('dashboard.water')" :subtitle="$t('water.total', { total: diaryStore.totalWater, goal })" @close="emit('close')">
    <div class="water-sheet__add">
      <button
        v-for="amount in AMOUNTS"
        :key="amount"
        type="button"
        class="water-sheet__amount"
        :aria-label="$t('common.waterAdd', { amount: `${amount} ml` })"
        @click="add(amount)"
      >+{{ amount }}<span class="water-sheet__unit">ml</span></button>
    </div>

    <ul v-if="rows.length" class="water-sheet__list" role="list">
      <li v-for="row in rows" :key="row.id" class="water-sheet__item">
        <div v-if="row.isRemoved" class="water-sheet__removed" role="status">
          <span>{{ $t('water.deleted', { n: row.amount_ml }) }}</span>
          <button type="button" class="water-sheet__undo" :data-undo="row.id" @click="restore(row.id)">
            {{ $t('mealClipboard.undo') }}
          </button>
        </div>
        <template v-else>
          <button
            type="button"
            class="water-sheet__row"
            :data-row="row.id"
            :aria-expanded="editingId === row.id"
            @click="toggle(row)"
          >
            <span class="water-sheet__time">{{ time(row.logged_at) }}</span>
            <span class="water-sheet__value">{{ row.amount_ml }} ml</span>
            <AppIcon name="edit" size="1rem" class="water-sheet__edit-icon" />
          </button>
          <form v-if="editingId === row.id" class="water-sheet__form" @submit.prevent="save">
            <div class="input-group water-sheet__field">
              <input
                v-model.number="value"
                type="number"
                inputmode="numeric"
                enterkeyhint="done"
                min="1"
                max="9999"
                class="water-sheet__input"
                :aria-label="$t('water.amountAria')"
              >
              <span class="water-sheet__suffix">ml</span>
            </div>
            <button type="submit" class="button button-primary water-sheet__save" :disabled="!isValidQuantity(value, 9999)">
              {{ $t('common.save') }}
            </button>
            <button type="button" class="button button-icon water-sheet__delete" :aria-label="$t('water.delete', { n: row.amount_ml })" @click="remove(row)">
              <AppIcon name="delete" size="1.25rem" />
            </button>
          </form>
        </template>
      </li>
    </ul>
    <p v-else class="water-sheet__empty">{{ $t('water.empty') }}</p>
  </AppSheet>
</template>

<script setup lang="ts">
import type { WaterEntry } from '../../db'

const props = defineProps<{ open: boolean, date: string, goal: number }>()
const emit = defineEmits<{ close: [] }>()

const AMOUNTS = [150, 250, 330, 500, 1000]

const diaryStore = useDiaryStore()
const { addWater } = useWaterLog()
const { offerUndo, dismissUndo } = useUndo()
const { t, locale } = useI18n()

const editingId = ref<string | null>(null)
const value = ref(0)
/** Deleted while the sheet is open: kept in place with an undo button. */
const removed = ref<WaterEntry[]>([])

watch(() => props.open, () => {
  editingId.value = null
  removed.value = []
})

const rows = computed(() => {
  const present = new Set(diaryStore.waterEntries.map(e => e.id))
  return [
    ...diaryStore.waterEntries.map(e => ({ ...e, isRemoved: false })),
    ...removed.value.filter(e => !present.has(e.id)).map(e => ({ ...e, isRemoved: true })),
  ].sort((a, b) => a.logged_at.localeCompare(b.logged_at))
})

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString(locale.value === 'en' ? 'en-US' : 'de-DE', { hour: '2-digit', minute: '2-digit' })

const focus = (selector: string) => nextTick(() => document.querySelector<HTMLElement>(selector)?.focus())

async function add(amount: number) {
  emit('close')
  await addWater(amount, props.date)
}

function toggle(row: WaterEntry) {
  editingId.value = editingId.value === row.id ? null : row.id
  value.value = row.amount_ml
}

async function save() {
  const id = editingId.value
  if (!id || !isValidQuantity(value.value, 9999)) return
  await diaryStore.updateWater(id, Math.round(value.value))
  editingId.value = null
  focus(`[data-row="${id}"]`)
}

async function remove(row: WaterEntry) {
  removed.value.push(row)
  editingId.value = null
  await diaryStore.deleteWater(row.id)
  // Also offered in the undo bar, for when the sheet is closed right away.
  offerUndo(t('water.deleted', { n: row.amount_ml }), t('entry.restored'), () => diaryStore.restoreWater(row.id))
  focus(`[data-undo="${row.id}"]`)
}

async function restore(id: string) {
  dismissUndo()
  await diaryStore.restoreWater(id)
  removed.value = removed.value.filter(e => e.id !== id)
  focus(`[data-row="${id}"]`)
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.water-sheet__add {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0.375rem;
  margin-bottom: $spacing;
}

.water-sheet__amount {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 3.25rem;
  margin: 0;
  padding: 0.25rem 0;
  border: 0;
  border-radius: var(--radius-lg);
  background: color-mix(in srgb, var(--water-color) 18%, transparent);
  color: var(--primary-text);
  font: inherit;
  font-size: var(--fs-base-sm);
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;

  &:hover:not(:disabled) { background: color-mix(in srgb, var(--water-color) 30%, transparent); }
}

.water-sheet__unit {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
}

.water-sheet__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.water-sheet__item {
  list-style: none;
  border-top: 1px solid var(--divider);
}

.water-sheet__row,
.water-sheet__removed {
  display: flex;
  align-items: center;
  gap: $spacing;
  width: 100%;
  min-height: 3rem;
}

.water-sheet__row {
  margin: 0;
  padding: 0 0.25rem;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--primary-text);
  font: inherit;
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }
}

.water-sheet__time {
  font-size: var(--fs-sm);
  color: var(--secondary-text);
  font-variant-numeric: tabular-nums;
}

.water-sheet__value {
  flex: 1;
  text-align: right;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.water-sheet__edit-icon { color: var(--secondary-text); }

.water-sheet__removed {
  justify-content: space-between;
  padding-left: 0.25rem;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
}

.water-sheet__undo {
  min-height: 2.75rem;
  margin: 0;
  padding: 0 0.75rem;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--app-accent-text);
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.water-sheet__row,
.water-sheet__amount,
.water-sheet__undo {
  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: -2px;
  }
}

.water-sheet__form {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0 0.75rem;
}

.water-sheet__field {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}

.water-sheet__input {
  flex: 1;
  min-width: 0;
  text-align: right;
  font-weight: 700;
}

.water-sheet__suffix {
  flex-shrink: 0;
  padding-left: 0.4rem;
  font-size: var(--fs-sm);
  color: var(--secondary-text);
}

.water-sheet__save { min-height: 2.75rem; }

.water-sheet__delete {
  width: 2.75rem;
  height: 2.75rem;
  flex-shrink: 0;
  color: var(--error-text);
}

.water-sheet__empty {
  padding: $spacing 0;
  text-align: center;
  font-size: var(--fs-base-sm);
  color: var(--secondary-text);
}
</style>
