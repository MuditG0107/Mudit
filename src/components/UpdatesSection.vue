<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import updates from '@/data/updates.json'
import LinkedInCylinderCarousel from './LinkedInCylinderCarousel.vue'
import PressSpotlight from './PressSpotlight.vue'

const sectionRef = ref(null)
const contentRef = ref(null)
const enterProgress = ref(1)
const exitProgress = ref(0)
const reducedMotion = ref(false)
let rafId = 0

const author = computed(() => {
  const portrait =
    profile.photos.find((p) => p.id === 'portrait') || profile.photos[0]
  return {
    name: profile.name,
    role: profile.educationShort,
    avatar: portrait ? portrait.src : ''
  }
})

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const updateScroll = () => {
  rafId = 0
  if (reducedMotion.value || !sectionRef.value || !contentRef.value) return
  const sectionRect = sectionRef.value.getBoundingClientRect()
  const contentRect = contentRef.value.getBoundingClientRect()
  const vh = window.innerHeight || 1
  enterProgress.value = clamp(1 - sectionRect.top / (vh * 0.72), 0, 1)
  exitProgress.value = clamp((vh * 0.72 - contentRect.bottom) / (vh * 0.72), 0, 1)
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(updateScroll)
}

const computedOpacity = computed(() => {
  if (reducedMotion.value) return 1
  return Math.min(
    clamp(enterProgress.value * 1.45, 0, 1),
    Math.max(0, 1 - exitProgress.value * 1.25)
  )
})

const contentStyle = computed(() => {
  if (reducedMotion.value) return {}
  const t = 1 - enterProgress.value
  const eased = t * t
  const ex = exitProgress.value
  const tx = -eased * 16 - ex * 20
  const ty = eased * 18
  const scale = (1 - eased * 0.06) * (1 - ex * 0.12)
  const blur = ex > 0.008 ? ex * 5.5 : 0
  return {
    transform: `translate3d(${tx.toFixed(2)}vw, ${ty.toFixed(2)}vh, 0) scale(${scale.toFixed(4)})`,
    transformOrigin: 'left center',
    opacity: computedOpacity.value.toFixed(3),
    filter: blur > 0 ? `blur(${blur.toFixed(2)}px)` : 'none',
    visibility: computedOpacity.value <= 0.005 ? 'hidden' : 'visible',
    pointerEvents: ex > 0.45 || enterProgress.value < 0.42 ? 'none' : 'auto'
  }
})

const shimmerStyle = computed(() => {
  const ex = exitProgress.value
  if (reducedMotion.value || ex <= 0.002 || ex >= 0.998) return { opacity: 0 }
  return {
    opacity: (Math.sin(ex * Math.PI) * 0.72).toFixed(3),
    transform: `translate3d(${(155 - ex * 205).toFixed(2)}%, 0, 0) skewX(18deg)`
  }
})

const sectionStyle = computed(() => {
  if (reducedMotion.value) return { zIndex: 4 }
  return {
    marginTop: '-100svh',
    zIndex: 4
  }
})

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reducedMotion.value) return
  updateScroll()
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
  <section
    id="updates"
    ref="sectionRef"
    class="relative overflow-x-clip"
    :style="sectionStyle"
  >
    <div
      ref="contentRef"
      class="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6 lg:pb-24 lg:pt-32"
      :style="contentStyle"
    >
      <div class="mb-8">
        <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
          {{ site.sections.updates.eyebrow }}
        </p>
        <h2 class="mt-0.5 font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
          {{ site.sections.updates.title }}
        </h2>
      </div>

      <LinkedInCylinderCarousel
        :posts="updates.posts"
        :labels="site.labels"
        :author="author"
        :auto-rotate="site.carousel.autoRotate"
        :degrees-per-second="site.carousel.degreesPerSecond"
      />

      <div class="mt-14 sm:mt-16">
        <PressSpotlight
          v-if="updates.press"
          :press="updates.press"
          :label="site.labels.readFeature"
        />
      </div>
    </div>

    <div
      v-if="!reducedMotion"
      class="pointer-events-none h-[100svh] w-full"
      aria-hidden="true"
    />

    <div
      class="pointer-events-none fixed inset-y-0 left-0 z-[20] w-[48%]"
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
  </section>
</template>
