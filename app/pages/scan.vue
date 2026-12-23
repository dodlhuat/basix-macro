<template>
  <div class="scanner">
    <h1 class="visually-hidden">{{ $t('scan.scannerLabel') }}</h1>

    <!-- Full-screen video viewfinder -->
    <video
      ref="videoEl"
      class="scanner__video"
      playsinline
      autoplay
      muted
      aria-hidden="true"
    />

    <!-- ── Idle / Requesting state ──────────────────────────────── -->
    <div
      v-if="barcodeState === 'idle' || barcodeState === 'requesting'"
      class="scanner__state-overlay"
    >
      <div class="loading scanner__spinner" :aria-label="$t('scan.cameraStarting')" />
      <p class="scanner__state-text">{{ $t('scan.cameraStarting') }}</p>
    </div>

    <!-- ── Error state ──────────────────────────────────────────── -->
    <div v-else-if="barcodeState === 'error'" class="scanner__state-overlay">
      <AppIcon name="error" size="2.5rem" class="scanner__error-icon" />
      <p class="scanner__state-text scanner__state-text--error">{{ barcodeError }}</p>
      <button class="button scanner__retry-btn" @click="retry">
        {{ $t('scan.retry') }}
      </button>
    </div>

    <!-- ── Scanning overlay ─────────────────────────────────────── -->
    <div v-if="barcodeState === 'scanning'" class="scanner__overlay">

      <!-- Crosshair frame — box-shadow creates the dark vignette outside -->
      <div
        class="scanner__frame"
        :class="{ 'scanner__frame--processing': isProcessing }"
        aria-hidden="true"
      >
        <span class="scanner__corner scanner__corner--tl" />
        <span class="scanner__corner scanner__corner--tr" />
        <span class="scanner__corner scanner__corner--bl" />
        <span class="scanner__corner scanner__corner--br" />

        <!-- Scan line replaces with pulse during processing -->
        <div v-if="!isProcessing" class="scanner__scan-line" />
        <div v-else class="scanner__processing-pulse" />
      </div>

      <p class="scanner__hint">{{ $t('scan.holdBarcode') }}</p>
    </div>

    <!-- ── Processing label (floats below the frame) ───────────── -->
    <div
      v-if="isProcessing"
      class="scanner__processing-label"
      aria-live="polite"
      role="status"
    >
      <div class="loading scanner__processing-spinner" />
      <span>{{ $t('scan.lookingUp') }}</span>
    </div>

    <!-- ── Back button ──────────────────────────────────────────── -->
    <button class="scanner__back" :aria-label="$t('common.back')" @click="goBack">
      <AppIcon name="arrow_back" size="1.25rem" />
    </button>

    <!-- ── Manual barcode input ─────────────────────────────────── -->
    <div v-if="barcodeState === 'scanning'" class="scanner__manual">
      <button
        v-if="!showManualInput"
        class="scanner__manual-toggle"
        @click="openManualInput"
      >
        {{ $t('scan.manualInput') }}
      </button>
      <div v-else class="scanner__manual-form">
        <div class="input-group scanner__manual-input-wrap">
          <input
            ref="manualInputEl"
            v-model="manualBarcode"
            type="text"
            enterkeyhint="go"
            inputmode="numeric"
            class="scanner__manual-input"
            placeholder="EAN / GTIN …"
            :aria-label="$t('scan.manualInput')"
            @keydown.enter="submitManual"
          >
        </div>
        <button
          class="button button-primary scanner__manual-submit"
          :disabled="!manualBarcode.trim() || isProcessing"
          :aria-label="$t('scan.searchBarcode')"
          @click="submitManual"
        >
          <AppIcon name="search" size="1.125rem" />
        </button>
      </div>
    </div>

  </div>

  <!-- ── Result / Not-found bottom sheet ─────────────────────────── -->
  <Teleport to="body">
    <div
      class="scanner-sheet-wrapper"
      :class="{ 'is-visible': sheetMode !== 'hidden' }"
      :inert="sheetMode === 'hidden'"
    >
      <div class="scanner-sheet-backdrop" @mousedown.prevent @click="requestDismiss" />

      <div
        ref="sheet"
        class="scanner-sheet"
        role="dialog"
        aria-modal="true"
        :aria-label="shownMode === 'found' ? $t('scan.foundTitle') : shownMode === 'error' ? $t('scan.errorTitle') : shownMode === 'incomplete' ? $t('scan.missingCalories') : $t('scan.notFoundTitle')"
        v-on="swipe"
      >
        <div class="scanner-sheet__handle" aria-hidden="true" data-sheet-drag />

        <!-- ─ Found product ─ -->
        <template v-if="shownMode === 'found' && matchedProduct">
          <div class="scanner-sheet__header" data-sheet-drag>
            <AppIcon name="check_circle" size="1.375rem" class="scanner-sheet__found-icon" />
            <div class="scanner-sheet__product-info">
              <p class="scanner-sheet__product-name">{{ matchedProduct.name }}</p>
              <p v-if="matchedProduct.brand" class="scanner-sheet__product-brand">
                {{ matchedProduct.brand }}
              </p>
            </div>
          </div>

          <div class="scanner-sheet__body">
            <div class="scanner-sheet__macros">
              <div class="scanner-sheet__macro scanner-sheet__macro--calories">
                <span class="scanner-sheet__macro-value">{{ formatNumber(matchedProduct.calories, locale) }}</span>
                <span class="scanner-sheet__macro-label">kcal</span>
              </div>
              <div class="scanner-sheet__macro scanner-sheet__macro--protein">
                <span class="scanner-sheet__macro-value">{{ formatGrams(matchedProduct.protein, locale) }}</span>
                <span class="scanner-sheet__macro-label">{{ $t('common.protein') }}</span>
              </div>
              <div class="scanner-sheet__macro scanner-sheet__macro--carbs">
                <span class="scanner-sheet__macro-value">{{ formatGrams(matchedProduct.carbs, locale) }}</span>
                <span class="scanner-sheet__macro-label">{{ $t('common.carbs') }}</span>
              </div>
              <div class="scanner-sheet__macro scanner-sheet__macro--fat">
                <span class="scanner-sheet__macro-value">{{ formatGrams(matchedProduct.fat, locale) }}</span>
                <span class="scanner-sheet__macro-label">{{ $t('common.fat') }}</span>
              </div>
            </div>
            <p class="scanner-sheet__per-100">{{ $t('common.per100g') }}</p>
          </div>

          <div class="scanner-sheet__footer">
            <button class="button scanner-sheet__rescan" @click="rescan">
              {{ $t('scan.rescan') }}
            </button>
            <button
              class="button button-primary scanner-sheet__save"
              data-sheet-focus
              :disabled="isSaving"
              @click="saveAndAdd"
            >
              <span v-if="isSaving" class="loading" />
              <template v-else>
                <AppIcon name="add" size="1rem" />
                {{ $t('scan.saveAndAdd') }}
              </template>
            </button>
          </div>
        </template>

        <!-- ─ Found, but without calories ─ -->
        <template v-if="shownMode === 'incomplete'">
          <div class="scanner-sheet__header" role="alert" data-sheet-drag>
            <AppIcon name="info" size="1.375rem" class="scanner-sheet__not-found-icon" />
            <div class="scanner-sheet__product-info">
              <p class="scanner-sheet__product-name">{{ incompleteQuery.name || $t('scan.unnamed') }}</p>
              <p v-if="incompleteQuery.brand" class="scanner-sheet__product-brand">{{ incompleteQuery.brand }}</p>
              <p class="scanner-sheet__missing">{{ $t('scan.missingCalories') }}</p>
            </div>
          </div>

          <div class="scanner-sheet__footer scanner-sheet__footer--stacked">
            <button type="button" class="button button-primary scanner-sheet__wide" data-sheet-focus @click="openFoodForm(incompleteQuery)">
              <AppIcon name="edit" size="1rem" />
              {{ $t('scan.complete') }}
            </button>
            <button type="button" class="button scanner-sheet__wide" @click="rescan">
              {{ $t('scan.rescan') }}
            </button>
          </div>
        </template>

        <!-- ─ Lookup unreachable ─ -->
        <template v-if="shownMode === 'error'">
          <div class="scanner-sheet__header" role="alert" data-sheet-drag>
            <AppIcon name="cloud_off" size="1.375rem" class="scanner-sheet__not-found-icon" />
            <div class="scanner-sheet__product-info">
              <p class="scanner-sheet__product-name">{{ $t('scan.errorTitle') }}</p>
              <p class="scanner-sheet__product-brand">{{ $t('scan.errorHint') }} Barcode: {{ scannedBarcode }}</p>
            </div>
          </div>

          <div class="scanner-sheet__footer scanner-sheet__footer--stacked">
            <button type="button" class="button button-primary scanner-sheet__wide" data-sheet-focus @click="retryLookup">
              <AppIcon name="refresh" size="1rem" />
              {{ $t('common.retry') }}
            </button>
            <button type="button" class="button button-outline scanner-sheet__wide" @click="createManually">
              <AppIcon name="add" size="1rem" />
              {{ $t('scan.addManually') }}
            </button>
            <button type="button" class="button scanner-sheet__wide" @click="rescan">
              {{ $t('scan.rescan') }}
            </button>
          </div>
        </template>

        <!-- ─ Not found ─ -->
        <template v-if="shownMode === 'not-found'">
          <div class="scanner-sheet__header" data-sheet-drag>
            <AppIcon name="error" size="1.375rem" class="scanner-sheet__not-found-icon" />
            <div class="scanner-sheet__product-info">
              <p class="scanner-sheet__product-name">{{ $t('scan.notFoundTitle') }}</p>
              <p class="scanner-sheet__product-brand">
                Barcode: {{ scannedBarcode }}
              </p>
            </div>
          </div>

          <div class="scanner-sheet__footer">
            <button class="button scanner-sheet__rescan" @click="rescan">
              {{ $t('scan.rescan') }}
            </button>
            <button type="button" class="button button-outline scanner-sheet__manual-link" data-sheet-focus @click="createManually">
              <AppIcon name="add" size="1rem" />
              {{ $t('scan.addManually') }}
            </button>
          </div>
        </template>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import type { FoodItem } from '../../db'

