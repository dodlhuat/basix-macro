<template>
  <div class="page-content">
    <PageBack fallback="/settings" />
    <div v-if="user" class="profile">
      <div class="app-card profile__section">
        <h2 class="section-title">{{ $t('profile.personal') }}</h2>

        <div class="form-group">
          <label for="name">{{ $t('profile.name') }}</label>
          <input id="name" v-model="form.name" type="text" autocomplete="given-name" enterkeyhint="next" >
        </div>

        <div class="form-group">
          <label id="gender-label">{{ $t('profile.gender') }}</label>
          <div class="chips" role="group" aria-labelledby="gender-label">
            <button
v-for="g in genderOptions" :key="g.value" type="button" class="chip clickable"
              :class="{ 'selected': form.gender === g.value }" :aria-pressed="form.gender === g.value" @click="form.gender = g.value">
              {{ g.label }}
            </button>
          </div>
        </div>

        <div class="profile__row">
          <div class="form-group">
            <label for="age">{{ $t('profile.age') }}</label>
            <input id="age" v-model.number="form.age" type="number" inputmode="numeric" enterkeyhint="next" min="10" max="100" >
          </div>
          <div class="form-group">
            <label for="height">{{ $t('profile.height') }}</label>
            <div class="input-group">
              <input id="height" v-model.number="form.height_cm" type="number" inputmode="numeric" enterkeyhint="next" min="100" max="250" >
              <span class="input-addon">cm</span>
            </div>
          </div>
        </div>

        <div class="form-group">
          <label for="weight">{{ $t('profile.weight') }}</label>
          <div class="input-group">
            <input id="weight" v-model.number="form.weight_kg" type="number" inputmode="decimal" enterkeyhint="next" min="30" max="300" step="0.1" >
            <span class="input-addon">kg</span>
          </div>
        </div>
      </div>

      <div class="app-card profile__section">
        <h2 class="section-title">{{ $t('profile.activityGoal') }}</h2>

        <div class="form-group">
          <label id="activity_level-label">{{ $t('profile.activityLevel') }}</label>
          <div class="chips" role="group" aria-labelledby="activity_level-label">
            <button
v-for="a in activityOptions" :key="a.value" type="button" class="chip clickable"
              :class="{ 'selected': form.activity_level === a.value }" :aria-pressed="form.activity_level === a.value" @click="form.activity_level = a.value">
              {{ a.label }}
            </button>
          </div>
        </div>

        <div class="form-group">
          <label id="goal-label">{{ $t('profile.goal') }}</label>
          <div class="goal-options" role="group" aria-labelledby="goal-label">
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
        </div>
      </div>

      <div class="app-card profile__section">
        <h2 class="section-title">{{ $t('profile.calorieGoal') }}</h2>
        <p class="profile__hint">{{ $t('profile.autoCalc') }}: <strong>{{ autoCalories || '—' }}&nbsp;kcal</strong></p>

        <div class="form-group">
          <label for="calorie-goal">{{ $t('profile.calorieGoalLabel') }}</label>
          <div class="input-group">
            <input id="calorie-goal" v-model.number="form.calorie_goal" type="number" inputmode="numeric" enterkeyhint="next" min="1200" max="6000" step="50" >
            <span class="input-addon">kcal</span>
          </div>
        </div>

        <button type="button" class="button button-outline" @click="resetToAuto">
          {{ $t('profile.calcAuto') }}
        </button>

        <div class="profile__macros">
          <div class="form-group">
            <label for="protein">{{ $t('common.protein') }}</label>
            <div class="input-group">
              <input id="protein" v-model.number="form.protein_goal_g" type="number" inputmode="numeric" enterkeyhint="next" min="0" >
              <span class="input-addon">g</span>
            </div>
          </div>
          <div class="form-group">
            <label for="carbs">{{ $t('common.carbs') }}</label>
            <div class="input-group">
              <input id="carbs" v-model.number="form.carbs_goal_g" type="number" inputmode="numeric" enterkeyhint="next" min="0" >
              <span class="input-addon">g</span>
            </div>
          </div>
          <div class="form-group">
            <label for="fat">{{ $t('common.fat') }}</label>
            <div class="input-group">
              <input id="fat" v-model.number="form.fat_goal_g" type="number" inputmode="numeric" enterkeyhint="done" min="0" >
              <span class="input-addon">g</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Sticks to the bottom while there is an offer, so it cannot be missed before saving. -->
      <div class="profile__footer" :class="{ 'profile__footer--offer': showOffer }">
        <div role="status" aria-live="polite">
          <Transition name="profile-offer">
            <div v-if="showOffer" class="profile__offer">
              <p class="profile__offer-text">
                <strong class="profile__offer-title">{{ $t('profile.offer.title', { kcal: autoCalories }) }}</strong>
                <span class="profile__offer-current">{{ $t('profile.offer.current', { kcal: form.calorie_goal || '—' }) }}</span>
              </p>
              <button type="button" class="button button-primary profile__offer-apply" @click="applyOffer">
                {{ $t('profile.offer.apply') }}
              </button>
            </div>
          </Transition>
          <p v-if="applied" class="profile__applied">
            {{ $t('profile.offer.applied', { kcal: form.calorie_goal }) }}
          </p>
        </div>

        <p v-if="saved" class="profile__saved">
          {{ $t('common.saved') }}
          <AppIcon name="check_circle" size="1rem" class="profile__saved-icon" />
        </p>

        <button
