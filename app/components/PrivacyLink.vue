<!--
  Link to the privacy page for places with a half filled form (onboarding, sign-in). A plain
  click shows the text in a sheet, so nothing typed is lost; the address still works for
  opening it in a new tab.
-->
<template>
  <NuxtLink v-slot="{ href }" to="/privacy" custom>
    <a :href="href ?? undefined" class="privacy-link" aria-haspopup="dialog" @click="show">{{ $t('privacy.link') }}</a>
  </NuxtLink>
  <AppSheet v-if="used" :open="open" :title="$t('privacy.title')" @close="open = false">
    <!-- Focusable so that the keyboard can scroll it. -->
    <PrivacyContent tabindex="0" />
  </AppSheet>
</template>

<script setup lang="ts">
const open = ref(false)
const used = ref(false)

async function show(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return
  event.preventDefault()
  // Safari does not focus links on click; the sheet returns focus to this one.
  ;(event.currentTarget as HTMLElement).focus()
  used.value = true
  // The sheet has to be there once, closed, to slide in.
  await nextTick()
  open.value = true
}
</script>

<style lang="scss" scoped>
.privacy-link {
  font-weight: 600;
  color: var(--app-accent-text);
}
</style>