const { locale } = useI18n()

definePageMeta({ layout: false, title: 'scan.scannerLabel' })

const route = useRoute()
const router = useRouter()
const foodStore = useFoodStore()
const { pendingFoodId } = useFoodCreation()
const capturedBarcode = useState<string | null>('capturedBarcode', () => null)
const { lookupBarcode, mapToFoodItem, isMissingCalories } = useOpenFoodFacts()
const { findGlobalFoodByBarcode } = useGlobalFoodSearch()
const {
  state: barcodeState,
  error: barcodeError,
  startScanner,
  stopScanner,
} = useBarcode()

// ─── Template refs ────────────────────────────────────────────────────────────

const videoEl = ref<HTMLVideoElement | null>(null)
const manualInputEl = ref<HTMLInputElement | null>(null)

// ─── Scanner state ────────────────────────────────────────────────────────────

const isProcessing = ref(false)
const scannedBarcode = ref('')
const showManualInput = ref(false)
const manualBarcode = ref('')

// ─── Sheet state ──────────────────────────────────────────────────────────────

type SheetMode = 'hidden' | 'found' | 'not-found' | 'error' | 'incomplete'
const sheetMode = ref<SheetMode>('hidden')
// The content stays while the sheet slides out.
const shownMode = ref<SheetMode>('hidden')
watch(sheetMode, (mode) => {
  if (mode !== 'hidden') shownMode.value = mode
})
/** Food form query for a found product that lacks calories. */
const incompleteQuery = ref<Record<string, string>>({})
const isSaving = ref(false)

