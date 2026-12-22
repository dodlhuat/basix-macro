export function useDataExport() {
  async function exportJSON(): Promise<void> {
    const { db } = await import('../../db')
    const active = async <T extends { deleted_at?: string | null }>(table: { toArray: () => PromiseLike<T[]> }) =>
      excludeDeleted(await table.toArray())

    const payload = {
      exported_at: new Date().toISOString(),
      profile: (await db.users.toCollection().first()) ?? null,
      diary_entries: await active(db.diary_entries),
      water_entries: await active(db.water_entries),
      weight_entries: await active(db.weight_entries),
      food_items: await active(db.food_items),
      recipes: await active(db.recipes),
      recipe_ingredients: await active(db.recipe_ingredients),
      body_fat_entries: await active(db.body_fat_entries),
      activity_entries: await active(db.activity_entries),
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    triggerDownload(blob, `basixmacro-export-${today()}.json`)
  }

  async function exportCSV(): Promise<void> {
    const { db } = await import('../../db')
    const entries = excludeDeleted(await db.diary_entries.orderBy('date').toArray())

    const header = 'date,meal_type,calories,protein_g,carbs_g,fat_g,amount_g'
    const rows = entries.map(e =>
      [e.date, e.meal_type, e.calories_total.toFixed(1), e.protein_total_g.toFixed(1),
        e.carbs_total_g.toFixed(1), e.fat_total_g.toFixed(1), e.amount_g].join(','),
    )

    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    triggerDownload(blob, `basixmacro-diary-${today()}.csv`)
  }

  function triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  function today(): string {
    return toLocalDateStr(new Date())
  }

  return { exportJSON, exportCSV }
}
