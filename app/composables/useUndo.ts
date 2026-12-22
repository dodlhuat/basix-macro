interface UndoOffer {
  id: number
  message: string
  /** Shown as a toast once undone. */
  doneMessage: string
  run: () => Promise<unknown>
}

let nextId = 0

/**
 * One undo offer for the whole app, shown by <UndoBar /> in app.vue. A new offer replaces the
 * previous one. It survives navigation, so `run` must not depend on the page that made it.
 */
export function useUndo() {
  const undo = useState<UndoOffer | null>('undo', () => null)
  const { showToast } = useToast()

  function offerUndo(message: string, doneMessage: string, run: () => Promise<unknown>): void {
    undo.value = { id: ++nextId, message, doneMessage, run }
  }

  async function runUndo(): Promise<void> {
    const offer = undo.value
    if (!offer) return
    undo.value = null
    await offer.run()
    showToast(offer.doneMessage, 'info', 2000)
  }

  function dismissUndo(): void {
    undo.value = null
  }

  return { undo, offerUndo, runUndo, dismissUndo }
}
