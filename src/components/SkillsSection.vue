<script setup>
import { computed } from 'vue'
import site from '@/data/site.json'
import skills from '@/data/skills.json'
import StickyStageSection from './StickyStageSection.vue'
import PhysicsSkillsBox from './PhysicsSkillsBox.vue'

const categories = computed(() => skills.categories || [])

const activeTabIndex = (cp) => {
  const count = categories.value.length
  if (count <= 1) return 0
  return Math.min(count - 1, Math.floor(cp * count))
}

const selectTab = (index, scrollTo) => {
  const count = categories.value.length
  if (count <= 1) return
  scrollTo((index + 0.5) / count)
}
</script>

<template>
  <StickyStageSection
    id="skills"
    track-height="320vh"
    :has-exit="true"
    exit-direction="right"
    enter-from="bottom-right"
    :overlap-prev="true"
    :content-end="0.64"
    :exit-start="0.80"
    :z-index="5"
  >
    <template #default="{ contentProgress, progress, scrollTo }">
      <div class="mx-auto flex w-full max-w-5xl flex-col justify-center px-4 pb-16 pt-24 sm:px-6 lg:pb-10 lg:pt-20">
        <div class="mb-6">
          <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
            {{ site.sections.skills.eyebrow }}
          </p>
          <h2 class="mt-0.5 font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
            {{ site.sections.skills.title }}
          </h2>
        </div>

        <div class="liquid-glass grid grid-cols-2 gap-1.5 rounded-[24px] p-1.5 sm:grid-cols-4">
          <button
            v-for="(cat, idx) in categories"
            :key="cat.title"
            type="button"
            :aria-selected="activeTabIndex(contentProgress) === idx"
            @click="selectTab(idx, scrollTo)"
            class="relative z-10 min-h-[46px] rounded-[18px] px-3 py-2 text-center text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:text-sm"
            :class="
              activeTabIndex(contentProgress) === idx
                ? 'bg-accent text-accentOnFill theme-shadow-sm'
                : 'text-ink/80 hover:bg-accent/15 hover:text-ink'
            "
          >
            {{ cat.title }}
          </button>
        </div>

        <div class="mt-5">
          <PhysicsSkillsBox
            v-if="categories[activeTabIndex(contentProgress)]"
            :items="categories[activeTabIndex(contentProgress)].items"
            :category-key="categories[activeTabIndex(contentProgress)].title"
            :active="progress > 0.01 && progress < 0.99"
          />
        </div>
      </div>
    </template>
  </StickyStageSection>
</template>
