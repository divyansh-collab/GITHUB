const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const mainRouter = require("./routes/main.router");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");

function parseAllowedOrigins(raw) {
  if (!raw || typeof raw !== "string") {
    return ["http://localhost:5173", "http://127.0.0.1:5173"];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim().replace(/\/$/, ""))
    .filter(Boolean);
}

function buildCorsOptions(allowedOrigins) {
  return {
    origin(origin, callback) {
      // Allow non-browser requests (curl, health checks, server-to-server)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, "");
      if (allowedOrigins.includes("*") || allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      const err = new Error(`CORS blocked for origin: ${origin}`);
      err.statusCode = 403;
      return callback(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  };
}

function createApp(options = {}) {
  const app = express();
  const allowedOrigins = options.allowedOrigins || parseAllowedOrigins(process.env.FRONTEND_URL);

  app.disable("x-powered-by");
  app.set("trust proxy", 1);
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });
  app.use(cors(buildCorsOptions(allowedOrigins)));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", (_req, res) => {
    const dbStateMap = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };
    const dbStatus = dbStateMap[mongoose.connection.readyState] || "unknown";
    const ok = options.skipDbCheck ? true : mongoose.connection.readyState === 1;
    return res.status(ok ? 200 : 503).json({
      status: ok ? "ok" : "degraded",
      db: dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  app.use("/", mainRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp, parseAllowedOrigins, buildCorsOptions };
