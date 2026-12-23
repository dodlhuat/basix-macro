<template>
  <div class="page-content privacy" :class="{ 'privacy--bare': bare }">
    <!-- With the app header, that one carries "back" and the h1. -->
    <button v-if="bare" type="button" class="button button-icon privacy__back" :aria-label="$t('common.back')" @click="goBack">
      <AppIcon name="arrow_back" size="1.25rem" />
    </button>
    <h1 v-if="bare" class="privacy__title">{{ $t('privacy.title') }}</h1>
    <PrivacyContent class="privacy__content" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ title: 'privacy.title', bareForGuests: true })

// The middleware has loaded the profile. Without one there is nothing the menu could open.
const bare = !useUserStore().isOnboarded
const goBack = usePageBack('/onboarding')
if (!bare) usePageHeader({ fallback: '/settings' })
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.privacy {
  &__back {
    width: 2.75rem;
    height: 2.75rem;
    // The arrow lines up with the content's left edge.
    margin-left: -0.625rem;
  }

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
