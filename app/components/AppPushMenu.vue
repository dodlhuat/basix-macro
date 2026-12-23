<template>
  <nav class="push-menu">
    <div class="push-menu-brand" aria-hidden="true">
      <span class="push-menu-brand-thin">basix</span><span class="push-menu-brand-bold">macro</span>
    </div>

    <div class="push-menu-panel is-active" data-level="0">
      <ul>
        <li v-for="entry in items" :key="entry.to" :class="{ 'push-menu-group': entry.group }">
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

const item = (to: string, icon: string, label: string, section = to) => ({ to, icon, label: `nav.${label}`, section, group: false })
/** Starts a new block: some space above, no line. */
const group = (entry: ReturnType<typeof item>) => ({ ...entry, group: true })
const items = [
  item('/', 'home', 'dashboard'),
  item(`/diary/${today}`, 'book', 'diary', '/diary'),
  group(item('/food', 'nutrition', 'food')),
  item('/recipes', 'menu_book', 'recipes'),
  group(item('/history', 'bar_chart', 'statistics')),
  item('/weight', 'monitor_weight', 'weight'),
  item('/body-fat', 'straighten', 'bodyFat'),
  item('/activity', 'directions_run', 'activity'),
  group(item('/settings', 'settings', 'settings')),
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

// The menu surface is Basix --primary-dark, which is dark in BOTH themes
// (#1A1B1F light / #0C0C0E dark), so text/lines drawn on it are deliberately
// theme-independent light-on-dark: --on-accent (always #FFF) at fixed alphas.
// Contrast: 60% -> 7.0:1 text, 35% -> >=3:1 separator (see sidebar border).
$brand-height: 3.75rem;

.push-menu {
  background: var(--primary-dark);
}

// The list scrolls below the wordmark, never under it.
.push-menu-panel {
  top: calc(#{$brand-height} + env(safe-area-inset-top, 0px));

  &[data-level="0"] > ul {
    padding: calc($spacing * 0.25) 0 calc($spacing + env(safe-area-inset-bottom, 0px));
  }
}

.push-menu-brand {
  display: flex;
  align-items: center;
  height: calc(#{$brand-height} + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) calc($spacing * 1.5) 0;
  font-size: var(--fs-lg);
  letter-spacing: -0.035em;
  color: var(--on-accent);
}

.push-menu-brand-thin {
  font-weight: 200;
  opacity: 0.6; // >= 6:1 on the menu surface in both themes
}

.push-menu-brand-bold {
  font-weight: 700;
  margin-left: 0.15em;
}

// Inset rounded rows in normal case; grouped by space instead of lines.
.push-menu-item {
  gap: 0.75rem;
  width: auto;
  min-height: 2.75rem;
  margin: 0 calc($spacing * 0.75);
  padding: calc($spacing * 0.5) calc($spacing * 0.75);
  border-radius: var(--app-control-radius);
  color: color-mix(in srgb, var(--on-accent) 82%, transparent);
  font-size: var(--fs-base);
  letter-spacing: 0;
  text-transform: none;
  transition: background-color $duration-fast $ease-standard, color $duration-fast $ease-standard;

  &[aria-current] {
    background: color-mix(in srgb, var(--accent-color) 45%, transparent);
    color: var(--on-accent);
    font-weight: 600;
  }
}

// Basix draws a line between neighbours; its selector needs this much to override.
.push-menu li + li .push-menu-item {
  border-top: 0;
}

li + li {
  margin-top: 2px;
}

li.push-menu-group {
  margin-top: $spacing;
}

.push-menu-section-label {
  padding: calc($spacing * 1.25) calc($spacing * 1.5) calc($spacing * 0.375);
  pointer-events: none;

  .push-menu-panel-title {
    color: color-mix(in srgb, var(--on-accent) 60%, transparent);
    font-size: var(--fs-xs);
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
  }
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
}
</style>
