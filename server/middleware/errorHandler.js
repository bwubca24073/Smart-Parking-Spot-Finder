const { AppError } = require("../lib/errors");
const { ZodError } = require("zod");

function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) return res.status(err.status).json({ message: err.message, ...err.extra });

  if (err instanceof ZodError) {
    const fields = {};
    for (const i of err.issues) fields[i.path.join(".") || "_"] = i.message;
    return res.status(400).json({ message: Object.values(fields)[0] || "Invalid input", fields });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id" });
  if (err.name === "ValidationError") return res.status(400).json({ message: Object.values(err.errors)[0]?.message || "Invalid input" });
  if (err.code === 11000) return res.status(409).json({ message: "That record already exists" });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Malformed JSON" });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request body too large" });

  console.error("Unhandled error:", err);
  // never leak stack traces / internals to the client
  res.status(500).json({ message: "Something went wrong on our side" });
}

module.exports = { errorHandler, notFoundHandler };
