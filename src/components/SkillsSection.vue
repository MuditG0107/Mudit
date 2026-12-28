<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import skills from '@/data/skills.json'
import experience from '@/data/experience.json'
import projects from '@/data/projects.json'
import { useMediaQuery } from '@/composables/useMediaQuery'
import StickyStageSection from './StickyStageSection.vue'
import PhysicsSkillsBox from './PhysicsSkillsBox.vue'

const isDesktop = useMediaQuery('(min-width: 1024px)')
const categories = computed(() => skills.categories || [])
const activeTab = ref(0)
const gravityMode = ref('zero')
const selectedSkill = ref('')
const stats = ref({ lit: 0, total: 0 })
const arenaRef = ref(null)

const sectionRef = ref(null)
const contentRef = ref(null)
const enterProgress = ref(1)
const exitProgress = ref(0)
const reducedMotion = ref(false)
let rafId = 0

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const matchesSkill = (textList, needle) => {
  const q = needle.toLowerCase()
  return textList.some((s) => String(s || '').toLowerCase().includes(q))
}

const shippedIn = computed(() => {
  if (!selectedSkill.value) return []
  const q = selectedSkill.value
  const out = []
  for (const p of projects) {
    const bag = [p.title, p.tagline, p.frontSummary, p.solution, ...(p.techStack || [])]
    if (matchesSkill(bag, q)) out.push(p.title)
  }
  for (const e of experience) {
    const bag = [e.organization, e.role, e.summary, ...(e.skills || []), ...(e.highlights || [])]
    if (matchesSkill(bag, q)) out.push(e.organization)
  }
  return [...new Set(out)].slice(0, 4)
})

const selectTab = (idx) => {
  activeTab.value = idx
  selectedSkill.value = ''
}

const toggleGravity = () => {
  gravityMode.value = gravityMode.value === 'zero' ? 'low' : 'zero'
}

const firePulse = () => {
  if (arenaRef.value && typeof arenaRef.value.pulse === 'function') {
    arenaRef.value.pulse()
  }
}

const onUpdateStats = (next) => {
  stats.value = next
}

const updateMobileScroll = () => {
  rafId = 0
  if (reducedMotion.value || isDesktop.value || !sectionRef.value || !contentRef.value) return
  const sRect = sectionRef.value.getBoundingClientRect()
  const cRect = contentRef.value.getBoundingClientRect()
  const vh = window.innerHeight || 1
  enterProgress.value = clamp(1 - sRect.top / (vh * 0.72), 0, 1)
  exitProgress.value = clamp((vh * 0.72 - cRect.bottom) / (vh * 0.72), 0, 1)
}

const onScroll = () => {
  if (!rafId) rafId = requestAnimationFrame(updateMobileScroll)
}

const mobileOpacity = computed(() => {
  if (reducedMotion.value) return 1
  return Math.min(
    clamp(enterProgress.value * 1.45, 0, 1),
    Math.max(0, 1 - exitProgress.value * 1.25)
  )
})

const mobileContentStyle = computed(() => {
  if (reducedMotion.value) return {}
  const t = 1 - enterProgress.value
  const eased = t * t
  const ex = exitProgress.value
  return {
    transform: `translate3d(${(eased * 16 + ex * 20).toFixed(2)}vw, ${(eased * 18).toFixed(2)}vh, 0) scale(${((1 - eased * 0.06) * (1 - ex * 0.1)).toFixed(4)})`,
    transformOrigin: 'right center',
    opacity: mobileOpacity.value.toFixed(3),
    filter: ex > 0.008 ? `blur(${(ex * 5).toFixed(2)}px)` : 'none',
    visibility: mobileOpacity.value <= 0.005 ? 'hidden' : 'visible',
    pointerEvents: ex > 0.45 || enterProgress.value < 0.42 ? 'none' : 'auto'
  }
})

