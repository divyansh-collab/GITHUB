const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const { createApp } = require("../app");

async function startTestServer(options = {}) {
  const app = createApp(options);
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test("Express app handles root, health, 404, CORS, and protected routes", async () => {
  process.env.JWT_SECRET_KEY = "http-test-secret";
  const srv = await startTestServer({
    allowedOrigins: ["https://allowed.example.com"],
    skipDbCheck: true,
  });

  try {
    const rootRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(rootRes.headers.get("x-content-type-options"), "nosniff");
    assert.equal(rootRes.headers.get("x-frame-options"), "DENY");
    assert.equal(rootRes.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    const rootJson = await rootRes.json();
    assert.equal(rootJson.status, "ok");

    const healthRes = await fetch(`${srv.baseUrl}/health`);
    assert.equal(healthRes.status, 200);

    const notFoundRes = await fetch(`${srv.baseUrl}/does-not-exist`);
    assert.equal(notFoundRes.status, 404);

    // CORS rejects disallowed origin
    const blockedCors = await fetch(`${srv.baseUrl}/`, {
      headers: { Origin: "https://evil.example.com" },
    });
    assert.equal(blockedCors.status, 403);

    // Protected routes reject unauthenticated callers
    for (const [method, path] of [
      ["GET", "/me"],
      ["GET", "/activity/feed"],
      ["POST", "/repo/create"],
      ["POST", "/issue/create/507f1f77bcf86cd799439011"],
      ["PUT", "/updateProfile/507f1f77bcf86cd799439011"],
      ["DELETE", "/deleteProfile/507f1f77bcf86cd799439011"],
    ]) {
      const res = await fetch(`${srv.baseUrl}${path}`, { method });
      assert.equal(res.status, 401, `${method} ${path} should require auth`);
    }

    // Invalid ObjectId returns 400 (not 500)
    const badRepoId = await fetch(`${srv.baseUrl}/repo/not-a-valid-id`);
    assert.equal(badRepoId.status, 400);

    const badUserId = await fetch(`${srv.baseUrl}/userProfile/undefined`);
    assert.equal(badUserId.status, 400);

    const badIssueRepo = await fetch(`${srv.baseUrl}/issue/all/not-valid`);
    assert.equal(badIssueRepo.status, 400);
  } finally {
    await srv.close();
  }
});
