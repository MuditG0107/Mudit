<script setup>
import site from '@/data/site.json'
import ventures from '@/data/ventures.json'
import { asset } from '@/utils/asset'
import StickyStageSection from './StickyStageSection.vue'
import Icon from './Icon.vue'
</script>

<template>
  <StickyStageSection
    id="ventures"
    track-height="170vh"
    :has-exit="true"
    exit-direction="left"
    enter-from="bottom-left"
    :overlap-prev="true"
    :exit-start="0.72"
    :z-index="6"
  >
    <template #default>
      <div class="mx-auto flex w-full max-w-6xl flex-col justify-center px-4 pb-16 pt-24 sm:px-6 lg:pb-10 lg:pt-20">
        <div class="mb-8">
          <p class="font-mono text-xs uppercase tracking-[0.2em] text-accentInk">
            {{ site.sections.ventures.eyebrow }}
          </p>
          <h2 class="mt-0.5 font-display text-4xl font-extrabold uppercase tracking-tight text-ink sm:text-5xl">
            {{ site.sections.ventures.title }}
          </h2>
        </div>

        <div class="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          <article
            v-for="venture in ventures"
            :key="venture.id"
            class="flex flex-col justify-between rounded-3xl border border-ink/10 bg-surface p-6 theme-shadow"
          >
            <div>
              <div class="flex items-center justify-between gap-3">
                <img
                  v-if="venture.logo"
                  :src="asset(venture.logo)"
                  :alt="venture.name"
                  class="h-10 w-10 rounded-xl border border-ink/10 object-cover"
                />
                <span
                  v-if="venture.status"
                  class="rounded-full border border-accent/50 bg-accent/10 px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-accentInk"
                >
                  {{ venture.status }}
                </span>
              </div>

              <h3 class="mt-5 font-display text-xl font-bold text-ink">
                {{ venture.name }}
              </h3>
              <p class="mt-1 text-sm font-medium text-ink/80">
                {{ venture.tagline }}
              </p>
              <p class="mt-3 text-sm leading-relaxed text-muted">
                {{ venture.description }}
              </p>
            </div>

            <a
              v-if="venture.url"
              :href="venture.url"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-6 inline-flex min-h-[42px] w-fit items-center gap-2 rounded-full bg-accent px-5 text-xs font-semibold text-accentOnFill transition hover:brightness-110"
            >
              {{ site.labels.visit }}
              <Icon name="arrow-up-right" :size="14" />
            </a>
          </article>
        </div>
      </div>
    </template>
  </StickyStageSection>
</template>
