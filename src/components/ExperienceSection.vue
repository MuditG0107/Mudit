<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import experience from '@/data/experience.json'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { scrollByInstant } from '@/composables/useScrollStage'
import StickyStageSection from './StickyStageSection.vue'
import SectionTitle from './SectionTitle.vue'
import Icon from './Icon.vue'

const isDesktop = useMediaQuery('(min-width: 1024px)')
const workItems = computed(() => experience.filter((e) => e.type === 'work'))
const leadershipItems = computed(() => experience.filter((e) => e.type === 'leadership'))

const mobileTab = ref('work')
const manualWorkIdx = ref(null)
const manualLeadIdx = ref(null)
const expandedItem = ref(null)
const isTimelineDragging = ref(false)
let lastCp = -1
let tlPointerDown = false
let tlPointerId = null
let tlStartX = 0
let tlStartY = 0
let tlLastX = 0
let tlDragDist = 0
let tlGestureLocked = null
let tlSuppressClick = false
let tlSuppressClearTimer = null
let tabDownX = 0
let tabDownY = 0
let tabSwitchedOnUp = false

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const range = (p, start, end) => clamp((p - start) / Math.max(0.0001, end - start), 0, 1)

const getActiveIdx = (cp, len, manualRef) => {
  if (Math.abs(cp - lastCp) > 0.03) {
    manualWorkIdx.value = null
    manualLeadIdx.value = null
    lastCp = cp
  }
  if (manualRef.value !== null) return manualRef.value
  return Math.min(len - 1, Math.max(0, Math.floor(cp * len)))
}

const workActiveIdx = (cp) => getActiveIdx(cp, workItems.value.length, manualWorkIdx)
const leadActiveIdx = (cp) => getActiveIdx(cp, leadershipItems.value.length, manualLeadIdx)

const pickWork = (idx, scrollTo) => {
  manualWorkIdx.value = idx
  scrollTo((idx + 0.5) / Math.max(1, workItems.value.length))
}

const pickLead = (idx, scrollTo) => {
  manualLeadIdx.value = idx
  scrollTo((idx + 0.5) / Math.max(1, leadershipItems.value.length))
}

const nodeVis = (cp, index, total) => {
  if (index === 0) return 1
  const start = (index / total) * 0.68
  return range(cp, start, start + 0.24)
}

const summaryParts = (item) => {
  const text = item && item.summary ? String(item.summary) : ''
  const link = item && item.summaryLink
  if (!link || !link.text || !link.url) {
    return { before: text, linkText: '', url: '', after: '' }
  }
  const idx = text.indexOf(link.text)
  if (idx === -1) {
    return { before: text, linkText: '', url: '', after: '' }
  }
  return {
    before: text.slice(0, idx),
    linkText: link.text,
    url: link.url,
    after: text.slice(idx + link.text.length)
  }
}

const onTimelinePointerDown = (e) => {
  if (e.target.closest('a, [data-no-drag]')) return
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
  tlPointerDown = true
  tlPointerId = e.pointerId
  tlStartX = e.clientX
  tlStartY = e.clientY
  tlLastX = e.clientX
  tlDragDist = 0
  tlGestureLocked = null
  tlSuppressClick = false
}

const onTimelinePointerMove = (e) => {
  if (!tlPointerDown || e.pointerId !== tlPointerId) return
  const totalDx = e.clientX - tlStartX
  const totalDy = e.clientY - tlStartY
  const dx = e.clientX - tlLastX
  tlLastX = e.clientX
  tlDragDist = Math.hypot(totalDx, totalDy)
  if (!tlGestureLocked && tlDragDist > 8) {
    if (Math.abs(totalDy) > Math.abs(totalDx) * 1.1) {
      tlPointerDown = false
      tlGestureLocked = 'v'
      tlPointerId = null
      return
    }
    tlGestureLocked = 'h'
    isTimelineDragging.value = true
    tlSuppressClick = true
    if (e.currentTarget && e.currentTarget.setPointerCapture) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        return
      }
    }
  }
  if (tlGestureLocked === 'h') {
    const delta = isDesktop.value ? dx * 1.8 : -dx * 1.5
    scrollByInstant(delta)
  }
}

