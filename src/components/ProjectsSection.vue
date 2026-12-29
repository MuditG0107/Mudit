<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import projects from '@/data/projects.json'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { triggerScrollStageUpdate } from '@/composables/useScrollStage'
import StickyStageSection from './StickyStageSection.vue'
import SectionTitle from './SectionTitle.vue'
import ProjectFlipCard from './ProjectFlipCard.vue'
import Icon from './Icon.vue'

const isDesktop = useMediaQuery('(min-width: 1024px)')
const activeFilter = ref(site.projectFilters[0] || 'All')
const isDragging = ref(false)
const dragVisualOffsetPx = ref(0)
let pointerDown = false
let dragPointerId = null
let startX = 0
let startY = 0
let lastX = 0
let dragStartIdx = 0
let dragDistance = 0
let gestureLocked = null
let dragLockUntil = 0
let releaseRafId = 0
let animRafId = 0
let suppressClick = false
let suppressClearTimer = null
let snapTimer = null
let filterLockUntil = 0
let currentCp = 0
let currentScrollTo = null

const cancelCardAnim = () => {
  if (animRafId) {
    cancelAnimationFrame(animRafId)
    animRafId = 0
  }
}

const matchesFilter = (p, f) =>
  f === 'All' || (Array.isArray(p.category) && p.category.includes(f)) || p.status === f

const filterCounts = computed(() =>
  site.projectFilters
    .map((label) => ({
      label,
      count: projects.filter((p) => matchesFilter(p, label)).length
    }))
    .filter((item) => item.label === 'All' || item.count > 0)
)

const filterGridClass = computed(() => {
  const n = filterCounts.value.length
  if (n <= 3) return 'grid-cols-3 sm:grid-cols-3'
  if (n === 4) return 'grid-cols-2 sm:grid-cols-4'
  return 'grid-cols-2 sm:grid-cols-5'
})

const filteredProjects = computed(() =>
  projects.filter((p) => matchesFilter(p, activeFilter.value))
)

const cardScrollVh = computed(
  () => Math.max(0, filteredProjects.value.length - 1) * (isDesktop.value ? 42 : 38)
)
const tailVh = 95
const scrollableVh = computed(() => cardScrollVh.value + tailVh)
const trackHeight = computed(() => `${100 + scrollableVh.value}${isDesktop.value ? 'vh' : 'svh'}`)
const contentEnd = computed(() =>
  filteredProjects.value.length <= 1
    ? 0.08
    : Number((cardScrollVh.value / scrollableVh.value).toFixed(3))
)
const exitStart = computed(() =>
  filteredProjects.value.length <= 1
    ? 0.34
    : Number(((cardScrollVh.value + 30) / scrollableVh.value).toFixed(3))
)

const activeFloat = (cp) => cp * Math.max(0, filteredProjects.value.length - 1)

const activeIndex = (cp) => {
  const max = Math.max(0, filteredProjects.value.length - 1)
  return Math.min(max, Math.max(0, Math.round(activeFloat(cp))))
}

const syncScroll = (cp, scrollTo) => {
  currentScrollTo = scrollTo
  const prev = currentCp
  currentCp = cp
  if (performance.now() < filterLockUntil || performance.now() < dragLockUntil) return
  if (isDragging.value || filteredProjects.value.length <= 1 || cp <= 0.01 || cp >= 0.99) return
  if (Math.abs(cp - prev) < 0.002) return
  const direction = cp > prev ? 1 : -1
  if (snapTimer) clearTimeout(snapTimer)
  const delay = isDesktop.value ? 120 : 170
  snapTimer = setTimeout(() => {
    if (performance.now() < filterLockUntil || performance.now() < dragLockUntil) return
    const f = activeFloat(currentCp)
    const base = Math.round(f)
    const delta = f - base
    let targetIdx = base
    if (direction > 0 && delta > 0.14) targetIdx = base + 1
    else if (direction < 0 && delta < -0.14) targetIdx = base - 1
    const max = filteredProjects.value.length - 1
    targetIdx = Math.min(max, Math.max(0, targetIdx))
    if (Math.abs(currentCp - (max > 0 ? targetIdx / max : 0)) > 0.012 && currentScrollTo) {
      goToIndex(targetIdx, currentScrollTo)
    }
  }, delay)
}

