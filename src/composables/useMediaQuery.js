import { ref, onMounted, onBeforeUnmount } from 'vue'

export const useMediaQuery = (query) => {
  const matches = ref(
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  )
  let mq = null

  const update = (e) => {
    matches.value = e.matches
  }

  onMounted(() => {
    mq = window.matchMedia(query)
    matches.value = mq.matches
    mq.addEventListener('change', update)
  })

  onBeforeUnmount(() => {
    if (mq) mq.removeEventListener('change', update)
  })

  return matches
}