const onTimelinePointerUp = () => {
  tlPointerDown = false
  isTimelineDragging.value = false
  tlPointerId = null
  tlGestureLocked = null
  if (tlSuppressClearTimer) clearTimeout(tlSuppressClearTimer)
  if (tlSuppressClick) {
    tlSuppressClearTimer = setTimeout(() => {
      tlSuppressClick = false
    }, 80)
  }
}

const onTimelineClickCapture = (e) => {
  if (e.target.closest('[data-no-drag]')) {
    tlSuppressClick = false
    if (tlSuppressClearTimer) clearTimeout(tlSuppressClearTimer)
    return
  }
  if (tlSuppressClick) {
    e.preventDefault()
    e.stopPropagation()
    tlSuppressClick = false
    if (tlSuppressClearTimer) clearTimeout(tlSuppressClearTimer)
  }
}

const onTimelineWheel = (e) => {
  const isHoriz = Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1
  const isShiftWheel = e.shiftKey && Math.abs(e.deltaY) > 1
  if (isHoriz || isShiftWheel) {
    e.preventDefault()
    const delta = isHoriz ? e.deltaX : e.deltaY
    scrollByInstant(delta * 1.8)
  }
}

const resetDragState = () => {
  tlPointerDown = false
  isTimelineDragging.value = false
  tlPointerId = null
  tlGestureLocked = null
  tlSuppressClick = false
  if (tlSuppressClearTimer) clearTimeout(tlSuppressClearTimer)
}

const selectMobileTab = (tab) => {
  mobileTab.value = tab
  manualWorkIdx.value = null
  manualLeadIdx.value = null
  resetDragState()
}

const onTabPointerDown = (e) => {
  tabDownX = e.clientX
  tabDownY = e.clientY
  tabSwitchedOnUp = false
}

const onTabPointerUp = (e, tab) => {
  if (Math.hypot(e.clientX - tabDownX, e.clientY - tabDownY) < 12) {
    tabSwitchedOnUp = true
    selectMobileTab(tab)
  }
}

const onTabClick = (tab) => {
  if (tabSwitchedOnUp) {
    tabSwitchedOnUp = false
    return
  }
  selectMobileTab(tab)
}

const openMore = (item) => {
  expandedItem.value = item
}

const closeMore = () => {
  expandedItem.value = null
}

const onKeydown = (e) => {
  if (e.key === 'Escape' && expandedItem.value) closeMore()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('blur', resetDragState)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('blur', resetDragState)
  if (tlSuppressClearTimer) clearTimeout(tlSuppressClearTimer)
})
</script>

