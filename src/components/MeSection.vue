<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import skills from '@/data/skills.json'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { asset } from '@/utils/asset'
import StickyStageSection from './StickyStageSection.vue'
import TextDecode from './TextDecode.vue'
import Icon from './Icon.vue'

const isDesktop = useMediaQuery('(min-width: 1024px)')
const mobileContentRef = ref(null)
const mobileExit = ref(0)
const lockedVh = ref(0)
const reducedMotion = ref(false)
let lastViewportW = 0
let rafId = 0

const handsCutout = computed(
  () => profile.photos.find((p) => p.id === 'handsCutout') || profile.photos[0]
)

const firstName = computed(() => profile.firstName || profile.name.split(/\s+/)[0])
const lastName = computed(
  () => profile.lastName || profile.name.split(/\s+/).slice(1).join(' ')
)

const cutoutMaskStyle = computed(() => {
  const url = asset(handsCutout.value.src)
  return {
    maskImage: `url(${url})`,
    WebkitMaskImage: `url(${url})`,
    maskSize: '100% 100%',
    WebkitMaskSize: '100% 100%',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat'
  }
})

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const range = (p, start, end) => clamp((p - start) / Math.max(0.0001, end - start), 0, 1)

const heroBeatStyle = (cp) => {
  const fadeOut = range(cp, 0.22, 0.36)
  const opacity = 1 - fadeOut
  const y = -fadeOut * 30
  return {
    opacity: opacity.toFixed(3),
    transform: `translate3d(0, ${y.toFixed(1)}px, 0)`,
    pointerEvents: opacity < 0.08 ? 'none' : 'auto'
  }
}

const aboutBeatStyle = (cp) => {
  const enter = range(cp, 0.30, 0.48)
  const y = (1 - enter) * 38
  return {
    opacity: enter.toFixed(3),
    transform: `translate3d(0, ${y.toFixed(1)}px, 0)`,
    pointerEvents: enter < 0.1 ? 'none' : 'auto'
  }
}

const revealUpStyle = (cp, start, end) => {
  const t = range(cp, start, end)
  const y = (1 - t) * 26
  return {
    opacity: t.toFixed(3),
    transform: `translate3d(0, ${y.toFixed(1)}px, 0)`,
    clipPath: `inset(0 0 ${((1 - t) * 100).toFixed(1)}% 0)`
  }
}

const updateMobileExit = () => {
  rafId = 0
  if (reducedMotion.value || isDesktop.value || !mobileContentRef.value) {
    mobileExit.value = 0
    return
  }
  const rect = mobileContentRef.value.getBoundingClientRect()
  const vh = document.documentElement.clientHeight || window.innerHeight || 1
  mobileExit.value = clamp((vh * 0.72 - rect.bottom) / (vh * 0.72), 0, 1)
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(updateMobileExit)
}

const onResize = () => {
  const w = window.innerWidth
  if (Math.abs(w - lastViewportW) > 2) {
    lastViewportW = w
    lockedVh.value = window.innerHeight
  }
  onScroll()
}

const mobilePortraitStyle = computed(() => {
  if (reducedMotion.value) return { opacity: '0.36', visibility: 'visible' }
  const op = Math.max(0, (1 - mobileExit.value * 1.25) * 0.36)
  return {
    opacity: op.toFixed(3),
    visibility: mobileExit.value >= 0.85 ? 'hidden' : 'visible'
  }
})

const mobileContentStyle = computed(() => {
  if (reducedMotion.value || mobileExit.value <= 0.002) return {}
  const ex = mobileExit.value
  return {
    transform: `translate3d(${(ex * 20).toFixed(2)}vw, 0, 0) scale(${(1 - ex * 0.1).toFixed(4)})`,
    transformOrigin: 'right center',
    opacity: Math.max(0, 1 - ex * 1.25).toFixed(3),
    visibility: ex >= 0.85 ? 'hidden' : 'visible'
  }
})

