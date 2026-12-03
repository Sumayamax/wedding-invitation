const RSVP_SHEET_NAME = 'RSVP';
const RSVP_CACHE_PREFIX = 'rsvp_saved_';
const RSVP_CACHE_TTL_SECONDS = 21600;
const RSVP_MAX_COMPANIONS = 10;
const RSVP_MAX_WISHES_LENGTH = 1000;
const RSVP_MAX_REQUEST_LENGTH = 12000;
const RSVP_HEADERS = [
  'Дата ответа',
  'Имя и фамилия',
  'Присутствие',
  'Количество сопровождающих',
  'Пожелания'
];

function doPost(event) {
  const lock = LockService.getScriptLock();
  let lockAcquired = false;

  try {
    const payload = parseRsvpPayload(event);
    const validationMessage = validateRsvpPayload(payload);
    if (validationMessage) {
      return jsonResponse({
        success: false,
        saved: false,
        code: 'invalid_input',
        message: validationMessage
      });
    }

    lock.waitLock(10000);
    lockAcquired = true;

    const cache = CacheService.getScriptCache();
    const cacheKey = RSVP_CACHE_PREFIX + payload.submissionId;
    if (cache.get(cacheKey)) {
      return jsonResponse({
        success: true,
        saved: true,
        duplicate: true
      });
    }

    const sheet = getRsvpSheet();
    sheet.appendRow([
      new Date(),
      safeSheetText(payload.fullName.trim()),
      payload.attendance === 'yes'
        ? 'Смогу присутствовать'
        : 'Не смогу присутствовать',
      Number(payload.companions),
      safeSheetText(normalizeText(payload.wishes))
    ]);
    SpreadsheetApp.flush();

    try {
      cache.put(cacheKey, 'saved', RSVP_CACHE_TTL_SECONDS);
    } catch (cacheError) {
      console.warn('RSVP idempotency cache could not be updated:', cacheError);
    }

    return jsonResponse({
      success: true,
      saved: true,
      duplicate: false
    });
  } catch (error) {
    console.error('RSVP save failed:', error);
    return jsonResponse({
      success: false,
      saved: false,
      code: 'save_failed',
      message: 'Не удалось сохранить ответ. Попробуйте ещё раз позже.'
    });
  } finally {
    if (lockAcquired && lock.hasLock()) {
      lock.releaseLock();
    }
  }
}

function parseRsvpPayload(event) {
  const body = event && event.postData && event.postData.contents;
  if (typeof body !== 'string' || body.length === 0) {
    throw new Error('Empty RSVP request body.');
  }
  if (body.length > RSVP_MAX_REQUEST_LENGTH) {
    throw new Error('RSVP request body is too large.');
  }

  let payload;
  try {
    payload = JSON.parse(body);
  } catch (error) {
    throw new Error('RSVP request body is not valid JSON.');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('RSVP request must be a JSON object.');
  }
  return payload;
}

function validateRsvpPayload(payload) {
  if (typeof payload.website === 'string' && payload.website.trim()) {
    return 'Не удалось проверить отправку формы.';
  }

  if (
    typeof payload.submissionId !== 'string' ||
    !/^[A-Za-z0-9_-]{20,80}$/.test(payload.submissionId)
  ) {
    return 'Не удалось проверить отправку формы. Обновите страницу и попробуйте ещё раз.';
  }

  if (typeof payload.fullName !== 'string') {
    return 'Укажите имя и фамилию.';
  }
  const fullName = payload.fullName.trim();
  if (
    fullName.length < 2 ||
    fullName.length > 100 ||
    /[\u0000-\u001f\u007f]/.test(fullName)
  ) {
    return 'Имя и фамилия должны содержать от 2 до 100 символов.';
  }

  if (payload.attendance !== 'yes' && payload.attendance !== 'no') {
    return 'Укажите, сможете ли вы присутствовать.';
  }

  if (
    !Number.isInteger(payload.companions) ||
    payload.companions < 0 ||
    payload.companions > RSVP_MAX_COMPANIONS ||
    (payload.attendance === 'no' && payload.companions !== 0)
  ) {
    return 'Количество сопровождающих должно быть от 0 до 10.';
  }

  if (typeof payload.wishes !== 'string') {
    return 'Проверьте текст пожелания.';
  }
  const wishes = normalizeText(payload.wishes);
  if (wishes.length > RSVP_MAX_WISHES_LENGTH) {
    return 'Пожелание не должно превышать 1000 символов.';
  }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(wishes)) {
    return 'Текст пожелания содержит недопустимые символы.';
  }

  return '';
}

function getRsvpSheet() {
  const spreadsheetId = PropertiesService.getScriptProperties()
    .getProperty('RSVP_SPREADSHEET_ID');
  if (!spreadsheetId) {
    throw new Error('RSVP_SPREADSHEET_ID script property is not configured.');
  }

  const spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  let sheet = spreadsheet.getSheetByName(RSVP_SHEET_NAME);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(RSVP_SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(RSVP_HEADERS);
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function setupRsvpSheet() {
  getRsvpSheet();
}

function normalizeText(value) {
  return value.replace(/\r\n?/g, '\n').trim();
}

function safeSheetText(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
