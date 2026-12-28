<script setup>
import Icon from './Icon.vue'

defineProps({
  press: { type: Object, required: true },
  label: { type: String, required: true }
})
</script>

<template>
  <article
    class="flex h-full flex-col justify-between overflow-hidden rounded-[28px] border border-accent/25 bg-surface p-6 theme-shadow sm:p-7"
  >
    <div>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-accentInk">
          <Icon name="newspaper" :size="14" />
          <span>{{ press.publication }}</span>
        </div>
        <span class="font-mono text-[11px] text-muted">{{ press.date }}</span>
      </div>

      <h3 class="mt-3 font-display text-lg font-bold leading-snug text-ink sm:text-xl">
        {{ press.headline }}
      </h3>

      <blockquote class="relative mt-5 pl-5">
        <span
          aria-hidden="true"
          class="absolute -top-2 left-0 font-display text-4xl font-extrabold leading-none text-accentInk"
        >
          “
        </span>
        <p class="font-display text-lg font-semibold leading-snug tracking-tight text-ink sm:text-xl">
          {{ press.quote }}
        </p>
      </blockquote>

      <p
        v-if="press.secondaryQuote"
        class="mt-4 border-l-2 border-accent/45 pl-3.5 text-xs italic leading-relaxed text-muted sm:text-sm"
      >
        “{{ press.secondaryQuote }}”
      </p>
    </div>

    <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4">
      <p class="font-mono text-[11px] text-muted">
        — {{ press.attribution }}
      </p>
      <a
        :href="press.url"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-accentOnFill transition hover:brightness-110 theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        {{ label }}
        <Icon name="arrow-up-right" :size="15" />
      </a>
    </div>
  </article>
</template>
