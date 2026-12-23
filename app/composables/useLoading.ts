/**
 * Tells "still loading" from "there is nothing", so that a page does not claim to be empty
 * before it has looked. Loading from the start; the latest of several loads decides.
 */
export function useLoading() {
  const isLoading = ref(true)
  let latest = 0

  async function track<T>(load: () => Promise<T>): Promise<T> {
    const id = ++latest
    isLoading.value = true
    try {
      return await load()
    } finally {
      if (id === latest) isLoading.value = false
    }
  }

  return { isLoading, track }
}