interface MatchedProduct {
  name: string
  brand?: string
  calories: number
  protein: number
  carbs: number
  fat: number
  rawMapped: Omit<FoodItem, 'id' | 'created_at' | 'updated_at' | 'sync_status' | 'deleted_at'>
}

const matchedProduct = ref<MatchedProduct | null>(null)

// Own markup instead of AppSheet (no close button, above the camera), same behaviour.
const sheet = ref<HTMLElement | null>(null)
const sheetOpen = computed(() => sheetMode.value !== 'hidden')
function requestDismiss() {
  if (!isSaving.value) dismissSheet()
}
useOverlayFocus(sheetOpen, sheet, requestDismiss, () => '[data-sheet-focus]')
const swipe = useSheetSwipe(sheet, requestDismiss, () => isSaving.value)

// ─── Return-to params (passed in from diary/add) ──────────────────────────────

const fromDate = computed(
  () => (route.query.date as string) || toLocalDateStr(new Date()),
)
const fromMeal = computed(() => (route.query.meal as string) || 'snack')

// Capture-only mode: some callers (e.g. food/add.vue's manual-entry form)
// just want the raw barcode typed in for them, not a full lookup+save flow.
const returnTo = computed(() => (route.query.returnTo as string) || '')

// ─── Core scan handler ────────────────────────────────────────────────────────

