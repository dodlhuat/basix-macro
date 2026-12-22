<!-- A labelled block in a sheet's body. -->
<template>
  <div class="sheet-section">
    <p class="section-title">{{ label }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<style lang="scss" scoped>
@use '~/assets/scss/variables' as *;

.sheet-section {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 0.5);
  margin-bottom: $spacing;
}

</style>
