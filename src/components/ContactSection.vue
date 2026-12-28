<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import { useClipboard } from '@/composables/useClipboard'
import { useMediaQuery } from '@/composables/useMediaQuery'
import EcosystemCarConvoy from './EcosystemCarConvoy.vue'
import Icon from './Icon.vue'

const { copied, copy } = useClipboard(3000)
const isDesktop = useMediaQuery('(min-width: 1024px)')

const trackRef = ref(null)
const cardRef = ref(null)
const enterProgress = ref(1)
const footerProgress = ref(0)
const cardPushUp = ref(0)
const reducedMotion = ref(false)
const confettiRunId = ref(0)
const pilePieces = ref([])
const rainPieces = ref([])
const vibrateRun = ref(false)
const glitchActive = ref(false)
let glitchArmed = true
let glitchTimer = null
let vibrateTimer = null
let rafId = 0

const socialIcon = (id) => (id === 'tabla' ? 'newspaper' : id)
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))
const titleLine1Words = computed(() =>
  String(site.sections.contact.titleLine1 || '')
    .split(/\s+/)
    .filter(Boolean)
)
const titleLine2Words = computed(() =>
  String(site.sections.contact.titleLine2 || '')
    .split(/\s+/)
    .filter(Boolean)
)

const spawnConfetti = () => {
  const palette = [
    'rgb(var(--accent))',
    'rgb(var(--accentBright))',
    'rgb(var(--glitchA))',
    'rgb(var(--ink))',
    '#FAF6F3'
  ]
  const id = Date.now()
  confettiRunId.value = id

  const pile = []
  const pileCount = 30
  for (let i = 0; i < pileCount; i++) {
    const spread = (i / (pileCount - 1) - 0.5) * 2
    pile.push({
      key: `p-${id}-${i}`,
      color: palette[i % palette.length],
      w: 5 + Math.round(Math.random() * 5),
      h: 4 + Math.round(Math.random() * 4),
      burstX: `${(spread * (100 + Math.random() * 68)).toFixed(1)}px`,
      burstY: `${-(46 + Math.random() * 58).toFixed(1)}px`,
      restX: `${(spread * 155 + (Math.random() - 0.5) * 18).toFixed(1)}px`,
      restY: `${-(5 + Math.floor(Math.random() * 14))}px`,
      spinA: `${Math.round((Math.random() - 0.5) * 340)}deg`,
      spinB: `${Math.round((Math.random() - 0.5) * 190)}deg`,
      delay: `${Math.round(Math.random() * 130)}ms`
    })
  }

  const rain = []
  const rainCount = 14
  for (let i = 0; i < rainCount; i++) {
    const side = i % 2 === 0 ? -1 : 1
    const dist = 135 + Math.random() * 75
    rain.push({
      key: `r-${id}-${i}`,
      color: palette[(i + 1) % palette.length],
      w: 4 + Math.round(Math.random() * 5),
      h: 4 + Math.round(Math.random() * 4),
      burstX: `${(side * dist).toFixed(1)}px`,
      burstY: `${-(34 + Math.random() * 46).toFixed(1)}px`,
      driftX: `${(side * (dist + 18 + Math.random() * 44)).toFixed(1)}px`,
      fallY: `${(85 + Math.random() * 60).toFixed(1)}px`,
      spinA: `${Math.round((Math.random() - 0.5) * 360)}deg`,
      spinB: `${Math.round((Math.random() - 0.5) * 280)}deg`,
      delay: `${Math.round(Math.random() * 160)}ms`
    })
  }

  pilePieces.value = pile
  rainPieces.value = rain
  setTimeout(() => {
    if (confettiRunId.value === id) {
      pilePieces.value = []
      rainPieces.value = []
    }
  }, 3150)
}

const triggerGlitch = () => {
  if (reducedMotion.value || !glitchArmed) return
  glitchArmed = false
  glitchActive.value = false
  requestAnimationFrame(() => {
    glitchActive.value = true
    if (glitchTimer) clearTimeout(glitchTimer)
    glitchTimer = setTimeout(() => {
      glitchActive.value = false
    }, 1100)
  })
}

const onCopyEmail = async () => {
  const ok = await copy(profile.email)
  if (!ok) return
  spawnConfetti()
  vibrateRun.value = false
  if (vibrateTimer) clearTimeout(vibrateTimer)
  requestAnimationFrame(() => {
    vibrateRun.value = true
    vibrateTimer = setTimeout(() => {
      vibrateRun.value = false
    }, 460)
  })
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(35)
    } catch {
      return
    }
  }
}

const updateCardPush = (vh) => {
  if (!cardRef.value || footerProgress.value <= 0.01) {
    cardPushUp.value = 0
    return
  }
  const rect = cardRef.value.getBoundingClientRect()
  const baseBottom = rect.bottom + cardPushUp.value
  const footerPx = isDesktop.value ? vh * 0.25 : vh * 0.3333
  const roadTopY = vh - footerPx * footerProgress.value - 72
  const rawPush = Math.max(0, baseBottom - (roadTopY - 20))
  const ramp = clamp((footerProgress.value - 0.01) / 0.05, 0, 1)
  cardPushUp.value = Number((rawPush * ramp).toFixed(1))
}

