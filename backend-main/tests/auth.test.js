const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { verifyToken, optionalAuth } = require("../middleware/authMiddleware");
const { requireSelfParam } = require("../middleware/authorizeMiddleware");

function mockRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("verifyToken rejects missing or invalid tokens and accepts valid JWT", () => {
  process.env.JWT_SECRET_KEY = "unit-test-secret-key";

  const resMissing = mockRes();
  verifyToken({ headers: {} }, resMissing, () => assert.fail("should not call next"));
  assert.equal(resMissing.statusCode, 401);

  const resBad = mockRes();
  verifyToken(
    { headers: { authorization: "Bearer not-a-jwt" } },
    resBad,
    () => assert.fail("should not call next")
  );
  assert.equal(resBad.statusCode, 401);

  const userId = String(new mongoose.Types.ObjectId());
  const token = jwt.sign({ id: userId }, process.env.JWT_SECRET_KEY, { expiresIn: "1h" });
  const req = { headers: { authorization: `Bearer ${token}` } };
  let called = false;
  verifyToken(req, mockRes(), () => {
    called = true;
  });
  assert.equal(called, true);
  assert.equal(req.user.id, userId);
});

test("optionalAuth leaves req.user null when header missing or invalid", () => {
  process.env.JWT_SECRET_KEY = "unit-test-secret-key";
  const req1 = { headers: {} };
  optionalAuth(req1, mockRes(), () => {});
  assert.equal(req1.user, null);

  const req2 = { headers: { authorization: "Bearer bad-token" } };
  optionalAuth(req2, mockRes(), () => {});
  assert.equal(req2.user, null);
});

test("requireSelfParam blocks modifying another user account", () => {
  const selfId = String(new mongoose.Types.ObjectId());
  const otherId = String(new mongoose.Types.ObjectId());
  const mw = requireSelfParam("id");

  const resInvalid = mockRes();
  mw({ params: { id: "bad" }, user: { id: selfId } }, resInvalid, () => assert.fail());
  assert.equal(resInvalid.statusCode, 400);

  const resForbidden = mockRes();
  mw({ params: { id: otherId }, user: { id: selfId } }, resForbidden, () => assert.fail());
  assert.equal(resForbidden.statusCode, 403);

  let called = false;
  mw({ params: { id: selfId }, user: { id: selfId } }, mockRes(), () => {
    called = true;
  });
  assert.equal(called, true);
});
