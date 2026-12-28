<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import profile from '@/data/profile.json'
import { useSections } from '@/composables/useSections'
import { useScrollSpy } from '@/composables/useScrollSpy'
import BrandLogo from './BrandLogo.vue'
import Icon from './Icon.vue'

const { visibleNav } = useSections()
const navIds = computed(() => visibleNav.value.map((item) => item.id))
const activeId = useScrollSpy(navIds)

const headerRef = ref(null)
const menuOpen = ref(false)

const headerLinks = computed(() =>
  profile.links.filter((l) => l.id === 'linkedin' || l.id === 'github')
)

const closeMenu = () => {
  menuOpen.value = false
}

const onDocPointerDown = (e) => {
  if (!menuOpen.value || !headerRef.value) return
  if (!headerRef.value.contains(e.target)) closeMenu()
}

const onKeydown = (e) => {
  if (e.key === 'Escape' && menuOpen.value) closeMenu()
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown)
  document.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header ref="headerRef" class="fixed inset-x-0 top-3 z-[80] px-3 sm:top-4 sm:px-5">
    <div class="mx-auto max-w-5xl">
      <div class="liquid-glass rounded-[24px] px-3 py-2 sm:px-4">
        <div class="relative z-10 flex items-center justify-between gap-3">
          <a
            href="#me"
            :aria-label="profile.name"
            @click="closeMenu"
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
                  : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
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
              class="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-accent/25 bg-surface/35 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Icon :name="link.id" :size="17" />
            </a>

            <button
              type="button"
              :aria-expanded="menuOpen"
              :aria-label="site.labels.navLabel"
              @click="menuOpen = !menuOpen"
              class="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-accent/30 bg-surface/35 text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill theme-shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
            >
              <Icon :name="menuOpen ? 'x' : 'menu'" :size="18" />
            </button>
          </div>
        </div>
      </div>

      <Transition name="menu-drop">
        <nav
          v-if="menuOpen"
          :aria-label="site.labels.navLabel"
          class="liquid-glass mt-2 rounded-[24px] p-2.5 md:hidden"
        >
          <div class="relative z-10 grid grid-cols-2 gap-1.5">
            <a
              v-for="item in visibleNav"
              :key="item.id"
              :href="`#${item.id}`"
              @click="closeMenu"
              class="flex min-h-[44px] items-center justify-center rounded-2xl px-3 text-sm font-medium transition"
              :class="
                activeId === item.id
                  ? 'bg-accent text-accentOnFill theme-shadow-sm'
                  : 'text-ink/85 hover:bg-accent/15 hover:text-ink'
              "
            >
              {{ item.label }}
            </a>
          </div>
        </nav>
      </Transition>
    </div>
  </header>
</template>
