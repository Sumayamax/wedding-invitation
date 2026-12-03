<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import { formatWeddingDate } from '../utils/weddingDate.js'
import '../styles/wedding-title.css'

const props = defineProps({
  getVideoProgress: {
    type: Function,
    required: true
  },
  isOpening: {
    type: Boolean,
    default: false
  }
})

const title = ref(null)
const displayedDate = formatWeddingDate(weddingDetails.date)
const NAME_REVEAL_START = 0.14
const NAME_REVEAL_END = 0.54
const DATE_REVEAL_START = 0.48
const DATE_REVEAL_END = 0.68

let animationId
let motionQuery

function getRevealProgress(progress, start, end) {
  return Math.min(Math.max((progress - start) / (end - start), 0), 1)
}

function updateTitle() {
  if (!title.value) return

  const progress = Math.min(Math.max(props.getVideoProgress(), 0), 1)
  const reduceMotion = motionQuery?.matches ?? false
  const namesProgress = getRevealProgress(
    progress,
    NAME_REVEAL_START,
    NAME_REVEAL_END
  )
  const dateProgress = getRevealProgress(
    progress,
    DATE_REVEAL_START,
    DATE_REVEAL_END
  )

  title.value.style.setProperty(
    '--names-reveal',
    reduceMotion
      ? `${progress >= NAME_REVEAL_START ? 100 : 0}%`
      : `${namesProgress * 100}%`
  )
  title.value.style.setProperty(
    '--date-opacity',
    reduceMotion
      ? String(Number(progress >= DATE_REVEAL_START))
      : String(dateProgress)
  )
  title.value.style.setProperty(
    '--date-offset',
    reduceMotion ? '0px' : `${(1 - dateProgress) * 10}px`
  )
}

function animateTitle() {
  animationId = 0
  updateTitle()

  if (props.isOpening && props.getVideoProgress() < 1) {
    animationId = requestAnimationFrame(animateTitle)
  }
}

function syncTitle() {
  if (animationId) cancelAnimationFrame(animationId)
  animationId = 0
  updateTitle()

  if (props.isOpening && props.getVideoProgress() < 1) {
    animationId = requestAnimationFrame(animateTitle)
  }
}

watch(() => props.isOpening, syncTitle)

onMounted(() => {
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  syncTitle()
})

onBeforeUnmount(() => {
  if (animationId) cancelAnimationFrame(animationId)
})
</script>

<template>
  <div ref="title" class="wedding-title">
    <h1 class="wedding-title__names">
      <span class="wedding-title__handwriting">
        {{ weddingDetails.bride }} <span aria-hidden="true">&amp;</span>
        {{ weddingDetails.groom }}
      </span>
    </h1>
    <p class="wedding-title__date">{{ displayedDate }}</p>
  </div>
</template>
