<template>
  <div v-if="clipboard.hasContent && clipboard.source" class="paste-row">
  <button
    type="button"
    class="paste-bar"
    :disabled="busy"
    :aria-label="ariaLabel"
    @click="emit('paste')"
  >
    <AppIcon name="content_paste" size="1.25rem" class="paste-bar__icon" />
    <span class="paste-bar__action">{{ $t('mealClipboard.pasteAction') }}</span>
    <span class="paste-bar__meta">{{ meta }}</span>
  </button>
    <button type="button" class="paste-row__close" :aria-label="$t('mealClipboard.discard')" @click="discard">
      <AppIcon name="close" size="1.125rem" />
    </button>
  </div>
</template>

<script setup lang="ts">
// Contextual paste row inside a meal: only rendered while the clipboard holds
// content, and shows what would be pasted. Replaces the old header icon + chip.
const props = defineProps<{ label: string; busy: boolean }>()
const emit = defineEmits<{ paste: [] }>()

const clipboard = useMealClipboardStore()

// Every paste row goes away with the clipboard: hand focus to this meal's plus button.
function discard(event: MouseEvent) {
  const meal = (event.currentTarget as HTMLElement).closest('[data-meal]')
  clipboard.clear()
  meal?.querySelector<HTMLElement>('[data-meal-focus]')?.focus()
}
const { t } = useI18n()

const params = computed(() => ({
  meal: clipboard.source ? t(`meal.${clipboard.source.mealType}`) : '',
  n: clipboard.count,
  kcal: Math.round(clipboard.totalKcal),
}))
const meta = computed(() => t('mealClipboard.pasteMeta', params.value, clipboard.count))
const ariaLabel = computed(() => t('mealClipboard.pasteAria', { ...params.value, target: props.label }, clipboard.count))
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.paste-row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  margin-top: 0.5rem;
}

.paste-row__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--secondary-text);
  cursor: pointer;

  &:hover:not(:disabled) { background: var(--hover); }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: -2px;
  }
}

.paste-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex: 1;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0 0.85rem;
  border: 1.5px dashed var(--accent-color);
  border-radius: var(--app-control-radius);
  background: transparent;
  color: var(--app-accent-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
  animation: paste-bar-in $duration-slow $ease-out-soft;
  transition:
    background-color $duration-base $ease-standard,
    transform $duration-fast $ease-standard;

  &:hover,
  &:focus-visible {
    background: var(--accent-color-tint);
  }

  &:focus-visible {
    outline: 2px solid var(--accent-color);
    outline-offset: 2px;
  }

  &:active {
    transform: scale(0.985);
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
}

.paste-bar__icon {
  color: var(--app-accent-text);
}

.paste-bar__action {
  flex-shrink: 0;
  font-size: var(--fs-base-sm);
  font-weight: 700;
}

.paste-bar__meta {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--secondary-text);
  font-size: var(--fs-xs);
  text-align: right;
}

@keyframes paste-bar-in {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .paste-bar { animation: none; transition: none; }
  .paste-bar:active { transform: none; }
}
</style>
