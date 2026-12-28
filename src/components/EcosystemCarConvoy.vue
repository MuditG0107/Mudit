<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import site from '@/data/site.json'
import skills from '@/data/skills.json'

const roadRef = ref(null)
const cars = ref([])
const mouseX = ref(null)

let rafId = 0
let lastTime = 0
let touchHoldTimer = null
let touchHoldActive = false
let touchDownTime = 0

const CRUISE_SPEED = 72
const CRUISE_GAP = 72
const JAM_GAP = 16
const MAX_ACCEL = 115
const MAX_DECEL = 220

const MODELS = ['ferrari', 'motorcycle', 'van', 'truck', 'suv', 'coupe']

const initCars = () => {
  const items = skills.ecosystem || []
  const roadW = roadRef.value ? roadRef.value.clientWidth : window.innerWidth
  const estWidth = (label) => Math.max(116, Math.min(300, label.length * 9.2 + 44))

  let cursor = Math.min(0, roadW - items.reduce((acc, s) => acc + estWidth(s) + CRUISE_GAP, 0))
  cars.value = items.map((label, i) => {
    const w = estWidth(label)
    const car = {
      id: `${i}-${label}`,
      label,
      model: MODELS[i % MODELS.length],
      w,
      x: cursor,
      speed: CRUISE_SPEED,
      braking: false,
      released: true,
      wheelAngle: 0
    }
    cursor += w + CRUISE_GAP
    return car
  })
}

const tick = (now) => {
  rafId = requestAnimationFrame(tick)
  if (!roadRef.value || !cars.value.length) return
  if (!lastTime) lastTime = now
  const dt = Math.min(0.04, (now - lastTime) / 1000)
  lastTime = now

  const roadW = roadRef.value.clientWidth || window.innerWidth
  const list = cars.value
  const sorted = [...list].sort((a, b) => a.x - b.x)
  const mx = mouseX.value

  for (let i = sorted.length - 1; i >= 0; i--) {
    const car = sorted[i]
    const front = car.x + car.w
    const ahead = i < sorted.length - 1 ? sorted[i + 1] : null

    const mouseBlocking = mx !== null && mx >= front - 6 && mx <= front + 54

    let mustWaitForAhead = false
    let desiredSpeed = CRUISE_SPEED

    if (mouseBlocking) {
      desiredSpeed = 0
      car.released = false
    } else if (ahead) {
      const gap = ahead.x - front
      if (gap <= JAM_GAP) {
        desiredSpeed = 0
        car.released = false
      } else if (!car.released) {
        if (gap < CRUISE_GAP) {
          desiredSpeed = 0
          mustWaitForAhead = true
        } else {
          car.released = true
        }
      } else if (gap < CRUISE_GAP && ahead.speed < CRUISE_SPEED * 0.95) {
        if (gap < JAM_GAP + 28) {
          desiredSpeed = Math.min(ahead.speed, (gap - JAM_GAP) * 2.2)
          if (desiredSpeed < 8) {
            desiredSpeed = 0
            car.released = false
          }
        }
      }
    } else {
      car.released = true
    }

    if (car.speed > desiredSpeed) {
      car.speed = Math.max(desiredSpeed, car.speed - MAX_DECEL * dt)
      car.braking = car.speed < CRUISE_SPEED * 0.85 || mustWaitForAhead || mouseBlocking
    } else {
      car.speed = Math.min(desiredSpeed, car.speed + MAX_ACCEL * dt)
      car.braking = desiredSpeed === 0
    }

    car.x += car.speed * dt
    car.wheelAngle += car.speed * dt * 0.14
  }

  for (const car of sorted) {
    if (car.x > roadW + 40) {
      let minX = sorted[0].x
      for (const other of sorted) {
        if (other !== car && other.x < minX) minX = other.x
      }
      car.x = Math.min(-car.w - 20, minX - car.w - CRUISE_GAP)
      car.speed = CRUISE_SPEED
      car.released = true
      car.braking = false
    }
  }
}

