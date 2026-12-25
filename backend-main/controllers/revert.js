const fs = require("fs").promises;
const path = require("path");
const { collectFiles } = require("./commit");
const { safeResolveUnder } = require("../utils/validators");

async function revertRepo(commitID, cwd = process.cwd()) {
  if (!commitID || typeof commitID !== "string" || !commitID.trim()) {
    throw new Error("A commit ID is required.");
  }

  const repoPath = path.resolve(cwd, ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const commitDir = safeResolveUnder(commitsPath, commitID.trim());

  let stat;
  try {
    stat = await fs.stat(commitDir);
  } catch {
    throw new Error(`Commit not found: ${commitID}`);
  }
  if (!stat.isDirectory()) {
    throw new Error(`Invalid commit directory: ${commitID}`);
  }

  const files = await collectFiles(commitDir);
  const restored = [];

  for (const relFile of files) {
    // Do not leak commit metadata into the user's working tree
    if (relFile === "commit.json") continue;

    const src = path.join(commitDir, relFile);
    const dst = safeResolveUnder(cwd, relFile);
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
    restored.push(relFile);
  }

  await fs.writeFile(path.join(repoPath, "HEAD"), commitID.trim());
  console.log(`Reverted to commit ${commitID.trim()} (${restored.length} file(s) restored).`);
  return { commitID: commitID.trim(), restored };
}

module.exports = { revertRepo };
