import { ref } from 'vue'

const isDark = ref(
  typeof document !== 'undefined'
    ? document.documentElement.classList.contains('dark')
    : true
)

const inkWave = ref(null)
const inkDroplets = ref([])
const fallbackWipe = ref(null)

let waveTimer = null
let dropTimer = null
let fallbackTimer = null
let flipTimer = null

const applyTheme = (dark) => {
  isDark.value = dark
  document.documentElement.classList.toggle('dark', dark)
  try {
    localStorage.setItem('theme', dark ? 'dark' : 'light')
  } catch {
    return
  }
}

const buildDroplets = (x, y, accentRgb, bgHex) => {
  const id = Date.now()
  const list = []
  const count = 16
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45
    const dist = 120 + Math.random() * Math.min(window.innerWidth, window.innerHeight) * 0.65
    const size = 18 + Math.random() * 44
    list.push({
      key: `${id}-${i}`,
      x,
      y,
      dx: `${(Math.cos(angle) * dist).toFixed(1)}px`,
      dy: `${(Math.sin(angle) * dist).toFixed(1)}px`,
      size: `${size.toFixed(0)}px`,
      scale: (0.85 + Math.random() * 0.75).toFixed(2),
      rot: `${Math.round((Math.random() - 0.5) * 260)}deg`,
      delay: `${Math.round(Math.random() * 180)}ms`,
      color: i % 3 === 0 ? bgHex : accentRgb
    })
  }
  return list
}

export const useTheme = () => {
  const toggleTheme = (event) => {
    const nextDark = !isDark.value
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || typeof window === 'undefined') {
      applyTheme(nextDark)
      return
    }

    let x = window.innerWidth - 48
    let y = window.innerHeight - 48
    if (event && typeof event.clientX === 'number' && (event.clientX || event.clientY)) {
      x = event.clientX
      y = event.clientY
    }

    const r = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    )

    document.documentElement.style.setProperty('--wipe-x', `${x}px`)
    document.documentElement.style.setProperty('--wipe-y', `${y}px`)
    document.documentElement.style.setProperty('--wipe-r', `${r}px`)

    const accentRing = nextDark ? 'rgb(184 62 18 / 0.65)' : 'rgb(99 74 232 / 0.62)'
    const accentDrop = nextDark ? 'rgb(226 96 42 / 0.92)' : 'rgb(128 106 248 / 0.92)'
    const bgColor = nextDark ? '#0A0808' : '#F6F5FD'

    if (waveTimer) clearTimeout(waveTimer)
    if (dropTimer) clearTimeout(dropTimer)

    inkWave.value = {
      id: Date.now(),
      x,
      y,
      size: r * 2.1,
      color: accentRing
    }
    inkDroplets.value = buildDroplets(x, y, accentDrop, bgColor)

    waveTimer = setTimeout(() => {
      inkWave.value = null
    }, 1820)
    dropTimer = setTimeout(() => {
      inkDroplets.value = []
    }, 1850)

    if (typeof document.startViewTransition === 'function') {
      document.startViewTransition(() => {
        applyTheme(nextDark)
      })
      return
    }

    if (fallbackTimer) clearTimeout(fallbackTimer)
    if (flipTimer) clearTimeout(flipTimer)
    fallbackWipe.value = { id: Date.now(), bg: bgColor }
    flipTimer = setTimeout(() => applyTheme(nextDark), 760)
    fallbackTimer = setTimeout(() => {
      fallbackWipe.value = null
    }, 1780)
  }

  return { isDark, inkWave, inkDroplets, fallbackWipe, toggleTheme }
}