async function onDetected(barcode: string) {
  // Ignore repeated frames while already processing or sheet is open
  if (isProcessing.value || sheetMode.value !== 'hidden') return

  if (returnTo.value) {
    stopScanner()
    // The form is right behind us; going back keeps the history free of the scanner.
    capturedBarcode.value = barcode
    if (window.history.state?.back) router.back()
    else await navigateTo(returnTo.value, { replace: true })
    return
  }

  isProcessing.value = true
  scannedBarcode.value = barcode

  try {
    // 1. Check local DB first — fastest path
    const localItem = await foodStore.findByBarcode(barcode)
    if (localItem) {
      stopScanner()
      await logFood(localItem.id)
      return
    }

    // 2. Query Basix's own crowd-sourced database (skipped for guests, same
    // auth gate as the text search on food/index.vue — falls through to OFF)
    const globalMatch = await findGlobalFoodByBarcode(barcode)
    if (globalMatch) {
      const mapped = mapGlobalFoodToFoodItem(globalMatch)
      matchedProduct.value = {
        name: mapped.name,
        brand: mapped.brand,
        calories: mapped.calories_per_100g,
        protein: mapped.protein_per_100g,
        carbs: mapped.carbs_per_100g,
        fat: mapped.fat_per_100g,
        rawMapped: mapped,
      }
      sheetMode.value = 'found'
      return
    }

    // 3. Query Open Food Facts
    const result = await lookupBarcode(barcode)

    if (result.found && result.product && isMissingCalories(result.product)) {
      incompleteQuery.value = incompleteProductQuery(result.product, mapToFoodItem(result.product))
      sheetMode.value = 'incomplete'
    }
    else if (result.found && result.product) {
      const mapped = mapToFoodItem(result.product)
      matchedProduct.value = {
        name: mapped.name,
        brand: mapped.brand,
        calories: mapped.calories_per_100g,
        protein: mapped.protein_per_100g,
        carbs: mapped.carbs_per_100g,
        fat: mapped.fat_per_100g,
        rawMapped: mapped,
      }
      sheetMode.value = 'found'
    }
    else {
      // Unreachable is not the same as unknown.
      sheetMode.value = result.error ? 'error' : 'not-found'
    }
  }
  finally {
    isProcessing.value = false
  }
}

// ─── Sheet actions ────────────────────────────────────────────────────────────

async function saveAndAdd() {
  if (sheetMode.value !== 'found' || !matchedProduct.value || isSaving.value) return
  isSaving.value = true
  try {
    const id = await foodStore.addItem(matchedProduct.value.rawMapped)
    stopScanner()
    // Closed first: with an overlay open, "back" would only close that.
    sheetMode.value = 'hidden'
    await logFood(id)
  }
  finally {
    isSaving.value = false
  }
}

const cameFromDiary = () => String(window.history.state?.back ?? '').startsWith('/diary/add')

/** Hands the food to the add page; the scanner does not stay in the history. */
async function logFood(id: string) {
  if (cameFromDiary()) {
    pendingFoodId.value = id
    router.back()
  }
  else {
    await navigateTo(
      { path: '/diary/add', query: { food_id: id, date: fromDate.value, meal: fromMeal.value } },
      { replace: true },
    )
  }
}

/** Opens the food form in place of the scanner, keeping the diary context if there is one. */
async function openFoodForm(prefill: Record<string, string>) {
  stopScanner()
  const { date, meal } = route.query
  await navigateTo({
    path: '/food/add',
    query: { ...prefill, date, meal, back: cameFromDiary() ? '1' : undefined },
  }, { replace: true })
}

const createManually = () => openFoodForm({ barcode: scannedBarcode.value })

async function retryLookup() {
  const barcode = scannedBarcode.value
  sheetMode.value = 'hidden'
  await onDetected(barcode)
}

function rescan() {
  sheetMode.value = 'hidden'
  // Scanner is still running — no restart needed
}

function dismissSheet() {
  rescan()
}

// ─── Navigation / camera ──────────────────────────────────────────────────────

function goBack() {
  stopScanner()
  if (window.history.state?.back) router.back()
  else navigateTo('/')
}

