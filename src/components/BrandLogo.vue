<script setup>
import { useTheme } from '@/composables/useTheme'

defineProps({
  size: { type: [Number, String], default: 36 }
})

const { isDark } = useTheme()
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    class="shrink-0 rounded-[12px] theme-shadow-sm"
  >
    <defs>
      <linearGradient id="brand-m-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
        <stop offset="0%" :stop-color="isDark ? '#D14B19' : '#806AF8'" />
        <stop offset="52%" :stop-color="isDark ? '#B83E12' : '#634AE8'" />
        <stop offset="100%" :stop-color="isDark ? '#7E2206' : '#3E28B5'" />
      </linearGradient>
      <filter id="brand-m-shadow" x="-20%" y="-20%" width="145%" height="145%">
        <feDropShadow
          dx="0"
          dy="2.5"
          stdDeviation="1.8"
          :flood-color="isDark ? '#220802' : '#120A38'"
          flood-opacity="0.55"
        />
      </filter>
    </defs>
    <rect width="64" height="64" rx="16" fill="url(#brand-m-bg)" />
    <g filter="url(#brand-m-shadow)">
      <polygon points="10,49 14,15 24,15 32,33 40,15 50,15 54,49 44,49 42.2,29.5 34.4,45 29.6,45 21.8,29.5 20,49" fill="#090707" />
      <polygon points="24,15 32,33 32,45 29.6,45 21.8,29.5" fill="#1C1412" opacity="0.55" />
    </g>
  </svg>
</template>
