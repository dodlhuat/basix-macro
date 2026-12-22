export interface DayTotal {
  date: string
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  water_ml: number
  /** Burned by activity; raises the day's goal like on the dashboard. */
  burned_kcal: number
}

export interface MacroAvg {
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
}

export interface MacroPercentages {
  protein: number
  carbs: number
  fat: number
}

/**
 * `running`: today, not judged before it is over. `on` means within ±10 % of the goal.
 */
export type DayStatus = 'empty' | 'running' | 'below' | 'on' | 'over'

export interface WeekOfDays {
  /** First and last date of the week that lie in the period. */
  from: string
  to: string
  /** Average over the finished days with entries, `null` if there are none. */
  calories: number | null
  goal: number | null
  loggedDays: number
}

const TARGET_TOLERANCE = 0.1

export function useStats() {
  function calcAverage(days: DayTotal[]): MacroAvg {
    if (!days.length) return { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 }
    const sum = days.reduce(
      (acc, d) => ({
        calories: acc.calories + d.calories,
        protein_g: acc.protein_g + d.protein_g,
        carbs_g: acc.carbs_g + d.carbs_g,
        fat_g: acc.fat_g + d.fat_g,
      }),
      { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 },
    )
    const n = days.length
    return {
      calories: Math.round(sum.calories / n),
      protein_g: Math.round(sum.protein_g / n),
      carbs_g: Math.round(sum.carbs_g / n),
      fat_g: Math.round(sum.fat_g / n),
    }
  }

  function calcMacroPercentages(protein_g: number, carbs_g: number, fat_g: number): MacroPercentages {
    const total = protein_g * 4 + carbs_g * 4 + fat_g * 9
    if (total === 0) return { protein: 0, carbs: 0, fat: 0 }
    return {
      protein: Math.round((protein_g * 4 / total) * 100),
      carbs: Math.round((carbs_g * 4 / total) * 100),
      fat: Math.round((fat_g * 9 / total) * 100),
    }
  }

  const goalOf = (day: DayTotal, calorieGoal: number) => calorieGoal + day.burned_kcal

  function dayStatus(day: DayTotal, calorieGoal: number, today: string): DayStatus {
    if (day.calories <= 0) return 'empty'
    if (day.date >= today) return 'running'
    const goal = goalOf(day, calorieGoal)
    if (day.calories < goal * (1 - TARGET_TOLERANCE)) return 'below'
    return day.calories > goal * (1 + TARGET_TOLERANCE) ? 'over' : 'on'
  }

  /** The days that averages and goals are judged by: over, and with entries. */
  function finishedDays(days: DayTotal[], today: string): DayTotal[] {
    return days.filter(d => d.calories > 0 && d.date < today)
  }

  /** "12 of 14 days on target" */
  function calcAdherence(days: DayTotal[], calorieGoal: number, today: string): { onTarget: number, total: number } {
    const finished = finishedDays(days, today)
    return {
      onTarget: finished.filter(d => dayStatus(d, calorieGoal, today) === 'on').length,
      total: finished.length,
    }
  }

  /** Averages per calendar week (from Monday), for periods with too many days for single bars. */
  function groupByWeek(days: DayTotal[], calorieGoal: number, today: string): WeekOfDays[] {
    const weeks: DayTotal[][] = []
    for (const day of days) {
      const isMonday = new Date(`${day.date}T12:00:00`).getDay() === 1
      if (isMonday || !weeks.length) weeks.push([])
      weeks.at(-1)!.push(day)
    }
    return weeks.map((week) => {
      const finished = finishedDays(week, today)
      const average = (value: (d: DayTotal) => number) =>
        finished.length ? Math.round(finished.reduce((sum, d) => sum + value(d), 0) / finished.length) : null
      return {
        from: week[0]!.date,
        to: week.at(-1)!.date,
        calories: average(d => d.calories),
        goal: average(d => goalOf(d, calorieGoal)),
        loggedDays: finished.length,
      }
    })
  }

  return { calcAverage, calcMacroPercentages, goalOf, dayStatus, finishedDays, calcAdherence, groupByWeek }
}
