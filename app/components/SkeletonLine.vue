<!--
  Placeholder for one line of text: as tall as a line of the font it is given, so putting it
  where the real text goes keeps the layout. Width via --skeleton-width.
-->
<template>
  <span class="skeleton-line" aria-hidden="true"><span class="skeleton-text skeleton-line__bar" /></span>
</template>

<style lang="scss" scoped>
.skeleton-line {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  width: var(--skeleton-width, 6em);
  max-width: 100%;
  height: 1lh;
}

.skeleton-line__bar { height: 0.75em; }
</style>
