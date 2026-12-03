export function parseWeddingDate(value) {
  if (typeof value !== 'string') return null

  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  const dateTimeMatch = /^(\d{4})-(\d{2})-(\d{2})T/.exec(value)
  const match = dateOnlyMatch || dateTimeMatch
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const calendarDate = new Date(year, month - 1, day)

  if (
    year < 1000 ||
    calendarDate.getFullYear() !== year ||
    calendarDate.getMonth() !== month - 1 ||
    calendarDate.getDate() !== day
  ) {
    return null
  }

  const timestamp = dateOnlyMatch ? calendarDate.getTime() : Date.parse(value)
  if (!Number.isFinite(timestamp)) return null

  return { calendarDate, timestamp }
}

export function formatWeddingDate(value) {
  const parsedDate = parseWeddingDate(value)
  if (!parsedDate) return 'Дата уточняется'

  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(parsedDate.calendarDate)
}
