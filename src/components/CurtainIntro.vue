<script setup>
import { onBeforeUnmount, ref } from 'vue'
import openingVideo from '../assets/videos/curtain-opening.mp4'
import '../styles/curtain.css'
import SparkleEffect from './SparkleEffect.vue'
import WeddingTitle from './WeddingTitle.vue'
import '../styles/sparkle.css'

const video = ref(null)
const isOpening = ref(false)
const isVideoEnded = ref(false)
const canScroll = ref(false)
const playbackError = ref('')
const props = defineProps({
  scrollProgress: {
    type: Number,
    default: 0
  }
})
const emit = defineEmits(['open-invitation'])
let playbackAttempt = 0

async function handleOpen() {
  if (!video.value || isOpening.value) return

  const attempt = ++playbackAttempt
  playbackError.value = ''
  isVideoEnded.value = false
  canScroll.value = false
  isOpening.value = true

  emit('open-invitation')

  try {
    await video.value.play()
  } catch (error) {
    console.error('Video playback failed:', error)
    if (attempt === playbackAttempt) {
      isOpening.value = false
      playbackError.value = 'Не удалось воспроизвести видео. Попробуйте ещё раз.'
    }
  }
}

function getVideoProgress() {
  const element = video.value

  if (!element || !Number.isFinite(element.duration) || element.duration <= 0) {
    return 0
  }

  return Math.min(element.currentTime / element.duration, 1)
}

function handleVideoEnded() {
  isVideoEnded.value = true
  canScroll.value = true
}

function handleVideoTimeUpdate() {
  if (getVideoProgress() >= 0.68) {
    canScroll.value = true
  }
}

function getParticleProgress() {
  return Math.max(
    Math.min(getVideoProgress() * 0.22, 0.22),
    props.scrollProgress
  )
}

function handleVideoError() {
  playbackAttempt += 1
  isOpening.value = false
  playbackError.value = 'Видео не удалось загрузить. Проверьте подключение и попробуйте снова.'
  console.error('Video loading failed:', video.value?.error)
}

onBeforeUnmount(() => {
  playbackAttempt += 1
  video.value?.pause()
})
</script>

<template>
  <div class="curtain-intro">
    <video
      ref="video"
      class="curtain-video"
      :src="openingVideo"
      preload="metadata"
      playsinline
      muted
      aria-hidden="true"
      @ended="handleVideoEnded"
      @timeupdate="handleVideoTimeUpdate"
      @error="handleVideoError"
    ></video>

    <div
      class="curtain-dim"
      :style="{ opacity: scrollProgress }"
      aria-hidden="true"
    ></div>
    <SparkleEffect
      :get-particle-progress="getParticleProgress"
      :is-video-ended="isVideoEnded"
      :scroll-progress="scrollProgress"
    />
    <WeddingTitle
      :get-video-progress="getVideoProgress"
      :is-opening="isOpening"
    />
    <button
      v-if="!isOpening"
      type="button"
      class="curtain-button"
      @click="handleOpen"
    >
      Открыть приглашение
    </button>
    <p v-if="playbackError" class="playback-error" role="alert">
      {{ playbackError }}
    </p>
    <p
      v-if="canScroll && scrollProgress < 0.28"
      class="scroll-prompt"
      :style="{ opacity: Math.max(0, 1 - scrollProgress * 3.5) }"
    >
      <span class="scroll-prompt__text">Листайте вниз</span>
      <span class="scroll-prompt__arrow" aria-hidden="true"></span>
    </p>
  </div>
</template>