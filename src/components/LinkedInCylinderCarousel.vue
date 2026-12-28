<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { asset } from '@/utils/asset'
import Icon from './Icon.vue'

const props = defineProps({
  posts: { type: Array, required: true },
  labels: { type: Object, required: true },
  author: { type: Object, required: true },
  autoRotate: { type: Boolean, default: true },
  degreesPerSecond: { type: Number, default: 16 }
})

const n = computed(() => props.posts.length || 1)
const step = computed(() => 360 / n.value)

const rootRef = ref(null)
const stageRef = ref(null)
const stageW = ref(980)
const rotation = ref(0)
const target = ref(0)
const isDragging = ref(false)
const isHovered = ref(false)
const isFocused = ref(false)
const isDocHidden = ref(false)
const isInView = ref(true)
const reducedMotion = ref(false)
const driftEnabled = ref(false)
const mountedIframes = ref(new Set())

let resizeObserver = null
let intersectionObserver = null
let rafId = 0
let lastTime = 0
let activePointerId = null
let startX = 0
let startRot = 0
let dragged = false
let samples = []

const cardW = computed(() => {
  const w = stageW.value
  if (w < 640) return Math.round(Math.min(340, Math.max(270, w * 0.82)))
  if (w < 1024) return Math.round(Math.min(380, Math.max(310, w * 0.52)))
  return Math.round(Math.min(440, Math.max(360, w * 0.42)))
})

const cardH = computed(() => cardW.value)

const radius = computed(() =>
  Math.round((cardW.value / (2 * Math.tan(Math.PI / n.value))) * 1.1)
)

const perspective = computed(() => Math.max(1220, Math.round(radius.value * 3.4)))

const activeIndex = computed(() => {
  const raw = Math.round(-rotation.value / step.value)
  return ((raw % n.value) + n.value) % n.value
})

const normalizeDeg = (deg) => ((deg + 180) % 360 + 360) % 360 - 180
const snapAngle = (deg) => Math.round(deg / step.value) * step.value
const cardRel = (i) => normalizeDeg(rotation.value + i * step.value)

const cardStyle = (i) => {
  const rel = cardRel(i)
  const rad = (rel * Math.PI) / 180
  const f = (Math.cos(rad) + 1) / 2
  const opacity = Math.max(0.08, f * f)
  const hidden = Math.abs(rel) > 90
  return {
    width: `${cardW.value}px`,
    height: `${cardH.value}px`,
    marginLeft: `${-cardW.value / 2}px`,
    opacity: opacity.toFixed(3),
    transform: `rotateY(${i * step.value}deg) translateZ(${radius.value}px)`,
    pointerEvents: hidden ? 'none' : 'auto',
    zIndex: Math.round(f * 100)
  }
}

const cardInnerStyle = (i) => {
  const rel = cardRel(i)
  const rad = (rel * Math.PI) / 180
  const f = (Math.cos(rad) + 1) / 2
  const scale = 0.85 + 0.15 * f
  return { transform: `scale(${scale.toFixed(4)})` }
}

const isCardHidden = (i) => Math.abs(cardRel(i)) > 90

const canDrift = computed(
  () =>
    driftEnabled.value &&
    !reducedMotion.value &&
    !isHovered.value &&
    !isFocused.value &&
    !isDragging.value &&
    !isDocHidden.value &&
    isInView.value &&
    n.value > 1
)

const ensureIframes = (idx) => {
  const nextSet = new Set(mountedIframes.value)
  nextSet.add(idx)
  nextSet.add((idx + 1) % n.value)
  nextSet.add((idx - 1 + n.value) % n.value)
  mountedIframes.value = nextSet
}

watch(activeIndex, (idx) => ensureIframes(idx), { immediate: true })

const tick = (now) => {
  rafId = 0
  if (!lastTime) lastTime = now
  const dt = Math.min(64, now - lastTime)
  lastTime = now

  if (canDrift.value) {
    rotation.value -= (props.degreesPerSecond * dt) / 1000
    target.value = rotation.value
    rafId = requestAnimationFrame(tick)
    return
  }

  if (isDragging.value) return

  const diff = target.value - rotation.value
  if (Math.abs(diff) < 0.01) {
    rotation.value = target.value
    lastTime = 0
    return
  }

  rotation.value += diff * (1 - Math.exp(-dt * 0.012))
  rafId = requestAnimationFrame(tick)
}

