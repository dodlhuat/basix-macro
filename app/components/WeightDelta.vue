<!--
  A weight change, coloured by whether it goes towards the user's goal. The icon and a
  text for screen readers carry the same verdict, so it never rests on colour alone.
-->
<template>
  <span class="badge weight-delta" :class="BADGE[trend]">
    <AppIcon v-if="trend !== 'neutral'" :name="ICON[trend]" size="0.875rem" />
    <span v-if="prefix" class="visually-hidden">{{ prefix }}</span>
    {{ text }}
    <span v-if="trend !== 'neutral'" class="visually-hidden">{{ $t(`weight.trend.${trend}`) }}</span>
  </span>
</template>

<script setup lang="ts">
const props = defineProps<{
  deltaKg: number
  /** The change as written, e.g. "+0.4 kg". */
  text: string
  /** Read before the value, e.g. "compared to the entry before". */
  prefix?: string
}>()

const BADGE = { good: 'badge-success', bad: 'badge-error', neutral: '' }
const ICON = { good: 'check', bad: 'priority_high', neutral: '' }

const userStore = useUserStore()
const trend = computed(() => weightTrend(props.deltaKg, userStore.user?.goal))
</script>

<style lang="scss" scoped>
.weight-delta {
  display: inline-flex;
  align-items: center;
  gap: 0.2rem;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
</style>
