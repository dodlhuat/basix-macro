export default defineNuxtPlugin(() => {
  closeOverlayOnBack(useRouter())
})