const updateScroll = () => {
  rafId = 0
  if (!trackRef.value) return
  const rect = trackRef.value.getBoundingClientRect()
  const vh = document.documentElement.clientHeight || window.innerHeight || 1
  if (reducedMotion.value) {
    enterProgress.value = 1
  } else {
    enterProgress.value = clamp(1 - rect.top / (vh * 0.72), 0, 1)
    if (enterProgress.value >= 0.85) triggerGlitch()
    else if (enterProgress.value < 0.35) glitchArmed = true
  }
  const scrollable = Math.max(1, rect.height - vh)
  footerProgress.value = clamp(-rect.top / scrollable, 0, 1)
  updateCardPush(vh)
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(updateScroll)
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  updateScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (rafId) cancelAnimationFrame(rafId)
  if (glitchTimer) clearTimeout(glitchTimer)
  if (vibrateTimer) clearTimeout(vibrateTimer)
})

const sectionStyle = computed(() => {
  if (reducedMotion.value) return { zIndex: 7 }
  return {
    marginTop: '-75svh',
    zIndex: 7
  }
})

const stageStyle = computed(() => {
  if (reducedMotion.value) return {}
  const t = 1 - enterProgress.value
  const eased = t * t
  const op = clamp(enterProgress.value * 1.45, 0, 1)
  return {
    transform: `translate3d(${(-eased * 16).toFixed(2)}vw, ${(eased * 18).toFixed(2)}vh, 0) scale(${(1 - eased * 0.06).toFixed(4)})`,
    opacity: op.toFixed(3),
    visibility: op <= 0.005 ? 'hidden' : 'visible',
    pointerEvents: enterProgress.value < 0.42 ? 'none' : 'auto'
  }
})

const cardTransformStyle = computed(() => ({
  transform: `translate3d(0, ${(-cardPushUp.value).toFixed(1)}px, 0)`
}))

const footerHeight = computed(() => (isDesktop.value ? '25vh' : '33.33svh'))

const footerVisible = computed(() => footerProgress.value > 0.02)

const footerStyle = computed(() => ({
  height: footerHeight.value,
  transform: `translate3d(0, ${((1 - footerProgress.value) * 100).toFixed(2)}%, 0)`,
  opacity: footerVisible.value ? '1' : '0',
  pointerEvents: footerVisible.value ? 'auto' : 'none'
}))

const thankYouOpacity = computed(() => {
  const p = footerProgress.value
  if (p < 0.65) return 0
  return Math.min(1, (p - 0.65) / 0.28)
})
</script>

