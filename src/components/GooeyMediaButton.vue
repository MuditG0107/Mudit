<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import { useClipboard } from '@/composables/useClipboard'
import Icon from './Icon.vue'

const isOpen = ref(false)
const wrapRef = ref(null)
const { copied, copy } = useClipboard(2200)

const items = computed(() => {
  const list = profile.links.map((link) => ({
    id: link.id,
    label: link.label,
    icon: link.id === 'tabla' ? 'newspaper' : link.id,
    url: link.url
  }))
  list.push({
    id: 'email',
    label: copied.value ? site.labels.copied : site.labels.copyEmail,
    icon: copied.value ? 'check' : 'mail',
    isEmail: true
  })
  return list
})

const toggle = () => {
  isOpen.value = !isOpen.value
}

const onItemClick = (item) => {
  if (item.isEmail) {
    copy(profile.email)
    return
  }
  window.open(item.url, '_blank', 'noopener,noreferrer')
  isOpen.value = false
}

const onDocClick = (e) => {
  if (!isOpen.value || !wrapRef.value) return
  if (!wrapRef.value.contains(e.target)) isOpen.value = false
}

const onKeydown = (e) => {
  if (e.key === 'Escape' && isOpen.value) isOpen.value = false
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocClick)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <div ref="wrapRef" class="relative h-11 w-11">
    <div class="gooey-layer pointer-events-none absolute inset-0" aria-hidden="true">
      <div
        v-for="(item, idx) in items"
        :key="`blob-${item.id}`"
        class="absolute left-0 top-0 h-11 w-11 rounded-full bg-accent transition-transform duration-500"
        :style="{
          transitionTimingFunction: 'cubic-bezier(0.34, 1.48, 0.64, 1)',
          transitionDelay: isOpen ? `${idx * 45}ms` : `${(items.length - 1 - idx) * 35}ms`,
          transform: isOpen
            ? `translate3d(0, ${-(idx + 1) * 56}px, 0) scale(1)`
            : 'translate3d(0, 0, 0) scale(0.75)'
        }"
      />
      <div class="absolute left-0 top-0 h-11 w-11 rounded-full bg-accent" />
    </div>

    <div
      v-for="(item, idx) in items"
      :key="item.id"
      class="absolute left-0 top-0 z-20 flex items-center"
      :style="{
        transition: 'transform 500ms cubic-bezier(0.34, 1.48, 0.64, 1), opacity 260ms ease',
        transitionDelay: isOpen ? `${idx * 45}ms` : `${(items.length - 1 - idx) * 35}ms`,
        transform: isOpen
          ? `translate3d(0, ${-(idx + 1) * 56}px, 0) scale(1)`
          : 'translate3d(0, 0, 0) scale(0.4)',
        opacity: isOpen ? 1 : 0,
        pointerEvents: isOpen ? 'auto' : 'none'
      }"
    >
      <span
        class="pointer-events-none absolute right-[54px] whitespace-nowrap rounded-xl border border-accent/30 bg-surface/95 px-2.5 py-1 font-mono text-[11px] font-medium text-ink shadow-md transition-opacity duration-200"
        :class="isOpen ? 'opacity-100' : 'opacity-0'"
      >
        {{ item.label }}
      </span>
      <button
        type="button"
        @click="onItemClick(item)"
        :aria-label="item.label"
        class="inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accentOnFill transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      >
        <Icon :name="item.icon" :size="18" />
      </button>
    </div>

    <button
      type="button"
      @click="toggle"
      :aria-expanded="isOpen"
      :aria-label="site.labels.mediaMenu"
      class="relative z-30 inline-flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accentOnFill transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      <Icon
        :name="isOpen ? 'plus' : 'share'"
        :size="19"
        class="transition-transform duration-500"
        :style="{
          transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          transform: isOpen ? 'rotate(135deg)' : 'rotate(0deg)'
        }"
      />
    </button>
  </div>
</template>
