import { onBeforeUnmount, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'

const FADE_DURATION_MS = 1800

export function useWeddingMusic() {
  const music = weddingDetails.music
  const source = typeof music?.src === 'string' ? music.src.trim() : ''
  const volume = Number.isFinite(music?.volume)
    ? Math.min(Math.max(music.volume, 0), 1)
    : 0.42
  const available = Boolean(source)
  const isPlaying = ref(false)
  const isLoading = ref(false)
  const errorMessage = ref('')
  let audio = null
  let audioContext = null
  let sourceNode = null
  let gainNode = null
  let fadeFrame = 0
  let playbackAttempt = 0

  if (available && typeof Audio !== 'undefined') {
    audio = new Audio(source)
    audio.loop = true
    audio.preload = 'none'
    audio.addEventListener('play', handlePlay)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('error', handleAudioError)
  }

  function handlePlay() {
    isPlaying.value = true
  }

  function handlePause() {
    isPlaying.value = false
  }

  function handleAudioError() {
    playbackAttempt += 1
    isLoading.value = false
    isPlaying.value = false
    cancelFade()
    errorMessage.value = 'Не удалось загрузить музыку. Проверьте аудиофайл.'
    console.error('Wedding music loading failed:', audio?.error)
  }

  function cancelFade() {
    if (fadeFrame) {
      cancelAnimationFrame(fadeFrame)
      fadeFrame = 0
    }
  }

  function connectAudioGraph() {
    if (gainNode) return true

    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext
    if (!AudioContextConstructor) return false

    audioContext = new AudioContextConstructor()
    sourceNode = audioContext.createMediaElementSource(audio)
    gainNode = audioContext.createGain()
    gainNode.gain.value = 0
    sourceNode.connect(gainNode)
    gainNode.connect(audioContext.destination)
    audio.volume = 1
    return true
  }

  function fadeElementVolume() {
    cancelFade()
    const startTime = performance.now()
    const startVolume = audio.volume

    function updateVolume(now) {
      const progress = Math.min((now - startTime) / FADE_DURATION_MS, 1)
      audio.volume = startVolume + (volume - startVolume) * progress

      if (progress < 1) {
        fadeFrame = requestAnimationFrame(updateVolume)
      } else {
        fadeFrame = 0
      }
    }

    fadeFrame = requestAnimationFrame(updateVolume)
  }

  function fadeIn() {
    if (gainNode && audioContext) {
      const now = audioContext.currentTime
      gainNode.gain.cancelScheduledValues(now)
      gainNode.gain.setValueAtTime(0, now)
      gainNode.gain.linearRampToValueAtTime(volume, now + FADE_DURATION_MS / 1000)
      return
    }

    fadeElementVolume()
  }

  async function start() {
    if (!audio || isLoading.value || isPlaying.value) return

    const attempt = ++playbackAttempt
    errorMessage.value = ''
    isLoading.value = true
    cancelFade()

    try {
      const hasAudioGraph = connectAudioGraph()
      if (!hasAudioGraph) audio.volume = 0

      const resumePromise =
        audioContext?.state === 'suspended' ? audioContext.resume() : null
      const playbackPromise = audio.play()
      await Promise.all([playbackPromise, resumePromise])

      if (attempt !== playbackAttempt) {
        audio.pause()
        return
      }

      isPlaying.value = true
      fadeIn()
    } catch (error) {
      if (attempt !== playbackAttempt) return

      audio.pause()
      isPlaying.value = false
      errorMessage.value =
        'Не удалось включить музыку. Попробуйте ещё раз или проверьте настройки браузера.'
      console.error('Wedding music playback failed:', error)
    } finally {
      if (attempt === playbackAttempt) isLoading.value = false
    }
  }

  function stop() {
    playbackAttempt += 1
    cancelFade()
    isLoading.value = false
    audio?.pause()
    isPlaying.value = false
  }

  function toggle() {
    if (!audio) return
    if (isPlaying.value || isLoading.value) {
      stop()
      return
    }
    return start()
  }

  onBeforeUnmount(() => {
    playbackAttempt += 1
    cancelFade()

    if (audio) {
      audio.pause()
      audio.removeEventListener('play', handlePlay)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('error', handleAudioError)
      audio.removeAttribute('src')
      audio.load()
    }

    sourceNode?.disconnect()
    gainNode?.disconnect()
    if (audioContext && audioContext.state !== 'closed') {
      audioContext.close().catch((error) => {
        console.error('Wedding music audio context cleanup failed:', error)
      })
    }
  })

  return {
    available,
    errorMessage,
    isLoading,
    isPlaying,
    start,
    toggle
  }
}
