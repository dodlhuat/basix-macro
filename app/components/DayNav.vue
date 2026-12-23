<!--
  The day a page shows: step back and forth, jump to today, see at a glance whether it
  lies in the future. The same on the dashboard and in the diary.
-->
<template>
  <nav class="day-nav" :aria-label="$t('dashboard.dateNav')">
    <button type="button" class="button button-icon" :aria-label="$t('dashboard.prevDay')" @click="emit('go', shiftDate(date, -1))">
      <AppIcon name="chevron_left" />
    </button>

    <div class="day-nav__center">
      <span class="day-nav__weekday">
        <template v-if="date === today">{{ $t('common.today') }} · </template>{{ weekday }}
      </span>
      <span class="day-nav__date">{{ dayMonth }}</span>
      <span class="day-nav__extras">
        <span v-if="date > today" class="day-nav__planning">
          <AppIcon name="event_upcoming" size="0.875rem" />
          {{ $t('day.planning') }}
        </span>
        <button v-if="date !== today" type="button" class="chip clickable day-nav__today" @click="emit('go', today)">
          {{ $t('common.today') }}
        </button>
        <slot />
      </span>
    </div>

    <button type="button" class="button button-icon" :aria-label="$t('dashboard.nextDay')" @click="emit('go', shiftDate(date, 1))">
      <AppIcon name="chevron_right" />
    </button>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{ date: string }>()
const emit = defineEmits<{ go: [date: string] }>()

const { locale } = useI18n()
const today = computed(() => toLocalDateStr(new Date()))

const weekday = computed(() => formatDay(props.date, locale.value, { weekday: 'long' }))
const dayMonth = computed(() => formatDay(props.date, locale.value, {
  day: 'numeric',
  month: 'long',
  year: props.date.slice(0, 4) === today.value.slice(0, 4) ? undefined : 'numeric',
}))
</script>

<style lang="scss" scoped>
@use "~/assets/scss/variables" as *;

.day-nav {
  display: flex;
  align-items: center;
  gap: calc(#{$spacing} * 0.25);

  > .button {
    flex-shrink: 0;
  }
}

.day-nav__center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  text-align: center;
}

.day-nav__weekday {
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--secondary-text);
}

.day-nav__date {
  font-size: var(--fs-base);
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--primary-text);
}

.day-nav__extras {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.375rem 0.625rem;
  margin-top: 0.3rem;

  &:empty {
    display: none;
  }
}

.day-nav__planning {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.15rem 0.55rem;
  border: 1px dashed var(--app-accent-text);
  border-radius: var(--radius-full);
  font-size: var(--fs-xs);
  font-weight: 700;
  color: var(--app-accent-text);
}

.day-nav__today {
  font-size: var(--fs-xs);
  font-weight: 700;
}

// Desktop: the arrows stay by the date, not at the far ends of a wide column. The fixed
// width keeps them in place while paging through days.
@media (min-width: $breakpoint-desktop) {
  .day-nav {
    justify-content: center;
  }

  .day-nav__center {
    flex: 0 0 18rem;
  }
}
</style>
