<script setup>
import { computed } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import { useSections } from '@/composables/useSections'
import { useScrollSpy } from '@/composables/useScrollSpy'
import BrandLogo from './BrandLogo.vue'
import Icon from './Icon.vue'

const { visibleNav } = useSections()
const navIds = computed(() => visibleNav.value.map((item) => item.id))
const activeId = useScrollSpy(navIds)

const headerLinks = computed(() =>
  profile.links.filter((l) => l.id === 'linkedin' || l.id === 'github')
)
</script>

<template>
  <header class="fixed inset-x-0 top-3 z-[80] px-3 sm:top-4 sm:px-5">
    <div class="liquid-glass mx-auto max-w-5xl rounded-[24px] px-3 py-2 sm:px-4">
      <div class="relative z-10 flex items-center justify-between gap-3">
        <a
          href="#me"
          :aria-label="profile.name"
          class="inline-flex shrink-0 items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <BrandLogo :size="38" />
        </a>

        <nav
          class="hidden items-center gap-1 md:flex"
          :aria-label="site.labels.navLabel"
        >
          <a
            v-for="item in visibleNav"
            :key="item.id"
            :href="`#${item.id}`"
            class="rounded-2xl px-3.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            :class="
              activeId === item.id
                ? 'bg-accent text-accentOnFill theme-shadow-sm'
                : 'text-ink/80 hover:bg-accent/15 hover:text-ink'
            "
          >
            {{ item.label }}
          </a>
        </nav>

        <div class="flex shrink-0 items-center gap-1.5">
          <a
            v-for="link in headerLinks"
            :key="link.id"
            :href="link.url"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="link.label"
            class="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-accent/25 bg-surface/40 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Icon :name="link.id" :size="17" />
          </a>
        </div>
      </div>

      <nav
        class="no-scrollbar relative z-10 mt-2 flex items-center gap-1 overflow-x-auto border-t border-ink/10 pt-2 md:hidden"
        :aria-label="site.labels.navLabel"
      >
        <a
          v-for="item in visibleNav"
          :key="item.id"
          :href="`#${item.id}`"
          class="inline-flex min-h-[36px] shrink-0 items-center rounded-xl px-3 text-xs font-medium transition"
          :class="
            activeId === item.id
              ? 'bg-accent text-accentOnFill theme-shadow-sm'
              : 'text-ink/80 hover:bg-accent/15'
          "
        >
          {{ item.label }}
        </a>
      </nav>
    </div>
  </header>
</template>
