<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import '../styles/wedding-schedule.css'

const section = ref(null)
const isVisible = ref(false)
const visibleEvents = ref(new Set())
const lineProgress = ref(0)
const schedule = weddingDetails.schedule
const eventElements = ref([])
const eventIcons = {
  ceremony: 'M12 3v18m-6-6 6 6 6-6M5 7h14',
  dinner: 'M5 3v7m4-7v7M7 10v11m12-18v18m0-18c-3 3-3 9 0 9',
  music: 'M14 4v12.5a3.5 3.5 0 1 1-2-3.3V7l9-2v9.5a3.5 3.5 0 1 1-2-3.3V3z',
  default: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z'
}

let observer

function handleIntersection(entries) {
  for (const entry of entries) {
    if (entry.target === section.value) {
      if (entry.isIntersecting) isVisible.value = true
      continue
    }

    if (!entry.isIntersecting) continue

    const index = Number(entry.target.dataset.eventIndex)
    visibleEvents.value = new Set([...visibleEvents.value, index])
    lineProgress.value = Math.max(
      lineProgress.value,
      (index + 1) / schedule.length
    )
    observer.unobserve(entry.target)
  }
}

onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    isVisible.value = true
    visibleEvents.value = new Set(schedule.map((_, index) => index))
    lineProgress.value = schedule.length ? 1 : 0
    return
  }

  observer = new IntersectionObserver(handleIntersection, {
    threshold: 0.18,
    rootMargin: '0px 0px -6% 0px'
  })

  observer.observe(section.value)
  for (const element of eventElements.value) {
    observer.observe(element)
  }
})

onBeforeUnmount(() => {
  if (observer) observer.disconnect()
})
</script>

<template>
  <section
    ref="section"
    class="wedding-schedule"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-schedule-title"
  >
    <div class="wedding-schedule__content">
      <p class="wedding-schedule__eyebrow">Каждое мгновение — с любовью</p>
      <h2 id="wedding-schedule-title" class="wedding-schedule__heading">
        Программа торжества
      </h2>
      <p v-if="!schedule.length" class="wedding-schedule__pending" role="status">
        Программа уточняется
      </p>

      <div v-else class="wedding-schedule__timeline">
        <div class="wedding-schedule__axis" aria-hidden="true">
          <span class="wedding-schedule__line"></span>
          <span
            class="wedding-schedule__line-fill"
            :style="{ transform: `scaleY(${lineProgress})` }"
          ></span>
        </div>

        <ol class="wedding-schedule__events">
          <li
            v-for="(event, index) in schedule"
            :key="`${event.time}-${event.title}`"
            ref="eventElements"
            :data-event-index="index"
            class="wedding-schedule__event"
            :class="{ 'is-visible': visibleEvents.has(index) }"
            :style="{ transitionDelay: `${index * 160}ms` }"
          >
            <time class="wedding-schedule__time">{{ event.time }}</time>
            <span class="wedding-schedule__marker" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path :d="eventIcons[event.icon] || eventIcons.default" />
              </svg>
            </span>
            <div class="wedding-schedule__event-copy">
              <h3>{{ event.title }}</h3>
              <p v-if="event.description">{{ event.description }}</p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  </section>
</template>
