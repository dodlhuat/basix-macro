<template>
  <div class="page-content privacy" :class="{ 'privacy--bare': bare }">
    <PageBack :fallback="bare ? '/onboarding' : '/settings'" />
    <!-- With the app header, that one carries the h1. -->
    <h1 v-if="bare" class="privacy__title">{{ $t('privacy.title') }}</h1>
    <PrivacyContent class="privacy__content" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ title: 'privacy.title', bareForGuests: true })

// The middleware has loaded the profile. Without one there is nothing the menu could open.
const bare = !useUserStore().isOnboarded
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.privacy {
  &__title {
    margin: calc($spacing * 0.5) 0 calc($spacing * 0.25);
    font-size: var(--fs-2xl);
    font-weight: 800;
    letter-spacing: -0.02em;
  }

  &__content {
    margin-top: calc($spacing * 0.25);
  }
}
</style>
