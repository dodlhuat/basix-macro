<!--
  Stands in for a list that is still loading: rows on the `.app-list` surface with a name, a
  smaller line below and a value on the right. Basix `skeleton-text` has no list shape of
  its own. Rows that differ in height set --skeleton-row-height / --skeleton-row-pad.
-->
<template>
  <ul class="app-list list-skeleton skeleton-delayed" role="list" aria-busy="true" :aria-label="$t('common.loading')">
    <li v-for="row in rows" :key="row" class="list-skeleton__row" aria-hidden="true">
      <span class="list-skeleton__body">
        <SkeletonLine class="list-skeleton__name" />
        <SkeletonLine class="list-skeleton__sub" />
      </span>
      <SkeletonLine class="list-skeleton__value" />
    </li>
  </ul>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ rows?: number }>(), { rows: 3 })
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.list-skeleton__row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: $spacing;
  min-height: var(--skeleton-row-height, 3.25rem);
  padding: var(--skeleton-row-pad, calc(#{$spacing} * 0.6)) $spacing;
  line-height: 1.25;
}

.list-skeleton__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.list-skeleton__name {
  --skeleton-width: 55%;
  font-size: var(--fs-base-sm);
}

.list-skeleton__sub {
  --skeleton-width: 32%;
  font-size: var(--fs-xs);
}

.list-skeleton__value {
  --skeleton-width: 3rem;
  font-size: var(--fs-base);
}
</style>
