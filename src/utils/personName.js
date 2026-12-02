const PERSON_NAME_PATTERN =
  /^[\p{L}\p{M}]+(?:[ .'-]+[\p{L}\p{M}]+)*$/u;

export const PERSON_NAME_MIN_LENGTH = 2;
export const PERSON_NAME_MAX_LENGTH = 60;

export function normalizePersonName(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return value.trim().replace(/\s+/g, ' ');
}

export function getPersonNameError(value) {
  const name = normalizePersonName(value);

  if (!name) {
    return 'Please enter your full name.';
  }

  if (name.length < PERSON_NAME_MIN_LENGTH) {
    return `Name must be at least ${PERSON_NAME_MIN_LENGTH} characters.`;
  }

  if (name.length > PERSON_NAME_MAX_LENGTH) {
    return `Name must be ${PERSON_NAME_MAX_LENGTH} characters or fewer.`;
  }

  if (/\d/.test(name)) {
    return 'Name cannot contain numbers.';
  }

  if (!PERSON_NAME_PATTERN.test(name)) {
    return 'Name can only contain letters, spaces, hyphens, apostrophes and periods.';
  }

  return null;
}