ref="saveButton" type="button" class="button" :class="[showOffer ? 'button-outline' : 'button-primary', { 'is-loading': saving }]"
          :disabled="saving" @click="save">
          {{ $t('common.save') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ title: 'profile.title' })

const userStore = useUserStore()
const { calculate, calcMacros } = useCalorieCalculator()
const { user } = storeToRefs(userStore)
const { t } = useI18n()

const saving = ref(false)
const saved = ref(false)

const form = reactive({
  name: '',
  gender: 'male' as 'male' | 'female' | 'other',
  age: 0,
  height_cm: 0,
  weight_kg: 0,
  activity_level: 'moderate' as 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active',
  goal: 'maintain' as 'cut' | 'light_cut' | 'maintain' | 'lean_bulk' | 'bulk',
  calorie_goal: 2000,
  protein_goal_g: 0,
  carbs_goal_g: 0,
  fat_goal_g: 0,
})

const genderOptions = computed(() => [
  { value: 'male' as const, label: t('profile.male') },
  { value: 'female' as const, label: t('profile.female') },
  { value: 'other' as const, label: t('profile.other') },
])

const activityOptions = computed(() => [
  { value: 'sedentary' as const,   label: t('profile.activity.sedentary') },
  { value: 'light' as const,       label: t('profile.activity.light') },
  { value: 'moderate' as const,    label: t('profile.activity.moderate') },
  { value: 'active' as const,      label: t('profile.activity.active') },
  { value: 'very_active' as const, label: t('profile.activity.veryActive') },
])

const goalOptions = computed(() => [
  { value: 'cut' as const,       label: t('profile.goals.cut'),      desc: t('profile.goalDesc.cut'), term: t('profile.goalTerms.cut') },
  { value: 'light_cut' as const, label: t('profile.goals.lightCut'), desc: t('profile.goalDesc.lightCut'), term: t('profile.goalTerms.lightCut') },
  { value: 'maintain' as const,  label: t('profile.goals.maintain'), desc: t('profile.goalDesc.maintain') },
  { value: 'lean_bulk' as const, label: t('profile.goals.leanBulk'), desc: t('profile.goalDesc.leanBulk'), term: t('profile.goalTerms.leanBulk') },
  { value: 'bulk' as const,      label: t('profile.goals.bulk'),     desc: t('profile.goalDesc.bulk'), term: t('profile.goalTerms.bulk') },
])

/** Calorie goal for these body data, 0 while they are incomplete or out of range. */
function calculatedCalories(data: Pick<typeof form, 'weight_kg' | 'height_cm' | 'age' | 'gender' | 'activity_level' | 'goal'>): number {
  const inRange = (value: number, min: number, max: number) => value >= min && value <= max
  if (!inRange(data.age, 10, 100) || !inRange(data.height_cm, 100, 250) || !inRange(data.weight_kg, 30, 300)) return 0
  return calculate(data.weight_kg, data.height_cm, data.age, data.gender, data.activity_level, data.goal).calories
}

const autoCalories = computed(() => calculatedCalories(form))

