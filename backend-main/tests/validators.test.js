const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const mongoose = require("mongoose");
const {
  isValidObjectId,
  isValidEmail,
  sanitizeUser,
  safeResolveUnder,
  buildContributionCalendar,
} = require("../utils/validators");

test("isValidObjectId validates 24-char canonical ObjectIds", () => {
  const valid = String(new mongoose.Types.ObjectId());
  assert.equal(isValidObjectId(valid), true);
  assert.equal(isValidObjectId("not-an-id"), false);
  assert.equal(isValidObjectId("123456789012"), false);
  assert.equal(isValidObjectId(undefined), false);
});

test("isValidEmail checks basic email format", () => {
  assert.equal(isValidEmail("dev@example.com"), true);
  assert.equal(isValidEmail("  user.name+tag@domain.co "), true);
  assert.equal(isValidEmail("invalid-email"), false);
  assert.equal(isValidEmail("missing@"), false);
  assert.equal(isValidEmail(""), false);
});

test("sanitizeUser strips password and gates email visibility", () => {
  const raw = {
    _id: "abc",
    username: "alice",
    email: "alice@example.com",
    password: "$2a$10$hashedvalue",
    bio: "Builder",
  };
  const publicView = sanitizeUser(raw, { includeEmail: false });
  assert.equal("password" in publicView, false);
  assert.equal("email" in publicView, false);
  assert.equal(publicView.username, "alice");

  const selfView = sanitizeUser(raw, { includeEmail: true });
  assert.equal("password" in selfView, false);
  assert.equal(selfView.email, "alice@example.com");
});

test("safeResolveUnder prevents path traversal and absolute escapes", () => {
  const base = path.resolve("/tmp/repo-root");
  assert.equal(
    safeResolveUnder(base, "commits/123/file.txt"),
    path.join(base, "commits", "123", "file.txt")
  );
  assert.throws(() => safeResolveUnder(base, "../../etc/passwd"), /Path traversal/);
  assert.throws(() => safeResolveUnder(base, path.resolve("/etc/passwd")), /Unsafe path/);
  assert.throws(() => safeResolveUnder(base, "bad\0name.txt"), /Unsafe path/);
});

test("buildContributionCalendar builds 365-day series with accurate counts", () => {
  const now = new Date("2026-12-25T12:00:00Z");
  const events = [
    { createdAt: "2026-12-25T01:00:00Z" },
    { createdAt: "2026-12-25T08:00:00Z" },
    { createdAt: "2026-12-20T10:00:00Z" },
    { createdAt: "2024-01-01T10:00:00Z" }, // outside window
  ];

  const result = buildContributionCalendar(events, 365, now);
  assert.equal(result.days.length, 365);
  assert.equal(result.endDate, "2026-12-25");
  assert.equal(result.total, 3);
  assert.equal(result.days.at(-1).count, 2);
});
