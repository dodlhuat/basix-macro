<!--
  A page's primary action: the plus button floating at the bottom centre, within reach of
  the thumb. Basix has no floating action button. The centre is free of the values,
  chevrons and plus buttons that line the right edge of the rows. Room to scroll
  everything clear of it, and the place of toasts and the undo bar: main.scss.
  Next to the sidebar it would float over the content: there it is an ordinary primary
  button at the right of the header's row.
-->
<template>
  <Teleport :to="to" :disabled="inline">
    <button
      type="button"
      class="app-fab"
      :class="inHeader ? 'button button-primary floating-action--header' : 'floating-action'"
      v-bind="$attrs"
    >
      <AppIcon :name="icon ?? 'add'" :size="inHeader ? '1.25rem' : '1.75rem'" class="floating-action__icon" />
      <span v-if="inHeader" class="floating-action__label">{{ label }}</span>
    </button>
  </Teleport>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{
  /** Shown next to the icon in the header; the accessible name has to contain it. */
  label: string
  icon?: string
  /** Stay where it is written, for a parent that is teleported to <body> itself. */
  inline?: boolean
}>()

const { inHeader, to } = useHeaderActions()
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.floating-action {
  position: fixed;
  bottom: var(--app-fab-bottom);
  left: 50%;
  translate: -50% 0;
  z-index: 7; // see "Bottom-edge stacking" in main.scss
  display: flex;
  align-items: center;
  justify-content: center;
  width: var(--app-fab-size);
  height: var(--app-fab-size);
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--accent-color);
  color: var(--on-accent);
  // The ring in the page colour keeps it apart from a row or bar passing underneath.
  box-shadow:
    0 0 0 3px var(--app-page-bg),
    0 6px 20px color-mix(in srgb, var(--accent-color) 45%, transparent),
    0 2px 8px rgb(0 0 0 / 0.25);
  cursor: pointer;
  transition: scale $duration-fast $ease-standard;

  &:hover:not(:disabled) { background: color-mix(in srgb, var(--accent-color) 85%, black); }

  &:active:not(:disabled) { scale: 0.93; }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 4px;
  }
}

.floating-action--header {
  @include tap-target;
  flex-shrink: 0;
  gap: 0.4rem;
  min-height: 2.25rem;
  margin: 0;
  padding: 0 0.875rem 0 0.625rem;
  border-radius: var(--app-control-radius);
  font-size: var(--fs-base-sm);
  font-weight: 600;
  line-height: 1.25;
  white-space: nowrap;

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .floating-action,
  .floating-action--header { transition: none; }
}
</style>
