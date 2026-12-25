const fs = require("fs").promises;
const path = require("path");
const { ListObjectsV2Command, GetObjectCommand } = require("@aws-sdk/client-s3");
const { createS3Client } = require("../config/aws-config");
const { safeResolveUnder } = require("../utils/validators");

async function streamToBuffer(body) {
  if (!body) return Buffer.alloc(0);
  if (Buffer.isBuffer(body)) return body;
  if (typeof body.transformToByteArray === "function") {
    return Buffer.from(await body.transformToByteArray());
  }
  const chunks = [];
  for await (const chunk of body) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function pullRepo(cwd = process.cwd(), injectedClient = null) {
  const repoPath = path.resolve(cwd, ".apnaGit");
  const { s3, bucket } = injectedClient || createS3Client();

  let continuationToken;
  let pulledFiles = 0;

  do {
    const listResponse = await s3.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: "commits/",
        ContinuationToken: continuationToken,
      })
    );

    const objects = listResponse.Contents || [];
    for (const object of objects) {
      const key = object.Key;
      if (!key || key.endsWith("/")) continue;

      const targetPath = safeResolveUnder(repoPath, key);
      await fs.mkdir(path.dirname(targetPath), { recursive: true });

      const fileResponse = await s3.send(
        new GetObjectCommand({
          Bucket: bucket,
          Key: key,
        })
      );

      const content = await streamToBuffer(fileResponse.Body);
      await fs.writeFile(targetPath, content);
      pulledFiles += 1;
    }

    continuationToken = listResponse.IsTruncated
      ? listResponse.NextContinuationToken
      : undefined;
  } while (continuationToken);

  console.log(
    pulledFiles > 0
      ? `Pulled ${pulledFiles} file(s) from S3 bucket '${bucket}'.`
      : "No remote commits found in S3."
  );

  return { pulledFiles };
}

module.exports = { pullRepo };
