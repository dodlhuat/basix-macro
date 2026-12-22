<!--
  First row of every sub-page: the back button, always in the same place, next to what
  belongs to the header title (date, step) and an optional page action.
-->
<template>
  <div class="page-back">
    <button type="button" class="button button-icon page-back__button" :aria-label="$t('common.back')" @click="(back ?? goBack)()">
      <AppIcon name="arrow_back" size="1.25rem" />
    </button>
    <p class="page-back__subtitle">{{ subtitle }}</p>
    <slot name="action" />
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  /** Parent page, used when there is no history to go back to. */
  fallback: string
  subtitle?: string
  /** Replaces the default for pages with steps of their own. */
  back?: () => void
}>()

const goBack = usePageBack(props.fallback)
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.page-back {
  display: flex;
  align-items: center;
  gap: calc($spacing * 0.5);

  &__button {
    flex-shrink: 0;
    width: 2.75rem;
    height: 2.75rem;
    // The arrow lines up with the content's left edge.
    margin-left: -0.625rem;
  }

  &__subtitle {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-size: var(--fs-sm);
    font-weight: 500;
    color: var(--secondary-text);
  }
}
</style>
