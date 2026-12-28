<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useSections } from '@/composables/useSections'
import { useScrollSpy } from '@/composables/useScrollSpy'

const { visibleNav } = useSections()
const navIds = computed(() => visibleNav.value.map((item) => item.id))
const activeId = useScrollSpy(navIds)

const pageProgress = ref(0)
const pulse = ref(false)
let rafId = 0
let pulseTimer = null

const CX = 104
const CY = 105
const R = 74
const START_DEG = -76
const END_DEG = 76

const polar = (deg, radius = R) => {
  const rad = ((180 - deg) * Math.PI) / 180
  return {
    x: CX + Math.cos(rad) * radius,
    y: CY - Math.sin(rad) * radius
  }
}

const arcPath = (fromDeg, toDeg) => {
  const p1 = polar(fromDeg)
  const p2 = polar(toDeg)
  return `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${R} ${R} 0 0 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
}

const fullArc = computed(() => arcPath(START_DEG, END_DEG))
const arcLength = computed(() => Math.PI * R * ((END_DEG - START_DEG) / 180))
const activeDashOffset = computed(
  () => arcLength.value * (1 - pageProgress.value)
)

const dialAngle = computed(() => {
  const deg = START_DEG + pageProgress.value * (END_DEG - START_DEG)
  return -deg
})

const ticks = computed(() => {
  const list = visibleNav.value
  const denom = Math.max(1, list.length - 1)
  return list.map((item, idx) => {
    const deg = START_DEG + (idx / denom) * (END_DEG - START_DEG)
    const pt = polar(deg)
    const lbl = polar(deg, R + 16)
    return {
      ...item,
      x: pt.x,
      y: pt.y,
      lx: lbl.x,
      ly: lbl.y
    }
  })
})

const activeTick = computed(
  () => ticks.value.find((t) => t.id === activeId.value) || ticks.value[0]
)

const update = () => {
  rafId = 0
  const max = document.documentElement.scrollHeight - window.innerHeight
  pageProgress.value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(update)
}

watch(activeId, () => {
  pulse.value = true
  if (pulseTimer) clearTimeout(pulseTimer)
  pulseTimer = setTimeout(() => {
    pulse.value = false
  }, 550)
})

onMounted(() => {
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (rafId) cancelAnimationFrame(rafId)
  if (pulseTimer) clearTimeout(pulseTimer)
})
</script>

<template>
  <aside
    class="pointer-events-none fixed right-0 top-1/2 z-0 origin-right -translate-y-1/2 scale-75 opacity-40 md:scale-100 md:opacity-55"
    aria-hidden="true"
  >
    <div class="relative h-[210px] w-[112px]">
      <span
        v-if="activeTick"
        class="hidden sm:inline-block absolute right-[104px] whitespace-nowrap rounded-lg border border-accent/30 bg-surface/85 px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-accentInk backdrop-blur transition-all duration-300"
        :class="pulse ? 'scale-105 opacity-100' : 'opacity-90'"
        :style="{ top: `${Math.round(activeTick.ly - 10)}px` }"
      >
        {{ activeTick.label }}
      </span>

      <svg width="112" height="210" viewBox="0 0 112 210" fill="none" class="overflow-visible">
        <path
          :d="fullArc"
          stroke="rgb(var(--ink) / 0.16)"
          stroke-width="2"
          stroke-linecap="round"
        />

        <path
          :d="fullArc"
          stroke="rgb(var(--accent))"
          stroke-width="2.6"
          stroke-linecap="round"
          :stroke-dasharray="arcLength"
          :stroke-dashoffset="activeDashOffset"
        />

        <g
          :transform="`rotate(${dialAngle.toFixed(2)} ${CX} ${CY})`"
          style="transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1)"
        >
          <line
            :x1="CX"
            :y1="CY"
            :x2="CX - R + 8"
            :y2="CY"
            stroke="rgb(var(--accentBright))"
            stroke-width="1.6"
            stroke-linecap="round"
            opacity="0.85"
          />
          <circle :cx="CX - R + 8" :cy="CY" r="3" fill="rgb(var(--accentBright))" />
        </g>

        <circle :cx="CX" :cy="CY" r="5" fill="rgb(var(--surface))" stroke="rgb(var(--accent))" stroke-width="2" />

        <circle
          v-for="tick in ticks"
          :key="tick.id"
          :cx="tick.x"
          :cy="tick.y"
          :r="activeId === tick.id ? 4.5 : 2.5"
          :fill="activeId === tick.id ? 'rgb(var(--accentBright))' : 'rgb(var(--ink) / 0.32)'"
          class="transition-all duration-300"
        />
      </svg>
    </div>
  </aside>
</template>
