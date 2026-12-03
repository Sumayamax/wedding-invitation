<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { weddingDetails } from '../config/wedding.js'
import { parseWeddingDate } from '../utils/weddingDate.js'
import '../styles/wedding-date.css'

const section = ref(null)
const isVisible = ref(false)
const dateInfo = parseWeddingDate(weddingDetails.date)
const countdown = ref([])
const weekdayNames = [
  { short: 'Пн', full: 'Понедельник' },
  { short: 'Вт', full: 'Вторник' },
  { short: 'Ср', full: 'Среда' },
  { short: 'Чт', full: 'Четверг' },
  { short: 'Пт', full: 'Пятница' },
  { short: 'Сб', full: 'Суббота' },
  { short: 'Вс', full: 'Воскресенье' }
]

let observer
let countdownTimer

function createCalendarWeeks(date) {
  const year = date.getFullYear()
  const month = date.getMonth()
  const firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const days = [
    ...Array(firstDayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1)
  ]

  while (days.length % 7 !== 0) {
    days.push(null)
  }

  return Array.from({ length: days.length / 7 }, (_, index) =>
    days.slice(index * 7, index * 7 + 7)
  )
}

const monthLabel = dateInfo
  ? new Intl.DateTimeFormat('ru-RU', {
      month: 'long',
      year: 'numeric'
    }).format(dateInfo.calendarDate)
  : ''
const calendarWeeks = dateInfo ? createCalendarWeeks(dateInfo.calendarDate) : []

function updateCountdown() {
  const millisecondsLeft = Math.max(dateInfo.timestamp - Date.now(), 0)
  const secondsLeft = Math.floor(millisecondsLeft / 1000)
  const units = [
    { value: Math.floor(secondsLeft / 86400), label: 'дней' },
    { value: Math.floor((secondsLeft % 86400) / 3600), label: 'часов' },
    { value: Math.floor((secondsLeft % 3600) / 60), label: 'минут' },
    { value: secondsLeft % 60, label: 'секунд' }
  ]

  countdown.value = units.map(({ value, label }, index) => ({
    value: index === 0 ? String(value) : String(value).padStart(2, '0'),
    label
  }))
}

onMounted(() => {
  if ('IntersectionObserver' in window) {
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
  } else {
    isVisible.value = true
  }

  if (dateInfo) {
    updateCountdown()
    countdownTimer = window.setInterval(updateCountdown, 1000)
  }
})

onBeforeUnmount(() => {
  if (observer) observer.disconnect()
  if (countdownTimer) window.clearInterval(countdownTimer)
})
</script>

<template>
  <section
    ref="section"
    class="wedding-date"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-date-title"
  >
    <div class="wedding-date__content">
      <p class="wedding-date__eyebrow">В нашем общем календаре</p>
      <h2 id="wedding-date-title" class="wedding-date__heading">
        День нашей свадьбы
      </h2>

      <svg
        class="wedding-date__ornament"
        viewBox="0 0 240 28"
        role="presentation"
        aria-hidden="true"
      >
        <path d="M4 14h83m66 0h83" />
        <path d="m120 3 3.5 7.5L131 14l-7.5 3.5L120 25l-3.5-7.5L109 14l7.5-3.5z" />
        <circle cx="98" cy="14" r="1.5" />
        <circle cx="142" cy="14" r="1.5" />
      </svg>

      <div v-if="dateInfo" class="wedding-date__details">
        <div class="wedding-date__calendar">
          <div class="wedding-date__calendar-heading">
            <span class="wedding-date__calendar-kicker">Сохраните дату</span>
            <h3>{{ monthLabel }}</h3>
          </div>

          <table
            class="wedding-date__calendar-table"
            :aria-label="`Календарь на ${monthLabel}`"
          >
            <thead>
              <tr>
                <th
                  v-for="weekday in weekdayNames"
                  :key="weekday.short"
                  scope="col"
                  :aria-label="weekday.full"
                >
                  {{ weekday.short }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(week, weekIndex) in calendarWeeks" :key="weekIndex">
                <td
                  v-for="(day, dayIndex) in week"
                  :key="`${weekIndex}-${dayIndex}`"
                  :class="{ 'is-wedding-day': day === dateInfo.calendarDate.getDate() }"
                  :aria-label="
                    day === dateInfo.calendarDate.getDate()
                      ? `День торжества: ${day}`
                      : undefined
                  "
                >
                  <span v-if="day" class="wedding-date__day">
                    <svg
                      v-if="day === dateInfo.calendarDate.getDate()"
                      class="wedding-date__heart"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 21s-8.5-5.1-8.5-11.2A4.6 4.6 0 0 1 12 7.1a4.6 4.6 0 0 1 8.5 2.7C20.5 15.9 12 21 12 21Z"
                      />
                    </svg>
                    <span class="wedding-date__day-number">{{ day }}</span>
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="wedding-date__countdown">
          <p class="wedding-date__countdown-label">До торжества осталось</p>
          <div class="wedding-date__countdown-units">
            <div
              v-for="unit in countdown"
              :key="unit.label"
              class="wedding-date__countdown-unit"
            >
              <span class="wedding-date__countdown-value">{{ unit.value }}</span>
              <span class="wedding-date__countdown-name">{{ unit.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <div v-else class="wedding-date__pending" aria-live="polite">
        <svg
          class="wedding-date__pending-icon"
          viewBox="0 0 48 48"
          role="presentation"
          aria-hidden="true"
        >
          <rect x="7" y="10" width="34" height="31" rx="3" />
          <path d="M15 6v9m18-9v9M7 19h34" />
          <path d="m24 35-5.1-4.8a3.1 3.1 0 0 1 4.4-4.4l.7.7.7-.7a3.1 3.1 0 0 1 4.4 4.4Z" />
        </svg>
        <p>Дата уточняется</p>
      </div>
    </div>
  </section>
</template>
