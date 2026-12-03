<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps({
  getParticleProgress: {
    type: Function,
    required: true
  },
  scrollProgress: {
    type: Number,
    default: 0
  },
  isVideoEnded: {
    type: Boolean,
    default: false
  },
  particleCount: {
    type: Number,
    default: 6000
  }
})

const canvas = ref(null)
const OPACITY_BUCKET_COUNT = 16
const opacityStyles = Array.from({ length: OPACITY_BUCKET_COUNT }, (_, index) => {
  const opacity = 0.15 + (index / (OPACITY_BUCKET_COUNT - 1)) * 0.8
  return `rgba(255, 225, 190, ${opacity})`
})
const particleBuckets = Array.from({ length: OPACITY_BUCKET_COUNT }, () => [])

let context
let animationId
let resizeObserver
let motionQuery
let particles = []
let width
let height
let reducedMotion = false
let frameInterval = 1000 / 60
let lastFrameTime = 0
let previousScrollProgress = 0

function resize() {
  if (!canvas.value || !context) return

  const bounds = canvas.value.getBoundingClientRect()
  const nextWidth = bounds.width
  const nextHeight = bounds.height
  if (!nextWidth || !nextHeight) return

  const previousWidth = width
  const previousHeight = height
  const devicePixelRatio = window.devicePixelRatio || 1
  const lowPowerDevice =
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4)
  const pixelRatio = Math.min(devicePixelRatio, lowPowerDevice ? 1.5 : 2)

  canvas.value.width = Math.round(nextWidth * pixelRatio)
  canvas.value.height = Math.round(nextHeight * pixelRatio)
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

  if (particles.length === 0) {
    particles = Array.from({ length: props.particleCount }, () => ({
      x: Math.random() * nextWidth,
      y: Math.random() * nextHeight,
      size: Math.pow(Math.random(), 2) * 2 + 0.3,
      speed: Math.random() * 0.5 + 0.05,
      phase: Math.random() * Math.PI * 2
    }))
  } else if (previousWidth && previousHeight) {
    const scaleX = nextWidth / previousWidth
    const scaleY = nextHeight / previousHeight
    for (const particle of particles) {
      particle.x *= scaleX
      particle.y *= scaleY
    }
  }

  width = nextWidth
  height = nextHeight
}

function draw(time, moveParticles, frameScale = 1) {
  if (!context || !width || !height) return

  const scrollProgress = Math.min(Math.max(props.scrollProgress, 0), 1)
  const scrollDelta = Math.max(
    -0.06,
    Math.min(scrollProgress - previousScrollProgress, 0.06)
  )
  const spreadDistance = scrollDelta * Math.min(width, height) * 0.8

  context.clearRect(0, 0, width, height)
  for (const bucket of particleBuckets) {
    bucket.length = 0
  }

  for (const particle of particles) {
    const opacity = 0.15 + (Math.sin(time * 0.002 + particle.phase) + 1) * 0.4
    const bucketIndex = Math.round(
      ((opacity - 0.15) / 0.8) * (OPACITY_BUCKET_COUNT - 1)
    )
    particleBuckets[bucketIndex].push(particle)

    if (moveParticles) {
      if (spreadDistance !== 0) {
        const offsetX = particle.x - width / 2
        const offsetY = particle.y - height / 2
        const distance = Math.hypot(offsetX, offsetY) || 1
        particle.x += (offsetX / distance) * spreadDistance
        particle.y += (offsetY / distance) * spreadDistance
      }

      particle.y -= particle.speed * frameScale
      if (particle.y < 0 && scrollProgress === 0) particle.y = height
    }
  }

  previousScrollProgress = scrollProgress
  context.globalAlpha = Math.max(0, 1 - props.getParticleProgress())
  for (let index = 0; index < particleBuckets.length; index += 1) {
    const bucket = particleBuckets[index]
    if (bucket.length === 0) continue

    context.beginPath()
    context.fillStyle = opacityStyles[index]
    for (const particle of bucket) {
      context.moveTo(particle.x + particle.size, particle.y)
      context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
    }
    context.fill()
  }
  context.globalAlpha = 1
}

function animate(time) {
  if (reducedMotion || document.hidden) {
    animationId = 0
    return
  }

  if (time - lastFrameTime >= frameInterval) {
    const frameScale = lastFrameTime
      ? Math.min((time - lastFrameTime) / (1000 / 60), 2)
      : 1
    draw(time, true, frameScale)
    lastFrameTime = time
  }

  animationId = requestAnimationFrame(animate)
}

function startAnimation() {
  if (!animationId && !reducedMotion && !document.hidden) {
    lastFrameTime = 0
    animationId = requestAnimationFrame(animate)
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    if (animationId) cancelAnimationFrame(animationId)
    animationId = 0
  } else if (!reducedMotion) {
    startAnimation()
  }
}

function handleMotionPreferenceChange(event) {
  reducedMotion = event.matches
  if (reducedMotion) {
    if (animationId) cancelAnimationFrame(animationId)
    animationId = 0
    draw(0, false)
  } else {
    startAnimation()
  }
}

onMounted(() => {
  const lowPowerDevice =
    (navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4) ||
    (navigator.deviceMemory > 0 && navigator.deviceMemory <= 4)
  frameInterval = lowPowerDevice ? 1000 / 30 : 1000 / 60

  context = canvas.value.getContext('2d', { alpha: true, desynchronized: true })
  if (!context) {
    console.error('Canvas 2D context is unavailable; sparkle animation is disabled.')
    return
  }

  resize()
  if ('ResizeObserver' in window) {
    resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas.value)
  }
  window.addEventListener('resize', resize)
  document.addEventListener('visibilitychange', handleVisibilityChange)

  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  reducedMotion = motionQuery.matches
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', handleMotionPreferenceChange)
  } else {
    motionQuery.addListener(handleMotionPreferenceChange)
  }

  if (reducedMotion) {
    draw(0, false)
  } else {
    startAnimation()
  }
})

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId)
  if (resizeObserver) resizeObserver.disconnect()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
  if (motionQuery) {
    if (motionQuery.removeEventListener) {
      motionQuery.removeEventListener('change', handleMotionPreferenceChange)
    } else {
      motionQuery.removeListener(handleMotionPreferenceChange)
    }
  }
})
</script>

<template>
  <canvas
    ref="canvas"
    class="sparkle-canvas"
    :class="{ 'is-video-ended': isVideoEnded }"
    :style="{ opacity: 1 - scrollProgress }"
    aria-hidden="true"
  ></canvas>
</template>