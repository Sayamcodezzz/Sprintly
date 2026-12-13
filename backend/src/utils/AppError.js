// An error that carries an HTTP status code.
// error.middleware.js reads `statusCode` and sends err.message to the client,
// so only throw AppError for messages that are safe to show to users.
export default class AppError extends Error {
    constructor(message, statusCode = 500) {
        super(message);
        this.name = "AppError";
        this.statusCode = statusCode;
    }
}
