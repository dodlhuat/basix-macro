<template>
  <div class="diary page-content">
    <DayNav :date="date" @go="navigateTo(`/diary/${$event}`)" />
    <DayContent :date="date" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ title: 'nav.diary' })

const route = useRoute()
const date = computed(() => route.params.date as string)
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.diary {
  display: flex;
  flex-direction: column;
  gap: calc(#{$spacing} * 1.25);
  padding-bottom: calc(#{$spacing} * 2);
}

@media (min-width: $breakpoint-desktop) {
  .diary {
    max-width: 1080px;
  }
}
</style>
