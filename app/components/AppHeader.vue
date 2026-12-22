<template>
  <header class="main-header">
    <div>
      <div class="navigation-controls">
        <!-- Input precedes the label so Basix's `input:focus-visible + label` ring applies -->
        <input id="push-menu-toggle" type="checkbox" :aria-label="$t('nav.openMenu')" @change="toggle" >
        <label for="push-menu-toggle">
          <AppIcon name="menu" size="1.5rem" />
        </label>
      </div>
    </div>
    <div>
      <!-- The page's only h1: the wordmark on the dashboard, the page title elsewhere.
           Pages without header (layout: false) bring their own. -->
      <template v-if="titleKey">
        <h1 v-if="route.path === '/'" class="wordmark">
          <span aria-hidden="true"><span class="wordmark-thin">basix</span><span class="wordmark-bold">macro</span></span>
          <span class="visually-hidden">{{ $t(titleKey) }}</span>
        </h1>
        <h1 v-else class="app-title">{{ $t(titleKey) }}</h1>
      </template>
    </div>
    <div class="last">
      <SyncStatusIndicator />
      <!-- Filled by <HeaderAction> of the current page -->
      <div id="header-actions" class="header-actions" />
    </div>
  </header>
</template>

<script setup lang="ts">
const { toggle } = usePushMenu()
const route = useRoute()
const titleKey = computed(() => route.meta.layout === false ? '' : route.meta.title as string | undefined)
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

.wordmark,
.app-title {
  margin: 0;
  font-size: var(--fs-lg);
  line-height: 1;
  letter-spacing: -0.035em;
  color: var(--primary-text);
}

.app-title {
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.wordmark-thin {
  font-weight: 200;
  color: var(--secondary-text);
}

.wordmark-bold {
  font-weight: 700;
}

.navigation-controls label {
  display: flex;
  align-items: center;
  justify-content: center;
  // 44x44 tap area around the 24px icon. Negative inline margins keep the
  // icon at its original x-position and the header's 3-column footprint.
  width: 2.75rem;
  height: 2.75rem;
  margin-inline: -0.625rem;
}

// The label is almost as tall as the header, so draw Basix's focus ring inside it
.navigation-controls input:focus-visible + label {
  outline-offset: -4px;
}

// The header is a fixed sibling of .push-content (see app.vue). Below the
// notch / status bar it keeps its Basix height and adds the inset on top.
// Menu, title, actions. The title takes what is left and is cut there, so it never runs
// into the menu or the buttons on the right.
.main-header {
  display: grid;
  grid-template-columns: 2.75rem minmax(0, 1fr) auto;
  gap: calc($spacing * 0.5);
  height: var(--app-header-height);
  padding: env(safe-area-inset-top, 0px) calc($spacing * 0.375) 0;

  > div {
    min-width: 0;
    margin: 0;
  }

  > div:first-child {
    justify-content: center;
  }

  > .last {
    gap: calc($spacing * 0.75);
    padding-right: calc($spacing * 0.625);
  }
}

.header-actions {
  display: flex;

  &:empty {
    display: none;
  }
}

// Basix shrinks the header to `100% - menu width` while the menu is open, which
// leaves 40px at 320px. Slide it along with the page content instead.
.main-header.pushed {
  width: 100%;
  transform: translateX($sidebar-width);
}

// ─── Desktop: persistent sidebar replaces the hamburger overlay ────────────
// The header needs no menu toggle and starts to the right of the fixed sidebar.
// `.pushed` is repeated so a leftover open state (resize without reload) cannot
// shift it.
@media (min-width: $breakpoint-desktop) {
  .main-header,
  .main-header.pushed {
    left: $sidebar-width;
    width: auto;
    transform: none;
  }

  // No menu button next to the sidebar: the title starts in its column.
  .main-header {
    grid-template-columns: 0 minmax(0, 1fr) auto;
    padding-inline: calc($spacing * 1.5) calc($spacing * 0.5);
    column-gap: 0;
  }

  .navigation-controls {
    display: none;
  }

  .wordmark,
  .app-title {
    font-size: var(--fs-xl);
  }
}
</style>