<template>
  <section
    id="contact"
    ref="trackRef"
    class="relative h-[160svh] w-full pointer-events-none lg:h-[185svh]"
    :style="sectionStyle"
  >
    <div
      class="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center px-4 pb-24 pt-16 sm:px-6 lg:pb-36 lg:pt-20"
      :style="stageStyle"
    >
      <div class="mx-auto w-full max-w-6xl">
        <div
          ref="cardRef"
          class="rounded-[32px] border border-accent/30 bg-surface p-7 theme-shadow will-change-transform sm:p-11 lg:p-14"
          :style="cardTransformStyle"
        >
          <div class="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div class="text-left lg:col-span-7">
              <h2
                class="font-display font-extrabold uppercase leading-[0.92] tracking-tight text-ink"
                style="font-size: clamp(2.7rem, 6.2vw, 5.2rem)"
              >
                <span class="flex flex-wrap gap-x-[0.26em]">
                  <span
                    v-for="(word, idx) in titleLine1Words"
                    :key="`l1-${idx}-${word}`"
                    class="relative inline-block"
                  >
                    <span
                      class="inline-block"
                      :class="{ 'rgb-glitch': glitchActive }"
                      :data-text="word"
                    >
                      {{ word }}
                    </span>
                    <span
                      v-if="glitchActive"
                      class="rgb-glitch-lines"
                      aria-hidden="true"
                    >
                      <span class="rgb-glitch-bar" style="top: 14%; height: 2px; background: rgb(var(--glitchA))" />
                      <span class="rgb-glitch-bar" style="top: 38%; height: 1.5px; background: rgb(var(--glitchB))" />
                      <span class="rgb-glitch-bar" style="top: 63%; height: 2.5px; background: rgb(var(--accentBright))" />
                      <span class="rgb-glitch-bar" style="top: 84%; height: 1.5px; background: rgb(var(--glitchA))" />
                    </span>
                  </span>
                </span>
                <span class="flex flex-wrap gap-x-[0.26em] text-accentInk">
                  <span
                    v-for="(word, idx) in titleLine2Words"
                    :key="`l2-${idx}-${word}`"
                    class="relative inline-block"
                  >
                    <span
                      class="inline-block"
                      :class="{ 'rgb-glitch rgb-glitch-delay': glitchActive }"
                      :data-text="word"
                    >
                      {{ word }}
                    </span>
                    <span
                      v-if="glitchActive"
                      class="rgb-glitch-lines rgb-glitch-delay"
                      aria-hidden="true"
                    >
                      <span class="rgb-glitch-bar" style="top: 14%; height: 2px; background: rgb(var(--glitchA))" />
                      <span class="rgb-glitch-bar" style="top: 38%; height: 1.5px; background: rgb(var(--glitchB))" />
                      <span class="rgb-glitch-bar" style="top: 63%; height: 2.5px; background: rgb(var(--accentBright))" />
                      <span class="rgb-glitch-bar" style="top: 84%; height: 1.5px; background: rgb(var(--glitchA))" />
                    </span>
                  </span>
                </span>
              </h2>

              <p class="mt-4 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
                {{ site.sections.contact.body }}
              </p>

              <div class="mt-8">
                <div class="relative inline-flex w-full sm:w-auto">
                  <span
                    v-if="copied"
                    aria-hidden="true"
                    class="ripple-ring pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
                  />
                  <span
                    v-if="copied"
                    aria-hidden="true"
                    class="ripple-ring-delay pointer-events-none absolute inset-0 rounded-full border-2 border-accentBright/75"
                  />
                  <span
                    v-for="piece in pilePieces"
                    :key="piece.key"
                    class="confetti-piece"
                    aria-hidden="true"
                    :style="{
                      width: `${piece.w}px`,
                      height: `${piece.h}px`,
                      backgroundColor: piece.color,
                      animationDelay: piece.delay,
                      '--burst-x': piece.burstX,
                      '--burst-y': piece.burstY,
                      '--rest-x': piece.restX,
                      '--rest-y': piece.restY,
                      '--spin-a': piece.spinA,
                      '--spin-b': piece.spinB
                    }"
                  />
                  <span
                    v-for="piece in rainPieces"
                    :key="piece.key"
                    class="confetti-rain"
                    aria-hidden="true"
                    :style="{
                      width: `${piece.w}px`,
                      height: `${piece.h}px`,
                      backgroundColor: piece.color,
                      animationDelay: piece.delay,
                      '--burst-x': piece.burstX,
                      '--burst-y': piece.burstY,
                      '--drift-x': piece.driftX,
                      '--fall-y': piece.fallY,
                      '--spin-a': piece.spinA,
                      '--spin-b': piece.spinB
                    }"
                  />
                  <button
                    type="button"
                    @click="onCopyEmail"
                    class="relative inline-flex min-h-[54px] w-full items-center justify-center gap-3 rounded-full bg-accent px-7 text-sm font-semibold text-accentOnFill transition hover:brightness-110 theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:w-auto sm:min-w-[360px]"
                    :class="{ 'btn-vibrate': vibrateRun }"
                  >
                    <svg
                      v-if="copied"
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      class="shrink-0"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        stroke-width="2"
                        class="check-circle-draw"
                      />
                      <path
                        d="M7.5 12.4l3 3 6-6.2"
                        stroke="currentColor"
                        stroke-width="2.4"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="check-draw"
                      />
                    </svg>
                    <Icon v-else name="copy" :size="17" />
                    <span>{{ copied ? site.labels.copied : profile.email }}</span>
                  </button>
                </div>
              </div>
            </div>

            <div class="lg:col-span-5">
              <div class="flex flex-col gap-4">
                <a
                  v-for="link in profile.links"
                  :key="link.id"
                  :href="link.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="flex min-h-[60px] w-full items-center justify-between rounded-2xl border border-ink/10 bg-surface2/85 px-6 text-sm font-semibold text-ink transition hover:translate-x-1 hover:border-accent hover:bg-accent hover:text-accentOnFill theme-shadow-sm"
                >
                  <span class="flex items-center gap-3.5">
                    <Icon :name="socialIcon(link.id)" :size="20" />
                    <span>{{ link.label }}</span>
                  </span>
                  <Icon name="arrow-up-right" :size="17" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <footer
      class="frosted-footer fixed inset-x-0 bottom-0 z-[30] flex flex-col justify-between px-6 py-4 transition-[opacity] duration-200"
      :style="footerStyle"
    >
      <EcosystemCarConvoy v-if="footerVisible" />

      <p class="font-mono text-xs font-medium text-ink">
        {{ site.labels.copyrightPrefix }} {{ profile.name }}
      </p>

      <div class="flex flex-1 items-center justify-center px-2 text-center">
        <p
          class="font-display font-extrabold uppercase leading-tight tracking-tight transition-opacity duration-200 sm:whitespace-nowrap"
          style="font-size: clamp(1.65rem, 3.6vw, 3.2rem); text-shadow: 0 10px 30px rgb(var(--glow) / 0.34)"
          :style="{ opacity: thankYouOpacity }"
        >
          <span class="footer-grad-ink block sm:inline">{{ site.labels.footerLine1 }}</span>
          <span class="hidden sm:inline">{{ ' ' }}</span>
          <span class="footer-grad-accent block sm:inline">{{ site.labels.footerLine2 }}</span>
        </p>
      </div>

      <div class="h-1" aria-hidden="true" />
    </footer>
  </section>
</template>