const onPointerDown = (e) => {
  if (!roadRef.value) return
  const rect = roadRef.value.getBoundingClientRect()
  if (e.pointerType === 'touch') {
    if (touchHoldActive) {
      if (touchHoldTimer) clearTimeout(touchHoldTimer)
      touchHoldActive = false
      mouseX.value = null
      return
    }
    touchDownTime = performance.now()
    mouseX.value = e.clientX - rect.left
    return
  }
  mouseX.value = e.clientX - rect.left
}

const onPointerMove = (e) => {
  if (!roadRef.value) return
  const rect = roadRef.value.getBoundingClientRect()
  mouseX.value = e.clientX - rect.left
}

const onPointerUp = (e) => {
  if (e.pointerType !== 'touch') return
  const heldMs = performance.now() - touchDownTime
  if (heldMs < 350) {
    touchHoldActive = true
    if (touchHoldTimer) clearTimeout(touchHoldTimer)
    touchHoldTimer = setTimeout(() => {
      touchHoldActive = false
      mouseX.value = null
    }, 2200)
  } else {
    touchHoldActive = false
    mouseX.value = null
  }
}

const onPointerLeave = (e) => {
  if (e.pointerType === 'touch' && touchHoldActive) return
  if (touchHoldTimer) clearTimeout(touchHoldTimer)
  touchHoldActive = false
  mouseX.value = null
}

onMounted(() => {
  initCars()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!reduced) {
    lastTime = 0
    rafId = requestAnimationFrame(tick)
  }
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (touchHoldTimer) clearTimeout(touchHoldTimer)
})
</script>

