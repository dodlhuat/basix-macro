/**
 * Creating a food from inside another flow (diary, scanner, recipe): the form hands the new
 * food's id back to the page it was opened from and leaves the history, so "back" never
 * leads into the finished form again.
 */
export function useFoodCreation() {
  /** Food to open the amount sheet for, set by the page that created or found it. */
  const pendingFoodId = useState<string | null>('pendingFoodId', () => null)

  function takePendingFood(): string | null {
    const id = pendingFoodId.value
    pendingFoodId.value = null
    return id
  }

  return { pendingFoodId, takePendingFood }
}
