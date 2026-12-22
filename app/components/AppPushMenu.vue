<template>
  <nav class="push-menu">
    <!-- Desktop-only sidebar brand lockup — hidden on mobile, sits in the
         same reserved top gutter the overlay's ul padding-top already
         leaves empty (see .push-menu-panel[data-level="0"] > ul below). -->
    <div class="push-menu-brand" aria-hidden="true">
      <span class="push-menu-brand-thin">basix</span><span class="push-menu-brand-bold">macro</span>
    </div>

    <div class="push-menu-panel is-active" data-level="0">
      <ul>
        <li v-for="entry in items" :key="entry.to">
          <NuxtLink :to="entry.to" class="push-menu-item" :aria-current="current(entry.section)" @click="close">
            <AppIcon :name="entry.icon" size="1.25rem" />
            {{ $t(entry.label) }}
          </NuxtLink>
        </li>

        <!-- Admin-Bereich: nur für Benutzer mit role 'admin' -->
        <template v-if="authStore.isAdmin">
          <li class="push-menu-section-label" aria-hidden="true">
            <span class="push-menu-panel-title">{{ $t('nav.adminSection') }}</span>
          </li>
          <li v-for="entry in adminItems" :key="entry.to">
            <NuxtLink :to="entry.to" class="push-menu-item" :aria-current="current(entry.section)" @click="close">
              <AppIcon :name="entry.icon" size="1.25rem" />
              {{ $t(entry.label) }}
            </NuxtLink>
          </li>
        </template>
      </ul>
    </div>
  </nav>
</template>

<script setup lang="ts">
const { close } = usePushMenu()
const today = toLocalDateStr(new Date())
const authStore = useAuthStore()
const route = useRoute()

const item = (to: string, icon: string, label: string, section = to) => ({ to, icon, label: `nav.${label}`, section })
const items = [
  item('/', 'home', 'dashboard'),
  item(`/diary/${today}`, 'book', 'diary', '/diary'),
  item('/food', 'nutrition', 'food'),
  item('/recipes', 'menu_book', 'recipes'),
  item('/history', 'bar_chart', 'statistics'),
  item('/weight', 'monitor_weight', 'weight'),
  item('/body-fat', 'straighten', 'bodyFat'),
  item('/activity', 'directions_run', 'activity'),
  item('/settings', 'settings', 'settings'),
]
const adminItems = [
  item('/admin/users', 'group', 'adminUsers'),
  item('/admin/foods', 'fact_check', 'adminFoods'),
]

/** A sub-page marks its parent; every day of the diary is the diary itself. */
function current(section: string): 'page' | 'true' | undefined {
  const { path } = route
  if (path !== section && !(section !== '/' && path.startsWith(`${section}/`))) return undefined
  const isSection = path === section || (section === '/diary' && path !== '/diary/add')
  return isSection ? 'page' : 'true'
}
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

.push-menu-item {
  gap: 0.75rem;

  &[aria-current] {
    background: var(--accent-color);
    color: var(--on-accent);
    font-weight: 600;
  }
}

// The menu surface is Basix --primary-dark, which is dark in BOTH themes
// (#1A1B1F light / #0C0C0E dark), so text/lines drawn on it are deliberately
// theme-independent light-on-dark: --on-accent (always #FFF) at fixed alphas.
// Contrast: 60% -> 7.0:1 text, 35% -> >=3:1 separator (see sidebar border).
//
// Uppercase label separating regular nav from the admin-only section.
// Reuses Basix's .push-menu-panel-title text treatment (see push-menu.scss),
// just adds the padding it needs outside of a panel header context. Basix's
// own 45% white lands at 4.46:1 on the light-theme surface (< 4.5), so the
// colour is lifted to 60%.
.push-menu-section-label {
  padding: calc($spacing * 1) calc($spacing * 1.5) calc($spacing * 0.4);
  color: color-mix(in srgb, var(--on-accent) 60%, transparent);
  pointer-events: none;
}

// Brand lockup shown only inside the desktop persistent sidebar (see below).
// Hidden by default so it never affects the mobile overlay's layout/hit area.
.push-menu-brand {
  display: none;
}

// ─── Desktop: persistent sidebar instead of a slide-in overlay ─────────────
// Re-skins the exact same PushMenu DOM/JS (push-menu.scss + push-menu.js)
// used on mobile rather than introducing a second nav component — the JS
// toggle (checkbox in AppHeader) is hidden at this breakpoint so `.pushed`
// never gets applied in practice, but both variants are overridden below
// defensively (e.g. a resize from a mobile-width open menu to desktop width
// without a reload). Every selector here is scoped (carries this
// component's data-v-* attribute), which always outranks push-menu.scss's
// plain `.push-menu`/`.push-menu.pushed` selectors regardless of CSS import
// order — no !important needed.
@media (min-width: $breakpoint-desktop) {
  .push-menu,
  .push-menu.pushed {
    position: fixed;
    transform: none;
    width: $sidebar-width;
    box-shadow: none;
    // 35% -> 3.2:1 vs the dark menu surface, 3.05:1 vs the dark page
    // background (the two are only 1.04:1 apart, so the line is the edge).
    border-right: 1px solid color-mix(in srgb, var(--on-accent) 35%, transparent);
  }

  .push-menu-brand {
    display: flex;
    align-items: center;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: calc($spacing * 3.5);
    padding: 0 calc($spacing * 1.5);
    z-index: 2;
    font-family: 'Outfit', sans-serif;
    font-size: var(--fs-lg);
    letter-spacing: -0.035em;
    pointer-events: none;
  }

  .push-menu-brand-thin {
    font-weight: 200;
    opacity: 0.55; // 6.0:1 (light theme) / 6.3:1 (dark) on the menu surface
    color: var(--on-accent);
  }

  .push-menu-brand-bold {
    font-weight: 700;
    color: var(--on-accent);
    margin-left: 0.15em;
  }
}
</style>
