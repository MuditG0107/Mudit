<script setup>
import site from '@/data/site.json'
import { useTheme } from '@/composables/useTheme'
import GooeyMediaButton from './GooeyMediaButton.vue'
import Icon from './Icon.vue'

const { isDark, toggleTheme } = useTheme()

const scrollTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
</script>

<template>
  <aside
    class="fixed bottom-4 right-4 z-[90] sm:bottom-5 sm:right-5"
    :aria-label="site.labels.actionsLabel"
  >
    <div class="liquid-glass flex items-center gap-1.5 rounded-[22px] p-1.5">
      <button
        type="button"
        @click="toggleTheme($event)"
        :aria-label="isDark ? site.labels.themeLight : site.labels.themeDark"
        class="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/25 bg-surface/40 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Icon :name="isDark ? 'sun' : 'moon'" :size="18" />
      </button>

      <div class="relative z-20">
        <GooeyMediaButton />
      </div>

      <button
        type="button"
        @click="scrollTop"
        :aria-label="site.labels.backToTop"
        class="relative z-10 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-accent/25 bg-surface/40 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <Icon name="arrow-up" :size="18" />
      </button>
    </div>
  </aside>
</template>