<template>
  <StickyStageSection
    id="experience"
    :track-height="isDesktop ? '320vh' : '320svh'"
    :has-exit="true"
    exit-direction="left"
    enter-from="bottom-left"
    :overlap-prev="true"
    :content-end="0.64"
    :exit-start="0.80"
    :z-index="2"
  >
    <template #default="{ contentProgress, enter, scrollTo }">
      <div class="mx-auto flex w-full max-w-6xl flex-col justify-center px-4 pb-16 pt-20 sm:px-6 lg:pb-8">
        <div class="mb-5">
          <SectionTitle
            :eyebrow="site.sections.experience.eyebrow"
            :title="site.sections.experience.title"
            :fill-progress="enter"
          />
        </div>

        <div
          class="hidden select-none space-y-5 lg:block"
          :class="isTimelineDragging ? 'cursor-grabbing' : 'cursor-grab'"
          style="touch-action: pan-y"
          @pointerdown="onTimelinePointerDown"
          @pointermove="onTimelinePointerMove"
          @pointerup="onTimelinePointerUp"
          @pointercancel="onTimelinePointerUp"
          @click.capture="onTimelineClickCapture"
          @wheel="onTimelineWheel"
        >
          <div>
            <div class="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-accentInk">
              <Icon name="briefcase" :size="14" />
              <span>{{ site.labels.workTimeline }}</span>
            </div>
            <div class="relative">
              <div class="pointer-events-none absolute left-0 right-0 top-[7px] h-[2px] rounded-full bg-ink/12" aria-hidden="true" />
              <div
                class="pointer-events-none absolute left-0 right-0 top-[7px] h-[2px] origin-left rounded-full bg-accent"
                aria-hidden="true"
                :style="{ transform: `scaleX(${Math.max(0.16, contentProgress).toFixed(4)})` }"
              />
              <div class="grid grid-cols-3 gap-4 pt-6">
                <button
                  v-for="(item, i) in workItems"
                  :key="item.id"
                  type="button"
                  @click="pickWork(i, scrollTo)"
                  class="relative flex h-[78px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition"
                  :class="
                    workActiveIdx(contentProgress) === i
                      ? 'border-accent bg-surface theme-shadow-sm'
                      : 'border-ink/10 bg-surface/70 hover:border-accent/55'
                  "
                  :style="{ opacity: Math.max(0.32, nodeVis(contentProgress, i, workItems.length)).toFixed(3) }"
                >
                  <span
                    class="absolute -top-[23px] left-4 h-3.5 w-3.5 rounded-full border-2 border-bg transition"
                    :class="workActiveIdx(contentProgress) === i ? 'scale-125 bg-accent theme-shadow-sm' : 'bg-accent/60'"
                    aria-hidden="true"
                  />
                  <span class="font-mono text-[10px] text-accentInk">{{ item.period }}</span>
                  <span class="mt-0.5 w-full truncate font-display text-lg font-bold leading-tight text-ink">
                    {{ item.role }}
                  </span>
                  <span class="w-full truncate text-xs text-muted">{{ item.organization }}</span>
                </button>
              </div>
            </div>

            <div class="mt-3 h-[118px] overflow-hidden rounded-2xl border border-accent/30 bg-surface/95 p-4 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="workItems[workActiveIdx(contentProgress)]"
                  :key="workItems[workActiveIdx(contentProgress)].id"
                  class="flex h-full items-center justify-between gap-4"
                >
                  <div class="min-w-0">
                    <h3 class="truncate font-display text-xl font-bold leading-tight text-ink">
                      {{ workItems[workActiveIdx(contentProgress)].role }}
                      <span class="font-sans text-sm font-normal text-muted">
                        · {{ workItems[workActiveIdx(contentProgress)].organization }}
                      </span>
                    </h3>
                    <p class="mt-1.5 text-sm leading-relaxed text-muted">
                      {{ summaryParts(workItems[workActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(workItems[workActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(workItems[workActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(workItems[workActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(workItems[workActiveIdx(contentProgress)]).after }}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-no-drag
                    @click="openMore(workItems[workActiveIdx(contentProgress)])"
                    class="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 text-xs font-semibold text-accentInk transition hover:bg-accent hover:text-accentOnFill"
                  >
                    <span>{{ site.labels.readMore }}</span>
                    <Icon name="plus" :size="13" />
                  </button>
                </article>
              </Transition>
            </div>
          </div>

          <div>
            <div class="mb-2 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-accentInk">
              <Icon name="user" :size="14" />
              <span>{{ site.labels.leadershipTimeline }}</span>
            </div>
            <div class="relative">
              <div class="pointer-events-none absolute left-0 right-0 top-[7px] h-[2px] rounded-full bg-ink/12" aria-hidden="true" />
              <div
                class="pointer-events-none absolute left-0 right-0 top-[7px] h-[2px] origin-left rounded-full bg-accent"
                aria-hidden="true"
                :style="{ transform: `scaleX(${Math.max(0.12, contentProgress).toFixed(4)})` }"
              />
              <div class="grid grid-cols-4 gap-3 pt-6">
                <button
                  v-for="(item, i) in leadershipItems"
                  :key="item.id"
                  type="button"
                  @click="pickLead(i, scrollTo)"
                  class="relative flex h-[78px] flex-col items-start justify-center rounded-2xl border px-3 py-2 text-left transition"
                  :class="
                    leadActiveIdx(contentProgress) === i
                      ? 'border-accent bg-surface theme-shadow-sm'
                      : 'border-ink/10 bg-surface/70 hover:border-accent/55'
                  "
                  :style="{ opacity: Math.max(0.32, nodeVis(contentProgress, i, leadershipItems.length)).toFixed(3) }"
                >
                  <span
                    class="absolute -top-[23px] left-4 h-3.5 w-3.5 rounded-full border-2 border-bg transition"
                    :class="leadActiveIdx(contentProgress) === i ? 'scale-125 bg-accent theme-shadow-sm' : 'bg-accent/60'"
                    aria-hidden="true"
                  />
                  <span
                    v-if="item.period"
                    class="rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[9px] font-medium text-accentInk"
                  >
                    {{ item.period }}
                  </span>
                  <span class="mt-0.5 w-full truncate font-display text-base font-bold leading-tight text-ink">
                    {{ item.role }}
                  </span>
                  <span class="w-full truncate text-[11px] text-muted">{{ item.organization }}</span>
                </button>
              </div>
            </div>

            <div class="mt-3 h-[118px] overflow-hidden rounded-2xl border border-accent/30 bg-surface/95 p-4 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="leadershipItems[leadActiveIdx(contentProgress)]"
                  :key="leadershipItems[leadActiveIdx(contentProgress)].id"
                  class="flex h-full items-center justify-between gap-4"
                >
                  <div class="min-w-0">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="truncate font-display text-xl font-bold leading-tight text-ink">
                        {{ leadershipItems[leadActiveIdx(contentProgress)].role }}
                      </h3>
                      <span class="text-sm text-muted">
                        · {{ leadershipItems[leadActiveIdx(contentProgress)].organization }}
                      </span>
                      <span
                        v-if="leadershipItems[leadActiveIdx(contentProgress)].period"
                        class="rounded-full bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] font-medium text-accentInk"
                      >
                        {{ leadershipItems[leadActiveIdx(contentProgress)].period }}
                      </span>
                    </div>
                    <p class="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted">
                      {{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).after }}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-no-drag
                    @click="openMore(leadershipItems[leadActiveIdx(contentProgress)])"
                    class="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 text-xs font-semibold text-accentInk transition hover:bg-accent hover:text-accentOnFill"
                  >
                    <span>{{ site.labels.readMore }}</span>
                    <Icon name="plus" :size="13" />
                  </button>
                </article>
              </Transition>
            </div>
          </div>
        </div>

        <div
          class="hidden select-none grid-cols-2 gap-4 md:grid lg:hidden"
          style="touch-action: pan-y"
          @pointerdown="onTimelinePointerDown"
          @pointermove="onTimelinePointerMove"
          @pointerup="onTimelinePointerUp"
          @pointercancel="onTimelinePointerUp"
          @click.capture="onTimelineClickCapture"
          @wheel="onTimelineWheel"
        >
          <div class="flex flex-col gap-3">
            <div class="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-accentInk">
              <span>{{ site.labels.workTimeline }}</span>
              <div class="flex gap-1.5">
                <button
                  v-for="(item, i) in workItems"
                  :key="item.id"
                  type="button"
                  :aria-label="item.role"
                  @click="pickWork(i, scrollTo)"
                  class="h-2.5 rounded-full transition-all"
                  :class="workActiveIdx(contentProgress) === i ? 'w-7 bg-accent' : 'w-2.5 bg-ink/20'"
                />
              </div>
            </div>
            <div class="h-[268px] overflow-hidden rounded-2xl border border-accent/30 bg-surface p-5 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="workItems[workActiveIdx(contentProgress)]"
                  :key="workItems[workActiveIdx(contentProgress)].id"
                  class="flex h-full flex-col justify-between"
                >
                  <div>
                    <p class="font-mono text-[10px] text-accentInk">{{ workItems[workActiveIdx(contentProgress)].period }}</p>
                    <h3 class="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                      {{ workItems[workActiveIdx(contentProgress)].role }}
                    </h3>
                    <p class="text-xs text-muted">{{ workItems[workActiveIdx(contentProgress)].organization }}</p>
                    <p class="mt-2.5 line-clamp-3 text-xs leading-relaxed text-muted">{{ summaryParts(workItems[workActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(workItems[workActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(workItems[workActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(workItems[workActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(workItems[workActiveIdx(contentProgress)]).after }}</p>
                  </div>
                  <div class="flex justify-end">
                    <button
                      type="button"
                      data-no-drag
                      @click="openMore(workItems[workActiveIdx(contentProgress)])"
                      class="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-3.5 text-xs font-semibold text-accentInk hover:bg-accent hover:text-accentOnFill"
                    >
                      <span>{{ site.labels.readMore }}</span>
                      <Icon name="plus" :size="13" />
                    </button>
                  </div>
                </article>
              </Transition>
            </div>
          </div>

          <div class="flex flex-col gap-3">
            <div class="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-accentInk">
              <span>{{ site.labels.leadershipTimeline }}</span>
              <div class="flex gap-1.5">
                <button
                  v-for="(item, i) in leadershipItems"
                  :key="item.id"
                  type="button"
                  :aria-label="item.role"
                  @click="pickLead(i, scrollTo)"
                  class="h-2.5 rounded-full transition-all"
                  :class="leadActiveIdx(contentProgress) === i ? 'w-7 bg-accent' : 'w-2.5 bg-ink/20'"
                />
              </div>
            </div>
            <div class="h-[268px] overflow-hidden rounded-2xl border border-accent/30 bg-surface p-5 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="leadershipItems[leadActiveIdx(contentProgress)]"
                  :key="leadershipItems[leadActiveIdx(contentProgress)].id"
                  class="flex h-full flex-col justify-between"
                >
                  <div>
                    <span
                      v-if="leadershipItems[leadActiveIdx(contentProgress)].period"
                      class="rounded-full bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] text-accentInk"
                    >
                      {{ leadershipItems[leadActiveIdx(contentProgress)].period }}
                    </span>
                    <h3 class="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                      {{ leadershipItems[leadActiveIdx(contentProgress)].role }}
                    </h3>
                    <p class="text-xs text-muted">{{ leadershipItems[leadActiveIdx(contentProgress)].organization }}</p>
                    <p class="mt-2.5 line-clamp-3 text-xs leading-relaxed text-muted">{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).after }}</p>
                  </div>
                  <div class="flex justify-end">
                    <button
                      type="button"
                      data-no-drag
                      @click="openMore(leadershipItems[leadActiveIdx(contentProgress)])"
                      class="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-3.5 text-xs font-semibold text-accentInk hover:bg-accent hover:text-accentOnFill"
                    >
                      <span>{{ site.labels.readMore }}</span>
                      <Icon name="plus" :size="13" />
                    </button>
                  </div>
                </article>
              </Transition>
            </div>
          </div>
        </div>

        <div class="space-y-4 md:hidden">
          <div class="liquid-glass grid grid-cols-2 gap-1.5 rounded-[20px] p-1">
            <button
              type="button"
              style="touch-action: manipulation"
              @pointerdown="onTabPointerDown"
              @pointerup="onTabPointerUp($event, 'work')"
              @click="onTabClick('work')"
              class="relative z-10 min-h-[42px] rounded-2xl text-xs font-semibold transition"
              :class="mobileTab === 'work' ? 'bg-accent text-accentOnFill' : 'text-ink/80'"
            >
              {{ site.labels.workTimeline }}
            </button>
            <button
              type="button"
              style="touch-action: manipulation"
              @pointerdown="onTabPointerDown"
              @pointerup="onTabPointerUp($event, 'leadership')"
              @click="onTabClick('leadership')"
              class="relative z-10 min-h-[42px] rounded-2xl text-xs font-semibold transition"
              :class="mobileTab === 'leadership' ? 'bg-accent text-accentOnFill' : 'text-ink/80'"
            >
              {{ site.labels.leadershipTimeline }}
            </button>
          </div>

          <div
            class="select-none"
            style="touch-action: pan-y"
            @pointerdown="onTimelinePointerDown"
            @pointermove="onTimelinePointerMove"
            @pointerup="onTimelinePointerUp"
            @pointercancel="onTimelinePointerUp"
            @click.capture="onTimelineClickCapture"
          >

          <div v-if="mobileTab === 'work'" class="space-y-3">
            <div class="flex items-center justify-center gap-2">
              <button
                v-for="(item, i) in workItems"
                :key="item.id"
                type="button"
                :aria-label="item.role"
                @click="pickWork(i, scrollTo)"
                class="h-2.5 rounded-full transition-all"
                :class="workActiveIdx(contentProgress) === i ? 'w-10 bg-accent' : 'w-3 bg-ink/20'"
              />
            </div>
            <div class="h-[250px] overflow-hidden rounded-2xl border border-accent/30 bg-surface p-5 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="workItems[workActiveIdx(contentProgress)]"
                  :key="workItems[workActiveIdx(contentProgress)].id"
                  class="flex h-full flex-col justify-between"
                >
                  <div>
                    <p class="font-mono text-[10px] text-accentInk">{{ workItems[workActiveIdx(contentProgress)].period }}</p>
                    <h3 class="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                      {{ workItems[workActiveIdx(contentProgress)].role }}
                    </h3>
                    <p class="text-xs text-muted">{{ workItems[workActiveIdx(contentProgress)].organization }}</p>
                    <p class="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{{ summaryParts(workItems[workActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(workItems[workActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(workItems[workActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(workItems[workActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(workItems[workActiveIdx(contentProgress)]).after }}</p>
                  </div>
                  <div class="flex justify-end">
                    <button
                      type="button"
                      data-no-drag
                      @click="openMore(workItems[workActiveIdx(contentProgress)])"
                      class="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-4 text-xs font-semibold text-accentInk"
                    >
                      <span>{{ site.labels.readMore }}</span>
                      <Icon name="plus" :size="13" />
                    </button>
                  </div>
                </article>
              </Transition>
            </div>
          </div>

          <div v-else class="space-y-3">
            <div class="flex items-center justify-center gap-2">
              <button
                v-for="(item, i) in leadershipItems"
                :key="item.id"
                type="button"
                :aria-label="item.role"
                @click="pickLead(i, scrollTo)"
                class="h-2.5 rounded-full transition-all"
                :class="leadActiveIdx(contentProgress) === i ? 'w-10 bg-accent' : 'w-3 bg-ink/20'"
              />
            </div>
            <div class="h-[250px] overflow-hidden rounded-2xl border border-accent/30 bg-surface p-5 theme-shadow-sm">
              <Transition name="drawer-fade" mode="out-in">
                <article
                  v-if="leadershipItems[leadActiveIdx(contentProgress)]"
                  :key="leadershipItems[leadActiveIdx(contentProgress)].id"
                  class="flex h-full flex-col justify-between"
                >
                  <div>
                    <span
                      v-if="leadershipItems[leadActiveIdx(contentProgress)].period"
                      class="rounded-full bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] text-accentInk"
                    >
                      {{ leadershipItems[leadActiveIdx(contentProgress)].period }}
                    </span>
                    <h3 class="mt-1 font-display text-2xl font-bold leading-tight text-ink">
                      {{ leadershipItems[leadActiveIdx(contentProgress)].role }}
                    </h3>
                    <p class="text-xs text-muted">{{ leadershipItems[leadActiveIdx(contentProgress)].organization }}</p>
                    <p class="mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).before }}<a
                        v-if="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText"
                        :href="summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).url"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-no-drag
                        @click.stop
                        class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
                      >{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).linkText }}</a>{{ summaryParts(leadershipItems[leadActiveIdx(contentProgress)]).after }}</p>
                  </div>
                  <div class="flex justify-end">
                    <button
                      type="button"
                      data-no-drag
                      @click="openMore(leadershipItems[leadActiveIdx(contentProgress)])"
                      class="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-4 text-xs font-semibold text-accentInk"
                    >
                      <span>{{ site.labels.readMore }}</span>
                      <Icon name="plus" :size="13" />
                    </button>
                  </div>
                </article>
              </Transition>
            </div>
          </div>
          </div>
        </div>
      </div>
    </template>
  </StickyStageSection>

  <Teleport to="body">
    <div
      v-if="expandedItem"
      class="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      @click.self="closeMore"
    >
      <div class="max-h-[85svh] w-full max-w-xl overflow-y-auto rounded-3xl border border-accent/40 bg-surface p-6 theme-shadow sm:p-8">
        <div class="flex items-start justify-between gap-4">
          <div>
            <span
              v-if="expandedItem.period"
              class="inline-block rounded-full bg-accent/15 px-2.5 py-0.5 font-mono text-[10px] font-medium text-accentInk"
            >
              {{ expandedItem.period }}
            </span>
            <h3 class="mt-2 font-display text-3xl font-extrabold leading-tight text-ink">
              {{ expandedItem.role }}
            </h3>
            <p class="mt-1 text-sm text-muted">
              {{ expandedItem.organization }} · {{ expandedItem.location }}
            </p>
          </div>
          <button
            type="button"
            :aria-label="site.labels.closeModal"
            @click="closeMore"
            class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/10 bg-surface2 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill"
          >
            <Icon name="x" :size="18" />
          </button>
        </div>

        <p class="mt-5 text-sm leading-relaxed text-ink/90 sm:text-base">
          {{ summaryParts(expandedItem).before }}<a
            v-if="summaryParts(expandedItem).linkText"
            :href="summaryParts(expandedItem).url"
            target="_blank"
            rel="noopener noreferrer"
            data-no-drag
            @click.stop
            class="font-medium text-accentInk underline decoration-accent/50 underline-offset-2 transition hover:decoration-accent"
          >{{ summaryParts(expandedItem).linkText }}</a>{{ summaryParts(expandedItem).after }}
        </p>

        <ul
          v-if="expandedItem.highlights && expandedItem.highlights.length"
          class="mt-5 space-y-2.5 text-sm leading-relaxed text-muted"
        >
          <li
            v-for="point in expandedItem.highlights"
            :key="point"
            class="flex gap-2.5"
          >
            <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
            <span>{{ point }}</span>
          </li>
        </ul>

        <div v-if="expandedItem.skills && expandedItem.skills.length" class="mt-6 flex flex-wrap gap-2">
          <span
            v-for="skill in expandedItem.skills"
            :key="skill"
            class="rounded-full border border-ink/10 bg-surface2 px-3 py-1 font-mono text-[11px] text-ink"
          >
            {{ skill }}
          </span>
        </div>

        <div v-if="expandedItem.url" class="mt-6 border-t border-ink/10 pt-4">
          <a
            :href="expandedItem.url"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-5 text-xs font-semibold text-accentOnFill transition hover:brightness-110"
          >
            {{ site.labels.githubRepo }}
            <Icon name="arrow-up-right" :size="14" />
          </a>
        </div>
      </div>
    </div>
  </Teleport>
</template>
