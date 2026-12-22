<!-- The privacy text, on its own page and in the sheet of PrivacyLink. -->
<template>
  <div class="privacy-content">
    <p class="privacy-content__updated">{{ $t('privacy.updated', { date: updated }) }}</p>
    <p class="privacy-content__intro">{{ $t('privacy.intro') }}</p>

    <section class="privacy-content__contact">
      <h2 class="privacy-content__heading">{{ $t('privacy.contact.title') }}</h2>
      <dl class="privacy-content__list">
        <template v-for="(value, field) in contact" :key="field">
          <dt>{{ $t(`privacy.contact.${field}`) }}</dt>
          <dd>
            <span v-if="!value" class="privacy-content__missing">
              <AppIcon name="warning" size="1rem" />
              {{ $t('privacy.contact.missing') }}
            </span>
            <a v-else-if="field === 'email'" :href="`mailto:${value}`">{{ value }}</a>
            <template v-else>{{ value }}</template>
          </dd>
        </template>
      </dl>
    </section>

    <section v-for="section in PRIVACY_SECTIONS" :key="section">
      <h2 class="privacy-content__heading">{{ $t(`privacy.sections.${section}.title`) }}</h2>
      <p v-for="(paragraph, i) in $tm(`privacy.sections.${section}.text`) as string[]" :key="i">{{ $rt(paragraph) }}</p>
    </section>
  </div>
</template>

<script setup lang="ts">
// Set per installation in .env
const contact = useRuntimeConfig().public.privacy
const { locale } = useI18n()

const updated = computed(() => formatDay(PRIVACY_UPDATED, locale.value, { day: 'numeric', month: 'long', year: 'numeric' }))
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.privacy-content {
  max-width: 36rem;
  font-size: var(--fs-base);
  line-height: 1.65;
  color: var(--primary-text);
  overflow-wrap: break-word;

  p {
    margin: 0 0 calc($spacing * 0.75);
  }

  &__updated {
    font-size: var(--fs-sm);
    color: var(--secondary-text);
  }

  &__intro {
    font-size: var(--fs-lg);
    line-height: 1.55;
  }

  &__heading {
    margin: calc($spacing * 1.75) 0 calc($spacing * 0.5);
    font-size: var(--fs-lg);
    font-weight: 700;
    line-height: 1.35;
    color: var(--primary-text);
  }

  &__list {
    margin: 0;

    dt {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: var(--secondary-text);
    }

    dd {
      margin: 0 0 calc($spacing * 0.625);
      padding: 0;
      color: var(--primary-text);
      overflow-wrap: anywhere;
    }

    a {
      color: var(--app-accent-text);
    }
  }

  &__missing {
    display: inline-flex;
    align-items: center;
    gap: calc($spacing * 0.375);
    padding: calc($spacing * 0.125) calc($spacing * 0.625);
    border: 1px solid currentColor;
    border-radius: var(--radius-md);
    background: var(--warning-tint);
    color: var(--app-warning-text);
    font-weight: 700;
  }
}
</style>
