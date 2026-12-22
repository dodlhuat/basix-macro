<!--
  A page's primary action: the plus button floating at the bottom centre, within reach of
  the thumb. Basix has no floating action button. The centre is free of the values,
  chevrons and plus buttons that line the right edge of the rows. Room to scroll
  everything clear of it, and the place of toasts and the undo bar: main.scss.
-->
<template>
  <Teleport to="body" :disabled="inline">
    <button type="button" class="floating-action app-fab" v-bind="$attrs">
      <AppIcon :name="icon ?? 'add'" size="1.75rem" class="floating-action__icon" />
    </button>
  </Teleport>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{
  icon?: string
  /** Stay where it is written, for a parent that is teleported to <body> itself. */
  inline?: boolean
}>()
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

  // Centre on the content column, not on the viewport behind the sidebar.
  @media (min-width: $breakpoint-desktop) {
    left: calc(50% + #{$sidebar-width} / 2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .floating-action { transition: none; }
}
</style>