const mobileShimmerStyle = computed(() => {
  const ex = exitProgress.value
  if (reducedMotion.value || ex <= 0.002 || ex >= 0.998) return { opacity: 0 }
  return {
    opacity: (Math.sin(ex * Math.PI) * 0.72).toFixed(3),
    transform: `translate3d(${(-55 + ex * 205).toFixed(2)}%, 0, 0) skewX(-18deg)`
  }
})

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  updateMobileScroll()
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
  <StickyStageSection
    v-if="isDesktop"
    id="skills"
    track-height="185vh"
    :has-exit="true"
    exit-direction="right"
    enter-from="bottom-right"
    :overlap-prev="true"
    :content-end="0.30"
    :exit-start="0.65"
    :z-index="5"
  >
    <template #default="{ progress }">
      <div class="mx-auto flex w-full max-w-5xl flex-col justify-center px-6 pb-10 pt-20">
        <div class="mb-6">
          <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
            {{ site.sections.skills.eyebrow }}
          </p>
          <h2 class="mt-0.5 font-display text-5xl font-extrabold uppercase tracking-tight text-ink">
            {{ site.sections.skills.title }}
          </h2>
        </div>

        <div class="liquid-glass grid grid-cols-4 gap-1.5 rounded-[24px] p-1.5">
          <button
            v-for="(cat, idx) in categories"
            :key="cat.title"
            type="button"
            :aria-selected="activeTab === idx"
            @click="selectTab(idx)"
            class="relative z-10 min-h-[46px] rounded-[18px] px-3 py-2 text-center text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            :class="
              activeTab === idx
                ? 'bg-accent text-accentOnFill theme-shadow-sm'
                : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
            "
          >
            {{ cat.title }}
          </button>
        </div>

        <div class="mt-5">
          <PhysicsSkillsBox
            v-if="categories[activeTab]"
            ref="arenaRef"
            :items="categories[activeTab].items"
            :category-key="categories[activeTab].title"
            :gravity-mode="gravityMode"
            :all-lit-label="site.labels.skillsAllLit"
            :active="progress > 0.01 && progress < 0.99"
            @select-skill="selectedSkill = $event"
            @update:stats="onUpdateStats"
          />
        </div>

        <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink/10 bg-surface/90 px-4 py-3 theme-shadow-sm">
          <div class="flex min-w-0 flex-wrap items-center gap-2">
            <template v-if="selectedSkill">
              <span class="font-mono text-[11px] uppercase tracking-wider text-accentInk">
                {{ site.labels.skillsUsedIn }} · {{ selectedSkill }}
              </span>
              <span
                v-for="item in shippedIn"
                :key="item"
                class="rounded-full border border-accent/35 bg-accent/12 px-2.5 py-0.5 text-xs font-medium text-ink"
              >
                {{ item }}
              </span>
            </template>
            <span v-else class="font-mono text-xs text-muted">
              {{ site.labels.skillsIdleHint }}
            </span>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <span class="rounded-full border border-ink/10 bg-surface2 px-3 py-1.5 font-mono text-[11px] text-ink">
              {{ site.labels.skillsLit }} {{ stats.lit }}/{{ stats.total }}
            </span>
            <button
              type="button"
              @click="firePulse"
              class="min-h-[34px] rounded-full bg-accent px-3.5 text-xs font-semibold text-accentOnFill transition hover:brightness-110"
            >
              {{ site.labels.skillsPulse }}
            </button>
            <button
              type="button"
              @click="toggleGravity"
              class="min-h-[34px] rounded-full border border-accent/35 bg-surface2 px-3.5 text-xs font-semibold text-ink transition hover:border-accent"
            >
              {{ gravityMode === 'zero' ? site.labels.skillsZeroG : site.labels.skillsDrop }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </StickyStageSection>

  <section
    v-else
    id="skills"
    ref="sectionRef"
    class="relative overflow-x-clip"
    :style="reducedMotion ? { zIndex: 5 } : { marginTop: '-100svh', zIndex: 5 }"
  >
    <div ref="contentRef" class="mx-auto max-w-5xl px-4 pb-20 pt-24 sm:px-6" :style="mobileContentStyle">
      <div class="mb-5">
        <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
          {{ site.sections.skills.eyebrow }}
        </p>
        <h2 class="mt-0.5 font-display text-4xl font-extrabold uppercase tracking-tight text-ink">
          {{ site.sections.skills.title }}
        </h2>
      </div>

      <div class="liquid-glass grid grid-cols-2 gap-1.5 rounded-[24px] p-1.5">
        <button
          v-for="(cat, idx) in categories"
          :key="cat.title"
          type="button"
          :aria-selected="activeTab === idx"
          @click="selectTab(idx)"
          class="relative z-10 min-h-[46px] rounded-[18px] px-2.5 py-2 text-center text-xs font-semibold leading-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          :class="
            activeTab === idx
              ? 'bg-accent text-accentOnFill theme-shadow-sm'
              : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
          "
        >
          {{ cat.title }}
        </button>
      </div>

      <div class="mt-4">
        <PhysicsSkillsBox
          v-if="categories[activeTab]"
          ref="arenaRef"
          :items="categories[activeTab].items"
          :category-key="categories[activeTab].title"
          :gravity-mode="gravityMode"
          :all-lit-label="site.labels.skillsAllLit"
          :active="enterProgress > 0.2 && exitProgress < 0.8"
          @select-skill="selectedSkill = $event"
          @update:stats="onUpdateStats"
        />
      </div>

      <div class="mt-3 space-y-2.5 rounded-2xl border border-ink/10 bg-surface/90 p-3.5 theme-shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="rounded-full border border-ink/10 bg-surface2 px-2.5 py-1 font-mono text-[10px] text-ink">
            {{ site.labels.skillsLit }} {{ stats.lit }}/{{ stats.total }}
          </span>
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="firePulse"
              class="min-h-[34px] rounded-full bg-accent px-3.5 text-xs font-semibold text-accentOnFill"
            >
              {{ site.labels.skillsPulse }}
            </button>
            <button
              type="button"
              @click="toggleGravity"
              class="min-h-[34px] rounded-full border border-accent/35 bg-surface2 px-3.5 text-xs font-semibold text-ink"
            >
              {{ gravityMode === 'zero' ? site.labels.skillsZeroG : site.labels.skillsDrop }}
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <template v-if="selectedSkill">
            <span class="font-mono text-[10px] uppercase tracking-wider text-accentInk">
              {{ site.labels.skillsUsedIn }} · {{ selectedSkill }}
            </span>
            <span
              v-for="item in shippedIn"
              :key="item"
              class="rounded-full border border-accent/35 bg-accent/12 px-2.5 py-0.5 text-[11px] font-medium text-ink"
            >
              {{ item }}
            </span>
          </template>
          <span v-else class="font-mono text-[11px] text-muted">
            {{ site.labels.skillsIdleHint }}
          </span>
        </div>
      </div>
    </div>

    <div v-if="!reducedMotion" class="pointer-events-none h-[100svh] w-full" aria-hidden="true" />

    <div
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
