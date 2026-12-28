<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  categoryKey: { type: String, required: true },
  active: { type: Boolean, default: true }
})

const boxRef = ref(null)
const pillRefs = ref([])
const bodies = ref([])
const announcements = ref([])

let rafId = 0
let lastTime = 0
let dragBody = null
let dragPointerId = null
let dragOffsetX = 0
let dragOffsetY = 0
let downX = 0
let downY = 0
let movedDist = 0
let lastDragX = 0
let lastDragY = 0
let lastDragT = 0
let ambientPhase = 0
const announceTimers = new Set()

const RESTITUTION = 0.82
const SPACE_DAMPING = 0.985

const setPillRef = (el, idx) => {
  if (el) pillRefs.value[idx] = el
}

const announceSkill = (body) => {
  const id = `${Date.now()}-${Math.random()}`
  const entry = {
    id,
    label: body.label,
    x: 16 + Math.random() * 68,
    y: 20 + Math.random() * 60,
    rot: `${Math.round((Math.random() - 0.5) * 18)}deg`
  }
  announcements.value.push(entry)
  const timer = setTimeout(() => {
    announcements.value = announcements.value.filter((a) => a.id !== id)
    announceTimers.delete(timer)
  }, 1050)
  announceTimers.add(timer)

  body.vx += (Math.random() - 0.5) * 180
  body.vy += (Math.random() - 0.5) * 160
  body.vrot += (Math.random() - 0.5) * 70
}

const initBodies = async () => {
  const box = boxRef.value
  if (!box) return
  const bw = box.clientWidth || 720
  const bh = box.clientHeight || 330

  bodies.value = props.items.map((label, i) => ({
    id: `${props.categoryKey}-${label}-${i}`,
    label,
    x: 40,
    y: 40,
    vx: (Math.random() - 0.5) * 18,
    vy: (Math.random() - 0.5) * 16,
    w: 112,
    h: 40,
    rot: (Math.random() - 0.5) * 6,
    vrot: 0,
    freqX: 0.7 + Math.random() * 0.75,
    freqY: 0.8 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    dragging: false
  }))

  await nextTick()

  const list = bodies.value
  const padX = 28
  const padY = 30
  const usableW = Math.max(240, bw - padX * 2)
  const cols = Math.min(list.length, Math.max(2, Math.floor(usableW / 145)))
  const rows = Math.max(1, Math.ceil(list.length / cols))
  const cellW = usableW / cols
  const cellH = (bh - padY * 2) / rows

  for (let i = 0; i < list.length; i++) {
    const el = pillRefs.value[i]
    const b = list[i]
    if (el) {
      b.w = Math.max(72, el.offsetWidth)
      b.h = Math.max(38, el.offsetHeight)
    }
    const r = Math.floor(i / cols)
    const c = i % cols
    const cx = padX + c * cellW + cellW / 2
    const cy = padY + r * cellH + cellH / 2
    b.x = Math.min(Math.max(14, cx - b.w / 2 + (Math.random() - 0.5) * 18), bw - b.w - 14)
    b.y = Math.min(Math.max(14, cy - b.h / 2 + (Math.random() - 0.5) * 16), bh - b.h - 14)
  }
}

const stepPhysics = (now) => {
  rafId = requestAnimationFrame(stepPhysics)
  const box = boxRef.value
  if (!box || !bodies.value.length) return
  if (!lastTime) lastTime = now
  const dt = Math.min(0.032, (now - lastTime) / 1000)
  lastTime = now
  ambientPhase += dt

  const bw = box.clientWidth || 720
  const bh = box.clientHeight || 330
  const list = bodies.value

  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    if (b.dragging) continue

    b.vx += Math.sin(ambientPhase * b.freqX + b.phase) * 20 * dt
    b.vy += Math.cos(ambientPhase * b.freqY + b.phase * 1.3) * 18 * dt
    b.vx *= SPACE_DAMPING
    b.vy *= SPACE_DAMPING
    b.x += b.vx * dt
    b.y += b.vy * dt

    const targetTilt = Math.sin(ambientPhase * b.freqX + b.phase) * 3.8
    b.rot += b.vrot * dt + (targetTilt - b.rot) * dt * 1.8
    b.vrot *= 0.92

    if (b.x < 12) {
      b.x = 12
      b.vx = Math.abs(b.vx) * RESTITUTION
    } else if (b.x + b.w > bw - 12) {
      b.x = bw - b.w - 12
      b.vx = -Math.abs(b.vx) * RESTITUTION
    }

    if (b.y < 12) {
      b.y = 12
      b.vy = Math.abs(b.vy) * RESTITUTION
    } else if (b.y + b.h > bh - 12) {
      b.y = bh - b.h - 12
      b.vy = -Math.abs(b.vy) * RESTITUTION
    }
  }

  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i]
      const b = list[j]
      const acx = a.x + a.w / 2
      const acy = a.y + a.h / 2
      const bcx = b.x + b.w / 2
      const bcy = b.y + b.h / 2
      const dx = bcx - acx
      const dy = bcy - acy
      const ox = (a.w + b.w) / 2 + 10 - Math.abs(dx)
      const oy = (a.h + b.h) / 2 + 10 - Math.abs(dy)
      if (ox > 0 && oy > 0) {
        if (ox < oy) {
          const sx = dx >= 0 ? 1 : -1
          if (a.dragging) {
            b.x += sx * ox
            b.vx = a.vx * 0.95 + sx * 65
            b.vrot = sx * 42
          } else if (b.dragging) {
            a.x -= sx * ox
            a.vx = b.vx * 0.95 - sx * 65
            a.vrot = -sx * 42
          } else {
            a.x -= sx * ox * 0.5
            b.x += sx * ox * 0.5
            const relVx = b.vx - a.vx
            if (relVx * sx < 0) {
              const imp = -(1 + RESTITUTION) * relVx * 0.5
              a.vx -= imp
              b.vx += imp
            }
          }
        } else {
          const sy = dy >= 0 ? 1 : -1
          if (a.dragging) {
            b.y += sy * oy
            b.vy = a.vy * 0.95 + sy * 65
            b.vrot = (Math.random() - 0.5) * 40
          } else if (b.dragging) {
            a.y -= sy * oy
            a.vy = b.vy * 0.95 - sy * 65
            a.vrot = (Math.random() - 0.5) * 40
          } else {
            a.y -= sy * oy * 0.5
            b.y += sy * oy * 0.5
            const relVy = b.vy - a.vy
            if (relVy * sy < 0) {
              const imp = -(1 + RESTITUTION) * relVy * 0.5
              a.vy -= imp
              b.vy += imp
            }
          }
        }
      }
    }
  }
}

