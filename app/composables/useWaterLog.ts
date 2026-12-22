/** Adding water from any place: every addition can be undone. */
export function useWaterLog() {
  const diaryStore = useDiaryStore()
  const { offerUndo } = useUndo()
  const { t } = useI18n()

  async function addWater(amount: number, date: string): Promise<void> {
    const id = await diaryStore.addWater(amount, date)
    offerUndo(t('water.added', { n: amount }), t('water.addUndone'), () => diaryStore.deleteWater(id))
  }

  return { addWater }
}
