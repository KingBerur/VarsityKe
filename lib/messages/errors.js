/**
 * @param {unknown} error
 * @param {string} fallback
 */
function getMessageError(error, fallback) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

module.exports = { getMessageError };
