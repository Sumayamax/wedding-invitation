<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import SparkleEffect from './SparkleEffect.vue'
import '../styles/sparkle.css'
import '../styles/wedding-finale.css'

const section = ref(null)
const isVisible = ref(false)
const getParticleProgress = () => 0
let observer

onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    isVisible.value = true
    return
  }

  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        isVisible.value = true
        observer.disconnect()
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }
  )

  observer.observe(section.value)
})

onBeforeUnmount(() => {
  if (observer) observer.disconnect()
})
</script>

<template>
  <section
    ref="section"
    class="wedding-finale"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-finale-title"
  >
    <SparkleEffect
      v-if="isVisible"
      :get-particle-progress="getParticleProgress"
      :particle-count="220"
    />

    <div class="wedding-finale__content">
      <p class="wedding-finale__eyebrow">До скорой встречи</p>
      <h2 id="wedding-finale-title" class="wedding-finale__heading">
        С любовью
      </h2>

      <svg
        class="wedding-finale__ornament"
        viewBox="0 0 280 44"
        role="presentation"
        aria-hidden="true"
      >
        <path d="M8 22h91m82 0h91" />
        <path d="M140 5c7 7 11 13 11 17s-4 10-11 17c-7-7-11-13-11-17s4-10 11-17Z" />
        <path d="M99 22c5-8 12-8 17 0-5 8-12 8-17 0Zm65 0c5-8 12-8 17 0-5 8-12 8-17 0Z" />
        <circle cx="119" cy="22" r="2" />
        <circle cx="161" cy="22" r="2" />
      </svg>

      <p class="wedding-finale__names">
        {{ weddingDetails.bride }} <span aria-hidden="true">&amp;</span>
        {{ weddingDetails.groom }}
      </p>
      <p class="wedding-finale__message">
        С нетерпением ждём встречи с вами!
      </p>
    </div>
  </section>
</template>
