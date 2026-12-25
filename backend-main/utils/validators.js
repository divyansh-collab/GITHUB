const mongoose = require("mongoose");
const path = require("path");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === id;
}

function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

function sanitizeUser(user, { includeEmail = false } = {}) {
  if (!user) return null;
  const plain = typeof user.toObject === "function" ? user.toObject() : user;
  const safe = {
    _id: plain._id,
    username: plain.username,
    bio: plain.bio || "",
    repositories: plain.repositories || [],
    followedUsers: plain.followedUsers || [],
    followers: plain.followers || [],
    starRepos: plain.starRepos || [],
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
  if (includeEmail) {
    safe.email = plain.email;
  }
  return safe;
}

function safeResolveUnder(baseDir, relativePath) {
  if (typeof relativePath !== "string" || relativePath.length === 0) {
    throw new Error("Invalid relative path");
  }
  if (path.isAbsolute(relativePath) || relativePath.includes("\0")) {
    throw new Error(`Unsafe path rejected: ${relativePath}`);
  }
  const normalizedBase = path.resolve(baseDir);
  const resolved = path.resolve(normalizedBase, relativePath);
  const prefix = normalizedBase.endsWith(path.sep)
    ? normalizedBase
    : normalizedBase + path.sep;
  if (resolved !== normalizedBase && !resolved.startsWith(prefix)) {
    throw new Error(`Path traversal rejected: ${relativePath}`);
  }
  return resolved;
}

function buildContributionCalendar(events, days = 365, now = new Date()) {
  const countsByDate = new Map();
  for (const event of events) {
    if (!event?.createdAt) continue;
    const key = new Date(event.createdAt).toISOString().slice(0, 10);
    countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
  }

  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - (days - 1));

  const calendar = [];
  let total = 0;
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dateKey = d.toISOString().slice(0, 10);
    const count = countsByDate.get(dateKey) || 0;
    total += count;
    calendar.push({ date: dateKey, count });
  }

  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
    total,
    days: calendar,
  };
}

module.exports = {
  isValidObjectId,
  isValidEmail,
  sanitizeUser,
  safeResolveUnder,
  buildContributionCalendar,
};
