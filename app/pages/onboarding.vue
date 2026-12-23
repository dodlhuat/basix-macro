<template>
  <div class="onboarding">
    <div class="onboarding__header">
      <h1 class="onboarding__title">BasixMacro</h1>
      <p class="onboarding__subtitle">
        {{ $t(currentStep === 0 && !authStore.isAuthenticated ? 'onboarding.promise' : 'onboarding.subtitle') }}
      </p>
      <!-- Admin-created accounts have no profile yet: say that the login worked. -->
      <div v-if="authStore.isAuthenticated" class="alert alert-info onboarding__session" role="status">
        <strong class="onboarding__session-user">{{ $t('onboarding.signedInAs', { email: authStore.user?.email }) }}</strong>
        <p class="onboarding__session-text">{{ $t('onboarding.noProfileYet') }}</p>
        <button
          type="button"
          class="button button-outline button-sm onboarding__session-logout"
          @click="authStore.logout()"
        >{{ $t('settings.account.logoutButton') }}</button>
      </div>
      <p v-else class="onboarding__account-hint">
        {{ $t('onboarding.hasAccount') }}
        <NuxtLink to="/login" class="onboarding__account-link">{{ $t('onboarding.hasAccountLink') }}</NuxtLink>
      </p>
      <p v-if="currentStep === 0" class="onboarding__privacy">
        <PrivacyLink />
      </p>
    </div>

    <!-- Stepper: managed via Vue :class, no vanilla JS -->
    <div class="stepper">
      <template v-for="(label, i) in $tm('onboarding.steps') as string[]" :key="i">
        <div class="stepper-step" :class="{ active: currentStep === i, completed: currentStep > i }">
          <div class="stepper-indicator">
            <AppIcon v-if="currentStep > i" name="check" size="1rem" class="stepper-check" />
            <template v-else>{{ i + 1 }}</template>
          </div>
          <div class="stepper-label"><span class="stepper-title">{{ $rt(label) }}</span></div>
        </div>
        <div v-if="i < 3" class="stepper-connector" :class="{ completed: currentStep > i }" />
      </template>
    </div>

    <div class="onboarding__content">

      <!-- Step 1: Name -->
      <div v-show="currentStep === 0" class="onboarding__step">
        <h2>{{ $t('onboarding.step1Title') }}</h2>
        <div class="form-group">
          <label for="name">{{ $t('profile.name') }}</label>
          <input
            id="name"
            v-model="form.name"
            type="text"
            enterkeyhint="next"
            :placeholder="$t('onboarding.namePlaceholder')"
            autocomplete="given-name"
            :aria-invalid="!!errors.name"
            :aria-describedby="errors.name ? 'name-error' : undefined"
            @keyup.enter="tryNext"
          >
          <p v-if="errors.name" id="name-error" class="onboarding__error" role="alert">{{ errors.name }}</p>
        </div>
      </div>

      <!-- Step 2: Physical data -->
      <div v-show="currentStep === 1" class="onboarding__step">
        <h2>{{ $t('onboarding.step2Title') }}</h2>

        <div class="form-group">
          <label id="gender-label">{{ $t('profile.gender') }}</label>
          <div class="chips" role="group" aria-labelledby="gender-label">
            <button
              v-for="g in genderOptions"
              :key="g.value"
              type="button"
              class="chip clickable"
              :class="{ 'selected': form.gender === g.value }"
              :aria-pressed="form.gender === g.value"
              @click="form.gender = g.value"
            >{{ g.label }}</button>
          </div>
        </div>

        <div class="onboarding__row">
          <div class="form-group">
            <label for="age">{{ $t('profile.age') }}</label>
            <input id="age" v-model.number="form.age" type="number" inputmode="numeric" enterkeyhint="next" min="10" max="100" :placeholder="$t('onboarding.agePlaceholder')" :aria-invalid="!!errors.age" :aria-describedby="errors.age ? 'age-error' : undefined" >
            <p v-if="errors.age" id="age-error" class="onboarding__error" role="alert">{{ errors.age }}</p>
          </div>
          <div class="form-group">
            <label for="height">{{ $t('profile.height') }}</label>
            <div class="input-group">
              <input id="height" v-model.number="form.height_cm" type="number" inputmode="numeric" enterkeyhint="next" min="100" max="250" :aria-invalid="!!errors.height" :aria-describedby="errors.height ? 'height-error' : undefined" >
              <span class="input-addon">cm</span>
            </div>
            <p v-if="errors.height" id="height-error" class="onboarding__error" role="alert">{{ errors.height }}</p>
          </div>
        </div>

        <div class="form-group">
          <label for="weight">{{ $t('profile.weight') }}</label>
          <div class="input-group">
            <input id="weight" v-model.number="form.weight_kg" type="number" inputmode="decimal" enterkeyhint="done" min="30" max="300" step="0.1" :aria-invalid="!!errors.weight" :aria-describedby="errors.weight ? 'weight-error' : undefined" >
            <span class="input-addon">kg</span>
          </div>
          <p v-if="errors.weight" id="weight-error" class="onboarding__error" role="alert">{{ errors.weight }}</p>
        </div>
      </div>

      <!-- Step 3: Activity level -->
      <div v-show="currentStep === 2" class="onboarding__step">
        <h2>{{ $t('onboarding.step3Title') }}</h2>
        <div class="onboarding__activity-list">
          <button
            v-for="a in activityOptions"
            :key="a.value"
            type="button"
            class="onboarding__activity-card"
            :class="{ 'onboarding__activity-card--active': form.activity_level === a.value }"
            :aria-pressed="form.activity_level === a.value"
            @click="form.activity_level = a.value"
          >
            <span class="onboarding__activity-icon">
              <AppIcon :name="a.icon" size="1.125rem" />
            </span>
            <span class="onboarding__activity-text">
              <strong>{{ a.label }}</strong>
              <span>{{ a.desc }}</span>
            </span>
            <span class="onboarding__activity-bars" aria-hidden="true">
              <span/><span/><span/><span/><span/>
            </span>
          </button>
        </div>
      </div>

      <!-- Step 4: Goal + Result -->
      <div v-show="currentStep === 3" class="onboarding__step">
        <h2>{{ $t('onboarding.step4Title') }}</h2>
        <div class="goal-options">
          <button
            v-for="g in goalOptions"
            :key="g.value"
            type="button"
            class="goal-option"
            :class="{ 'goal-option--selected': form.goal === g.value }"
            :aria-pressed="form.goal === g.value"
            @click="form.goal = g.value"
          >
            <span class="goal-option__label">
              {{ g.label }}
              <span v-if="g.term" class="goal-option__term">{{ g.term }}</span>
            </span>
            <div class="goal-option__desc-wrap">
              <span class="goal-option__desc">{{ g.desc }}</span>
            </div>
          </button>
        </div>

        <div v-if="calculatedMacros" class="onboarding__result app-card">
          <p class="onboarding__result-title">{{ $t('onboarding.yourDailyNeeds') }}</p>
          <div class="onboarding__result-calories">
            <span class="onboarding__result-value">{{ calculatedMacros.calories }}</span>
            <span class="onboarding__result-unit">kcal</span>
          </div>

          <div class="form-group">
            <label for="calorie-override">{{ $t('onboarding.adjustCalorieGoal') }}</label>
            <div class="input-group">
              <input
                id="calorie-override"
                v-model.number="calorieOverride"
                type="number"
                inputmode="numeric"
                enterkeyhint="done"
                min="1200"
                max="6000"
                step="50"
              >
              <span class="input-addon">kcal</span>
            </div>
          </div>

          <div class="onboarding__macros">
            <div class="onboarding__macro">
              <span class="onboarding__macro-value">{{ formatUnit(finalMacros.protein_g, 'g', locale) }}</span>
              <span class="onboarding__macro-label">{{ $t('common.protein') }}</span>
            </div>
            <div class="onboarding__macro">
              <span class="onboarding__macro-value">{{ formatUnit(finalMacros.carbs_g, 'g', locale) }}</span>
              <span class="onboarding__macro-label">{{ $t('common.carbs') }}</span>
            </div>
            <div class="onboarding__macro">
              <span class="onboarding__macro-value">{{ formatUnit(finalMacros.fat_g, 'g', locale) }}</span>
              <span class="onboarding__macro-label">{{ $t('common.fat') }}</span>
            </div>
          </div>
        </div>

        <!-- Adaptive calorie toggle -->
        <div class="onboarding__adaptive app-card">
          <div class="onboarding__adaptive-text">
            <p id="adaptive-title" class="onboarding__adaptive-title">{{ $t('onboarding.adaptiveTitle') }}</p>
            <p class="onboarding__adaptive-desc">{{ $t('onboarding.adaptiveDesc') }}</p>
          </div>
          <div class="switch">
            <input id="adaptive-toggle" v-model="form.adaptive_calories_enabled" type="checkbox" role="switch" aria-labelledby="adaptive-title" >
            <label for="adaptive-toggle"/>
          </div>
        </div>
      </div>

    </div>

    <!-- Navigation buttons -->
    <div class="onboarding__nav">
      <button
        v-if="!isFirst"
        type="button"
        class="button button-outline"
        @click="goBack"
      >{{ $t('common.back') }}</button>
      <button
        v-if="!isLast"
        type="button"
        class="button button-primary"
        @click="tryNext"
      >{{ $t('common.next') }}</button>
      <button
        v-if="isLast"
        type="button"
        class="button button-primary"
        :class="{ 'is-loading': saving }"
        :disabled="saving"
        @click="finish"
      >{{ $t('common.start') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { v4 as uuidv4 } from 'uuid'

definePageMeta({ layout: false })

const { calculate, calcMacros } = useCalorieCalculator()
const userStore = useUserStore()
const weightStore = useWeightStore()
const authStore = useAuthStore()
const syncStore = useSyncStore()
const router = useRouter()
const { t, locale } = useI18n()

const STEPS = 4
const { currentStep, isFirst, isLast, next, prev } = useStepper(STEPS)

// `/onboarding` is in the global middleware's SKIP_PATHS (it has to be, otherwise
// the middleware would redirect a not-yet-onboarded visitor here in an infinite
// loop), which means the middleware never checks isOnboarded for this route —
// landing here (browser back, the login page's back button, a stale bookmark)
// after already being onboarded would otherwise just show the wizard again
// instead of bouncing to the dashboard like every other already-onboarded route.
onMounted(async () => {
  if (!userStore.isOnboarded) {
    await userStore.loadUser()
  }
  if (userStore.isOnboarded) {
    await router.replace('/')
  }
})

const saving = ref(false)
const errors = reactive({ name: '', age: '', height: '', weight: '' })

const form = reactive({
  name: '',
  gender: 'male' as 'male' | 'female' | 'other',
  age: null as number | null,
  height_cm: null as number | null,
  weight_kg: null as number | null,
  activity_level: 'moderate' as 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active',
  goal: 'maintain' as 'cut' | 'light_cut' | 'maintain' | 'lean_bulk' | 'bulk',
  adaptive_calories_enabled: false,
})

const genderOptions = computed(() => [
  { value: 'male' as const, label: t('profile.male') },
  { value: 'female' as const, label: t('profile.female') },
  { value: 'other' as const, label: t('profile.other') },
])

const activityOptions = computed(() => [
  { value: 'sedentary' as const,   label: t('profile.activity.sedentary'), desc: t('profile.activityDesc.sedentary'), icon: 'chair' },
  { value: 'light' as const,       label: t('profile.activity.light'),     desc: t('profile.activityDesc.light'),     icon: 'directions_walk' },
  { value: 'moderate' as const,    label: t('profile.activity.moderate'),  desc: t('profile.activityDesc.moderate'),  icon: 'directions_run' },
  { value: 'active' as const,      label: t('profile.activity.active'),    desc: t('profile.activityDesc.active'),    icon: 'fitness_center' },
  { value: 'very_active' as const, label: t('profile.activity.veryActive'),desc: t('profile.activityDesc.veryActive'),icon: 'sports' },
])

const goalOptions = computed(() => [
  { value: 'cut' as const,       label: t('profile.goals.cut'),      desc: t('profile.goalDesc.cut'), term: t('profile.goalTerms.cut') },
  { value: 'light_cut' as const, label: t('profile.goals.lightCut'), desc: t('profile.goalDesc.lightCut'), term: t('profile.goalTerms.lightCut') },
  { value: 'maintain' as const,  label: t('profile.goals.maintain'), desc: t('profile.goalDesc.maintain') },
  { value: 'lean_bulk' as const, label: t('profile.goals.leanBulk'), desc: t('profile.goalDesc.leanBulk'), term: t('profile.goalTerms.leanBulk') },
  { value: 'bulk' as const,      label: t('profile.goals.bulk'),     desc: t('profile.goalDesc.bulk'), term: t('profile.goalTerms.bulk') },
])

const calculatedMacros = computed(() => {
  if (!form.age || !form.height_cm || !form.weight_kg) return null
  return calculate(form.weight_kg, form.height_cm, form.age, form.gender, form.activity_level, form.goal)
})

const calorieOverride = ref<number | null>(null)

watch(calculatedMacros, (val) => {
  if (val) calorieOverride.value = val.calories
})

const finalMacros = computed(() => {
  const cal = calorieOverride.value ?? calculatedMacros.value?.calories ?? 2000
  return calcMacros(cal)
})

function clearErrors() {
  errors.name = ''
  errors.age = ''
  errors.height = ''
  errors.weight = ''
}

const outside = (value: number | null, min: number, max: number) => !value || value < min || value > max

function validateStep(): boolean {
  clearErrors()
  if (currentStep.value === 0 && !form.name.trim()) errors.name = t('onboarding.errorName')
  if (currentStep.value === 1) {
    if (outside(form.age, 10, 100)) errors.age = t('onboarding.errorAge')
    if (outside(form.height_cm, 100, 250)) errors.height = t('onboarding.errorHeight')
    if (outside(form.weight_kg, 30, 300)) errors.weight = t('onboarding.errorWeight')
  }
  const wrong = (['name', 'age', 'height', 'weight'] as const).find(field => errors[field])
  if (wrong) nextTick(() => document.getElementById(wrong)?.focus())
  return !wrong
}

function tryNext() {
  if (!validateStep()) return
  next()
}

function goBack() {
  clearErrors()
  prev()
}

async function finish() {
  if (!validateStep()) return
  if (!form.age || !form.height_cm || !form.weight_kg) return

  saving.value = true
  const macros = finalMacros.value
  const now = new Date().toISOString()

  await userStore.saveUser({
    id: uuidv4(),
    name: form.name.trim(),
    age: form.age,
    gender: form.gender,
    height_cm: form.height_cm,
    weight_kg: form.weight_kg,
    activity_level: form.activity_level,
    goal: form.goal,
    calorie_goal: macros.calories,
    protein_goal_g: macros.protein_g,
    carbs_goal_g: macros.carbs_g,
    fat_goal_g: macros.fat_g,
    unit_system: 'metric',
    water_goal_ml: 2000,
    dark_mode: false,
    adaptive_calories_enabled: form.adaptive_calories_enabled,
    created_at: now,
    updated_at: now,
    sync_status: 'local',
  })

  const today = toLocalDateStr(new Date())
  await weightStore.addEntry(form.weight_kg, today)

  // Upload right away: until the account has a profile, every other device ends up here too.
  if (authStore.isAuthenticated) void syncStore.syncNow()

  await router.replace('/')
}

</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;
@use "~/assets/scss/variables" as *;

.onboarding {
  display: flex;
  flex-direction: column;
  max-width: $app-max-width;
  margin: 0 auto;
  padding: calc($spacing * 2) $spacing 0;
  gap: calc($spacing * 1.5);

  // Stepper flow stays a single centered column even on wide viewports —
  // just a wider one, matching the other auth-adjacent screens.
  @media (min-width: $breakpoint-tablet) {
    max-width: 34rem;
  }

  &__header {
    text-align: center;
    flex-shrink: 0;
  }

  &__privacy {
    margin: 0;
    font-size: var(--fs-sm);

    // A link on its own line needs the full touch height.
    :deep(.privacy-link) {
      display: inline-block;
      padding: calc($spacing * 0.75) $spacing;
      font-weight: 500;
      color: var(--secondary-text);
    }
  }

  &__title {
    font-size: var(--fs-3xl);
    font-weight: 800;
    letter-spacing: -0.03em;
    margin: 0 0 calc($spacing * 0.25);
  }

  &__subtitle {
    color: var(--secondary-text);
    margin: 0;
  }

  &__account-hint {
    color: var(--secondary-text);
    font-size: var(--fs-sm);
    margin: calc($spacing * 0.5) 0 0;
  }

  &__account-link {
    color: var(--app-accent-text);
    font-weight: 600;
    text-decoration: none;
    margin-left: 0.25em;

    &:active {
      opacity: 0.7;
    }
  }

  &__session {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: calc($spacing * 0.375);
    margin-top: $spacing;
    text-align: left;
    font-size: var(--fs-sm);
    line-height: 1.45;
  }

  &__session-user {
    max-width: 100%;
    overflow-wrap: anywhere;
  }

  &__session-text {
    margin: 0;
    font-size: inherit;
    line-height: inherit;
  }

  &__session-logout {
    min-height: 2.75rem;
    margin: calc($spacing * 0.25) 0 0;
  }

  .stepper {
    flex-shrink: 0;

    &-check {
      fill: currentColor;
      animation: stepper-check-in 0.3s ease-out both;
    }
  }

  @keyframes stepper-check-in {
    from { transform: scale(0.5); opacity: 0; }
    60%  { transform: scale(1.2); }
    to   { transform: scale(1); opacity: 1; }
  }

  &__content {
    padding-bottom: $spacing;
  }

  &__step {
    display: flex;
    flex-direction: column;
    gap: $spacing;

    h2 {
      font-size: var(--fs-xl);
      font-weight: 700;
      margin: 0 0 calc($spacing * 0.25);
    }
  }

  &__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $spacing;
  }

  &__error {
    color: var(--error);
    font-size: var(--fs-base-sm);
    margin: 0;
  }

  &__activity-list {
    display: flex;
    flex-direction: column;
    gap: calc($spacing * 0.375);
  }

  &__activity-icon {
    flex-shrink: 0;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: var(--app-control-radius);
    background: var(--app-inset-bg);
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background $duration-slow $ease-standard;

    .app-icon {
      color: var(--secondary-text);
      transition: color $duration-slow $ease-standard, transform 0.35s $ease-spring;
    }
  }

  &__activity-text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;

    strong {
      font-size: var(--fs-base-sm);
      font-weight: 600;
      color: var(--primary-text);
      transition: color $duration-base $ease-standard;
    }

    span {
      font-size: var(--fs-xs);
      color: var(--secondary-text);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
  }

  &__activity-bars {
    display: flex;
    align-items: flex-end;
    gap: 2px;
    height: 1rem;
    flex-shrink: 0;

    span {
      display: block;
      width: 3px;
      border-radius: 2px;
      background: var(--divider);
      transition: background $duration-base $ease-standard;

      &:nth-child(1) { height: 20%; }
      &:nth-child(2) { height: 40%; }
      &:nth-child(3) { height: 60%; }
      &:nth-child(4) { height: 80%; }
      &:nth-child(5) { height: 100%; }
    }
  }

  &__activity-card {
    position: relative;
    display: flex;
    align-items: center;
    gap: calc($spacing * 0.75);
    padding: calc($spacing * 0.65) calc($spacing * 0.75);
    border-radius: var(--app-card-radius);
    border: 1px solid var(--app-card-border);
    background: var(--app-card-bg);
    cursor: pointer;
    text-align: left;
    width: 100%;
    color: inherit;
    overflow: hidden;
    -webkit-tap-highlight-color: transparent;
    transition: transform $duration-fast $ease-standard, box-shadow $duration-base $ease-standard, background $duration-base $ease-standard;

    /* Left accent rail — springs in on selection */
    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 3px;
      border-radius: 0 2px 2px 0;
      background: var(--accent-color);
      transform: scaleY(0);
      transform-origin: center;
      transition: transform 0.35s $ease-spring;
    }

    // Not the Basix button fill: the description would fall below 4.5:1 on it.
    &:hover:not(:disabled) {
      background: var(--app-card-bg);
    }

    &:active {
      transform: scale(0.985);
    }

    /* Intensity indicator: first n bars lit per activity tier */
    &:nth-child(1) .onboarding__activity-bars span:nth-child(-n+1) { background: var(--accent-color-lighten); }
    &:nth-child(2) .onboarding__activity-bars span:nth-child(-n+2) { background: var(--accent-color-lighten); }
    &:nth-child(3) .onboarding__activity-bars span:nth-child(-n+3) { background: var(--accent-color-lighten); }
    &:nth-child(4) .onboarding__activity-bars span:nth-child(-n+4) { background: var(--accent-color-lighten); }
    &:nth-child(5) .onboarding__activity-bars span:nth-child(-n+5) { background: var(--accent-color-lighten); }

    &--active {
      border-color: var(--accent-color);
      box-shadow: 0 0 0 0.5px var(--accent-color);

      &::before {
        transform: scaleY(1);
      }

      .onboarding__activity-icon {
        background: var(--accent-color);

        .app-icon {
          color: var(--on-accent);
          transform: scale(1.15);
        }
      }

      .onboarding__activity-text strong {
        color: var(--app-accent-text);
      }

      .onboarding__activity-bars span {
        background: var(--accent-color);
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &__activity-card,
    &__activity-card::before,
    &__activity-icon,
    &__activity-icon .app-icon,
    &__activity-text strong,
    &__activity-bars span {
      transition: none;
    }
  }

  &__result {
    padding: var(--app-card-pad);
    display: flex;
    flex-direction: column;
    gap: $spacing;

    &-title {
      font-size: var(--fs-sm);
      font-weight: 600;
      color: var(--secondary-text);
      margin: 0;
    }

    &-calories {
      display: flex;
      align-items: baseline;
      gap: calc($spacing * 0.35);
    }

    &-value {
      font-size: var(--fs-4xl);
      font-weight: 800;
      letter-spacing: -0.04em;
      color: var(--app-accent-text);
    }

    &-unit {
      font-size: var(--fs-base);
      color: var(--secondary-text);
    }
  }

  &__macros {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: calc($spacing * 0.5);
  }

  &__macro {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: calc($spacing * 0.5);
    border-radius: var(--app-control-radius);
    background: var(--app-inset-bg);

    &-value {
      font-size: var(--fs-lg);
      font-weight: 700;
    }

    &-label {
      font-size: var(--fs-xs);
      color: var(--secondary-text);
    }
  }

  &__adaptive {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: $spacing;
    padding: var(--app-card-pad);
  }

  &__adaptive-text {
    flex: 1;
    min-width: 0;
  }

  &__adaptive-title {
    font-size: var(--fs-base-sm);
    font-weight: 600;
    margin: 0 0 4px;
    color: var(--primary-text);
  }

  &__adaptive-desc {
    font-size: var(--fs-xs);
    color: var(--secondary-text);
    line-height: 1.45;
    margin: 0;
  }

  &__nav {
    display: flex;
    gap: $spacing;
    justify-content: flex-end;
    position: sticky;
    bottom: 0;
    background: var(--app-page-bg);
    padding: calc($spacing * 0.75) 0 calc($spacing * 1.5);
    border-top: 1px solid var(--divider);

    .button {
      flex: 1;
    }
  }
}

.goal-options {
  display: flex;
  flex-direction: column;
  gap: calc($spacing * 0.375);
}

.goal-option {
  display: flex;
  flex-direction: column;
  padding: calc($spacing * 0.65) calc($spacing * 0.75);
  border-radius: var(--app-control-radius);
  border: 1.5px solid var(--app-input-border);
  background: var(--primary-bg);
  cursor: pointer;
  text-align: left;
  width: 100%;
  color: inherit;
  -webkit-tap-highlight-color: transparent;
  transition: border-color $duration-base $ease-standard, background $duration-base $ease-standard, box-shadow $duration-base $ease-standard;

  &:active {
    transform: scale(0.99);
  }

  &__term {
    margin-left: 0.35em;
    font-size: var(--fs-xs);
    font-weight: 500;
    color: var(--secondary-text);
  }

  &__label {
    font-size: var(--fs-base-sm);
    font-weight: 600;
    color: var(--primary-text);
    transition: color $duration-base $ease-standard;
  }

  /* Grid-row expand trick: desc collapses to 0 height without max-height hacks */
  &__desc-wrap {
    display: grid;
    grid-template-rows: 0fr;
    margin-top: 0;
    transition: grid-template-rows $duration-slow $ease-standard, margin-top $duration-slow $ease-standard;
  }

  &__desc {
    overflow: hidden;
    min-height: 0;
    font-size: var(--fs-xs);
    color: var(--secondary-text);
    line-height: 1.4;
  }

  &--selected {
    border-color: var(--accent-color);
    background: var(--accent-color-tint);
    box-shadow: 0 0 0 0.5px var(--accent-color);

    .goal-option__label {
      color: var(--app-accent-text);
    }

    .goal-option__desc-wrap {
      grid-template-rows: 1fr;
      margin-top: 4px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .goal-option,
  .goal-option__desc-wrap {
    transition: none;
  }
}
</style>