const startLoop = () => {
  if (!rafId && !reducedMotion.value) {
    lastTime = 0
    rafId = requestAnimationFrame(tick)
  }
}

watch(canDrift, (val) => {
  if (val) {
    startLoop()
  } else if (!isDragging.value) {
    target.value = snapAngle(rotation.value)
    if (reducedMotion.value) rotation.value = target.value
    else startLoop()
  }
})

const next = () => {
  target.value = snapAngle(target.value) - step.value
  if (reducedMotion.value) rotation.value = target.value
  else startLoop()
}

const prev = () => {
  target.value = snapAngle(target.value) + step.value
  if (reducedMotion.value) rotation.value = target.value
  else startLoop()
}

const goTo = (i) => {
  const curSteps = Math.round(-rotation.value / step.value)
  const curIdx = ((curSteps % n.value) + n.value) % n.value
  let delta = i - curIdx
  if (delta > n.value / 2) delta -= n.value
  if (delta < -n.value / 2) delta += n.value
  target.value = -(curSteps + delta) * step.value
  if (reducedMotion.value) rotation.value = target.value
  else startLoop()
}

const onPointerDown = (e) => {
  if (e.target.closest('a,button')) return
  if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
  activePointerId = e.pointerId
  startX = e.clientX
  startRot = rotation.value
  dragged = false
  isDragging.value = true
  samples = [{ x: e.clientX, t: performance.now(), r: rotation.value }]
  if (stageRef.value && stageRef.value.setPointerCapture) {
    try {
      stageRef.value.setPointerCapture(e.pointerId)
    } catch {
      return
    }
  }
}

const onPointerMove = (e) => {
  if (!isDragging.value || e.pointerId !== activePointerId) return
  const dx = e.clientX - startX
  if (Math.abs(dx) > 6) dragged = true
  const degPerPx = 180 / (Math.PI * Math.max(1, radius.value))
  rotation.value = startRot + dx * degPerPx
  target.value = rotation.value
  samples.push({ x: e.clientX, t: performance.now(), r: rotation.value })
  if (samples.length > 5) samples.shift()
}

const onPointerUp = (e) => {
  if (!isDragging.value || (activePointerId !== null && e.pointerId !== activePointerId)) return
  isDragging.value = false
  activePointerId = null
  let velocity = 0
  if (samples.length >= 2) {
    const first = samples[0]
    const last = samples[samples.length - 1]
    const dt = Math.max(1, last.t - first.t)
    velocity = (last.r - first.r) / dt
  }
  const momentum = Math.max(-step.value * 1.5, Math.min(step.value * 1.5, velocity * 220))
  target.value = snapAngle(rotation.value + momentum)
  samples = []
  if (reducedMotion.value) rotation.value = target.value
  else startLoop()
}

const onClickCapture = (e) => {
  if (dragged) {
    e.preventDefault()
    e.stopPropagation()
    dragged = false
  }
}

const onShieldClick = (i) => {
  if (dragged) return
  goTo(i)
}

const onKeydown = (e) => {
  if (e.key === 'ArrowLeft') {
    e.preventDefault()
    prev()
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    next()
  }
}

const onVisibilityChange = () => {
  isDocHidden.value = document.hidden
}

onMounted(() => {
  reducedMotion.value = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  driftEnabled.value = props.autoRotate && !reducedMotion.value
  isDocHidden.value = document.hidden
  document.addEventListener('visibilitychange', onVisibilityChange)

  if (stageRef.value) {
    stageW.value = stageRef.value.clientWidth || 980
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          stageW.value = entry.contentRect.width || 980
        }
      })
      resizeObserver.observe(stageRef.value)
    }
  }

  if (rootRef.value && typeof IntersectionObserver !== 'undefined') {
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isInView.value = entry.isIntersecting
        }
      },
      { threshold: 0.01 }
    )
    intersectionObserver.observe(rootRef.value)
  }

  if (canDrift.value) startLoop()
})

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
  if (resizeObserver) resizeObserver.disconnect()
  if (intersectionObserver) intersectionObserver.disconnect()
  document.removeEventListener('visibilitychange', onVisibilityChange)
})
</script>

