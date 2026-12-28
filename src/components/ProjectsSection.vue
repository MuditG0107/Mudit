<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import projects from '@/data/projects.json'
import { triggerScrollStageUpdate } from '@/composables/useScrollStage'
import StickyStageSection from './StickyStageSection.vue'
import ProjectFlipCard from './ProjectFlipCard.vue'
import Icon from './Icon.vue'

const activeFilter = ref(site.projectFilters[0] || 'All')
const isDragging = ref(false)
let pointerDown = false
let dragPointerId = null
let startX = 0
let lastDragX = 0
let dragDistance = 0
let suppressClick = false
let snapTimer = null
let filterLockUntil = 0
let currentCp = 0
let currentScrollTo = null

const matchesFilter = (p, f) =>
  f === 'All' || (Array.isArray(p.category) && p.category.includes(f)) || p.status === f

const filterCounts = computed(() =>
  site.projectFilters.map((label) => ({
    label,
    count: projects.filter((p) => matchesFilter(p, label)).length
  }))
)

const filteredProjects = computed(() =>
  projects.filter((p) => matchesFilter(p, activeFilter.value))
)

const trackHeight = computed(() => '380vh')

const activeFloat = (cp) => cp * Math.max(0, filteredProjects.value.length - 1)

const activeIndex = (cp) => {
  const max = Math.max(0, filteredProjects.value.length - 1)
  return Math.min(max, Math.max(0, Math.round(activeFloat(cp))))
}

const syncScroll = (cp, scrollTo) => {
  currentScrollTo = scrollTo
  const prev = currentCp
  currentCp = cp
  if (performance.now() < filterLockUntil) return
  if (isDragging.value || filteredProjects.value.length <= 1 || cp <= 0.01 || cp >= 0.99) return
  if (Math.abs(cp - prev) < 0.002) return
  const direction = cp > prev ? 1 : -1
  if (snapTimer) clearTimeout(snapTimer)
  snapTimer = setTimeout(() => {
    const f = activeFloat(currentCp)
    const base = Math.round(f)
    const delta = f - base
    let targetIdx = base
    if (direction > 0 && delta > 0.14) targetIdx = base + 1
    else if (direction < 0 && delta < -0.14) targetIdx = base - 1
    const max = filteredProjects.value.length - 1
    targetIdx = Math.min(max, Math.max(0, targetIdx))
    const targetCp = max > 0 ? targetIdx / max : 0
    if (Math.abs(currentCp - targetCp) > 0.012 && currentScrollTo) {
      currentScrollTo(targetCp, true)
    }
  }, 120)
}

const cardStyle = (index, cp) => {
  const offset = index - activeFloat(cp)
  const abs = Math.abs(offset)
  const isActive = abs < 0.08
  const scale = isActive ? 1 : Math.max(0.7, 1 - abs * 0.16)
  const blur = abs < 0.12 ? 0 : Math.min(7, abs * 3.1)
  const opacity = isActive ? 1 : Math.max(0.14, 1 - abs * 0.38)
  const zIndex = Math.round(50 - abs * 10)
  return {
    transform: `translate3d(calc(-50% + ${(offset * 68).toFixed(2)}%), -50%, 0) scale(${scale.toFixed(4)})`,
    filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : undefined,
    opacity: opacity.toFixed(3),
    zIndex
  }
}

const goToIndex = (idx, scrollTo) => {
  if (snapTimer) clearTimeout(snapTimer)
  const max = Math.max(1, filteredProjects.value.length - 1)
  const clamped = Math.min(max, Math.max(0, idx))
  scrollTo(filteredProjects.value.length <= 1 ? 0 : clamped / max, true)
}

const selectFilter = async (filter, scrollTo) => {
  if (snapTimer) clearTimeout(snapTimer)
  filterLockUntil = performance.now() + 300
  activeFilter.value = filter
  await nextTick()
  if (filteredProjects.value.length > 1) {
    currentCp = 0
    scrollTo(0, false)
  }
  triggerScrollStageUpdate()
}

const onPointerDown = (e) => {
  if (e.target.closest('a,button')) return
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
  pointerDown = true
  dragPointerId = e.pointerId
  startX = e.clientX
  lastDragX = e.clientX
  dragDistance = 0
  suppressClick = false
}

const onPointerMove = (e) => {
  if (!pointerDown || e.pointerId !== dragPointerId) return
  const dx = e.clientX - lastDragX
  lastDragX = e.clientX
  dragDistance += Math.abs(dx)
  if (!isDragging.value && dragDistance > 10) {
    isDragging.value = true
    suppressClick = true
    if (e.currentTarget && e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        return
      }
    }
  }
  if (isDragging.value) {
    window.scrollBy({ top: -dx * 5.2, behavior: 'auto' })
  }
}

