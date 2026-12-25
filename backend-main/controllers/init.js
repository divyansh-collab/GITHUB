const fs = require("fs").promises;
const path = require("path");

async function initRepo(cwd = process.cwd()) {
  const repoPath = path.resolve(cwd, ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const stagingPath = path.join(repoPath, "staging");

  await fs.mkdir(commitsPath, { recursive: true });
  await fs.mkdir(stagingPath, { recursive: true });

  const config = {
    bucket: process.env.S3_BUCKET || null,
    region: process.env.AWS_REGION || "ap-south-1",
    initializedAt: new Date().toISOString(),
  };

  await fs.writeFile(path.join(repoPath, "config.json"), JSON.stringify(config, null, 2));
  const headPath = path.join(repoPath, "HEAD");
  try {
    await fs.access(headPath);
  } catch {
    await fs.writeFile(headPath, "");
  }

  console.log("Repository initialized in .apnaGit/");
  return { repoPath, config };
}

module.exports = { initRepo };
