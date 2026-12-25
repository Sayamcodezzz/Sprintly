export const getOutboxRetryDelay = (attempt, {
    baseDelayMs = 1000,
    maxDelayMs = 60000,
} = {}) => {
    if (!Number.isInteger(attempt) || attempt < 1) {
        throw new TypeError("attempt must be a positive integer");
    }
    if (
        !Number.isFinite(baseDelayMs) || baseDelayMs < 0 ||
        !Number.isFinite(maxDelayMs) || maxDelayMs < 0
    ) {
        throw new TypeError("Retry delay bounds must be non-negative numbers");
    }
    return Math.min(baseDelayMs * (2 ** (attempt - 1)), maxDelayMs);
};
