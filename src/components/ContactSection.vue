<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import { useClipboard } from '@/composables/useClipboard'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { asset } from '@/utils/asset'
import EcosystemCarConvoy from './EcosystemCarConvoy.vue'
import Icon from './Icon.vue'

const { copied, copy } = useClipboard(3000)
const isDesktop = useMediaQuery('(min-width: 1024px)')

const trackRef = ref(null)
const enterProgress = ref(1)
const footerProgress = ref(0)
const reducedMotion = ref(false)
const confettiRunId = ref(0)
const confettiPieces = ref([])
const resumeDone = ref(false)
let resumeTimer = null
let rafId = 0

const socialIcon = (id) => (id === 'tabla' ? 'newspaper' : id)
const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const spawnConfetti = () => {
  const palette = [
    'rgb(var(--accent))',
    'rgb(var(--accentBright))',
    '#FAF6F3',
    '#F59E0B',
    '#A78BFA',
    '#34D399'
  ]
  const id = Date.now()
  confettiRunId.value = id
  const list = []
  const count = 20
  for (let i = 0; i < count; i++) {
    const spread = (i / (count - 1) - 0.5) * 2
    list.push({
      key: `${id}-${i}`,
      color: palette[i % palette.length],
      w: 5 + Math.round(Math.random() * 5),
      h: 4 + Math.round(Math.random() * 4),
      burstX: `${(spread * (70 + Math.random() * 55)).toFixed(1)}px`,
      burstY: `${-(38 + Math.random() * 44).toFixed(1)}px`,
      restX: `${(spread * 82 + (Math.random() - 0.5) * 14).toFixed(1)}px`,
      restY: `${-7 - (i % 3) * 4}px`,
      spinA: `${Math.round((Math.random() - 0.5) * 320)}deg`,
      spinB: `${Math.round((Math.random() - 0.5) * 180)}deg`,
      delay: `${Math.round(Math.random() * 110)}ms`
    })
  }
  confettiPieces.value = list
  setTimeout(() => {
    if (confettiRunId.value === id) confettiPieces.value = []
  }, 3100)
}

const onCopyEmail = async () => {
  const ok = await copy(profile.email)
  if (ok) spawnConfetti()
}

const onResumeDownload = () => {
  resumeDone.value = true
  if (resumeTimer) clearTimeout(resumeTimer)
  resumeTimer = setTimeout(() => {
    resumeDone.value = false
  }, 3000)
}

const updateScroll = () => {
  rafId = 0
  if (!trackRef.value) return
  const rect = trackRef.value.getBoundingClientRect()
  const vh = window.innerHeight || 1
  if (reducedMotion.value) {
    enterProgress.value = 1
  } else {
    enterProgress.value = clamp(1 - rect.top / (vh * 0.72), 0, 1)
  }
  const scrollable = Math.max(1, rect.height - vh)
  footerProgress.value = clamp(-rect.top / scrollable, 0, 1)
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
})

const sectionStyle = computed(() => {
  if (reducedMotion.value) return { zIndex: 7 }
  return {
    marginTop: '-100svh',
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
  if (p < 0.72) return 0
  return Math.min(1, (p - 0.72) / 0.24)
})
</script>

<template>
  <section
    id="contact"
    ref="trackRef"
    class="relative h-[185svh] w-full pointer-events-none"
    :style="sectionStyle"
  >
    <div
      class="sticky top-0 flex h-[100svh] w-full flex-col items-center justify-center px-4 pb-28 pt-20 sm:px-6 lg:pb-36"
      :style="stageStyle"
    >
      <div class="mx-auto w-full max-w-6xl">
        <div class="rounded-[32px] border border-accent/30 bg-surface p-7 theme-shadow sm:p-11 lg:p-14">
          <div class="grid items-center gap-10 lg:grid-cols-12">
            <div class="text-left lg:col-span-7">
              <h2
                class="font-display font-extrabold uppercase leading-[0.92] tracking-tight text-ink"
                style="font-size: clamp(2.85rem, 6.2vw, 5.2rem)"
              >
                <span class="block">{{ site.sections.contact.titleLine1 }}</span>
                <span class="block text-accentInk">{{ site.sections.contact.titleLine2 }}</span>
              </h2>

              <p class="mt-4 max-w-xl text-lg leading-relaxed text-muted sm:text-xl">
                {{ site.sections.contact.body }}
              </p>

              <div class="mt-8 flex flex-wrap items-center gap-4">
                <div class="relative inline-flex">
                  <span
                    v-for="piece in confettiPieces"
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
                  <button
                    type="button"
                    @click="onCopyEmail"
                    class="relative inline-flex min-h-[50px] min-w-[225px] items-center justify-center gap-2.5 rounded-full bg-accent px-6 text-sm font-semibold text-accentOnFill transition hover:brightness-110 theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon :name="copied ? 'check' : 'copy'" :size="16" />
                    <span>{{ copied ? site.labels.copied : profile.email }}</span>
                  </button>
                </div>

                <div class="relative inline-flex">
                  <span
                    v-if="resumeDone"
                    aria-hidden="true"
                    class="ripple-ring pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
                  />
                  <span
                    v-if="resumeDone"
                    aria-hidden="true"
                    class="ripple-ring-delay pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/70"
                  />
                  <a
                    v-if="profile.resume && profile.resume.enabled && profile.resume.href"
                    :href="asset(profile.resume.href)"
                    download
                    @click="onResumeDownload"
                    class="relative inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full border px-6 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    :class="
                      resumeDone
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-500 dark:text-emerald-300'
                        : 'border-accent/35 bg-surface2 text-ink hover:border-accent hover:bg-accent/10'
                    "
                  >
                    <svg
                      v-if="resumeDone"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M5 13l4 4L19 7"
                        stroke="currentColor"
                        stroke-width="2.6"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        class="check-draw"
                      />
                    </svg>
                    <Icon v-else name="download" :size="16" />
                    <span>{{ resumeDone ? site.labels.resumeDownloaded : site.labels.downloadResume }}</span>
                  </a>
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
          <span class="block sm:inline text-ink">{{ site.labels.footerLine1 }}</span>
          <span class="hidden sm:inline">{{ ' ' }}</span>
          <span class="block sm:inline text-accentInk">{{ site.labels.footerLine2 }}</span>
        </p>
      </div>

      <div class="h-1" aria-hidden="true" />
    </footer>
  </section>
</template>
