import { shallowReactive } from 'vue'

/**
 * What a sub-page hands to the app header: its parent page (which puts the back arrow
 * where the menu button is), the line under the title and its own "back". Keyed by the
 * page's path, so the header only ever shows what belongs to the route it is on.
 */
export interface PageHeader {
  /** Parent page, used when there is no history to go back to. */
  fallback: string
  subtitle?: () => string
  /** Replaces the default for pages with steps of their own. */
  back?: () => void
}

const headers = shallowReactive(new Map<string, PageHeader>())

export const pageHeader = (path: string) => headers.get(path)

/** Returns the clean-up; it leaves a newer registration for the same path alone. */
export function registerPageHeader(path: string, header: PageHeader): () => void {
  headers.set(path, header)
  return () => {
    if (headers.get(path) === header) headers.delete(path)
  }
}
