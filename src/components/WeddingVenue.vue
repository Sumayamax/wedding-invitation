<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import '../styles/wedding-venue.css'

const section = ref(null)
const isVisible = ref(false)
const venue = weddingDetails.venue
const hasVenueDetails = Boolean(
  venue?.name && venue?.address && venue?.startTime
)
const routeUrl =
  hasVenueDetails &&
  (venue.mapUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${venue.name} ${venue.address}`
    )}`)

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
    {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px'
    }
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
    class="wedding-venue"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-venue-title"
  >
    <div class="wedding-venue__content">
      <p class="wedding-venue__eyebrow">Волшебство продолжается</p>
      <h2 id="wedding-venue-title" class="wedding-venue__heading">
        Место проведения
      </h2>

      <div v-if="hasVenueDetails" class="wedding-venue__layout">
        <figure v-if="venue.image" class="wedding-venue__photo">
          <img
            :src="venue.image"
            :alt="venue.name"
            loading="lazy"
            decoding="async"
          />
        </figure>

        <div class="wedding-venue__details">
          <p class="wedding-venue__name">{{ venue.name }}</p>
          <address class="wedding-venue__address">{{ venue.address }}</address>
          <p class="wedding-venue__time">
            Начало в <time>{{ venue.startTime }}</time>
          </p>
          <a
            v-if="routeUrl"
            class="wedding-venue__route"
            :href="routeUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Построить маршрут</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 12h15m-6-6 6 6-6 6" />
            </svg>
          </a>
        </div>
      </div>

      <div v-else class="wedding-venue__pending" role="status">
        <svg
          class="wedding-venue__pending-icon"
          viewBox="0 0 48 48"
          role="presentation"
          aria-hidden="true"
        >
          <path
            d="M24 42s15-13.2 15-24A15 15 0 0 0 9 18c0 10.8 15 24 15 24Z"
          />
          <circle cx="24" cy="18" r="5" />
        </svg>
        <p>Место уточняется</p>
      </div>
    </div>
  </section>
</template>