<template>
  <div
    ref="roadRef"
    class="pointer-events-auto absolute inset-x-0 -top-[72px] h-[72px] overflow-hidden"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerLeave"
    @pointerleave="onPointerLeave"
  >
    <p
      class="pointer-events-none absolute inset-0 z-0 flex select-none items-center justify-center font-display text-2xl font-extrabold uppercase tracking-[0.22em] text-accentInk/35 sm:text-4xl"
      aria-hidden="true"
    >
      {{ site.sections.contact.ecosystemHeading }}
    </p>

    <div
      v-for="car in cars"
      :key="car.id"
      class="absolute bottom-0 left-0 z-10 flex flex-col items-center"
      :style="{
        width: `${car.w}px`,
        transform: `translate3d(${car.x.toFixed(1)}px, 0, 0)`
      }"
    >
      <span
        class="mb-[-1px] inline-flex items-center whitespace-nowrap rounded-lg border border-accent/45 bg-surface px-3.5 py-1 font-mono text-xs font-bold text-ink shadow-sm sm:text-sm"
      >
        {{ car.label }}
      </span>

      <svg v-if="car.model === 'ferrari'" width="62" height="22" viewBox="0 0 62 22" fill="none" aria-hidden="true">
        <path d="M3 16l2-3h5L18 8h16l10 4 13 1.5c1.5.2 2.5 1 2.5 2.5v1H3v-1Z" fill="rgb(var(--accent))" />
        <path d="M2 10.5l4.5 1-.8 2.5H2v-3.5Z" fill="rgb(var(--accentBright))" />
        <path d="M21 9.5h12l7 3.5H16l5-3.5Z" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="2" y="13" width="3" height="2.4" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="57" y="13.8" width="3.5" height="2" rx="1" fill="#FDE68A" />
        <circle cx="15" cy="17.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="48" cy="17.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="15" y1="14.5" x2="15" y2="20.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 15 17.5)`" />
        <line x1="48" y1="14.5" x2="48" y2="20.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 48 17.5)`" />
      </svg>

      <svg v-else-if="car.model === 'motorcycle'" width="46" height="22" viewBox="0 0 46 22" fill="none" aria-hidden="true">
        <path d="M9 15l7-6h11l6 4 4 2h-6l-4 2H17l-8-2Z" fill="rgb(var(--accent))" />
        <path d="M27 8l4-3h4l-2 4" stroke="rgb(var(--ink))" stroke-width="1.6" stroke-linecap="round" />
        <rect x="5" y="11" width="3" height="2.4" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="36" y="10" width="3" height="2.4" rx="1" fill="#FDE68A" />
        <circle cx="11" cy="17" r="4.5" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="35" cy="17" r="4.5" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="11" y1="13.8" x2="11" y2="20.2" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 11 17)`" />
        <line x1="35" y1="13.8" x2="35" y2="20.2" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 35 17)`" />
      </svg>

      <svg v-else-if="car.model === 'van'" width="56" height="24" viewBox="0 0 56 24" fill="none" aria-hidden="true">
        <path d="M4 18V7a3 3 0 0 1 3-3h34l8 7 3 2v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="rgb(var(--accent))" />
        <rect x="8" y="6.5" width="12" height="6" rx="1.5" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="23" y="6.5" width="12" height="6" rx="1.5" fill="rgb(var(--surface))" opacity="0.72" />
        <path d="M38 6.5h4l5 5.5v0.5H38V6.5Z" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="1.5" y="12.5" width="3" height="3.5" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="50.5" y="13.5" width="3.5" height="3" rx="1" fill="#FDE68A" />
        <circle cx="14" cy="19.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="42" cy="19.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="14" y1="16.5" x2="14" y2="22.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 14 19.5)`" />
        <line x1="42" y1="16.5" x2="42" y2="22.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 42 19.5)`" />
      </svg>

      <svg v-else-if="car.model === 'truck'" width="62" height="24" viewBox="0 0 62 24" fill="none" aria-hidden="true">
        <rect x="3" y="10" width="32" height="8" rx="1.5" fill="rgb(var(--accentBright))" />
        <path d="M35 18V5.5a2 2 0 0 1 2-2h11l7 6.5 4 2.5V18H35Z" fill="rgb(var(--accent))" />
        <path d="M39 6h8l5.5 5.5H39V6Z" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="1" y="12.5" width="3" height="3.2" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="57.5" y="13.5" width="3.5" height="3" rx="1" fill="#FDE68A" />
        <circle cx="13" cy="19.5" r="4.3" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="26" cy="19.5" r="4.3" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="49" cy="19.5" r="4.3" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="13" y1="16.5" x2="13" y2="22.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 13 19.5)`" />
        <line x1="26" y1="16.5" x2="26" y2="22.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 26 19.5)`" />
        <line x1="49" y1="16.5" x2="49" y2="22.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 49 19.5)`" />
      </svg>

      <svg v-else-if="car.model === 'suv'" width="56" height="24" viewBox="0 0 56 24" fill="none" aria-hidden="true">
        <path d="M4 18V8.5l4-3.5h28l7 6 9 1.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="rgb(var(--accent))" />
        <path d="M10 7.2h23l5.5 4.8H8l2-4.8Z" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="1" y="12" width="3.5" height="3.2" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="50.5" y="13" width="3.5" height="2.8" rx="1" fill="#FDE68A" />
        <circle cx="14" cy="19.3" r="4.5" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="42" cy="19.3" r="4.5" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="14" y1="16.2" x2="14" y2="22.4" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 14 19.3)`" />
        <line x1="42" y1="16.2" x2="42" y2="22.4" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 42 19.3)`" />
      </svg>

      <svg v-else width="54" height="22" viewBox="0 0 54 22" fill="none" aria-hidden="true">
        <path d="M4 15v-3.5l5-6.5h22l7 6.5h11a3 3 0 0 1 3 3V15a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z" fill="rgb(var(--accent))" />
        <path d="M11 6.5h18l5 5H7.5l3.5-5Z" fill="rgb(var(--surface))" opacity="0.72" />
        <rect x="1" y="10.5" width="3.5" height="3.2" rx="1" :fill="car.braking ? '#FF3B30' : '#7F1D1D'" />
        <rect x="49.5" y="11" width="3.5" height="2.8" rx="1" fill="#FDE68A" />
        <circle cx="14" cy="17.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <circle cx="40" cy="17.5" r="4.2" fill="#0A0808" stroke="rgb(var(--ink))" stroke-width="1" />
        <line x1="14" y1="14.5" x2="14" y2="20.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 14 17.5)`" />
        <line x1="40" y1="14.5" x2="40" y2="20.5" stroke="rgb(var(--accentBright))" stroke-width="1" :transform="`rotate(${car.wheelAngle.toFixed(0)} 40 17.5)`" />
      </svg>
    </div>
  </div>
</template>
