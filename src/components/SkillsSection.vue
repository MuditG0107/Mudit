<script setup>
import { ref, computed } from 'vue'
import site from '@/data/site.json'
import skills from '@/data/skills.json'
import experience from '@/data/experience.json'
import projects from '@/data/projects.json'
import { useMediaQuery } from '@/composables/useMediaQuery'
import StickyStageSection from './StickyStageSection.vue'
import SectionTitle from './SectionTitle.vue'
import PhysicsSkillsBox from './PhysicsSkillsBox.vue'

const isDesktop = useMediaQuery('(min-width: 1024px)')
const categories = computed(() => skills.categories || [])
const activeTab = ref(0)
const gravityMode = ref('zero')
const selectedSkill = ref('')
const stats = ref({ lit: 0, total: 0 })
const arenaRef = ref(null)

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
</script>

<template>
  <StickyStageSection
    id="skills"
    :track-height="isDesktop ? '165vh' : '165svh'"
    :has-exit="true"
    exit-direction="right"
    enter-from="bottom-right"
    :overlap-prev="true"
    :content-end="0.15"
    :exit-start="0.38"
    :z-index="5"
  >
    <template #default="{ progress, enter }">
      <div class="mx-auto flex w-full max-w-5xl flex-col justify-center px-4 pb-12 pt-20 sm:px-6 lg:pb-10">
        <div class="mb-4 lg:mb-6">
          <SectionTitle
            :eyebrow="site.sections.skills.eyebrow"
            :title="site.sections.skills.title"
            :fill-progress="enter"
          />
        </div>

        <div class="liquid-glass grid grid-cols-2 gap-1.5 rounded-[24px] p-1.5 lg:grid-cols-4">
          <button
            v-for="(cat, idx) in categories"
            :key="cat.title"
            type="button"
            :aria-selected="activeTab === idx"
            @click="selectTab(idx)"
            class="relative z-10 min-h-[44px] rounded-[18px] px-2.5 py-2 text-center text-xs font-semibold leading-tight transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:min-h-[46px] lg:px-3 lg:text-sm"
            :class="
              activeTab === idx
                ? 'bg-accent text-accentOnFill theme-shadow-sm'
                : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
            "
          >
            {{ cat.title }}
          </button>
        </div>

        <div class="mt-3.5 lg:mt-5">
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

        <div class="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-ink/10 bg-surface/90 px-3.5 py-2.5 theme-shadow-sm lg:mt-4 lg:gap-3 lg:px-4 lg:py-3">
          <div class="flex min-w-0 flex-wrap items-center gap-1.5 lg:gap-2">
            <template v-if="selectedSkill">
              <span class="font-mono text-[10px] uppercase tracking-wider text-accentInk lg:text-[11px]">
                {{ site.labels.skillsUsedIn }} · {{ selectedSkill }}
              </span>
              <span
                v-for="item in shippedIn"
                :key="item"
                class="rounded-full border border-accent/35 bg-accent/12 px-2.5 py-0.5 text-[11px] font-medium text-ink lg:text-xs"
              >
                {{ item }}
              </span>
            </template>
            <span v-else class="font-mono text-[11px] text-muted lg:text-xs">
              {{ site.labels.skillsIdleHint }}
            </span>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <span class="rounded-full border border-ink/10 bg-surface2 px-2.5 py-1 font-mono text-[10px] text-ink lg:px-3 lg:py-1.5 lg:text-[11px]">
              {{ site.labels.skillsLit }} {{ stats.lit }}/{{ stats.total }}
            </span>
            <button
              type="button"
              @click="firePulse"
              class="min-h-[32px] rounded-full bg-accent px-3 text-xs font-semibold text-accentOnFill transition hover:brightness-110 lg:min-h-[34px] lg:px-3.5"
            >
              {{ site.labels.skillsPulse }}
            </button>
            <button
              type="button"
              @click="toggleGravity"
              class="min-h-[32px] rounded-full border border-accent/35 bg-surface2 px-3 text-xs font-semibold text-ink transition hover:border-accent lg:min-h-[34px] lg:px-3.5"
            >
              {{ gravityMode === 'zero' ? site.labels.skillsZeroG : site.labels.skillsDrop }}
            </button>
          </div>
        </div>
      </div>
    </template>
  </StickyStageSection>
</template>
