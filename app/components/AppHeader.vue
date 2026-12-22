<template>
  <header class="main-header">
    <div>
      <div class="navigation-controls">
        <!-- Input precedes the label so Basix's `input:focus-visible + label` ring applies -->
        <input id="push-menu-toggle" type="checkbox" @change="toggle" >
        <label for="push-menu-toggle" :aria-label="$t('nav.openMenu')">
          <AppIcon name="menu" size="1.5rem" />
        </label>
      </div>
    </div>
    <div>
      <div class="wordmark">
        <span class="wordmark-thin">basix</span><span class="wordmark-bold">macro</span>
      </div>
    </div>
    <div class="last">
      <SyncStatusIndicator />
    </div>
  </header>
</template>

<script setup lang="ts">
const { toggle } = usePushMenu()
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

.wordmark {
  font-family: 'Outfit', sans-serif;
  font-size: var(--fs-lg);
  line-height: 1;
  letter-spacing: -0.035em;
  color: var(--primary-text);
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
.main-header {
  height: var(--app-header-height);
  padding-top: env(safe-area-inset-top, 0px);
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

  .navigation-controls {
    display: none;
  }

  .wordmark {
    font-size: var(--fs-xl);
    margin-left: calc($spacing * 1.5);
  }
}
</style>