const cardStyle = (index, cp) => {
  const dragShift = dragVisualOffsetPx.value / 340
  const offset = index - (activeFloat(cp) - dragShift)
  const abs = Math.abs(offset)
  const isActive = abs < 0.08
  const spread = isDesktop.value ? 68 : 92
  const scale = isActive ? 1 : Math.max(isDesktop.value ? 0.7 : 0.76, 1 - abs * (isDesktop.value ? 0.16 : 0.2))
  const blur = abs < 0.14 ? 0 : Math.min(7, abs * 3.1)
  const opacity = isActive ? 1 : Math.max(0.16, 1 - abs * 0.4)
  const zIndex = Math.round(50 - abs * 10)
  return {
    transform: `translate3d(calc(-50% + ${(offset * spread).toFixed(2)}%), -50%, 0) scale(${scale.toFixed(4)})`,
    filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : undefined,
    opacity: opacity.toFixed(3),
    zIndex
  }
}

const animateCardScroll = (fromFloat, targetIdx, scrollTo) => {
  cancelCardAnim()
  if (snapTimer) clearTimeout(snapTimer)
  dragLockUntil = performance.now() + 420
  const max = filteredProjects.value.length - 1
  if (max <= 0) {
    dragVisualOffsetPx.value = 0
    return
  }
  const clampedTarget = Math.min(max, Math.max(0, targetIdx))
  const clampedFrom = Math.min(max, Math.max(0, fromFloat))
  dragVisualOffsetPx.value = 0
  scrollTo(clampedFrom / max, false)
  triggerScrollStageUpdate()
  const dist = clampedTarget - clampedFrom
  if (Math.abs(dist) < 0.004) {
    scrollTo(clampedTarget / max, false)
    triggerScrollStageUpdate()
    return
  }
  const durationMs = 340
  const startedAt = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - startedAt) / durationMs)
    const eased = 1 - Math.pow(1 - t, 3)
    const cur = clampedFrom + dist * eased
    scrollTo(cur / max, false)
    triggerScrollStageUpdate()
    if (t < 1) {
      animRafId = requestAnimationFrame(step)
    } else {
      animRafId = 0
    }
  }
  animRafId = requestAnimationFrame(step)
}

const goToIndex = (idx, scrollTo, fromFloatOverride = null) => {
  animateCardScroll(fromFloatOverride ?? activeFloat(currentCp), idx, scrollTo)
}

const selectFilter = async (filter, scrollTo) => {
  if (snapTimer) clearTimeout(snapTimer)
  cancelCardAnim()
  if (releaseRafId) {
    cancelAnimationFrame(releaseRafId)
    releaseRafId = 0
  }
  dragVisualOffsetPx.value = 0
  filterLockUntil = performance.now() + 450
  activeFilter.value = filter
  await nextTick()
  if (scrollTo) {
    currentCp = 0
    scrollTo(0, false)
  }
  triggerScrollStageUpdate()
}

const tweenOffsetToZero = (durationMs = 170) => {
  if (releaseRafId) {
    cancelAnimationFrame(releaseRafId)
    releaseRafId = 0
  }
  const from = dragVisualOffsetPx.value
  if (Math.abs(from) < 0.5) {
    dragVisualOffsetPx.value = 0
    return
  }
  const startedAt = performance.now()
  const step = (now) => {
    const t = Math.min(1, (now - startedAt) / durationMs)
    const eased = 1 - (1 - t) * (1 - t) * (1 - t)
    dragVisualOffsetPx.value = from * (1 - eased)
    if (t < 1) {
      releaseRafId = requestAnimationFrame(step)
    } else {
      dragVisualOffsetPx.value = 0
      releaseRafId = 0
    }
  }
  releaseRafId = requestAnimationFrame(step)
}

const onPointerDown = (e, cp) => {
  if (e.target.closest('a,button')) return
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
  cancelCardAnim()
  if (releaseRafId) {
    cancelAnimationFrame(releaseRafId)
    releaseRafId = 0
  }
  pointerDown = true
  dragPointerId = e.pointerId
  startX = e.clientX
  startY = e.clientY
  lastX = e.clientX
  dragStartIdx = activeIndex(cp)
  dragDistance = 0
  gestureLocked = null
  suppressClick = false
  dragVisualOffsetPx.value = 0
}

