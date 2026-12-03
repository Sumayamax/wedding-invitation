<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import '../styles/wedding-rsvp.css'

defineProps({
  form: {
    type: Object,
    required: true
  },
  errors: {
    type: Object,
    required: true
  },
  errorMessage: {
    type: String,
    default: ''
  },
  isConfigured: {
    type: Boolean,
    default: false
  },
  isSubmitting: {
    type: Boolean,
    default: false
  },
  hasSubmitted: {
    type: Boolean,
    default: false
  },
  successMessage: {
    type: String,
    default: ''
  },
  maxCompanions: {
    type: Number,
    default: 10
  },
  maxWishesLength: {
    type: Number,
    default: 1000
  }
})

const emit = defineEmits(['submit', 'clear-error'])
const section = ref(null)
const isVisible = ref(false)
let observer

function clearError(field) {
  emit('clear-error', field)
}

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
    { threshold: 0.16, rootMargin: '0px 0px -5% 0px' }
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
    class="wedding-rsvp"
    :class="{ 'is-visible': isVisible }"
    aria-labelledby="wedding-rsvp-title"
  >
    <div class="wedding-rsvp__content">
      <p class="wedding-rsvp__eyebrow">Будем ждать вашего ответа</p>
      <h2 id="wedding-rsvp-title" class="wedding-rsvp__heading">
        Подтвердите присутствие
      </h2>
      <span class="wedding-rsvp__ornament" aria-hidden="true"></span>
      <p class="wedding-rsvp__intro">
        Пожалуйста, сообщите нам, сможете ли вы разделить этот день с нами.
      </p>

      <p
        v-if="!isConfigured && !hasSubmitted"
        class="wedding-rsvp__notice"
        role="status"
      >
        Форма пока не подключена. Пожалуйста, свяжитесь с организаторами.
      </p>

      <form
        v-if="!hasSubmitted"
        class="wedding-rsvp__form"
        novalidate
        @submit.prevent="emit('submit')"
      >
        <div class="wedding-rsvp__field">
          <label for="rsvp-full-name">Имя и фамилия</label>
          <input
            id="rsvp-full-name"
            v-model="form.fullName"
            autocomplete="name"
            maxlength="100"
            name="fullName"
            placeholder="Как к вам обращаться?"
            required
            :aria-invalid="Boolean(errors.fullName)"
            :aria-describedby="errors.fullName ? 'rsvp-name-error' : undefined"
            @input="clearError('fullName')"
          />
          <span
            v-if="errors.fullName"
            id="rsvp-name-error"
            class="wedding-rsvp__field-error"
          >{{ errors.fullName }}</span>
        </div>

        <fieldset
          class="wedding-rsvp__field wedding-rsvp__attendance"
          :aria-invalid="Boolean(errors.attendance)"
          :aria-describedby="
            errors.attendance ? 'rsvp-attendance-error' : undefined
          "
        >
          <legend>Сможете присутствовать?</legend>
          <div class="wedding-rsvp__choices">
            <label
              class="wedding-rsvp__choice"
              :class="{ 'is-selected': form.attendance === 'yes' }"
            >
              <input
                v-model="form.attendance"
                name="attendance"
                type="radio"
                value="yes"
                @change="clearError('attendance')"
              />
              <span>Смогу присутствовать</span>
            </label>
            <label
              class="wedding-rsvp__choice"
              :class="{ 'is-selected': form.attendance === 'no' }"
            >
              <input
                v-model="form.attendance"
                name="attendance"
                type="radio"
                value="no"
                @change="clearError('attendance')"
              />
              <span>Не смогу присутствовать</span>
            </label>
          </div>
          <span
            v-if="errors.attendance"
            id="rsvp-attendance-error"
            class="wedding-rsvp__field-error"
          >{{ errors.attendance }}</span>
        </fieldset>

        <div class="wedding-rsvp__field">
          <label for="rsvp-companions">Количество сопровождающих</label>
          <input
            id="rsvp-companions"
            v-model.number="form.companions"
            :disabled="form.attendance !== 'yes'"
            :max="maxCompanions"
            min="0"
            name="companions"
            type="number"
            inputmode="numeric"
            step="1"
            :aria-invalid="Boolean(errors.companions)"
            :aria-describedby="
              errors.companions
                ? 'rsvp-companions-hint rsvp-companions-error'
                : 'rsvp-companions-hint'
            "
            @input="clearError('companions')"
          />
          <span id="rsvp-companions-hint" class="wedding-rsvp__hint">
            Дополнительные гости, не считая вас. Максимум: {{ maxCompanions }}.
          </span>
          <span
            v-if="errors.companions"
            id="rsvp-companions-error"
            class="wedding-rsvp__field-error"
          >{{ errors.companions }}</span>
        </div>

        <div class="wedding-rsvp__field">
          <label for="rsvp-wishes">Пожелания молодожёнам</label>
          <textarea
            id="rsvp-wishes"
            v-model="form.wishes"
            :maxlength="maxWishesLength"
            name="wishes"
            rows="4"
            placeholder="Оставьте несколько тёплых слов (необязательно)"
            :aria-invalid="Boolean(errors.wishes)"
            :aria-describedby="errors.wishes ? 'rsvp-wishes-error' : undefined"
            @input="clearError('wishes')"
          ></textarea>
          <span
            v-if="errors.wishes"
            id="rsvp-wishes-error"
            class="wedding-rsvp__field-error"
          >{{ errors.wishes }}</span>
        </div>

        <div class="wedding-rsvp__honeypot" aria-hidden="true">
          <label for="rsvp-website">Оставьте это поле пустым</label>
          <input
            id="rsvp-website"
            v-model="form.website"
            autocomplete="off"
            name="website"
            tabindex="-1"
          />
        </div>

        <p v-if="errorMessage" class="wedding-rsvp__error" role="alert">
          {{ errorMessage }}
        </p>

        <button
          class="wedding-rsvp__submit"
          type="submit"
          :disabled="!isConfigured || isSubmitting"
          :aria-busy="isSubmitting"
        >
          {{ isSubmitting ? 'Отправляем…' : 'Отправить ответ' }}
        </button>
      </form>

      <p
        v-else
        class="wedding-rsvp__success"
        role="status"
        aria-live="polite"
      >
        <span class="wedding-rsvp__success-mark" aria-hidden="true">✓</span>
        {{ successMessage }}
      </p>
    </div>
  </section>
</template>
