const MAX_SEARCH_LENGTH = 200;
const MAX_INGREDIENT_LENGTH = 120;

/**
 * Escapes all regular expression metacharacters so user-supplied text is
 * treated strictly as literal characters inside MongoDB $regex queries.
 */
const escapeRegex = (value) => {
  if (typeof value !== 'string') return '';
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Validates and builds a safe case-insensitive MongoDB $regex query object.
 * Returns null if the input is empty/whitespace.
 */
const buildSafeRegexQuery = (rawValue, { exact = false, maxLength = MAX_SEARCH_LENGTH } = {}) => {
  if (typeof rawValue !== 'string') return null;
  const trimmed = rawValue.trim();
  if (!trimmed) return null;

  const bounded = maxLength > 0 ? trimmed.slice(0, maxLength) : trimmed;
  const escaped = escapeRegex(bounded);

  return {
    $regex: exact ? `^${escaped}$` : escaped,
    $options: 'i',
  };
};

module.exports = {
  MAX_SEARCH_LENGTH,
  MAX_INGREDIENT_LENGTH,
  escapeRegex,
  buildSafeRegexQuery,
};
