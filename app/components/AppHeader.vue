<template>
  <header class="main-header">
    <div>
      <!-- Sub-pages have "back" here. The menu toggle stays in the DOM, hidden: Basix
           and its state belong to that element. -->
      <button
        v-if="page"
        type="button"
        class="button button-icon main-header__back"
        :aria-label="$t('common.back')"
        @click="goBack"
      >
        <AppIcon name="arrow_back" size="1.5rem" />
      </button>
      <div v-show="!page" class="navigation-controls">
        <!-- Input precedes the label so Basix's `input:focus-visible + label` ring applies -->
        <input id="push-menu-toggle" type="checkbox" :aria-label="$t('nav.openMenu')" @change="toggle" >
        <label for="push-menu-toggle">
          <AppIcon name="menu" size="1.5rem" />
        </label>
      </div>
    </div>
    <div class="main-header__titles">
      <!-- The page's only h1: the wordmark on the dashboard, the page title elsewhere.
           Pages without header (layout: false) bring their own. -->
      <template v-if="titleKey">
        <h1 v-if="route.path === '/'" class="wordmark">
          <span aria-hidden="true"><span class="wordmark-thin">basix</span><span class="wordmark-bold">macro</span></span>
          <span class="visually-hidden">{{ $t(titleKey) }}</span>
        </h1>
        <h1 v-else class="app-title">{{ $t(titleKey) }}</h1>
      </template>
      <p v-if="subtitle" class="main-header__subtitle">{{ subtitle }}</p>
    </div>
    <div class="last">
      <!-- Desktop: the page's primary action moves in here (FloatingAction.vue) -->
      <div :ref="actionsTarget" class="main-header__actions" />
      <SyncStatusIndicator />
    </div>
  </header>
</template>

<script setup lang="ts">
const { toggle } = usePushMenu()
const route = useRoute()
const router = useRouter()
const actionsTarget = useHeaderActionsTarget()
const titleKey = computed(() => route.meta.layout === false ? '' : route.meta.title as string | undefined)

const page = computed(() => pageHeader(route.path))
const subtitle = computed(() => page.value?.subtitle?.())

function goBack() {
  const { back, fallback } = page.value!
  if (back) back()
  else goToParent(router, fallback)
}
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

// Title and second line, stacked in the middle of the header.
.main-header > .main-header__titles {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;

  > * {
    max-width: 100%;
  }
}

.main-header__back {
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  color: var(--primary-text);
}

.main-header__subtitle {
  margin: 0;
  font-size: var(--fs-xs);
  font-weight: 500;
  line-height: 1.25;
  color: var(--secondary-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

// Title and second line together have to fit the header's height.
.app-title:has(+ .main-header__subtitle) {
  line-height: 1.25;
}

// The label is almost as tall as the header, so draw Basix's focus ring inside it
.navigation-controls input:focus-visible + label {
  outline-offset: -4px;
}

// The header is a fixed sibling of .push-content (see app.vue). Below the
// notch / status bar it keeps its Basix height and adds the inset on top.
.main-header__actions {
  display: contents;
}

// Menu, title, sync status. The title takes what is left and is cut there, so it never runs
// into the menu or the status on the right.
.main-header {
  background: var(--app-card-bg);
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
    padding-right: calc($spacing * 0.625);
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
    padding-inline: calc($spacing * 2) calc($spacing * 0.5); // the content's inset
    column-gap: 0;
  }

  .navigation-controls {
    display: none;
  }

  // The action ends where a full-width column does, 2rem from the edge.
  .main-header > .last {
    gap: calc($spacing * 0.75);
    padding-right: calc($spacing * 1.5);
  }

  // The quick menu's scrim lives in here and has to cover the whole window.
  .main-header:has(.quick-menu--open) {
    z-index: $z-popover;
  }

  // A sub-page puts "back" left of the title.
  .main-header:has(.main-header__back) {
    grid-template-columns: 2.75rem minmax(0, 1fr) auto;
    padding-left: calc($spacing * 0.75);
    column-gap: calc($spacing * 0.5);
  }

  .wordmark,
  .app-title {
    font-size: var(--fs-xl);
  }
}
</style>