const onPointerMove = (e) => {
  if (!pointerDown || e.pointerId !== dragPointerId) return
  const dx = e.clientX - startX
  const dy = e.clientY - startY
  dragDistance = Math.hypot(dx, dy)
  if (!gestureLocked && dragDistance > 6) {
    if (Math.abs(dy) > Math.abs(dx) * 1.15) {
      pointerDown = false
      gestureLocked = 'v'
      dragPointerId = null
      return
    }
    gestureLocked = 'h'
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
  if (gestureLocked === 'h') {
    lastX = e.clientX
    dragVisualOffsetPx.value = Math.max(-160, Math.min(160, dx))
  }
}

const onPointerUp = (e, cp, scrollTo) => {
  const wasDragging = isDragging.value
  const totalDx = lastX - startX
  const startVisualFloat = activeFloat(cp) - dragVisualOffsetPx.value / 340
  pointerDown = false
  isDragging.value = false
  dragPointerId = null
  gestureLocked = null
  if (suppressClearTimer) clearTimeout(suppressClearTimer)
  if (suppressClick) {
    suppressClearTimer = setTimeout(() => {
      suppressClick = false
    }, 80)
  }
  if (wasDragging && Math.abs(totalDx) > 36) {
    const max = Math.max(0, filteredProjects.value.length - 1)
    const targetIdx = Math.min(max, Math.max(0, dragStartIdx + (totalDx < 0 ? 1 : -1)))
    if (targetIdx !== dragStartIdx) {
      goToIndex(targetIdx, scrollTo, startVisualFloat)
    } else {
      tweenOffsetToZero(200)
    }
  } else if (wasDragging) {
    tweenOffsetToZero(200)
  } else {
    dragVisualOffsetPx.value = 0
  }
}

const onClickCapture = (e) => {
  if (suppressClick) {
    e.preventDefault()
    e.stopPropagation()
    suppressClick = false
    if (suppressClearTimer) clearTimeout(suppressClearTimer)
  }
}

onBeforeUnmount(() => {
  if (snapTimer) clearTimeout(snapTimer)
  if (suppressClearTimer) clearTimeout(suppressClearTimer)
  if (releaseRafId) cancelAnimationFrame(releaseRafId)
  cancelCardAnim()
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
    :content-end="contentEnd"
    :exit-start="exitStart"
    :z-index="3"
  >
    <template #default="{ contentProgress, enter, scrollTo }">
      <span class="hidden">{{ syncScroll(contentProgress, scrollTo) }}</span>

      <div class="mx-auto flex w-full max-w-6xl flex-col justify-center pb-10 pt-20">
        <div class="flex flex-col justify-between gap-4 px-4 sm:px-6 md:flex-row md:items-end">
          <SectionTitle
            :eyebrow="site.sections.projects.eyebrow"
            :title="site.sections.projects.title"
            :fill-progress="enter"
          />

          <div
            class="liquid-glass grid w-full gap-1.5 rounded-[22px] p-1.5 sm:inline-grid sm:w-auto"
            :class="filterGridClass"
          >
            <button
              v-for="item in filterCounts"
              :key="item.label"
              type="button"
              :aria-pressed="activeFilter === item.label"
              @click="selectFilter(item.label, scrollTo)"
              class="relative z-10 min-h-[40px] whitespace-nowrap rounded-2xl px-3 text-center text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:px-3.5"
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
          class="relative mt-6 h-[25.5rem] w-full select-none overflow-hidden sm:mt-7 sm:h-[28rem]"
          :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
          style="touch-action: pan-y"
          @pointerdown="onPointerDown($event, contentProgress)"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp($event, contentProgress, scrollTo)"
          @pointercancel="onPointerUp($event, contentProgress, scrollTo)"
          @wheel.passive="cancelCardAnim"
          @click.capture="onClickCapture"
        >
          <div class="pointer-events-none absolute inset-x-1.5 top-1/2 z-[60] flex -translate-y-1/2 items-center justify-between sm:inset-x-4">
            <button
              type="button"
              :aria-label="site.labels.prevProject"
              :class="activeIndex(contentProgress) > 0 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
              @click.stop="goToIndex(activeIndex(contentProgress) - 1, scrollTo)"
              class="liquid-glass group inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink transition duration-200 hover:scale-110 hover:bg-accent hover:text-accentOnFill sm:h-11 sm:w-11 sm:rounded-2xl lg:h-12 lg:w-12"
            >
              <Icon name="chevron-left" :size="20" class="relative z-10 transition-transform group-hover:-translate-x-0.5" />
            </button>

            <button
              type="button"
              :aria-label="site.labels.nextProject"
              :class="activeIndex(contentProgress) < filteredProjects.length - 1 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'"
              @click.stop="goToIndex(activeIndex(contentProgress) + 1, scrollTo)"
              class="liquid-glass group inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink transition duration-200 hover:scale-110 hover:bg-accent hover:text-accentOnFill sm:h-11 sm:w-11 sm:rounded-2xl lg:h-12 lg:w-12"
            >
              <Icon name="chevron-right" :size="20" class="relative z-10 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>

          <div
            v-for="(project, i) in filteredProjects"
            :key="`${activeFilter}-${project.id}`"
            class="absolute left-1/2 top-1/2 w-[74vw] max-w-[320px] sm:w-[380px] sm:max-w-[380px] lg:w-[min(86vw,440px)] lg:max-w-[440px]"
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
