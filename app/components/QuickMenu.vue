<!--
  The dashboard's plus button, opening into labelled shortcuts. Basix has no fitting
  component (FlyoutMenu is a navigation drawer, ContextMenu is for right-click), so this is
  its own, on Basix tokens and focus helpers. It sits in the bottom centre: there it does
  not cover the plus buttons of the meals.
-->
<template>
  <Teleport to="body">
    <div ref="root" class="quick-menu" :class="{ 'quick-menu--open': open }">
      <Transition name="quick-menu-scrim">
        <div v-if="open" class="quick-menu__scrim" @click="open = false" />
      </Transition>

      <Transition name="quick-menu">
        <div v-if="open" :id="panelId" class="quick-menu__panel" role="dialog" aria-modal="true" :aria-label="$t('quickMenu.label')">
          <p v-if="subtitle" class="quick-menu__day">{{ subtitle }}</p>
          <button
            v-for="(item, i) in items"
            :key="item.key"
            type="button"
            class="quick-menu__item"
            :class="{ 'quick-menu__item--primary': item.primary }"
            :style="{ '--step': items.length - 1 - i }"
            @click="pick(item.key)"
          >
            <AppIcon :name="item.icon" size="1.375rem" />
            {{ item.label }}
          </button>
        </div>
      </Transition>

      <button
        type="button"
        class="quick-menu__fab app-fab"
        :aria-label="open ? $t('common.close') : $t('quickMenu.open')"
        :aria-expanded="open"
        :aria-controls="open ? panelId : undefined"
        aria-haspopup="dialog"
        @click="open = !open"
      >
        <AppIcon name="add" size="1.75rem" class="quick-menu__fab-icon" />
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
defineProps<{
  items: { key: string, icon: string, label: string, primary?: boolean }[]
  /** Shown above the entries, e.g. the day they apply to. */
  subtitle?: string
}>()

const emit = defineEmits<{ pick: [key: string] }>()

const panelId = useId()
const open = ref(false)
const root = ref<HTMLElement | null>(null)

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

$fab: 3.5rem;

.quick-menu__scrim {
  position: fixed;
  inset: 0;
  z-index: $z-popover;
  background: var(--scrim);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.quick-menu__fab,
.quick-menu__panel {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);

  // Centre on the content column, not on the viewport behind the sidebar.
  @media (min-width: $breakpoint-desktop) {
    left: calc(50% + #{$sidebar-width} / 2);
  }
}

.quick-menu__fab {
  bottom: calc(1.25rem + env(safe-area-inset-bottom, 0px));
  display: flex;
  align-items: center;
  justify-content: center;
  width: $fab;
  height: $fab;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--accent-color);
  color: var(--on-accent);
  box-shadow: 0 6px 20px color-mix(in srgb, var(--accent-color) 45%, transparent), 0 2px 6px rgb(0 0 0 / 0.2);
  cursor: pointer;

  .quick-menu--open & { z-index: $z-popover; }

  &:hover:not(:disabled) { background: var(--accent-color); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 3px;
  }
}

.quick-menu__fab-icon {
  transition: transform $duration-slow $ease-spring;

  .quick-menu--open & { transform: rotate(45deg); }
}

.quick-menu__panel {
  bottom: calc(1.25rem + #{$fab} + env(safe-area-inset-bottom, 0px));
  z-index: $z-popover;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: min(17rem, 100vw);
  max-height: calc(100dvh - 7rem);
  // The panel scrolls on short screens: leave the shadows room, or they end in a hard edge.
  padding: 1rem 1rem 0.75rem;
  overflow-y: auto;
}

.quick-menu__day {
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

@media (prefers-reduced-motion: reduce) {
  .quick-menu__fab-icon,
  .quick-menu-enter-active .quick-menu__item { transition: none; }
  .quick-menu-enter-from .quick-menu__item { transform: none; }
}
</style>
