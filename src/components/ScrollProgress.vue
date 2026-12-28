<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'

const progress = ref(0)
let rafId = 0

const update = () => {
  rafId = 0
  const max = document.documentElement.scrollHeight - window.innerHeight
  progress.value = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(update)
}

onMounted(() => {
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
  <div
    class="fixed inset-x-0 top-0 z-50 h-[2px] pointer-events-none"
    aria-hidden="true"
  >
    <div
      class="h-full origin-left bg-accent transition-transform duration-75"
      :style="{ transform: `scaleX(${progress})` }"
    />
  </div>
</template>