const onPointerDown = (e, body) => {
  const box = boxRef.value
  if (!box) return
  const rect = box.getBoundingClientRect()
  dragBody = body
  dragPointerId = e.pointerId
  body.dragging = true
  body.vx = 0
  body.vy = 0
  body.vrot = 0
  dragOffsetX = e.clientX - rect.left - body.x
  dragOffsetY = e.clientY - rect.top - body.y
  downX = e.clientX
  downY = e.clientY
  movedDist = 0
  lastDragX = e.clientX
  lastDragY = e.clientY
  lastDragT = performance.now()
  if (e.currentTarget && e.currentTarget.setPointerCapture) {
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      return
    }
  }
}

const onPointerMove = (e) => {
  if (!dragBody || e.pointerId !== dragPointerId || !boxRef.value) return
  movedDist = Math.max(movedDist, Math.hypot(e.clientX - downX, e.clientY - downY))
  const rect = boxRef.value.getBoundingClientRect()
  const bw = boxRef.value.clientWidth
  const bh = boxRef.value.clientHeight
  dragBody.x = Math.min(Math.max(10, e.clientX - rect.left - dragOffsetX), bw - dragBody.w - 10)
  dragBody.y = Math.min(Math.max(10, e.clientY - rect.top - dragOffsetY), bh - dragBody.h - 10)
  const now = performance.now()
  const dt = Math.max(0.008, (now - lastDragT) / 1000)
  dragBody.vx = Math.max(-900, Math.min(900, (e.clientX - lastDragX) / dt))
  dragBody.vy = Math.max(-900, Math.min(900, (e.clientY - lastDragY) / dt))
  dragBody.vrot = dragBody.vx * 0.06
  lastDragX = e.clientX
  lastDragY = e.clientY
  lastDragT = now
}

const onPointerUp = () => {
  if (!dragBody) return
  const target = dragBody
  const wasClick = movedDist < 6
  target.dragging = false
  dragBody = null
  dragPointerId = null
  if (wasClick) announceSkill(target)
}

watch(
  () => props.categoryKey,
  () => {
    pillRefs.value = []
    announcements.value = []
    initBodies()
  }
)

watch(
  () => props.active,
  (isActive, wasActive) => {
    if (isActive && !wasActive) initBodies()
  }
)

onMounted(() => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  initBodies()
  if (!reduced) {
    lastTime = 0
    rafId = requestAnimationFrame(stepPhysics)
  }
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  for (const t of announceTimers) clearTimeout(t)
  announceTimers.clear()
})
</script>

<template>
  <div
    ref="boxRef"
    class="relative h-[250px] w-full select-none overflow-hidden rounded-[28px] border border-ink/10 bg-surface theme-shadow sm:h-[330px]"
    style="touch-action: pan-y"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div class="pointer-events-none absolute inset-0 z-20 overflow-hidden" aria-hidden="true">
      <span
        v-for="note in announcements"
        :key="note.id"
        class="skill-announce absolute whitespace-nowrap font-display text-3xl font-extrabold uppercase tracking-tight text-accentInk drop-shadow-[0_6px_18px_rgb(var(--glow)/0.45)] sm:text-5xl"
        :style="{
          left: `${note.x}%`,
          top: `${note.y}%`,
          '--ann-rot': note.rot
        }"
      >
        {{ note.label }}!
      </span>
    </div>

    <button
      v-for="(body, idx) in bodies"
      :key="body.id"
      :ref="(el) => setPillRef(el, idx)"
      type="button"
      @pointerdown="onPointerDown($event, body)"
      class="absolute left-0 top-0 cursor-grab whitespace-nowrap rounded-2xl border border-ink/15 bg-surface2 px-4 py-2.5 text-sm font-semibold text-ink shadow-sm transition-colors duration-200 hover:border-accent hover:bg-accent hover:text-accentOnFill active:cursor-grabbing"
      :class="body.dragging ? 'z-30 border-accent bg-accent text-accentOnFill theme-shadow-sm' : 'z-10'"
      :style="{
        touchAction: 'none',
        transform: `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0) rotate(${body.rot.toFixed(1)}deg)`
      }"
    >
      {{ body.label }}
    </button>
  </div>
</template>
