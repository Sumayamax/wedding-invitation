<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import CurtainIntro from './components/CurtainIntro.vue'
import WeddingDate from './components/WeddingDate.vue'
import WeddingDressCode from './components/WeddingDressCode.vue'
import MusicPlayer from './components/MusicPlayer.vue'
import WeddingFinale from './components/WeddingFinale.vue'
import WeddingRSVP from './components/WeddingRSVP.vue'
import WeddingSchedule from './components/WeddingSchedule.vue'
import WeddingVenue from './components/WeddingVenue.vue'
import WeddingView from './views/WeddingView.vue'
import { useWeddingRSVP } from './composables/useWeddingRSVP.js'
import { useWeddingMusic } from './composables/useWeddingMusic.js'
import './styles/invitation.css'

const introStage = ref(null)
const scrollProgress = ref(0)
const {
  available: musicAvailable,
  errorMessage: musicError,
  isPlaying: musicIsPlaying,
  toggle: toggleMusic,
  start: startMusic
} = useWeddingMusic()
const {
  errors: rsvpErrors,
  errorMessage: rsvpError,
  form: rsvpForm,
  hasSubmitted: rsvpHasSubmitted,
  isConfigured: rsvpIsConfigured,
  isSubmitting: rsvpIsSubmitting,
  maxCompanions: rsvpMaxCompanions,
  maxWishesLength: rsvpMaxWishesLength,
  successMessage: rsvpSuccess,
  clearError: clearRsvpError,
  submit: submitRsvp
} = useWeddingRSVP()
let scrollFrameId = 0

function updateScrollProgress() {
  if (scrollFrameId) return

  scrollFrameId = requestAnimationFrame(() => {
    scrollFrameId = 0
    if (!introStage.value) return

    const stageTop = introStage.value.getBoundingClientRect().top + window.scrollY
    const scrollDistance = Math.max(
      introStage.value.offsetHeight - window.innerHeight,
      1
    )
    const progress = Math.min(
      Math.max((window.scrollY - stageTop) / scrollDistance, 0),
      1
    )

    if (Math.abs(progress - scrollProgress.value) > 0.001) {
      scrollProgress.value = progress
    }
  })
}

onMounted(() => {
  window.addEventListener('scroll', updateScrollProgress, { passive: true })
  window.addEventListener('resize', updateScrollProgress)
  updateScrollProgress()
})

onBeforeUnmount(() => {
  if (scrollFrameId) cancelAnimationFrame(scrollFrameId)
  window.removeEventListener('scroll', updateScrollProgress)
  window.removeEventListener('resize', updateScrollProgress)
})
</script>

<template>
  <main class="invitation-page">
    <div ref="introStage" class="intro-scroll-stage">
      <CurtainIntro
        :scroll-progress="scrollProgress"
        @open-invitation="startMusic"
      />
    </div>
    <MusicPlayer
      :available="musicAvailable"
      :error-message="musicError"
      :is-playing="musicIsPlaying"
      @toggle="toggleMusic"
    />
    <WeddingView />
    <WeddingDate />
    <WeddingVenue />
    <WeddingSchedule />
    <WeddingDressCode />
    <WeddingRSVP
      :form="rsvpForm"
      :errors="rsvpErrors"
      :error-message="rsvpError"
      :is-configured="rsvpIsConfigured"
      :is-submitting="rsvpIsSubmitting"
      :has-submitted="rsvpHasSubmitted"
      :success-message="rsvpSuccess"
      :max-companions="rsvpMaxCompanions"
      :max-wishes-length="rsvpMaxWishesLength"
      @submit="submitRsvp"
      @clear-error="clearRsvpError"
    />
    <WeddingFinale />
  </main>
</template>