async function retry() {
  if (videoEl.value) {
    await startScanner(videoEl.value, onDetected)
  }
}

// ─── Manual input ─────────────────────────────────────────────────────────────

async function openManualInput() {
  showManualInput.value = true
  await nextTick()
  manualInputEl.value?.focus()
}

async function submitManual() {
  const barcode = manualBarcode.value.trim()
  if (!barcode || isProcessing.value) return
  manualBarcode.value = ''
  showManualInput.value = false
  await onDetected(barcode)
}

// ─── Keyboard ─────────────────────────────────────────────────────────────────

// The sheet handles Escape itself (and marks it as handled).
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && !e.defaultPrevented && sheetMode.value === 'hidden') {
    if (showManualInput.value) showManualInput.value = false
    else goBack()
  }
}

// ─── Lifecycle ────────────────────────────────────────────────────────────────

onMounted(async () => {
  window.addEventListener('keydown', onKeydown)
  await nextTick()
  if (videoEl.value) {
    await startScanner(videoEl.value, onDetected)
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  stopScanner()
})
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

// ─── Animations ───────────────────────────────────────────────────────────────

@keyframes scanLine {
  0%   { transform: translateY(0); }
  100% { transform: translateY(190px); }
}

@keyframes processingPulse {
  0%, 100% { opacity: 0.3; }
  50%       { opacity: 0.85; }
}

@media (prefers-reduced-motion: reduce) {
  .scanner__scan-line        { animation: none !important; }
  .scanner__processing-pulse { animation: none !important; }
  .scanner-sheet             { transition: none !important; }
  .scanner-sheet-backdrop    { transition: none !important; }
}

// ─── Root scanner container ───────────────────────────────────────────────────
// NO transform on this element — would break position:fixed in Teleport

.scanner {
  position: fixed;
  inset: 0;
  z-index: 9999;
  background: #000;
  overflow: hidden;
}

// ─── Video viewfinder ─────────────────────────────────────────────────────────

.scanner__video {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

// ─── State overlays (idle / requesting / error) ───────────────────────────────

.scanner__state-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 1);
  background: rgba(0, 0, 0, 0.88);
  padding: $spacing * 2;
  text-align: center;
}

.scanner__spinner {
  width: 2.5rem;
  height: 2.5rem;
  border-width: 3px;
  border-color: rgba(255, 255, 255, 0.2);
  border-top-color: #fff;
  flex-shrink: 0;
}

.scanner__state-text {
  font-size: var(--fs-base);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  max-width: 26ch;
  line-height: 1.5;

  &--error {
    color: #fca5a5;
  }
}

.scanner__error-icon {
  color: #f87171;
}

.scanner__retry-btn {
  margin-top: calc(#{$spacing} * 0.25);
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.1);
  border-radius: var(--radius-full);
  transition: background $duration-fast $ease-standard, border-color $duration-fast $ease-standard;

  &:hover,
  &:focus-visible {
    background: rgba(255, 255, 255, 0.18);
    border-color: rgba(255, 255, 255, 0.6);
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.5);
    outline-offset: 2px;
  }
}

// ─── Scanning overlay (centered frame + hint) ─────────────────────────────────

.scanner__overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(#{$spacing} * 1.25);
  pointer-events: none;
}

// Frame: the transparent "window" — box-shadow darkens everything outside it
.scanner__frame {
  position: relative;
  width: min(65vw, 280px);
  height: 200px;
  border-radius: var(--radius-md);
  // Inset box-shadow expands outward, creating the vignette
  box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.55);
  overflow: hidden;
  transition: box-shadow $duration-slow $ease-standard;

  &--processing {
    box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.72);
  }
}

// Corner bracket decorations — 4 corners, 3px border on 2 sides each
.scanner__corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border-color: var(--accent-color);
  border-style: solid;
  border-width: 0;

  &--tl {
    top: -1px;
    left: -1px;
    border-top-width: 3px;
    border-left-width: 3px;
    border-top-left-radius: var(--radius-sm);
  }

  &--tr {
    top: -1px;
    right: -1px;
    border-top-width: 3px;
    border-right-width: 3px;
    border-top-right-radius: var(--radius-sm);
  }

  &--bl {
    bottom: -1px;
    left: -1px;
    border-bottom-width: 3px;
    border-left-width: 3px;
    border-bottom-left-radius: var(--radius-sm);
  }

  &--br {
    bottom: -1px;
    right: -1px;
    border-bottom-width: 3px;
    border-right-width: 3px;
    border-bottom-right-radius: var(--radius-sm);
  }
}

