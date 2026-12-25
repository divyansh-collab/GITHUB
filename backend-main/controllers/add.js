const fs = require("fs").promises;
const path = require("path");
const { safeResolveUnder } = require("../utils/validators");

async function addRepo(filePath, cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".apnaGit");
  const stagingPath = path.join(repoPath, "staging");

  if (!filePath || typeof filePath !== "string") {
    throw new Error("A file path is required.");
  }

  const absoluteSource = path.resolve(cwd, filePath);
  const relativePath = path.relative(cwd, absoluteSource);

  if (!relativePath || relativePath.startsWith("..") || path.isAbsolute(relativePath)) {
    throw new Error(`Cannot stage file outside the repository root: ${filePath}`);
  }
  if (relativePath === ".apnaGit" || relativePath.startsWith(`.apnaGit${path.sep}`)) {
    throw new Error("Cannot stage files inside .apnaGit/.");
  }

  const stat = await fs.stat(absoluteSource);
  if (!stat.isFile()) {
    throw new Error(`Only regular files can be staged: ${filePath}`);
  }

  const destPath = safeResolveUnder(stagingPath, relativePath);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.copyFile(absoluteSource, destPath);

  console.log(`Staged ${relativePath}`);
  return { relativePath, destPath };
}

module.exports = { addRepo };
