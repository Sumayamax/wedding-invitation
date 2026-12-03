import { computed, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { weddingDetails } from '../config/wedding.js'

const NAME_MAX_LENGTH = 100

function createSubmissionId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2)}-${Math.random().toString(36).slice(2)}`
}

export function useWeddingRSVP() {
  const settings = weddingDetails.rsvp || {}
  const endpoint =
    typeof settings.endpoint === 'string' ? settings.endpoint.trim() : ''
  const maxCompanions = Number.isInteger(settings.maxCompanions)
    ? Math.max(0, settings.maxCompanions)
    : 10
  const maxWishesLength = Number.isInteger(settings.maxWishesLength)
    ? Math.max(0, settings.maxWishesLength)
    : 1000
  const timeoutMs = Number.isInteger(settings.timeoutMs)
    ? Math.max(1000, settings.timeoutMs)
    : 15000
  const form = reactive({
    fullName: '',
    attendance: '',
    companions: 0,
    wishes: '',
    website: ''
  })
  const errors = reactive({
    fullName: '',
    attendance: '',
    companions: '',
    wishes: ''
  })
  const isSubmitting = ref(false)
  const hasSubmitted = ref(false)
  const errorMessage = ref('')
  const successMessage = ref('')
  const isConfigured = computed(() => isValidEndpoint(endpoint))
  let pendingSubmissionId = ''
  let pendingPayloadSignature = ''
  let activeController = null
  let timeoutId = 0
  let isUnmounted = false

  watch(
    () => form.attendance,
    (attendance) => {
      if (attendance === 'no') {
        form.companions = 0
        errors.companions = ''
      }
      errors.attendance = ''
    }
  )

  function isValidEndpoint(value) {
    if (!value) return false

    try {
      const url = new URL(value)
      return (
        url.protocol === 'https:' &&
        url.hostname === 'script.google.com' &&
        /^\/macros\/s\/[^/]+\/exec$/.test(url.pathname)
      )
    } catch {
      return false
    }
  }

  function validate() {
    errors.fullName = ''
    errors.attendance = ''
    errors.companions = ''
    errors.wishes = ''

    const fullName = form.fullName.trim()
    if (fullName.length < 2 || fullName.length > NAME_MAX_LENGTH) {
      errors.fullName = 'Введите имя и фамилию (не более 100 символов).'
    }

    if (!['yes', 'no'].includes(form.attendance)) {
      errors.attendance = 'Выберите, сможете ли вы присутствовать.'
    }

    const companions = Number(form.companions)
    if (
      !Number.isInteger(companions) ||
      companions < 0 ||
      companions > maxCompanions ||
      (form.attendance === 'no' && companions !== 0)
    ) {
      errors.companions = `Укажите число от 0 до ${maxCompanions}.`
    }

    if (form.wishes.trim().length > maxWishesLength) {
      errors.wishes = `Не более ${maxWishesLength} символов.`
    }

    return !Object.values(errors).some(Boolean)
  }

  function clearError(field) {
    if (Object.prototype.hasOwnProperty.call(errors, field)) {
      errors[field] = ''
    }
    errorMessage.value = ''
  }

  async function submit() {
    errorMessage.value = ''

    if (!isConfigured.value) {
      errorMessage.value = endpoint
        ? 'Не удалось проверить адрес формы. Обратитесь к организаторам.'
        : 'Форма подтверждения пока не подключена.'
      return false
    }

    if (isSubmitting.value || hasSubmitted.value) return false
    if (form.website.trim()) return false
    if (!validate()) return false

    const payload = {
      fullName: form.fullName.trim(),
      attendance: form.attendance,
      companions: Number(form.companions),
      wishes: form.wishes.trim(),
      website: form.website
    }
    const payloadSignature = JSON.stringify(payload)
    if (
      !pendingSubmissionId ||
      pendingPayloadSignature !== payloadSignature
    ) {
      pendingSubmissionId = createSubmissionId()
      pendingPayloadSignature = payloadSignature
    }
    payload.submissionId = pendingSubmissionId

    activeController = new AbortController()
    isSubmitting.value = true
    timeoutId = window.setTimeout(() => activeController?.abort(), timeoutMs)

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload),
        signal: activeController.signal
      })
      const result = await response.json()

      if (
        !response.ok ||
        result?.success !== true ||
        result?.saved !== true
      ) {
        throw new Error(
          result?.message || 'Сервер не подтвердил сохранение ответа.'
        )
      }

      hasSubmitted.value = true
      successMessage.value = 'Спасибо! Ваш ответ сохранён.'
      pendingSubmissionId = ''
      pendingPayloadSignature = ''
      return true
    } catch (error) {
      if (!isUnmounted) {
        errorMessage.value =
          error?.name === 'AbortError'
            ? 'Сервер не ответил вовремя. Проверьте подключение и попробуйте ещё раз.'
            : error?.message ||
              'Не удалось отправить ответ. Проверьте подключение и попробуйте ещё раз.'
        console.error('Wedding RSVP submission failed:', error)
      }
      return false
    } finally {
      window.clearTimeout(timeoutId)
      timeoutId = 0
      activeController = null
      if (!isUnmounted) isSubmitting.value = false
    }
  }

  onBeforeUnmount(() => {
    isUnmounted = true
    window.clearTimeout(timeoutId)
    activeController?.abort()
  })

  return {
    errors,
    errorMessage,
    form,
    hasSubmitted,
    isConfigured,
    isSubmitting,
    maxCompanions,
    maxWishesLength,
    successMessage,
    clearError,
    submit
  }
}
