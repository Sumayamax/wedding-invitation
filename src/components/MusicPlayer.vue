<script setup>
import '../styles/music-player.css'

defineProps({
  available: {
    type: Boolean,
    default: false
  },
  errorMessage: {
    type: String,
    default: ''
  },
  isPlaying: {
    type: Boolean,
    default: false
  }
})

defineEmits(['toggle'])
</script>

<template>
  <div v-if="available" class="music-player">
    <p v-if="errorMessage" class="music-player__error" role="alert">
      {{ errorMessage }}
    </p>
    <button
      class="music-player__toggle"
      :class="{ 'is-playing': isPlaying }"
      type="button"
      :aria-label="isPlaying ? 'Выключить музыку' : 'Включить музыку'"
      :aria-pressed="isPlaying"
      @click="$emit('toggle')"
    >
      <span class="music-player__waves" aria-hidden="true">
        <span></span>
        <span></span>
        <span></span>
        <span></span>
        <span></span>
      </span>
    </button>
  </div>
</template>