const mobileShimmerStyle = computed(() => {
  const ex = mobileExit.value
  if (reducedMotion.value || ex <= 0.002 || ex >= 0.998) return { opacity: 0 }
  return {
    opacity: (Math.sin(ex * Math.PI) * 0.72).toFixed(3),
    transform: `translate3d(${(-55 + ex * 205).toFixed(2)}%, 0, 0) skewX(-18deg)`
  }
})

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  lastViewportW = window.innerWidth
  lockedVh.value = window.innerHeight
  updateMobileExit()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onResize)
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <StickyStageSection
    v-if="isDesktop"
    id="me"
    track-height="320vh"
    :has-exit="true"
    exit-direction="right"
    enter-from="none"
    :overlap-prev="false"
    :content-end="0.64"
    :exit-start="0.80"
    :z-index="1"
  >
    <template #default="{ contentProgress }">
      <div class="hero-ambient pointer-events-none absolute inset-0" aria-hidden="true" />

      <div class="relative z-10 mx-auto flex h-full w-full max-w-6xl items-center px-4 pb-12 pt-24 sm:px-6 lg:pb-6 lg:pt-20">
        <div class="grid h-full w-full items-center gap-6 lg:grid-cols-12 lg:gap-8">
          <div class="pointer-events-none relative flex items-center justify-center lg:col-span-5">
            <div class="relative aspect-[681/1035] w-full max-w-[420px]">
              <svg
                viewBox="0 0 681 1035"
                class="absolute inset-0 z-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accent))" />
                <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accent))" />
                <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accent))" opacity="0.92" />
              </svg>

              <img
                v-if="handsCutout"
                :src="asset(handsCutout.src)"
                :alt="handsCutout.alt"
                class="relative z-10 h-full w-full object-contain grayscale contrast-[1.18] brightness-[1.04]"
              />

              <svg
                viewBox="0 0 681 1035"
                class="absolute inset-0 z-20 h-full w-full"
                style="mix-blend-mode: color"
                :style="cutoutMaskStyle"
                aria-hidden="true"
              >
                <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accentBright))" />
                <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accentBright))" />
                <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accentBright))" />
              </svg>

              <svg
                viewBox="0 0 681 1035"
                class="absolute inset-0 z-20 h-full w-full opacity-45"
                style="mix-blend-mode: multiply"
                :style="cutoutMaskStyle"
                aria-hidden="true"
              >
                <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accent))" />
                <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accent))" />
                <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accent))" />
              </svg>

              <div
                class="absolute inset-x-0 bottom-0 z-30 h-20"
                style="background: linear-gradient(180deg, transparent 0%, rgb(var(--bg)) 100%)"
              />
            </div>
          </div>

          <div class="relative flex min-h-[60svh] flex-col justify-center lg:col-span-7">
            <div
              class="absolute inset-0 flex flex-col items-center justify-center text-center"
              :style="heroBeatStyle(contentProgress)"
            >
              <p class="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-accentInk">
                {{ site.sections.me.eyebrow }} · {{ profile.location }}
              </p>

              <h1
                class="font-display font-extrabold uppercase leading-[0.82] tracking-tight text-ink"
                style="font-size: clamp(5.75rem, 15.5vw, 9.8rem); text-shadow: 0 14px 40px rgb(var(--glow) / 0.30)"
              >
                <span class="block">{{ firstName }}</span>
                <span class="block text-accentInk">{{ lastName }}</span>
              </h1>

              <div class="mt-5 flex items-center justify-center gap-3 text-lg font-semibold sm:text-2xl">
                <span class="h-2.5 w-2.5 rounded-full bg-accent theme-shadow-sm" aria-hidden="true" />
                <TextDecode :phrases="profile.taglines" :hold-ms="2500" :duration-ms="520" />
              </div>

              <p class="mt-3 font-mono text-xs text-muted sm:text-sm">
                {{ profile.role }}
              </p>

              <div class="mt-7 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                <span>{{ site.sections.me.scrollHint }}</span>
                <Icon name="arrow-down" :size="14" class="text-accentInk motion-safe:animate-bounce" />
              </div>
            </div>

            <div class="w-full space-y-5 text-left" :style="aboutBeatStyle(contentProgress)">
              <div>
                <p
                  class="mb-2 font-mono text-xs uppercase tracking-[0.22em] text-accentInk"
                  :style="revealUpStyle(contentProgress, 0.34, 0.48)"
                >
                  {{ site.sections.me.aboutHeading }}
                </p>
                <p
                  class="max-w-2xl text-[1.06rem] leading-relaxed text-ink/90"
                  :style="revealUpStyle(contentProgress, 0.38, 0.56)"
                >
                  {{ profile.aboutShort }}
                </p>
              </div>

              <div class="space-y-2.5 border-t border-ink/10 pt-4" :style="revealUpStyle(contentProgress, 0.54, 0.72)">
                <h3 class="font-mono text-[11px] uppercase tracking-[0.2em] text-accentInk">
                  {{ site.labels.education }}
                </h3>
                <div class="grid grid-cols-2 gap-3">
                  <article
                    v-for="edu in skills.education"
                    :key="edu.school"
                    class="rounded-2xl border border-ink/10 bg-surface/90 p-3.5 theme-shadow-sm"
                  >
                    <p class="font-display text-lg font-bold leading-tight text-ink">
                      {{ edu.school }}
                    </p>
                    <p class="mt-1 text-xs text-muted">{{ edu.degree }}</p>
                    <p class="mt-1 font-mono text-[10px] text-accentInk">{{ edu.period }}</p>
                  </article>
                </div>
              </div>

              <div class="space-y-2.5 border-t border-ink/10 pt-4">
                <h3
                  class="font-mono text-[11px] uppercase tracking-[0.2em] text-accentInk"
                  :style="revealUpStyle(contentProgress, 0.66, 0.80)"
                >
                  {{ site.labels.certifications }}
                </h3>
                <div class="grid grid-cols-4 gap-2.5">
                  <article
                    v-for="(cert, idx) in skills.certifications"
                    :key="cert.name"
                    :style="revealUpStyle(contentProgress, 0.68 + idx * 0.05, 0.84 + idx * 0.05)"
                    class="rounded-xl border border-ink/10 bg-surface/90 p-3 theme-shadow-sm"
                  >
                    <p class="text-xs font-semibold leading-snug text-ink">{{ cert.name }}</p>
                    <p class="mt-1 font-mono text-[10px] text-muted">{{ cert.issuer }}</p>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>
  </StickyStageSection>

  <section v-else id="me" class="relative z-[1] overflow-x-clip">
    <div
      class="pointer-events-none fixed inset-x-0 top-0 z-0 flex items-center justify-center overflow-hidden"
      :style="[mobilePortraitStyle, { height: lockedVh ? `${lockedVh}px` : '100svh' }]"
      aria-hidden="true"
    >
      <div class="hero-ambient pointer-events-none absolute inset-0" />
      <div class="relative aspect-[681/1035] w-[min(82vw,370px)]">
        <svg viewBox="0 0 681 1035" class="absolute inset-0 z-0 h-full w-full overflow-visible">
          <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accent))" />
          <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accent))" />
          <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accent))" opacity="0.92" />
        </svg>
        <img
          v-if="handsCutout"
          :src="asset(handsCutout.src)"
          :alt="handsCutout.alt"
          class="relative z-10 h-full w-full object-contain grayscale contrast-[1.18] brightness-[1.04]"
        />
        <svg viewBox="0 0 681 1035" class="absolute inset-0 z-20 h-full w-full" style="mix-blend-mode: color" :style="cutoutMaskStyle">
          <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accentBright))" />
          <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accentBright))" />
          <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accentBright))" />
        </svg>
        <svg viewBox="0 0 681 1035" class="absolute inset-0 z-20 h-full w-full opacity-45" style="mix-blend-mode: multiply" :style="cutoutMaskStyle">
          <polygon points="376,184 681,95 681,545 415,475" fill="rgb(var(--accent))" />
          <polygon points="-24,285 318,515 176,725 -24,565" fill="rgb(var(--accent))" />
          <polygon points="255,785 681,665 681,1035 185,1035" fill="rgb(var(--accent))" />
        </svg>
        <div class="absolute inset-x-0 bottom-0 z-30 h-24" style="background: linear-gradient(180deg, transparent 0%, rgb(var(--bg)) 100%)" />
      </div>
    </div>

    <div ref="mobileContentRef" class="relative z-10 mx-auto max-w-3xl px-4 pb-16 pt-24 sm:px-6" :style="mobileContentStyle">
      <div class="relative flex min-h-[78svh] flex-col items-center justify-center text-center">
        <div class="relative z-10 flex flex-col items-center">
          <p class="mb-3 font-mono text-xs uppercase tracking-[0.22em] text-accentInk">
            {{ site.sections.me.eyebrow }} · {{ profile.location }}
          </p>

          <h1
            class="font-display font-extrabold uppercase leading-[0.82] tracking-tight text-ink"
            style="font-size: clamp(5.75rem, 22vw, 8.8rem); text-shadow: 0 14px 40px rgb(var(--glow) / 0.30)"
          >
            <span class="block">{{ firstName }}</span>
            <span class="block text-accentInk">{{ lastName }}</span>
          </h1>

          <div class="mt-5 flex items-center justify-center gap-3 text-xl font-semibold">
            <span class="h-2.5 w-2.5 rounded-full bg-accent theme-shadow-sm" aria-hidden="true" />
            <TextDecode :phrases="profile.taglines" :hold-ms="2500" :duration-ms="520" />
          </div>

          <p class="mt-3 font-mono text-xs text-muted">
            {{ profile.role }}
          </p>

          <div class="mt-8 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            <span>{{ site.sections.me.scrollHint }}</span>
            <Icon name="arrow-down" :size="14" class="text-accentInk motion-safe:animate-bounce" />
          </div>
        </div>
      </div>

      <div class="mt-10 space-y-6">
        <div class="text-center">
          <p class="mb-2 font-mono text-xs uppercase tracking-[0.22em] text-accentInk">
            {{ site.sections.me.aboutHeading }}
          </p>
          <p class="mx-auto max-w-2xl text-sm leading-relaxed text-ink/90 sm:text-base">
            {{ profile.aboutShort }}
          </p>
        </div>

        <div class="space-y-3 border-t border-ink/10 pt-5">
          <h3 class="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-accentInk">
            {{ site.labels.education }}
          </h3>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <article
              v-for="edu in skills.education"
              :key="edu.school"
              class="rounded-2xl border border-ink/10 bg-surface/90 p-4 theme-shadow-sm"
            >
              <p class="font-display text-lg font-bold leading-tight text-ink">
                {{ edu.school }}
              </p>
              <p class="mt-1 text-xs text-muted">{{ edu.degree }}</p>
              <p class="mt-1 font-mono text-[10px] text-accentInk">{{ edu.period }}</p>
            </article>
          </div>
        </div>

        <div class="space-y-3 border-t border-ink/10 pt-5">
          <h3 class="text-center font-mono text-[11px] uppercase tracking-[0.2em] text-accentInk">
            {{ site.labels.certifications }}
          </h3>
          <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <article
              v-for="cert in skills.certifications"
              :key="cert.name"
              class="rounded-xl border border-ink/10 bg-surface/90 p-3.5 theme-shadow-sm"
            >
              <p class="text-xs font-semibold leading-snug text-ink">{{ cert.name }}</p>
              <p class="mt-1 font-mono text-[10px] text-muted">{{ cert.issuer }}</p>
            </article>
          </div>
        </div>
      </div>
    </div>

    <div v-if="!reducedMotion" class="pointer-events-none h-[100svh] w-full" aria-hidden="true" />

    <div
      v-if="!reducedMotion"
      class="pointer-events-none fixed inset-y-0 left-0 z-[20] w-[48%]"
      aria-hidden="true"
      :style="mobileShimmerStyle"
    >
      <div
        class="h-full w-full"
        style="
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgb(var(--accent) / 0.10) 18%,
            rgb(var(--accentBright) / 0.34) 44%,
            rgb(var(--accentBright) / 0.42) 50%,
            rgb(var(--accentBright) / 0.34) 56%,
            rgb(var(--accent) / 0.10) 82%,
            transparent 100%
          );
        "
      />
    </div>
  </section>
</template>