<template>
  <div
    ref="rootRef"
    class="select-none"
    @pointerenter="isHovered = true"
    @pointerleave="isHovered = false"
    @focusin="isFocused = true"
    @focusout="isFocused = false"
  >
    <div
      ref="stageRef"
      tabindex="0"
      class="relative mx-auto w-full overflow-hidden rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
      :style="{
        height: `${cardH + 84}px`,
        perspective: `${perspective}px`,
        touchAction: 'pan-y'
      }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @click.capture="onClickCapture"
      @keydown="onKeydown"
    >
      <div
        class="pointer-events-none absolute left-1/2 top-9"
        :style="{
          transformStyle: 'preserve-3d',
          transform: `translateZ(${-radius}px) rotateX(-5deg) rotateZ(-1.6deg) rotateY(${rotation}deg)`
        }"
      >
        <div
          v-for="(post, i) in posts"
          :key="post.id"
          role="group"
          aria-roledescription="slide"
          :aria-label="`${i + 1} of ${n}: ${post.title}`"
          :aria-hidden="isCardHidden(i) ? 'true' : undefined"
          class="absolute left-0 top-0"
          :style="cardStyle(i)"
        >
          <div
            class="flex h-full w-full flex-col overflow-hidden rounded-2xl border bg-surface theme-shadow"
            :class="i === activeIndex ? 'border-accent/65' : 'border-ink/10'"
            :style="cardInnerStyle(i)"
          >
            <div
              class="flex min-h-[54px] shrink-0 cursor-grab items-center justify-between gap-2 border-b border-ink/10 bg-surface2/90 px-3.5 py-2"
              :class="isDragging ? 'cursor-grabbing' : ''"
            >
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="shrink-0 rounded-full bg-accent/15 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider text-accentInk">
                    {{ post.tag }}
                  </span>
                  <span class="shrink-0 font-mono text-[10px] text-muted">
                    {{ post.date }}
                  </span>
                </div>
                <p class="mt-1 truncate font-display text-sm font-bold leading-tight text-ink sm:text-base">
                  {{ post.title }}
                </p>
              </div>
              <a
                :href="post.postUrl"
                target="_blank"
                rel="noopener noreferrer"
                :tabindex="i === activeIndex ? 0 : -1"
                class="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-2 text-xs font-medium text-ink transition hover:bg-surface hover:text-accentInk"
                :aria-label="`${labels.openOnLinkedIn}: ${post.title}`"
              >
                <Icon name="linkedin" :size="13" />
                <Icon name="arrow-up-right" :size="12" />
              </a>
            </div>

            <div class="relative flex-1 overflow-hidden bg-surface">
              <iframe
                v-if="post.embedUrl && mountedIframes.has(i)"
                :src="post.embedUrl"
                :title="post.title"
                loading="lazy"
                class="h-full w-full border-0 bg-white"
                :style="{ pointerEvents: i === activeIndex && !isDragging ? 'auto' : 'none' }"
              />

              <div v-else class="flex h-full flex-col justify-between p-4 sm:p-5">
                <div>
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex min-w-0 items-center gap-2.5">
                      <img
                        :src="asset(author.avatar)"
                        :alt="author.name"
                        class="h-9 w-9 rounded-full border border-accent/40 object-cover object-top"
                      />
                      <div class="min-w-0">
                        <p class="truncate font-display text-base font-bold leading-none text-ink">
                          {{ author.name }}
                        </p>
                        <p class="mt-0.5 truncate text-[10px] text-muted">
                          {{ author.role }}
                        </p>
                      </div>
                    </div>
                  </div>

                  <h3 class="mt-3.5 font-display text-xl font-bold leading-tight tracking-tight text-ink sm:text-2xl">
                    {{ post.title }}
                  </h3>
                  <p class="mt-2 line-clamp-3 text-xs leading-relaxed text-muted sm:text-sm">
                    {{ post.fallbackExcerpt }}
                  </p>
                </div>

                <a
                  :href="post.postUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  :tabindex="i === activeIndex ? 0 : -1"
                  class="inline-flex min-h-[36px] w-fit items-center gap-2 rounded-full border border-accent/30 bg-surface2 px-3.5 text-[11px] font-medium text-ink transition hover:border-accent hover:bg-accent hover:text-accentOnFill"
                >
                  <Icon name="linkedin" :size="13" />
                  {{ labels.readOnLinkedIn }}
                  <Icon name="arrow-up-right" :size="12" />
                </a>
              </div>

              <button
                v-if="i !== activeIndex"
                type="button"
                tabindex="-1"
                :aria-label="`${labels.bringToFront}: ${post.title}`"
                class="absolute inset-0 cursor-pointer bg-transparent"
                @click="onShieldClick(i)"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