// Animated scan line — sweeps top to bottom
.scanner__scan-line {
  position: absolute;
  left: 4px;
  right: 4px;
  top: 5px;
  height: 2px;
  border-radius: var(--radius-full);
  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--accent-color) 25%,
    var(--accent-color) 75%,
    transparent 100%
  );
  box-shadow: 0 0 10px var(--accent-color), 0 0 4px var(--accent-color);
  animation: scanLine 2s ease-in-out infinite alternate;
}

// Pulsing overlay shown while lookupBarcode is in-flight
.scanner__processing-pulse {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.07);
  animation: processingPulse 900ms ease-in-out infinite;
}

// Hint text beneath the frame
.scanner__hint {
  font-size: var(--fs-sm);
  font-weight: 500;
  color: rgba(255, 255, 255, 0.7);
  letter-spacing: 0.02em;
  text-align: center;
}

// ─── Processing label (below frame, visible when isProcessing) ────────────────

.scanner__processing-label {
  position: absolute;
  // Centered horizontally; vertically: center + half-frame + gap ≈ 130px
  top: calc(50% + 130px);
  left: 50%;
  transform: translate(-50%, 0);
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.5);
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border-radius: var(--radius-full);
  padding: 0.4rem 1rem;
  pointer-events: none;
  white-space: nowrap;

  span {
    font-size: var(--fs-sm);
    font-weight: 500;
    color: rgba(255, 255, 255, 0.85);
  }
}

.scanner__processing-spinner {
  width: 1rem;
  height: 1rem;
  border-width: 2px;
  border-color: rgba(255, 255, 255, 0.2);
  border-top-color: #fff;
  flex-shrink: 0;
}

// ─── Back button ──────────────────────────────────────────────────────────────

.scanner__back {
  position: absolute;
  top: calc(env(safe-area-inset-top, 0px) + 1rem);
  left: 1rem;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  transition: background $duration-fast $ease-standard, transform $duration-fast $ease-standard;
  z-index: 10;

  &:hover,
  &:focus-visible {
    background: rgba(0, 0, 0, 0.65);
  }

  &:active {
    transform: scale(0.93);
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.6);
    outline-offset: 2px;
  }
}

// ─── Manual barcode input ─────────────────────────────────────────────────────

.scanner__manual {
  position: absolute;
  bottom: calc(env(safe-area-inset-bottom, 0px) + 2rem);
  left: 1rem;
  right: 1rem;
  display: flex;
  justify-content: center;
  z-index: 10;
}

.scanner__manual-toggle {
  min-height: 2.75rem;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  border-radius: var(--radius-full);
  color: rgba(255, 255, 255, 0.8);
  font-size: var(--fs-sm);
  font-family: inherit;
  font-weight: 500;
  padding: 0.55rem 1.25rem;
  cursor: pointer;
  transition: background $duration-fast $ease-standard, border-color $duration-fast $ease-standard, color $duration-fast $ease-standard;
  letter-spacing: 0.01em;

  &:hover,
  &:focus-visible {
    background: rgba(0, 0, 0, 0.6);
    border-color: rgba(255, 255, 255, 0.35);
    color: #fff;
  }

  &:focus-visible {
    outline: 2px solid rgba(255, 255, 255, 0.5);
    outline-offset: 2px;
  }
}

