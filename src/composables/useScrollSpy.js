import { ref, onMounted, onBeforeUnmount } from 'vue'

export const useScrollSpy = (idsRef) => {
  const activeId = ref('')
  let rafId = 0

  const update = () => {
    rafId = 0
    const ids = idsRef.value || []
    if (!ids.length) return
    const probe = window.scrollY + window.innerHeight * 0.35
    let current = ids[0]
    for (const id of ids) {
      const el = document.getElementById(id)
      if (!el) continue
      const top = el.getBoundingClientRect().top + window.scrollY
      if (top <= probe) current = id
    }
    activeId.value = current
  }

  const onScroll = () => {
    if (!rafId) rafId = requestAnimationFrame(update)
  }

  onMounted(() => {
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
  })

  onBeforeUnmount(() => {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    if (rafId) cancelAnimationFrame(rafId)
  })

  return activeId
}