const onPointerUp = (e, cp, scrollTo) => {
  const wasDragging = isDragging.value
  const totalDx = e.clientX - startX
  pointerDown = false
  isDragging.value = false
  dragPointerId = null
  if (wasDragging && Math.abs(totalDx) > 36) {
    const cur = activeIndex(cp)
    goToIndex(totalDx < 0 ? cur + 1 : cur - 1, scrollTo)
  }
}

const onClickCapture = (e) => {
  if (suppressClick) {
    e.preventDefault()
    e.stopPropagation()
    suppressClick = false
  }
}

onBeforeUnmount(() => {
  if (snapTimer) clearTimeout(snapTimer)
})
</script>

<template>
  <StickyStageSection
    id="projects"
    :track-height="trackHeight"
    :has-exit="true"
    exit-direction="right"
    enter-from="bottom-right"
    :overlap-prev="true"
    :content-end="0.68"
    :exit-start="0.82"
    :z-index="3"
  >
    <template #default="{ contentProgress, scrollTo }">
      <span class="hidden">{{ syncScroll(contentProgress, scrollTo) }}</span>

      <div class="mx-auto flex w-full max-w-6xl flex-col justify-center px-4 pb-16 pt-24 sm:px-6 lg:pb-10 lg:pt-20">
        <div class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
              {{ site.sections.projects.eyebrow }}
            </p>
            <h2 class="mt-0.5 font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
              {{ site.sections.projects.title }}
            </h2>
          </div>

          <div class="liquid-glass grid w-full grid-cols-2 gap-1.5 rounded-[22px] p-1.5 sm:inline-grid sm:w-auto sm:grid-cols-4">
            <button
              v-for="item in filterCounts"
              :key="item.label"
              type="button"
              :aria-pressed="activeFilter === item.label"
              @click="selectFilter(item.label, scrollTo)"
              class="relative z-10 min-h-[40px] whitespace-nowrap rounded-2xl px-3.5 text-center text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              :class="
                activeFilter === item.label
                  ? 'bg-accent text-accentOnFill theme-shadow-sm'
                  : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
              "
            >
              {{ item.label }} ({{ item.count }})
            </button>
          </div>
        </div>

        <div
          class="relative mt-7 h-[26rem] w-full select-none overflow-hidden sm:h-[28rem]"
          :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
          style="touch-action: pan-y"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp($event, contentProgress, scrollTo)"
          @pointercancel="onPointerUp($event, contentProgress, scrollTo)"
          @click.capture="onClickCapture"
        >
          <div class="pointer-events-none absolute inset-x-2 top-1/2 z-[60] flex -translate-y-1/2 items-center justify-between sm:inset-x-4">
            <button
              type="button"
              :aria-label="site.labels.prevProject"
              :class="activeIndex(contentProgress) > 0 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
              @click.stop="goToIndex(activeIndex(contentProgress) - 1, scrollTo)"
              class="liquid-glass group inline-flex h-12 w-12 items-center justify-center rounded-2xl text-ink transition duration-200 hover:scale-110 hover:bg-accent hover:text-accentOnFill"
            >
              <Icon name="chevron-left" :size="22" class="relative z-10 transition-transform group-hover:-translate-x-0.5" />
            </button>

            <button
              type="button"
              :aria-label="site.labels.nextProject"
              :class="activeIndex(contentProgress) < filteredProjects.length - 1 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
              @click.stop="goToIndex(activeIndex(contentProgress) + 1, scrollTo)"
              class="liquid-glass group inline-flex h-12 w-12 items-center justify-center rounded-2xl text-ink transition duration-200 hover:scale-110 hover:bg-accent hover:text-accentOnFill"
            >
              <Icon name="chevron-right" :size="22" class="relative z-10 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <div
            v-for="(project, i) in filteredProjects"
            :key="`${activeFilter}-${project.id}`"
            class="absolute left-1/2 top-1/2 w-[min(86vw,440px)]"
            :style="cardStyle(i, contentProgress)"
          >
            <ProjectFlipCard
              :project="project"
              :labels="site.labels"
              :is-center="i === activeIndex(contentProgress)"
              @request-center="goToIndex(i, scrollTo)"
            />
          </div>
        </div>
      </div>
    </template>
  </StickyStageSection>
</template>
