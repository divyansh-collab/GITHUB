const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs").promises;
const os = require("os");
const path = require("path");
const { initRepo } = require("../controllers/init");
const { addRepo } = require("../controllers/add");
const { commitRepo } = require("../controllers/commit");
const { revertRepo } = require("../controllers/revert");
const { pushRepo } = require("../controllers/push");
const { pullRepo } = require("../controllers/pull");

async function makeTempDir() {
  return fs.mkdtemp(path.join(os.tmpdir(), "gitforge-cli-test-"));
}

test("CLI workflow handles init, nested add, commit staging reset, and clean revert", async () => {
  const workDir = await makeTempDir();
  try {
    await initRepo(workDir);
    await fs.mkdir(path.join(workDir, "src"), { recursive: true });
    await fs.writeFile(path.join(workDir, "src", "app.js"), "console.log('v1');");
    await fs.writeFile(path.join(workDir, "notes.txt"), "first note");

    // Reject paths outside repository root or inside .apnaGit
    await assert.rejects(() => addRepo("../outside.txt", workDir), /outside/);
    await assert.rejects(() => addRepo(".apnaGit/HEAD", workDir), /\.apnaGit/);

    await addRepo("src/app.js", workDir);
    const c1 = await commitRepo("Initial commit", workDir);
    assert.equal(c1.parent, null);
    assert.deepEqual(c1.files, [path.join("src", "app.js")]);

    // Staging area must be empty after commit
    const stagedAfterC1 = await fs.readdir(path.join(workDir, ".apnaGit", "staging"));
    assert.equal(stagedAfterC1.length, 0);

    // Second commit links parent and only captures newly staged file
    await addRepo("notes.txt", workDir);
    const c2 = await commitRepo("Add notes", workDir);
    assert.equal(c2.parent, c1.id);
    assert.deepEqual(c2.files, ["notes.txt"]);

    // Delete file and revert to commit 1; commit.json must NOT leak into working dir
    await fs.unlink(path.join(workDir, "src", "app.js"));
    await revertRepo(c1.id, workDir);
    const restoredContent = await fs.readFile(path.join(workDir, "src", "app.js"), "utf8");
    assert.equal(restoredContent, "console.log('v1');");
    await assert.rejects(() => fs.access(path.join(workDir, "commit.json")));
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
});

test("pushRepo is incremental and pullRepo handles pagination and rejects path traversal", async () => {
  const workDir = await makeTempDir();
  try {
    await initRepo(workDir);
    await fs.writeFile(path.join(workDir, "hello.txt"), "hello world");
    await addRepo("hello.txt", workDir);
    await commitRepo("First", workDir);

    const store = new Map();
    const mockS3 = {
      bucket: "test-bucket",
      s3: {
        async send(cmd) {
          const name = cmd.constructor.name;
          if (name === "PutObjectCommand") {
            store.set(cmd.input.Key, cmd.input.Body);
            return {};
          }
          if (name === "ListObjectsV2Command") {
            const keys = [...store.keys()];
            if (!cmd.input.ContinuationToken && keys.length > 1) {
              return {
                Contents: [{ Key: keys[0] }],
                IsTruncated: true,
                NextContinuationToken: "page-2",
              };
            }
            return {
              Contents: keys.slice(cmd.input.ContinuationToken ? 1 : 0).map((Key) => ({ Key })),
              IsTruncated: false,
            };
          }
          if (name === "GetObjectCommand") {
            return { Body: store.get(cmd.input.Key) };
          }
          throw new Error(`Unexpected command ${name}`);
        },
      },
    };

    const firstPush = await pushRepo(workDir, mockS3);
    assert.equal(firstPush.uploadedCommits, 1);
    const secondPush = await pushRepo(workDir, mockS3);
    assert.equal(secondPush.uploadedCommits, 0);

    const pullDir = await makeTempDir();
    try {
      await initRepo(pullDir);
      const pulled = await pullRepo(pullDir, mockS3);
      assert.equal(pulled.pulledFiles, store.size);

      // Malicious path-traversal object key must be rejected
      store.set("commits/../../evil.txt", Buffer.from("pwn"));
      await assert.rejects(() => pullRepo(pullDir, mockS3), /Path traversal/);
    } finally {
      await fs.rm(pullDir, { recursive: true, force: true });
    }
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
});
