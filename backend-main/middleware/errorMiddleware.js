function notFoundHandler(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, _req, res, _next) {
  if (err?.code === 11000) {
    if (err.keyValue?.owner && err.keyValue?.name) {
      return res.status(409).json({ error: "You already have a repository with that name." });
    }
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return res.status(409).json({ error: `A record with that ${field} already exists.` });
  }
  if (err?.name === "ValidationError") {
    const message = Object.values(err.errors || {})
      .map((e) => e.message)
      .join(" ");
    return res.status(400).json({ error: message || "Validation failed." });
  }
  if (err?.name === "CastError") {
    return res.status(400).json({ error: `Invalid ${err.path || "identifier"}.` });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }

  const statusCode = err?.statusCode || 500;
  const isProd = process.env.NODE_ENV === "production";
  if (statusCode >= 500) {
    console.error("Unhandled error:", err);
  }

  return res.status(statusCode).json({
    error: statusCode >= 500 && isProd ? "Internal server error." : err?.message || "Internal server error.",
  });
}

module.exports = { notFoundHandler, errorHandler };
