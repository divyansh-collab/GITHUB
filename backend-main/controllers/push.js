const fs = require("fs").promises;
const path = require("path");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const { createS3Client } = require("../config/aws-config");
const { collectFiles } = require("./commit");

async function readPushedSet(pushedPath) {
  try {
    const raw = await fs.readFile(pushedPath, "utf8");
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

async function pushRepo(cwd = process.cwd(), injectedClient = null) {
  const repoPath = path.resolve(cwd, ".apnaGit");
  const commitsPath = path.join(repoPath, "commits");
  const pushedPath = path.join(repoPath, "pushed.json");

  const { s3, bucket } = injectedClient || createS3Client();
  const commitDirs = await fs.readdir(commitsPath, { withFileTypes: true });
  const pushed = await readPushedSet(pushedPath);

  let uploadedCommits = 0;
  let uploadedFiles = 0;

  for (const entry of commitDirs) {
    if (!entry.isDirectory() || pushed.has(entry.name)) continue;
    const commitDir = path.join(commitsPath, entry.name);
    const files = await collectFiles(commitDir);

    for (const relFile of files) {
      const fileContent = await fs.readFile(path.join(commitDir, relFile));
      const key = `commits/${entry.name}/${relFile.split(path.sep).join("/")}`;
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: fileContent,
        })
      );
      uploadedFiles += 1;
    }

    pushed.add(entry.name);
    uploadedCommits += 1;
  }

  await fs.writeFile(pushedPath, JSON.stringify([...pushed], null, 2));
  console.log(
    uploadedCommits > 0
      ? `Pushed ${uploadedCommits} commit(s) (${uploadedFiles} file(s)) to S3 bucket '${bucket}'.`
      : "Everything up-to-date. No new commits to push."
  );

  return { uploadedCommits, uploadedFiles };
}

module.exports = { pushRepo };
