const jwt = require("jsonwebtoken");

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token || null;
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET_KEY;
  if (!secret) {
    const err = new Error("JWT_SECRET_KEY is not configured on the server.");
    err.statusCode = 500;
    throw err;
  }
  return secret;
}

function verifyToken(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    if (!decoded?.id) {
      return res.status(401).json({ error: "Invalid authentication token." });
    }
    req.user = { id: String(decoded.id) };
    return next();
  } catch (err) {
    if (err.statusCode === 500) {
      return res.status(500).json({ error: err.message });
    }
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

function optionalAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    req.user = decoded?.id ? { id: String(decoded.id) } : null;
  } catch {
    req.user = null;
  }
  return next();
}

module.exports = { verifyToken, optionalAuth, extractBearerToken, getJwtSecret };
