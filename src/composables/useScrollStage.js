const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const stages = new Set()
let rafId = 0
let listening = false

const updateAll = () => {
  rafId = 0
  if (typeof window === 'undefined') return
  const scrollY = window.scrollY
  const vh = window.innerHeight || 1

  for (const entry of stages) {
    const el = entry.getEl()
    if (!el) continue
    const rect = el.getBoundingClientRect()
    const top = rect.top + scrollY
    const height = rect.height
    const scrollable = Math.max(1, height - vh)
    const rawProgress = clamp((scrollY - top) / scrollable, 0, 1)
    const enter = clamp(1 - rect.top / (vh * 0.72), 0, 1)

    entry.onUpdate({
      progress: rawProgress,
      enter,
      rect
    })
  }
}

const schedule = () => {
  if (!rafId) rafId = requestAnimationFrame(updateAll)
}

const attach = () => {
  if (listening || typeof window === 'undefined') return
  listening = true
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule, { passive: true })
}

const detachIfEmpty = () => {
  if (!listening || stages.size > 0 || typeof window === 'undefined') return
  listening = false
  window.removeEventListener('scroll', schedule)
  window.removeEventListener('resize', schedule)
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
}

export const registerScrollStage = (getEl, onUpdate) => {
  const entry = { getEl, onUpdate }
  stages.add(entry)
  attach()
  schedule()
  return () => {
    stages.delete(entry)
    detachIfEmpty()
  }
}

export const triggerScrollStageUpdate = () => schedule()

export const scrollToStageProgress = (el, targetProgress, smooth = true) => {
  if (!el || typeof window === 'undefined') return
  const vh = window.innerHeight || 1
  const top = el.getBoundingClientRect().top + window.scrollY
  const scrollable = Math.max(1, el.offsetHeight - vh)
  const y = top + scrollable * clamp(targetProgress, 0, 1)
  if (!smooth) {
    const prev = document.documentElement.style.scrollBehavior
    document.documentElement.style.scrollBehavior = 'auto'
    window.scrollTo({ top: y, behavior: 'auto' })
    document.documentElement.style.scrollBehavior = prev
    return
  }
  window.scrollTo({ top: y, behavior: 'smooth' })
}
