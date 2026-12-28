<script setup>
defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: 18 }
})

const strokeProps = {
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.8,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round'
}
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    aria-hidden="true"
    class="shrink-0"
  >
    <g v-if="name === 'linkedin'" v-bind="strokeProps">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </g>
    <g v-else-if="name === 'github'" v-bind="strokeProps">
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </g>
    <g v-else-if="name === 'arrow-up-right'" v-bind="strokeProps">
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </g>
    <g v-else-if="name === 'arrow-down'" v-bind="strokeProps">
      <path d="m19 12-7 7-7-7" />
      <path d="M12 5v14" />
    </g>
    <g v-else-if="name === 'mail'" v-bind="strokeProps">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </g>
    <g v-else-if="name === 'download'" v-bind="strokeProps">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </g>
    <g v-else-if="name === 'sun'" v-bind="strokeProps">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </g>
    <g v-else-if="name === 'moon'" v-bind="strokeProps">
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </g>
    <g v-else-if="name === 'command'" v-bind="strokeProps">
      <path d="M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3" />
    </g>
    <g v-else-if="name === 'chevron-left'" v-bind="strokeProps">
      <path d="m15 18-6-6 6-6" />
    </g>
    <g v-else-if="name === 'chevron-right'" v-bind="strokeProps">
      <path d="m9 18 6-6-6-6" />
    </g>
    <g v-else-if="name === 'play'" v-bind="strokeProps">
      <polygon points="6 3 20 12 6 21 6 3" />
    </g>
    <g v-else-if="name === 'pause'" v-bind="strokeProps">
      <rect x="6" y="4" width="4" height="16" />
      <rect x="14" y="4" width="4" height="16" />
    </g>
    <g v-else-if="name === 'x'" v-bind="strokeProps">
      <path d="M18 6 6 18M6 6l12 12" />
    </g>
    <g v-else-if="name === 'copy'" v-bind="strokeProps">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </g>
    <g v-else-if="name === 'check'" v-bind="strokeProps">
      <path d="m20 6-11 11-5-5" />
    </g>
    <g v-else-if="name === 'newspaper'" v-bind="strokeProps">
      <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
      <path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6Z" />
    </g>
    <g v-else-if="name === 'user'" v-bind="strokeProps">
      <circle cx="12" cy="8" r="5" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </g>
    <g v-else-if="name === 'pulse'" v-bind="strokeProps">
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </g>
    <g v-else-if="name === 'grid'" v-bind="strokeProps">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
    </g>
    <g v-else-if="name === 'briefcase'" v-bind="strokeProps">
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </g>
    <g v-else-if="name === 'layers'" v-bind="strokeProps">
      <path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
      <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
      <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
    </g>
    <g v-else-if="name === 'rocket'" v-bind="strokeProps">
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </g>
    <g v-else-if="name === 'map-pin'" v-bind="strokeProps">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </g>
    <g v-else-if="name === 'rotate'" v-bind="strokeProps">
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </g>
    <g v-else-if="name === 'arrow-up'" v-bind="strokeProps">
      <path d="m5 12 7-7 7 7" />
      <path d="M12 19V5" />
    </g>
    <g v-else-if="name === 'plus'" v-bind="strokeProps">
      <path d="M12 5v14M5 12h14" />
    </g>
    <g v-else-if="name === 'share'" v-bind="strokeProps">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98" />
    </g>
    <g v-else-if="name === 'menu'" v-bind="strokeProps">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </g>
  </svg>
</template>