// Offered only once an edit changes the calculation, so a custom goal is not
// questioned just because the profile was opened. Never applied on its own.
const showOffer = computed(() =>
  !!user.value
  && autoCalories.value > 0
  && autoCalories.value !== calculatedCalories(user.value)
  && autoCalories.value !== form.calorie_goal,
)

const applied = ref(false)
const saveButton = ref<HTMLButtonElement | null>(null)

function resetToAuto() {
  if (!autoCalories.value) return
  const macros = calcMacros(autoCalories.value)
  form.calorie_goal = macros.calories
  form.protein_goal_g = macros.protein_g
  form.carbs_goal_g = macros.carbs_g
  form.fat_goal_g = macros.fat_g
}

function applyOffer() {
  resetToAuto()
  applied.value = true
  // The pressed button disappears; saving is the next step.
  nextTick(() => saveButton.value?.focus())
}

watch(autoCalories, () => { applied.value = false })

async function save() {
  if (!user.value) return
  saving.value = true
  await userStore.saveUser({
    ...user.value,
    ...form,
    updated_at: new Date().toISOString(),
    sync_status: 'dirty',
  })
  saving.value = false
  applied.value = false
  saved.value = true
  setTimeout(() => { saved.value = false }, 2000)
}

watch(user, (u) => {
  if (!u) return
  Object.assign(form, {
    name: u.name,
    gender: u.gender,
    age: u.age,
    height_cm: u.height_cm,
    weight_kg: u.weight_kg,
    activity_level: u.activity_level,
    goal: u.goal,
    calorie_goal: u.calorie_goal,
    protein_goal_g: u.protein_goal_g,
    carbs_goal_g: u.carbs_goal_g,
    fat_goal_g: u.fat_goal_g,
  })
}, { immediate: true })
</script>

<style lang="scss" scoped>
@use "@dodlhuat/basix/css/parameters" as *;

.profile {
  display: flex;
  flex-direction: column;
  gap: var(--app-card-gap);
  margin-top: $spacing;

  &__section {
    padding: var(--app-card-pad);
    display: flex;
    flex-direction: column;
    gap: var(--app-card-gap);

    > .section-title {
      margin-bottom: calc(0.4rem - var(--app-card-gap));
    }
  }

  &__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: $spacing;
  }

  &__macros {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: calc($spacing * 0.5);
  }

  &__hint {
    color: var(--secondary-text);
    font-size: var(--fs-base-sm);
    margin: 0;
  }

  &__footer {
    display: flex;
    flex-direction: column;
    gap: calc($spacing * 0.625);

    &--offer {
      position: sticky;
      bottom: 0;
      z-index: 1;
      margin-inline: -#{$spacing};
      padding: calc($spacing * 0.75) $spacing calc($spacing * 0.75 + env(safe-area-inset-bottom, 0px));
      background: var(--app-page-bg);
      border-top: 1px solid var(--divider);
    }
  }

  &__offer {
    display: flex;
    align-items: center;
    gap: calc($spacing * 0.75);
    padding: calc($spacing * 0.75);
    border: 1.5px solid var(--accent-color);
    border-radius: var(--app-card-radius);
    background: var(--accent-color-tint);
  }

  &__offer-text {
    flex: 1;
    min-width: 0;
    margin: 0;
  }

  &__offer-title {
    display: block;
    color: var(--primary-text);
    font-size: var(--fs-base);
    font-variant-numeric: tabular-nums;
  }

  &__offer-current {
    display: block;
    color: var(--secondary-text);
    font-size: var(--fs-sm);
  }

  &__offer-apply {
    flex-shrink: 0;
    min-height: 2.75rem;
  }

  &__applied {
    margin: 0;
    text-align: center;
    font-size: var(--fs-base-sm);
    font-weight: 600;
    color: var(--app-accent-text);
  }

  &__saved {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    color: var(--app-success-text);
    font-weight: 600;
    margin: 0;
  }

  &__saved-icon {
    color: var(--app-success-text);
  }
}

.profile-offer-enter-active {
  transition: opacity $duration-slow $ease-standard, transform $duration-slower $ease-out-soft;
}

.profile-offer-enter-from {
  opacity: 0;
  transform: translateY(0.75rem);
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

  // Grid-row expand trick: desc collapses to 0 height without max-height hacks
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
    white-space: break-spaces;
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
  .goal-option__desc-wrap,
  .profile-offer-enter-active {
    transition: none;
  }
}
</style>
