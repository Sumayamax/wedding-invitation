<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import '../styles/wedding-dress-code.css'

const section = ref(null)
const isVisible = ref(false)
const dressCode = weddingDetails.dressCode
const palette = Array.isArray(dressCode?.palette)
  ? dressCode.palette.filter(
      (swatch) => typeof swatch?.color === 'string' && swatch.color.trim()
    )
  : []
const recommendations =
  typeof dressCode?.recommendations === 'string'
    ? dressCode.recommendations.trim()
    : ''
const hasDressCode = Boolean(dressCode && (palette.length || recommendations))

let observer

onMounted(() => {
  if (!hasDressCode || !section.value) return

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
    { threshold: 0.2, rootMargin: '0px 0px -5% 0px' }
  )

  observer.observe(section.value)
})

onBeforeUnmount(() => {
  if (observer) observer.disconnect()
})
</script>

<template>
  <section
    v-if="hasDressCode"
    ref="section"
    class="wedding-dress-code"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-dress-code-title"
  >
    <div class="wedding-dress-code__content">
      <p class="wedding-dress-code__eyebrow">Вечер в оттенках любви</p>
      <h2 id="wedding-dress-code-title" class="wedding-dress-code__heading">
        Dress Code
      </h2>
      <p class="wedding-dress-code__intro">Палитра торжества</p>

      <ul v-if="palette.length" class="wedding-dress-code__palette">
        <li
          v-for="(swatch, index) in palette"
          :key="`${swatch.name || swatch.color}-${index}`"
          class="wedding-dress-code__swatch"
          :style="{
            '--swatch-color': swatch.color,
            '--reveal-delay': `${index * 130}ms`
          }"
        >
          <span class="wedding-dress-code__ribbon" aria-hidden="true"></span>
          <span class="wedding-dress-code__swatch-name">
            {{ swatch.name || swatch.color }}
          </span>
        </li>
      </ul>

      <p v-if="recommendations" class="wedding-dress-code__recommendation">
        {{ recommendations }}
      </p>
    </div>
  </section>
</template>
