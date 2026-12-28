<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  categoryKey: { type: String, required: true },
  active: { type: Boolean, default: true },
  gravityMode: { type: String, default: 'zero' },
  allLitLabel: { type: String, default: "It's Lit!" }
})

const emit = defineEmits(['select-skill', 'update:stats'])

const boxRef = ref(null)
const pillRefs = ref([])
const bodies = ref([])
const announcements = ref([])
const sparks = ref([])
const shockwaves = ref([])
const bumpers = ref([
  { id: 'left', rx: 0.14, ry: 0.5, r: 17, hit: false },
  { id: 'right', rx: 0.86, ry: 0.5, r: 17, hit: false }
])
const allLitBanner = ref(false)
const celebratePieces = ref([])
const borderRippleKey = ref(0)
const showBorderRipples = ref(false)

let rafId = 0
let lastTime = 0
let isInView = true
let isReduced = false
let intersectionObserver = null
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
let hasCelebrated = false
const timers = new Set()

const RESTITUTION = 0.84
const SPACE_DAMPING = 0.986
const TOGGLE_COOLDOWN = 240
const LOW_GRAVITY = 190
const IMPACT_THRESHOLD = 32

const litCount = computed(() => bodies.value.filter((b) => b.lit).length)

const scheduleTimer = (fn, ms) => {
  const id = setTimeout(() => {
    timers.delete(id)
    fn()
  }, ms)
  timers.add(id)
}

const emitStats = () => {
  emit('update:stats', { lit: litCount.value, total: bodies.value.length })
}

const spawnSpark = (x, y) => {
  if (sparks.value.length > 10) sparks.value.shift()
  const id = `${Date.now()}-${Math.random()}`
  sparks.value.push({ id, x, y })
  scheduleTimer(() => {
    sparks.value = sparks.value.filter((s) => s.id !== id)
  }, 480)
}

const toggleLit = (body, now, cx, cy, force = false) => {
  if (!force && now - body.lastToggleAt < TOGGLE_COOLDOWN) return
  body.lastToggleAt = now
  body.lit = !body.lit
  if (cx !== undefined && cy !== undefined) spawnSpark(cx, cy)
  emitStats()
  if (body.lit && bodies.value.length > 0 && litCount.value === bodies.value.length && !hasCelebrated) {
    triggerAllLit()
  } else if (litCount.value < bodies.value.length) {
    hasCelebrated = false
  }
}

const triggerAllLit = () => {
  hasCelebrated = true
  allLitBanner.value = true
  borderRippleKey.value++
  showBorderRipples.value = true
  scheduleTimer(() => {
    showBorderRipples.value = false
  }, 1150)
  const list = []
  const baseId = Date.now()
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * 2 * i) / 16
    const dist = 70 + Math.random() * 90
    list.push({
      id: `${baseId}-${i}`,
      burstX: `${(Math.cos(angle) * dist).toFixed(1)}px`,
      burstY: `${(Math.sin(angle) * dist * 0.7).toFixed(1)}px`,
      restX: `${(Math.cos(angle) * dist * 1.15).toFixed(1)}px`,
      restY: `${(Math.sin(angle) * dist * 0.85).toFixed(1)}px`,
      spinA: `${Math.round((Math.random() - 0.5) * 240)}deg`,
      spinB: `${Math.round((Math.random() - 0.5) * 320)}deg`,
      color: i % 2 === 0 ? 'rgb(var(--accent))' : 'rgb(var(--accentBright))'
    })
  }
  celebratePieces.value = list
  scheduleTimer(() => {
    allLitBanner.value = false
    celebratePieces.value = []
  }, 1650)
}

const pulseFrom = (cx, cy) => {
  const box = boxRef.value
  if (!box) return
  const bw = box.clientWidth || 720
  const bh = box.clientHeight || 330
  const ox = cx ?? bw / 2
  const oy = cy ?? bh / 2
  const size = Math.max(bw, bh) * 0.9
  const id = `${Date.now()}-${Math.random()}`
  shockwaves.value.push({ id, x: ox, y: oy, size })
  scheduleTimer(() => {
    shockwaves.value = shockwaves.value.filter((w) => w.id !== id)
  }, 640)

  const now = performance.now()
  for (const b of bodies.value) {
    if (b.dragging) continue
    const dx = b.x + b.w / 2 - ox
    const dy = b.y + b.h / 2 - oy
    const d = Math.hypot(dx, dy) || 1
    const nx = dx / d
    const ny = dy / d
    const strength = Math.max(150, 340 - d * 0.35)
    b.vx += nx * strength
    b.vy += ny * strength
    b.vrot += nx * 80
    toggleLit(b, now, b.x + b.w / 2, b.y + b.h / 2, true)
  }
}

