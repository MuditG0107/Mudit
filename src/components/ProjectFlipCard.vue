<script setup>
import { ref, computed, watch } from 'vue'
import Icon from './Icon.vue'

const props = defineProps({
  project: { type: Object, required: true },
  labels: { type: Object, required: true },
  isCenter: { type: Boolean, default: true }
})

const emit = defineEmits(['request-center'])

const flipped = ref(false)

watch(
  () => props.isCenter,
  (val) => {
    if (!val) flipped.value = false
  }
)

const statusClasses = {
  'Open Source': 'bg-accent text-accentOnFill',
  Shipped: 'bg-accent text-accentOnFill',
  'In Progress': 'border border-accent/55 bg-accent/15 text-accentInk',
  Architecture: 'border border-accent/60 bg-accent/10 text-accentInk',
  Hackathon: 'border border-ink/10 bg-surface2 text-muted'
}

const badgeClass = computed(
  () => statusClasses[props.project.status] || statusClasses.Hackathon
)

const visibleStack = computed(() => props.project.techStack.slice(0, 4))
const extraCount = computed(() => Math.max(0, props.project.techStack.length - 4))

const onCardClick = () => {
  if (!props.isCenter) {
    emit('request-center')
    return
  }
  flipped.value = !flipped.value
}

const onKeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    onCardClick()
  }
}
</script>

<template>
  <article
    :tabindex="isCenter ? 0 : -1"
    role="button"
    :aria-pressed="flipped"
    :aria-label="project.title"
    class="flip h-[23.5rem] w-full cursor-pointer rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-[26.5rem]"
    :class="{ 'is-flipped': flipped }"
    @click="onCardClick"
    @keydown="onKeydown"
  >
    <div class="flip-inner relative h-full w-full">
      <div
        class="flip-face absolute inset-0 flex flex-col justify-between overflow-hidden rounded-3xl border bg-surface p-4 theme-shadow sm:p-6"
        :class="isCenter ? 'border-accent/50' : 'border-ink/10'"
      >
        <div>
          <div class="flex items-center justify-between gap-2">
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-wider"
              :class="badgeClass"
            >
              <span
                v-if="project.status === 'In Progress'"
                class="h-1.5 w-1.5 rounded-full bg-accent motion-safe:animate-pulse"
                aria-hidden="true"
              />
              {{ project.status }}
            </span>
            <span class="font-mono text-[11px] text-muted">
              {{ project.period }}
            </span>
          </div>

          <p
            v-if="project.industry"
            class="mt-2.5 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accentInk"
          >
            <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-accent/80" aria-hidden="true" />
            <span>{{ project.industry }}</span>
          </p>

          <h3 class="mt-1.5 font-display text-[1.6rem] font-bold leading-none tracking-tight text-ink sm:mt-2 sm:text-3xl">
            {{ project.title }}
          </h3>

          <p class="mt-2.5 line-clamp-2 text-[13px] font-medium text-ink/85 sm:mt-3 sm:text-sm">
            {{ project.tagline }}
          </p>

          <p class="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted sm:mt-2.5 sm:text-sm">
            {{ project.frontSummary }}
          </p>
        </div>

        <div class="space-y-3">
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="tech in visibleStack"
              :key="tech"
              class="rounded-full border border-ink/10 bg-surface2 px-2.5 py-1 font-mono text-[11px] text-ink"
            >
              {{ tech }}
            </span>
            <span
              v-if="extraCount > 0"
              class="rounded-full border border-ink/10 bg-surface2 px-2.5 py-1 font-mono text-[11px] text-muted"
            >
              +{{ extraCount }}
            </span>
          </div>

          <div class="flex items-center justify-end gap-1.5 font-mono text-[11px] text-accentInk">
            <Icon name="rotate" :size="13" />
            <span>{{ labels.clickToFlip }}</span>
          </div>
        </div>
      </div>

      <div
        class="flip-face flip-back absolute inset-0 flex flex-col overflow-hidden rounded-3xl border border-accent/60 bg-surface p-4 theme-shadow sm:p-6"
      >
        <div class="mb-3 flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p
              v-if="project.industry"
              class="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-accentInk"
            >
              {{ project.industry }}
            </p>
            <h3 class="font-display text-2xl font-bold leading-tight text-ink">
              {{ project.title }}
            </h3>
          </div>
          <button
            type="button"
            :aria-label="labels.flipBack"
            class="inline-flex h-10 w-10 shrink-0 -mr-2 -mt-2 items-center justify-center rounded-full text-muted transition hover:bg-surface2 hover:text-ink"
            @click.stop="flipped = false"
          >
            <Icon name="x" :size="17" />
          </button>
        </div>

        <div class="flex-1 space-y-3.5 overflow-y-auto overscroll-contain pr-1 text-sm">
          <div>
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-accentInk">
              {{ labels.problem }}
            </p>
            <p class="mt-1 leading-relaxed text-muted">
              {{ project.problem }}
            </p>
          </div>

          <div>
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-accentInk">
              {{ labels.solution }}
            </p>
            <p class="mt-1 leading-relaxed text-muted">
              {{ project.solution }}
            </p>
          </div>

          <div v-if="project.highlights && project.highlights.length">
            <p class="font-mono text-[10px] uppercase tracking-[0.18em] text-accentInk">
              {{ labels.highlights }}
            </p>
            <ul class="mt-1.5 space-y-1.5 text-xs leading-relaxed text-muted">
              <li
                v-for="item in project.highlights.slice(0, 3)"
                :key="item"
                class="flex gap-2"
              >
                <span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <span>{{ item }}</span>
              </li>
            </ul>
          </div>
        </div>

        <div
          v-if="project.githubUrl || project.liveUrl"
          class="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3"
        >
          <a
            v-if="project.githubUrl"
            :href="project.githubUrl"
            target="_blank"
            rel="noopener noreferrer"
            @click.stop
            class="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-accent px-4 text-xs font-semibold text-accentOnFill transition hover:brightness-110"
          >
            <Icon name="github" :size="14" />
            {{ labels.githubRepo }}
          </a>
          <a
            v-if="project.liveUrl"
            :href="project.liveUrl"
            target="_blank"
            rel="noopener noreferrer"
            @click.stop
            class="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-ink/15 bg-surface2 px-4 text-xs font-medium text-ink transition hover:border-accent/60"
          >
            {{ labels.liveDemo }}
            <Icon name="arrow-up-right" :size="14" />
          </a>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped>
.flip {
  perspective: 1200px;
}

.flip-inner {
  transform-style: preserve-3d;
  transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.flip-face {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  transform-style: preserve-3d;
}

.flip-back {
  transform: rotateY(180deg);
}

.is-flipped .flip-inner {
  transform: rotateY(180deg);
}

@media (prefers-reduced-motion: reduce) {
  .flip-inner {
    transition: none;
  }
}
</style>
