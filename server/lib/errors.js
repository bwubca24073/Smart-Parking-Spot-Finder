class AppError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}
const bad = (m, x) => new AppError(400, m, x);
const unauthorized = (m = "Authentication required") => new AppError(401, m);
const forbidden = (m = "You don't have permission to do that") => new AppError(403, m);
const notFound = (m = "Not found") => new AppError(404, m);
const conflict = (m, x) => new AppError(409, m, x);

module.exports = { AppError, bad, unauthorized, forbidden, notFound, conflict };