const onBoxDoubleClick = (e) => {
  if (e.target.closest('button')) return
  const rect = boxRef.value.getBoundingClientRect()
  pulseFrom(e.clientX - rect.left, e.clientY - rect.top)
}

const onBumperClick = (bumper) => {
  if (!boxRef.value) return
  bumper.hit = true
  scheduleTimer(() => {
    bumper.hit = false
  }, 240)
  pulseFrom(boxRef.value.clientWidth * bumper.rx, boxRef.value.clientHeight * bumper.ry)
}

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
  scheduleTimer(() => {
    announcements.value = announcements.value.filter((a) => a.id !== id)
  }, 1050)

  toggleLit(body, performance.now(), body.x + body.w / 2, body.y + body.h / 2, true)
  body.vx += (Math.random() - 0.5) * 200
  body.vy += (Math.random() - 0.5) * 180
  body.vrot += (Math.random() - 0.5) * 75
  emit('select-skill', body.label)
}

const initBodies = async () => {
  const box = boxRef.value
  if (!box) return
  hasCelebrated = false
  allLitBanner.value = false
  const bw = box.clientWidth || 720
  const bh = box.clientHeight || 330

  bodies.value = props.items.map((label, i) => ({
    id: `${props.categoryKey}-${label}-${i}`,
    label,
    x: 40,
    y: 40,
    vx: (Math.random() - 0.5) * 46,
    vy: (Math.random() - 0.5) * 38,
    w: 112,
    h: 40,
    rot: (Math.random() - 0.5) * 6,
    vrot: 0,
    freqX: 0.75 + Math.random() * 0.75,
    freqY: 0.8 + Math.random() * 0.8,
    phase: Math.random() * Math.PI * 2,
    lit: false,
    lastToggleAt: 0,
    dragging: false
  }))

  await nextTick()

  const list = bodies.value
  const padX = Math.max(48, bw * 0.1)
  const padY = 28
  const usableW = Math.max(200, bw - padX * 2)
  const cols = Math.min(list.length, Math.max(2, Math.floor(usableW / 138)))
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

  emitStats()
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
  const isLowG = props.gravityMode === 'low'

  for (let i = 0; i < list.length; i++) {
    const b = list[i]
    if (b.dragging) continue

    if (isLowG) {
      b.vy += LOW_GRAVITY * dt
    } else {
      b.vx += Math.sin(ambientPhase * b.freqX + b.phase) * 24 * dt
      b.vy += Math.cos(ambientPhase * b.freqY + b.phase * 1.3) * 22 * dt
    }
    b.vx *= SPACE_DAMPING
    b.vy *= SPACE_DAMPING
    b.x += b.vx * dt
    b.y += b.vy * dt

    const targetTilt = Math.sin(ambientPhase * b.freqX + b.phase) * 3.8
    b.rot += b.vrot * dt + (targetTilt - b.rot) * dt * 1.8
    b.vrot *= 0.92

    if (b.x < 10) {
      b.x = 10
      const impact = Math.abs(b.vx)
      b.vx = impact * RESTITUTION
      if (impact > IMPACT_THRESHOLD) toggleLit(b, now, 10, b.y + b.h / 2)
    } else if (b.x + b.w > bw - 10) {
      b.x = bw - b.w - 10
      const impact = Math.abs(b.vx)
      b.vx = -impact * RESTITUTION
      if (impact > IMPACT_THRESHOLD) toggleLit(b, now, bw - 10, b.y + b.h / 2)
    }

    if (b.y < 10) {
      b.y = 10
      const impact = Math.abs(b.vy)
      b.vy = impact * RESTITUTION
      if (impact > IMPACT_THRESHOLD) toggleLit(b, now, b.x + b.w / 2, 10)
    } else if (b.y + b.h > bh - 10) {
      b.y = bh - b.h - 10
      const impact = Math.abs(b.vy)
      b.vy = isLowG && impact < 24 ? -12 : -impact * RESTITUTION
      if (impact > IMPACT_THRESHOLD) toggleLit(b, now, b.x + b.w / 2, bh - 10)
    }

    for (const bumper of bumpers.value) {
      const bx = bw * bumper.rx
      const by = bh * bumper.ry
      const closestX = Math.max(b.x, Math.min(bx, b.x + b.w))
      const closestY = Math.max(b.y, Math.min(by, b.y + b.h))
      const dx = bx - closestX
      const dy = by - closestY
      const dist = Math.hypot(dx, dy)
      if (dist < bumper.r) {
        const nx = dist > 0.01 ? -dx / dist : b.x + b.w / 2 < bx ? -1 : 1
        const ny = dist > 0.01 ? -dy / dist : 0
        b.x += nx * (bumper.r - dist + 2)
        b.y += ny * (bumper.r - dist + 2)
        b.vx = nx * 240
        b.vy = ny * 210
        b.vrot = nx * 90
        bumper.hit = true
        scheduleTimer(() => {
          bumper.hit = false
        }, 200)
        toggleLit(b, now, closestX, closestY, true)
      }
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
      const ox = (a.w + b.w) / 2 + 8 - Math.abs(dx)
      const oy = (a.h + b.h) / 2 + 8 - Math.abs(dy)
      if (ox > 0 && oy > 0) {
        const cx = (acx + bcx) / 2
        const cy = (acy + bcy) / 2
        const relSpeed = Math.hypot(b.vx - a.vx, b.vy - a.vy)
        if (ox < oy) {
          const sx = dx >= 0 ? 1 : -1
          if (a.dragging) {
            b.x += sx * ox
            b.vx = a.vx * 0.95 + sx * 75
            b.vrot = sx * 48
            toggleLit(b, now, cx, cy)
          } else if (b.dragging) {
            a.x -= sx * ox
            a.vx = b.vx * 0.95 - sx * 75
            a.vrot = -sx * 48
            toggleLit(a, now, cx, cy)
          } else {
            a.x -= sx * ox * 0.5
            b.x += sx * ox * 0.5
            const relVx = b.vx - a.vx
            if (relVx * sx < 0) {
              const imp = -(1 + RESTITUTION) * relVx * 0.5
              a.vx -= imp
              b.vx += imp
            }
            if (relSpeed > IMPACT_THRESHOLD) {
              toggleLit(a, now, cx, cy)
              toggleLit(b, now)
            }
          }
        } else {
          const sy = dy >= 0 ? 1 : -1
          if (a.dragging) {
            b.y += sy * oy
            b.vy = a.vy * 0.95 + sy * 75
            b.vrot = (Math.random() - 0.5) * 44
            toggleLit(b, now, cx, cy)
          } else if (b.dragging) {
            a.y -= sy * oy
            a.vy = b.vy * 0.95 - sy * 75
            a.vrot = (Math.random() - 0.5) * 44
            toggleLit(a, now, cx, cy)
          } else {
            a.y -= sy * oy * 0.5
            b.y += sy * oy * 0.5
            const relVy = b.vy - a.vy
            if (relVy * sy < 0) {
              const imp = -(1 + RESTITUTION) * relVy * 0.5
              a.vy -= imp
              b.vy += imp
            }
            if (relSpeed > IMPACT_THRESHOLD) {
              toggleLit(a, now, cx, cy)
              toggleLit(b, now)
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
    sparks.value = []
    initBodies()
  }
)

watch(
  () => props.active,
  (isActive, wasActive) => {
    if (isActive && !wasActive) initBodies()
  }
)

const startPhysics = () => {
  if (isReduced || !isInView || rafId) return
  lastTime = 0
  rafId = requestAnimationFrame(stepPhysics)
}

const stopPhysics = () => {
  if (!rafId) return
  cancelAnimationFrame(rafId)
  rafId = 0
}

onMounted(() => {
  isReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  initBodies()
  if (boxRef.value && typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInView = entry.isIntersecting
          if (isInView) startPhysics()
          else stopPhysics()
        }
      },
      { threshold: 0.01 }
    )
    intersectionObserver.observe(boxRef.value)
  } else {
    startPhysics()
  }
})

onBeforeUnmount(() => {
  stopPhysics()
  if (intersectionObserver) intersectionObserver.disconnect()
  for (const t of timers) clearTimeout(t)
  timers.clear()
})

defineExpose({ pulse: () => pulseFrom(), reset: initBodies })
</script>

<template>
  <div class="relative w-full">
    <template v-if="showBorderRipples">
      <span
        :key="`${borderRippleKey}-1`"
        aria-hidden="true"
        class="skills-border-ripple pointer-events-none absolute inset-0 rounded-[28px] border-2 border-accent"
      />
      <span
        :key="`${borderRippleKey}-2`"
        aria-hidden="true"
        class="skills-border-ripple-2 pointer-events-none absolute inset-0 rounded-[28px] border-2 border-accentBright"
      />
      <span
        :key="`${borderRippleKey}-3`"
        aria-hidden="true"
        class="skills-border-ripple-3 pointer-events-none absolute inset-0 rounded-[28px] border-2 border-accent/80"
      />
    </template>

    <div
      ref="boxRef"
      class="arena-blueprint relative h-[230px] w-full select-none overflow-hidden rounded-[28px] border border-accent/25 bg-surface theme-shadow sm:h-[340px]"
    style="touch-action: pan-y"
    @dblclick="onBoxDoubleClick"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerUp"
  >
    <div class="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
      <span
        v-for="wave in shockwaves"
        :key="wave.id"
        class="shockwave-ring absolute rounded-full border-2 border-accentBright"
        :style="{
          left: `${wave.x}px`,
          top: `${wave.y}px`,
          width: `${wave.size}px`,
          height: `${wave.size}px`
        }"
      />

      <span
        v-for="spark in sparks"
        :key="spark.id"
        class="impact-spark absolute h-8 w-8 rounded-full border-2 border-accentBright"
        :style="{ left: `${spark.x}px`, top: `${spark.y}px` }"
      />
    </div>

    <button
      v-for="bumper in bumpers"
      :key="bumper.id"
      type="button"
      :aria-label="bumper.id"
      @click.stop="onBumperClick(bumper)"
      class="absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 transition-transform duration-150"
      :class="
        bumper.hit
          ? 'scale-125 border-accentBright bg-accent shadow-[0_0_24px_rgb(var(--accentBright)/0.9)]'
          : 'border-accent/60 bg-accent/20 hover:scale-110 hover:bg-accent/35'
      "
      :style="{
        left: `${bumper.rx * 100}%`,
        top: `${bumper.ry * 100}%`,
        width: `${bumper.r * 2}px`,
        height: `${bumper.r * 2}px`
      }"
    />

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

      <span
        v-if="allLitBanner"
        class="arena-celebrate absolute left-1/2 top-1/2 whitespace-nowrap font-display text-5xl font-extrabold uppercase tracking-wider text-accentInk drop-shadow-[0_10px_28px_rgb(var(--glow)/0.65)] sm:text-6xl"
      >
        {{ allLitLabel }}
      </span>

      <span
        v-for="piece in celebratePieces"
        :key="piece.id"
        class="confetti-piece h-2 w-2"
        :style="{
          left: '50%',
          top: '50%',
          backgroundColor: piece.color,
          '--burst-x': piece.burstX,
          '--burst-y': piece.burstY,
          '--rest-x': piece.restX,
          '--rest-y': piece.restY,
          '--spin-a': piece.spinA,
          '--spin-b': piece.spinB
        }"
      />
    </div>

    <button
      v-for="(body, idx) in bodies"
      :key="body.id"
      :ref="(el) => setPillRef(el, idx)"
      type="button"
      @pointerdown="onPointerDown($event, body)"
      class="absolute left-0 top-0 cursor-grab whitespace-nowrap rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors duration-200 active:cursor-grabbing"
      :class="
        body.dragging
          ? 'z-30 border-accentBright bg-accent text-accentOnFill theme-shadow-sm'
          : body.lit
            ? 'z-10 border-accent bg-accent text-accentOnFill theme-shadow-sm'
            : 'z-10 border-ink/15 bg-surface2 text-ink shadow-sm hover:border-accent/60'
      "
      :style="{
        touchAction: 'none',
        transform: `translate3d(${body.x.toFixed(1)}px, ${body.y.toFixed(1)}px, 0) rotate(${body.rot.toFixed(1)}deg)`
      }"
    >
      {{ body.label }}
    </button>
    </div>
  </div>
</template>
