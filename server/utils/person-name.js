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

export function isValidPersonName(value) {
  const name = normalizePersonName(value);

  return (
    name.length >= PERSON_NAME_MIN_LENGTH &&
    name.length <= PERSON_NAME_MAX_LENGTH &&
    PERSON_NAME_PATTERN.test(name)
  );
}
