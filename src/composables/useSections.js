import { computed } from 'vue'
import site from '@/data/site.json'
import ventures from '@/data/ventures.json'

export const useSections = () => {
  const isSectionVisible = (id) => {
    const cfg = site.sections[id]
    if (!cfg || !cfg.visible) return false
    if (id === 'ventures') return Array.isArray(ventures) && ventures.length > 0
    return true
  }

  const visibleNav = computed(() =>
    site.nav.filter((item) => isSectionVisible(item.id))
  )

  return { isSectionVisible, visibleNav }
}
