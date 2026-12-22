<!--
  A page's primary action, in the header's right corner. There it is always reachable and
  never lies on top of content, unlike a floating button.
-->
<template>
  <Teleport to="#header-actions" defer>
    <button type="button" class="header-action" v-bind="$attrs">
      <AppIcon :name="icon ?? 'add'" size="1.375rem" />
    </button>
  </Teleport>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ icon?: string }>()
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.header-action {
  @include tap-target;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: var(--accent-color);
  color: var(--on-accent);
  cursor: pointer;

  &:hover:not(:disabled) { background: color-mix(in srgb, var(--accent-color) 85%, black); }

  &:focus-visible {
    outline: 2px solid var(--app-accent-text);
    outline-offset: 2px;
  }
}
</style>
