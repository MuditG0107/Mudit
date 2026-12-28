<script setup>
import { useSections } from '@/composables/useSections'
import { useTheme } from '@/composables/useTheme'
import ScrollProgress from './components/ScrollProgress.vue'
import SideScrollRail from './components/SideScrollRail.vue'
import AppNav from './components/AppNav.vue'
import FloatingDock from './components/FloatingDock.vue'
import MeSection from './components/MeSection.vue'
import ExperienceSection from './components/ExperienceSection.vue'
import ProjectsSection from './components/ProjectsSection.vue'
import UpdatesSection from './components/UpdatesSection.vue'
import SkillsSection from './components/SkillsSection.vue'
import VenturesSection from './components/VenturesSection.vue'
import ContactSection from './components/ContactSection.vue'

const { isSectionVisible } = useSections()
const { inkWave, inkDroplets, fallbackWipe } = useTheme()
</script>

<template>
  <div class="bg-grid relative min-h-screen overflow-x-clip bg-bg text-ink">
    <svg class="pointer-events-none fixed h-0 w-0 opacity-0" aria-hidden="true">
      <defs>
        <filter id="gooey-filter">
          <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
          <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
        <filter id="ink-splatter-filter" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" result="turb" />
          <feDisplacementMap in="SourceGraphic" in2="turb" scale="44" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>

    <div
      v-if="fallbackWipe"
      :key="fallbackWipe.id"
      class="ink-wipe-fallback"
      :style="{ backgroundColor: fallbackWipe.bg }"
      aria-hidden="true"
    />

    <div
      v-if="inkWave"
      :key="inkWave.id"
      class="ink-splatter-ring"
      :style="{
        left: `${inkWave.x}px`,
        top: `${inkWave.y}px`,
        width: `${inkWave.size}px`,
        height: `${inkWave.size}px`,
        background: `radial-gradient(circle, transparent 58%, ${inkWave.color} 78%, transparent 100%)`
      }"
      aria-hidden="true"
    />

    <span
      v-for="drop in inkDroplets"
      :key="drop.key"
      class="ink-droplet"
      aria-hidden="true"
      :style="{
        left: `${drop.x}px`,
        top: `${drop.y}px`,
        width: drop.size,
        height: drop.size,
        backgroundColor: drop.color,
        animationDelay: drop.delay,
        '--dx': drop.dx,
        '--dy': drop.dy,
        '--sc': drop.scale,
        '--rot': drop.rot
      }"
    />

    <ScrollProgress />
    <SideScrollRail />
    <AppNav />
    <FloatingDock />

    <main>
      <MeSection v-if="isSectionVisible('me')" />
      <ExperienceSection v-if="isSectionVisible('experience')" />
      <ProjectsSection v-if="isSectionVisible('projects')" />
      <UpdatesSection v-if="isSectionVisible('updates')" />
      <SkillsSection v-if="isSectionVisible('skills')" />
      <VenturesSection v-if="isSectionVisible('ventures')" />
      <ContactSection v-if="isSectionVisible('contact')" />
    </main>
  </div>
</template>
