/** Call in a sub-page's setup, see utils/pageHeader.ts. */
export function usePageHeader(header: PageHeader) {
  onUnmounted(registerPageHeader(useRoute().path, header))
}
