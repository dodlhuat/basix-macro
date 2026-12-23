import { DESKTOP_QUERY } from './usePushMenu'

/** The place for page actions in the header's row, set by AppHeader. */
const target = shallowRef<HTMLElement | null>(null)

let desktop: Ref<boolean> | null = null

function desktopFlag(): Ref<boolean> {
  if (desktop) return desktop
  const query = window.matchMedia(DESKTOP_QUERY)
  const matches = ref(query.matches)
  query.addEventListener('change', (e) => { matches.value = e.matches })
  desktop = matches
  return matches
}

export function useHeaderActionsTarget() {
  return (el: unknown) => { target.value = el as HTMLElement | null }
}

/**
 * Where a page's primary action lives: in the header's row next to the sidebar, otherwise
 * on <body> (the floating button). Feed `to` to a Teleport, so that one and the same node
 * moves when the window crosses the breakpoint.
 */
export function useHeaderActions() {
  const isDesktop = desktopFlag()
  const inHeader = computed(() => isDesktop.value && !!target.value)
  const to = computed(() => (inHeader.value ? target.value! : 'body'))

  // Moving a node drops its focus: hand it back.
  watch(inHeader, async () => {
    const focused = document.activeElement as HTMLElement | null
    await nextTick()
    if (focused?.isConnected && focused !== document.activeElement) focused.focus({ preventScroll: true })
  }, { flush: 'pre' })

  return { inHeader, to }
}
