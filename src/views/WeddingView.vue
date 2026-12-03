<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import '../styles/wedding-view.css'

const section = ref(null)
const isVisible = ref(false)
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
      threshold: 0.16,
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
    class="wedding-view"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-greeting"
  >
    <div class="wedding-view__content">
      <p class="wedding-view__eyebrow">С любовью и радостью</p>
      <h2 id="wedding-greeting" class="wedding-view__heading">
        Дорогие гости
      </h2>

      <svg
        class="wedding-view__ornament"
        viewBox="0 0 280 36"
        role="presentation"
        aria-hidden="true"
      >
        <path d="M8 18h92m80 0h92" />
        <path d="m140 3 4.5 10.5L155 18l-10.5 4.5L140 33l-4.5-10.5L125 18l10.5-4.5z" />
        <circle cx="113" cy="18" r="2" />
        <circle cx="167" cy="18" r="2" />
        <path d="M100 18c4-7 9-7 13 0-4 7-9 7-13 0Zm67 0c4-7 9-7 13 0-4 7-9 7-13 0Z" />
      </svg>

      <p class="wedding-view__message">
        Будем счастливы разделить с вами самый важный и прекрасный день
        нашей жизни.
      </p>
      <p class="wedding-view__signature">
        {{ weddingDetails.bride }} и {{ weddingDetails.groom }}
      </p>
    </div>
  </section>
</template>