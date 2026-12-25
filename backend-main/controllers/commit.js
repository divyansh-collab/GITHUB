const fs = require("fs").promises;
const path = require("path");
const { v4: uuidv4 } = require("uuid");

async function collectFiles(dir, baseDir = dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...(await collectFiles(fullPath, baseDir)));
    } else if (entry.isFile()) {
      results.push(path.relative(baseDir, fullPath));
    }
  }
  return results;
}

async function commitRepo(message, cwd = process.cwd()) {
  if (!message || typeof message !== "string" || !message.trim()) {
    throw new Error("Commit message cannot be empty.");
  }

  const repoPath = path.resolve(cwd, ".apnaGit");
  const stagedPath = path.join(repoPath, "staging");
  const commitsPath = path.join(repoPath, "commits");
  const headPath = path.join(repoPath, "HEAD");

  let stagedFiles;
  try {
    stagedFiles = await collectFiles(stagedPath);
  } catch {
    throw new Error("No staging area found. Run 'init' and 'add <file>' first.");
  }

  if (stagedFiles.length === 0) {
    throw new Error("Nothing staged to commit. Use 'add <file>' first.");
  }

  let parent = null;
  try {
    const currentHead = (await fs.readFile(headPath, "utf8")).trim();
    parent = currentHead || null;
  } catch {
    parent = null;
  }

  const commitID = uuidv4();
  const commitDir = path.join(commitsPath, commitID);
  await fs.mkdir(commitDir, { recursive: true });

  for (const relFile of stagedFiles) {
    const src = path.join(stagedPath, relFile);
    const dst = path.join(commitDir, relFile);
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
  }

  const metadata = {
    id: commitID,
    parent,
    message: message.trim(),
    date: new Date().toISOString(),
    files: stagedFiles,
  };

  await fs.writeFile(
    path.join(commitDir, "commit.json"),
    JSON.stringify(metadata, null, 2)
  );
  await fs.writeFile(headPath, commitID);

  // Reset staging area after successful commit
  await fs.rm(stagedPath, { recursive: true, force: true });
  await fs.mkdir(stagedPath, { recursive: true });

  console.log(`Commit ${commitID} created with message: ${metadata.message}`);
  return metadata;
}

module.exports = { commitRepo, collectFiles };
