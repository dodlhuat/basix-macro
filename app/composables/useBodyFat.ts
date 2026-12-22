export type BodyFatCategory = 'essential' | 'athlete' | 'fitness' | 'average' | 'obese'

export interface BodyFatInput {
  gender: 'male' | 'female' | 'other'
  height_cm: number
  neck_cm: number
  waist_cm: number
  hip_cm?: number
}

export interface BodyFatResult {
  value: number
  category: BodyFatCategory
}

/** The result for a set of measurements, or `null` if they cannot describe a body. */
export function calcPlausibleBodyFat(input: BodyFatInput): BodyFatResult | null {
  const { gender, height_cm, neck_cm, waist_cm, hip_cm = 0 } = input
  if (!(height_cm > 0 && neck_cm > 0 && waist_cm > 0)) return null
  if (gender !== 'male' && !(hip_cm > 0)) return null
  // The formula takes the logarithm of this difference.
  if ((gender === 'male' ? waist_cm : waist_cm + hip_cm) <= neck_cm) return null
  const result = useBodyFat().calcBodyFat(input)
  return result.value >= 0 && result.value <= 80 ? result : null
}

export function useBodyFat() {
  /**
   * US Navy body fat estimation method.
   * All measurements must be in centimetres.
   * 'other' gender uses the female formula (hip circumference required).
   */
  function calcBodyFat(input: BodyFatInput): BodyFatResult {
    const { gender, height_cm, neck_cm, waist_cm, hip_cm } = input

    let raw: number

    if (gender === 'male') {
      // US Navy formula — men
      raw =
        495 /
          (1.0324 -
            0.19077 * Math.log10(waist_cm - neck_cm) +
            0.15456 * Math.log10(height_cm)) -
        450
    }
    else {
      // US Navy formula — women / other (hip circumference required)
      const hip = hip_cm ?? 0
      raw =
        495 /
          (1.29579 -
            0.35004 * Math.log10(waist_cm + hip - neck_cm) +
            0.221 * Math.log10(height_cm)) -
        450
    }

    const value = Math.round(raw * 10) / 10

    let category: BodyFatCategory

    if (gender === 'male') {
      if (value < 6) category = 'essential'
      else if (value < 14) category = 'athlete'
      else if (value < 18) category = 'fitness'
      else if (value < 25) category = 'average'
      else category = 'obese'
    }
    else {
      if (value < 14) category = 'essential'
      else if (value < 21) category = 'athlete'
      else if (value < 25) category = 'fitness'
      else if (value < 32) category = 'average'
      else category = 'obese'
    }

    return { value, category }
  }

  return { calcBodyFat }
}
