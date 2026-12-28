<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  phrases: { type: Array, required: true },
  holdMs: { type: Number, default: 3000 },
  durationMs: { type: Number, default: 560 }
})

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+-_#'
const displayText = ref(props.phrases[0] || '')
const index = ref(0)

let holdTimer = null
let rafId = 0
let reducedMotion = false

const scrambleTo = (target) => {
  if (reducedMotion || !props.durationMs) {
    displayText.value = target
    scheduleHold()
    return
  }
  const start = performance.now()
  const len = target.length

  const step = (now) => {
    const t = Math.min(1, (now - start) / props.durationMs)
    const resolved = Math.floor(t * len)
    let out = ''
    for (let i = 0; i < len; i++) {
      const ch = target[i]
      if (ch === ' ') {
        out += ' '
      } else if (i < resolved) {
        out += ch
      } else {
        out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
      }
    }
    displayText.value = out
    if (t < 1) {
      rafId = requestAnimationFrame(step)
    } else {
      displayText.value = target
      scheduleHold()
    }
  }

  rafId = requestAnimationFrame(step)
}

const scheduleHold = () => {
  if (props.phrases.length < 2) return
  if (holdTimer) clearTimeout(holdTimer)
  holdTimer = setTimeout(() => {
    index.value = (index.value + 1) % props.phrases.length
    scrambleTo(props.phrases[index.value])
  }, props.holdMs)
}

onMounted(() => {
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  displayText.value = props.phrases[0] || ''
  scheduleHold()
})

onBeforeUnmount(() => {
  if (holdTimer) clearTimeout(holdTimer)
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <span class="inline-block font-mono tracking-wider text-accentInk" aria-live="polite">
    {{ displayText }}
  </span>
</template>
