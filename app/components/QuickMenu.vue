<!--
  The dashboard's plus button, opening into labelled shortcuts. Basix has no fitting
  component (FlyoutMenu is a navigation drawer, ContextMenu is for right-click), so this is
  its own, on Basix tokens and focus helpers. The shortcuts rise from the button, the last
  one closest to the thumb. On desktop the button sits in the header and they drop down
  from it, in reverse order: the primary one stays closest.
-->
<template>
  <Teleport :to="to">
    <!-- The dialog includes the button, which closes it again. -->
    <div
      ref="root"
      class="quick-menu"
      :class="{ 'quick-menu--open': open, 'quick-menu--header': inHeader }"
      :role="open ? 'dialog' : undefined"
      :aria-modal="open || undefined"
      :aria-label="open ? $t('quickMenu.label') : undefined"
    >
      <Transition name="quick-menu-scrim">
        <div v-if="open" class="quick-menu__scrim" @click="open = false" />
      </Transition>

      <Transition name="quick-menu">
        <div v-if="open" :id="panelId" class="quick-menu__panel">
          <p v-if="subtitle" class="quick-menu__day">{{ subtitle }}</p>
          <button
            v-for="(item, i) in ordered"
            :key="item.key"
            type="button"
            class="quick-menu__item"
            :class="{ 'quick-menu__item--primary': item.primary }"
            :style="{ '--step': inHeader ? i : items.length - 1 - i }"
            @click="pick(item.key)"
          >
            <AppIcon :name="item.icon" size="1.375rem" />
            {{ item.label }}
          </button>
        </div>
      </Transition>

      <FloatingAction
        inline
        :label="$t('quickMenu.open')"
        :aria-label="open && !inHeader ? $t('common.close') : $t('quickMenu.open')"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        aria-haspopup="dialog"
        @click="open = !open"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
const props = defineProps<{
  items: { key: string, icon: string, label: string, primary?: boolean }[]
  /** Shown above the entries, e.g. the day they apply to. */
  subtitle?: string
}>()

const emit = defineEmits<{ pick: [key: string] }>()

const panelId = useId()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

const { inHeader, to } = useHeaderActions()
// Reordered in the DOM, so that focus runs the way the entries are read.
const ordered = computed(() => (inHeader.value ? [...props.items].reverse() : props.items))

useOverlayFocus(open, root, () => { open.value = false }, () => '.quick-menu__item--primary')

async function pick(key: string) {
  open.value = false
  // Let focus return to the button before whatever opens next takes it.
  await nextTick()
  emit('pick', key)
}
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.quick-menu__scrim {
  position: fixed;
  inset: 0;
  z-index: $z-popover;
  background: var(--scrim);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

// Above the scrim while open, turned into a close button. `:deep`: the button is the child's
// teleport, which does not take this component's scope.
.quick-menu--open :deep(.app-fab) { z-index: $z-popover; }

.quick-menu :deep(.floating-action__icon) { transition: transform $duration-slow $ease-spring; }

.quick-menu--open :deep(.floating-action__icon) { transform: rotate(45deg); }

.quick-menu__panel {
  position: fixed;
  bottom: calc(var(--app-fab-bottom) + var(--app-fab-size));
  left: 50%;
  transform: translateX(-50%);
  z-index: $z-popover;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: min(17rem, 100vw);
  max-height: calc(100dvh - var(--app-fab-bottom) - var(--app-fab-size) - env(safe-area-inset-top, 0px));
  // The panel scrolls on short screens: leave the shadows room, or they end in a hard edge.
  padding: 1rem 1rem 0.75rem;
  overflow-y: auto;
}

// In the header: hangs from the button, flush with its right edge.
.quick-menu--header {
  position: relative;
  display: flex;
  line-height: 1.25; // Basix gives the header's columns their height as line-height

  .quick-menu__panel {
    position: absolute;
    top: 100%;
    right: -1rem; // the padding for the shadows
    bottom: auto;
    left: auto;
    transform: none;
    max-height: calc(100dvh - var(--app-header-height));
  }

  .quick-menu__day { align-self: flex-end; justify-self: end; }
}

// A phone held sideways: two columns, so the entry next to the button is not cut off.
@media (max-height: 30rem) {
  .quick-menu__panel {
    display: grid;
    grid-template-columns: 1fr 1fr;
    width: min(28rem, 100vw);
  }

  .quick-menu__day,
  .quick-menu__item--primary { grid-column: 1 / -1; }
}

.quick-menu__day {
  justify-self: center;
  align-self: center;
  padding: 0.2rem 0.75rem;
  border-radius: var(--radius-full);
  background: var(--primary-bg);
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--primary-text);
}

.quick-menu__item {
  display: flex;
  align-items: center;
  gap: 0.875rem;
  flex-shrink: 0;
  min-height: 3.25rem;
  width: 100%;
  margin: 0;
  padding: 0 1.25rem;
  border: 1px solid var(--divider);
  border-radius: var(--radius-full);
  background: var(--primary-bg);
  color: var(--primary-text);
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.16);
  font: inherit;
  font-size: var(--fs-base);
  font-weight: 600;
  text-align: left;
  cursor: pointer;

  .app-icon { color: var(--app-accent-text); }

  &:hover:not(:disabled) { background: var(--secondary-background); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }

  &--primary {
    min-height: 3.75rem;
    border-color: transparent;
    background: var(--accent-color);
    color: var(--on-accent);

    .app-icon { color: var(--on-accent); }

    &:hover:not(:disabled) { background: var(--accent-color); }
  }
}

.quick-menu-scrim-enter-active,
.quick-menu-scrim-leave-active { transition: opacity $duration-base $ease-standard; }

.quick-menu-scrim-enter-from,
.quick-menu-scrim-leave-to { opacity: 0; }

// The entries rise out of the button, the closest one first.
.quick-menu-enter-active { transition: opacity $duration-slow linear; }
.quick-menu-leave-active { transition: opacity $duration-fast linear; }
.quick-menu-enter-from,
.quick-menu-leave-to { opacity: 0; }

.quick-menu-enter-active .quick-menu__item {
  transition: transform $duration-slow $ease-out-soft calc(var(--step) * 30ms);
}

.quick-menu-enter-from .quick-menu__item { transform: translateY(1rem) scale(0.95); }
.quick-menu--header .quick-menu-enter-from .quick-menu__item { transform: translateY(-1rem) scale(0.95); }

@media (prefers-reduced-motion: reduce) {
  .quick-menu :deep(.floating-action__icon),
  .quick-menu-enter-active .quick-menu__item { transition: none; }
  .quick-menu-enter-from .quick-menu__item,
  .quick-menu--header .quick-menu-enter-from .quick-menu__item { transform: none; }
}
</style>
