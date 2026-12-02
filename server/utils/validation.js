
import { HttpError } from './http-error.js';
import {
  PERSON_NAME_MAX_LENGTH,
  PERSON_NAME_MIN_LENGTH,
  isValidPersonName,
  normalizePersonName,
} from './person-name.js';

export function stringField(value, name, { max, required = false } = {}) {
  if (value === undefined) {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return undefined;
  }

  if (value === null) {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return null;
  }

  if (typeof value !== 'string') {
    throw new HttpError(400, `${name} must be text.`);
  }

  const trimmed = value.trim();

  if (!trimmed) {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return null;
  }

  if (max && trimmed.length > max) {
    throw new HttpError(400, `${name} must be ${max} characters or fewer.`);
  }

  return trimmed;
}

export function personNameField(value, name = 'Name') {
  const text = stringField(value, name, {
    max: PERSON_NAME_MAX_LENGTH,
    required: true,
  });
  const normalized = normalizePersonName(text);

  if (normalized.length < PERSON_NAME_MIN_LENGTH) {
    throw new HttpError(
      400,
      `${name} must be at least ${PERSON_NAME_MIN_LENGTH} characters.`
    );
  }

  if (!isValidPersonName(normalized)) {
    throw new HttpError(
      400,
      `${name} can only contain letters, spaces, hyphens, apostrophes and periods.`
    );
  }

  return normalized;
}

export function integerField(
  value,
  name,
  { min, max, required = false } = {}
) {
  if (value === undefined) {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return undefined;
  }

  if (value === null || value === '') {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return null;
  }

  if (typeof value === 'boolean') {
    throw new HttpError(400, `${name} must be a whole number.`);
  }

  const parsed = typeof value === 'number' ? value : Number(value);

  if (!Number.isInteger(parsed)) {
    throw new HttpError(400, `${name} must be a whole number.`);
  }

  if (min !== undefined && parsed < min) {
    throw new HttpError(400, `${name} must be at least ${min}.`);
  }

  if (max !== undefined && parsed > max) {
    throw new HttpError(400, `${name} must be at most ${max}.`);
  }

  return parsed;
}

export function positiveId(value, name = 'id') {
  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new HttpError(400, `${name} must be a positive number.`);
  }

  return parsed;
}

export function idArray(value, name, { max = 50 } = {}) {
  if (!Array.isArray(value)) {
    throw new HttpError(400, `${name} must be a list.`);
  }

  if (value.length > max) {
    throw new HttpError(400, `${name} can contain at most ${max} items.`);
  }

  return [...new Set(value.map((item) => positiveId(item, name)))];
}

export function booleanField(value, name, defaultValue = false) {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (value === 1 || value === 0) {
    return Boolean(value);
  }

  throw new HttpError(400, `${name} must be true or false.`);
}

export function dateField(value, name) {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value === '') {
    return null;
  }

  if (typeof value !== 'string') {
    throw new HttpError(400, `${name} must be a date.`);
  }

  const trimmed = value.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    throw new HttpError(400, `${name} must use YYYY-MM-DD format.`);
  }

  const parsed = new Date(`${trimmed}T00:00:00.000Z`);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== trimmed
  ) {
    throw new HttpError(400, `${name} is not a valid date.`);
  }

  return trimmed;
}

export function urlField(value, name, { max = 512 } = {}) {
  const text = stringField(value, name, { max });

  if (!text) {
    return text;
  }

  try {
    const parsed = new URL(text);

    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error('Unsupported protocol.');
    }
  } catch {
    throw new HttpError(400, `${name} must be a valid http(s) URL.`);
  }

  return text;
}

export function enumField(value, name, allowed, { required = false } = {}) {
  if (value === undefined) {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return undefined;
  }

  if (value === null || value === '') {
    if (required) {
      throw new HttpError(400, `${name} is required.`);
    }
    return null;
  }

  if (typeof value !== 'string' || !allowed.includes(value)) {
    throw new HttpError(
      400,
      `${name} must be one of: ${allowed.join(', ')}.`
    );
  }

  return value;
}
