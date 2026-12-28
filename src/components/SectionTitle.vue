<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  fillProgress: { type: Number, default: null },
  headingClass: {
    type: String,
    default: 'text-4xl sm:text-5xl lg:text-6xl'
  }
})

const rootRef = ref(null)
const selfProgress = ref(0)
const reducedMotion = ref(false)
let rafId = 0

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const effectiveProgress = computed(() => {
  if (reducedMotion.value) return 1
  if (props.fillProgress !== null && props.fillProgress !== undefined) {
    return clamp(props.fillProgress, 0, 1)
  }
  return selfProgress.value
})

const fillClipStyle = computed(() => {
  const p = effectiveProgress.value
  const topInset = ((1 - p) * 100).toFixed(1)
  return {
    clipPath: `inset(${topInset}% 0 0 0)`
  }
})

const update = () => {
  rafId = 0
  if (reducedMotion.value || !rootRef.value) return
  if (props.fillProgress !== null && props.fillProgress !== undefined) return
  const rect = rootRef.value.getBoundingClientRect()
  const vh = window.innerHeight || 1
  selfProgress.value = clamp((vh * 0.9 - rect.top) / (vh * 0.38), 0, 1)
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(update)
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion.value) {
    selfProgress.value = 1
    return
  }
  update()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <div ref="rootRef" class="select-none">
    <p
      v-if="eyebrow"
      class="mb-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-accentInk"
    >
      {{ eyebrow }}
    </p>
    <h2
      class="relative inline-block font-display font-extrabold uppercase leading-[0.94] tracking-tight"
      :class="headingClass"
    >
      <span class="section-title-outline block" aria-hidden="true">{{ title }}</span>
      <span
        class="pointer-events-none absolute inset-0 block text-ink will-change-[clip-path]"
        :style="fillClipStyle"
      >
        {{ title }}
      </span>
    </h2>
  </div>
</template>
