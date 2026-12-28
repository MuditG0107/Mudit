<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  registerScrollStage,
  scrollToStageProgress,
  triggerScrollStageUpdate
} from '@/composables/useScrollStage'

const props = defineProps({
  id: { type: String, required: true },
  trackHeight: { type: String, default: '260vh' },
  hasExit: { type: Boolean, default: true },
  exitDirection: { type: String, default: 'right' },
  enterFrom: { type: String, default: 'none' },
  overlapPrev: { type: Boolean, default: false },
  contentEnd: { type: Number, default: 0.64 },
  exitStart: { type: Number, default: 0.80 },
  zIndex: { type: Number, default: 1 }
})

const trackRef = ref(null)
const progress = ref(0)
const enter = ref(1)
const reducedMotion = ref(false)
let unregister = null

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const contentProgress = computed(() => {
  if (reducedMotion.value) return 1
  if (!props.hasExit) return progress.value
  return clamp(progress.value / props.contentEnd, 0, 1)
})

const exitProgress = computed(() => {
  if (reducedMotion.value || !props.hasExit) return 0
  return clamp((progress.value - props.exitStart) / Math.max(0.01, 1 - props.exitStart), 0, 1)
})

const dir = computed(() => (props.exitDirection === 'left' ? -1 : 1))

const enterOffset = computed(() => {
  if (reducedMotion.value || props.enterFrom === 'none') return { x: 0, y: 0, scale: 1, opacity: 1 }
  const t = 1 - enter.value
  const eased = t * t
  const signX = props.enterFrom === 'bottom-left' ? -1 : 1
  return {
    x: signX * eased * 16,
    y: eased * 18,
    scale: 1 - eased * 0.06,
    opacity: clamp(enter.value * 1.45, 0, 1)
  }
})

const computedOpacity = computed(() => {
  if (reducedMotion.value) return 1
  const exitOpacity = Math.max(0, 1 - exitProgress.value * 1.25)
  return Math.min(enterOffset.value.opacity, exitOpacity)
})

const stageStyle = computed(() => {
  if (reducedMotion.value) return {}
  const ex = exitProgress.value
  const d = dir.value
  const ent = enterOffset.value
  const tx = ex * d * 22 + ent.x
  const ty = ent.y
  const sx = (1 - ex * 0.14) * ent.scale
  const sy = (1 - ex * 0.04) * ent.scale
  const blur = ex > 0.008 ? ex * 5.5 : 0

  return {
    transform: `translate3d(${tx.toFixed(3)}vw, ${ty.toFixed(3)}vh, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
    transformOrigin: d > 0 ? 'right center' : 'left center',
    opacity: computedOpacity.value.toFixed(4),
    filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : 'none',
    willChange: ex > 0 || enter.value < 1 ? 'transform, opacity' : 'auto'
  }
})

const wrapperStyle = computed(() => {
  if (reducedMotion.value) return {}
  const hidden = computedOpacity.value <= 0.005
  const blocked = hidden || exitProgress.value > 0.45 || (props.enterFrom !== 'none' && enter.value < 0.42)
  return {
    visibility: hidden ? 'hidden' : 'visible',
    pointerEvents: blocked ? 'none' : 'auto'
  }
})

const shimmerStyle = computed(() => {
  const ex = exitProgress.value
  if (reducedMotion.value || ex <= 0.002 || ex >= 0.998) return { opacity: 0 }
  const d = dir.value
  const x = d > 0 ? -55 + ex * 205 : 155 - ex * 205
  return {
    opacity: (Math.sin(ex * Math.PI) * 0.72).toFixed(3),
    transform: `translate3d(${x.toFixed(2)}%, 0, 0) skewX(${d > 0 ? -18 : 18}deg)`
  }
})

const sectionStyle = computed(() => {
  if (reducedMotion.value) return { zIndex: props.zIndex }
  return {
    height: props.trackHeight,
    marginTop: props.overlapPrev ? '-100svh' : undefined,
    zIndex: props.zIndex
  }
})

const scrollTo = (targetContentProgress, smooth = true) => {
  if (!trackRef.value) return
  const raw = props.hasExit
    ? clamp(targetContentProgress, 0, 1) * props.contentEnd
    : clamp(targetContentProgress, 0, 1)
  scrollToStageProgress(trackRef.value, raw, smooth)
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion.value) return
  unregister = registerScrollStage(
    () => trackRef.value,
    (state) => {
      progress.value = state.progress
      enter.value = state.enter
    }
  )
  triggerScrollStageUpdate()
})

onBeforeUnmount(() => {
  if (unregister) unregister()
})
</script>

<template>
  <section
    :id="id"
    ref="trackRef"
    class="relative w-full pointer-events-none"
    :style="sectionStyle"
  >
    <div
      :class="
        reducedMotion
          ? 'relative w-full py-20 pointer-events-auto'
          : 'sticky top-0 flex h-[100svh] w-full flex-col justify-center overflow-x-clip overflow-y-hidden'
      "
      :style="wrapperStyle"
    >
      <div class="relative flex h-full w-full flex-col justify-center" :style="stageStyle">
        <slot
          :progress="progress"
          :content-progress="contentProgress"
          :exit-progress="exitProgress"
          :enter="enter"
          :scroll-to="scrollTo"
        />
      </div>

      <div
        class="pointer-events-none absolute inset-y-0 left-0 w-[48%]"
        aria-hidden="true"
        :style="shimmerStyle"
      >
        <div
          class="h-full w-full"
          style="
            background: linear-gradient(
              90deg,
              transparent 0%,
              rgb(var(--accent) / 0.16) 24%,
              rgb(var(--accentBright) / 0.46) 50%,
              rgb(var(--accent) / 0.22) 76%,
              transparent 100%
            );
            filter: blur(18px);
          "
        />
      </div>
    </div>
  </section>
</template>