.scanner__manual-form {
  display: flex;
  gap: calc(#{$spacing} * 0.5);
  width: 100%;
  max-width: 400px;
  align-items: center;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: var(--radius-xl);
  padding: calc(#{$spacing} * 0.4) calc(#{$spacing} * 0.4) calc(#{$spacing} * 0.4) calc(#{$spacing} * 0.875);
}

.scanner__manual-input-wrap {
  flex: 1;
  border: none !important;
  background: transparent !important;
  box-shadow: none !important;
  padding: 0 !important;
  min-height: unset !important;
}

.scanner__manual-input {
  background: transparent;
  border: none;
  color: #fff;
  font-family: inherit;
  font-size: var(--fs-base);
  font-weight: 500;
  outline: none;
  width: 100%;
  padding: 0.3rem 0;

  &::placeholder {
    color: rgba(255, 255, 255, 0.38);
  }
}

.scanner__manual-submit {
  flex-shrink: 0;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  border-radius: var(--radius-full);
  display: flex;
  align-items: center;
  justify-content: center;

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
}

// ─── Result / Not-found sheet ─────────────────────────────────────────────────

.scanner-sheet-wrapper {
  position: fixed;
  inset: 0;
  z-index: 10000;
  pointer-events: none;
  visibility: hidden;
  // Hidden only once the sheet has slid out.
  transition: visibility 0s linear 380ms;

  &.is-visible {
    pointer-events: auto;
    visibility: visible;
    transition-delay: 0s;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scanner-sheet-wrapper,
  .scanner-sheet-backdrop,
  .scanner-sheet {
    transition: none;
  }
}

.scanner-sheet-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  opacity: 0;
  transition: opacity 350ms ease;

  .is-visible & {
    opacity: 1;
  }
}

.scanner-sheet {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: var(--primary-bg);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  transform: translateY(100%);
  transition: transform 380ms $ease-out-soft;

  .is-visible & {
    transform: translateY(0);
  }
}

.scanner-sheet.is-dragging {
  transition: none;
  transform: translateY(var(--sheet-drag, 0px));
}

[data-sheet-drag] {
  touch-action: none;
}

// Drag handle
.scanner-sheet__handle {
  width: 2.5rem;
  height: 4px;
  background: var(--divider);
  border-radius: var(--radius-full);
  margin: 0.75rem auto 0;
}

// Header
.scanner-sheet__header {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.75);
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 1.25) calc(#{$spacing} * 0.75);
  border-bottom: 1px solid var(--divider);
}

.scanner-sheet__found-icon {
  color: var(--success);
  flex-shrink: 0;
}

.scanner-sheet__not-found-icon {
  color: var(--app-warning-text);
  flex-shrink: 0;
}

.scanner-sheet__product-info {
  flex: 1;
  min-width: 0;
}

.scanner-sheet__product-name {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  overflow-wrap: anywhere;
  line-height: 1.2;
}

.scanner-sheet__product-brand {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  margin-top: 0.15rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// Body: macro grid
.scanner-sheet__body {
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 1.25) 0;
}

.scanner-sheet__macros {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: calc(#{$spacing} * 0.5);
  background: var(--app-inset-bg);
  border-radius: var(--app-card-radius);
  padding: calc(#{$spacing} * 0.875);
}

.scanner-sheet__macro {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.15rem;
}

.scanner-sheet__macro-value {
  font-size: var(--fs-base);
  font-weight: 700;
  color: var(--primary-text);
  letter-spacing: -0.02em;
  line-height: 1.1;

  .scanner-sheet__macro--calories & { color: var(--macro-calories-text); }
  .scanner-sheet__macro--protein  & { color: var(--macro-protein-text); }
  .scanner-sheet__macro--carbs    & { color: var(--macro-carbs-text); }
  .scanner-sheet__macro--fat      & { color: var(--macro-fat-text); }
}

.scanner-sheet__macro-label {
  font-size: var(--fs-xs);
  font-weight: 500;
  color: var(--secondary-text);
  text-align: center;
}

.scanner-sheet__per-100 {
  font-size: var(--fs-xs);
  color: var(--secondary-text);
  text-align: center;
  margin-top: calc(#{$spacing} * 0.5);
}

// Footer: action buttons
// The buttons stack when both do not fit beside each other.
.scanner-sheet__footer {
  display: flex;
  flex-wrap: wrap;
  gap: calc(#{$spacing} * 0.75);
  padding: calc(#{$spacing} * 0.875) calc(#{$spacing} * 1.25) calc(#{$spacing} * 1.25);
}

.scanner-sheet__footer--stacked {
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
}

.scanner-sheet__wide {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  width: 100%;
  min-height: 2.75rem;
}

.scanner-sheet__missing {
  margin-top: 0.35rem;
  font-size: var(--fs-base-sm);
  font-weight: 600;
  color: var(--primary-text);
}

.scanner-sheet__rescan {
  flex: 1 0 auto;
}

.scanner-sheet__save {
  flex: 3 0 auto;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  font-weight: 600;
  min-height: 2.75rem;
}

.scanner-sheet__manual-link {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  font-weight: 600;
  text-decoration: none;
  min-height: 2.75rem;
}
</style>
