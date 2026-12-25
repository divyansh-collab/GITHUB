const { S3Client } = require("@aws-sdk/client-s3");

function getS3Config() {
  const bucket = process.env.S3_BUCKET || "";
  const region = process.env.AWS_REGION || "ap-south-1";
  const hasExplicitCreds = Boolean(
    process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY
  );

  return {
    bucket,
    region,
    configured: Boolean(bucket),
    hasExplicitCreds,
  };
}

function createS3Client() {
  const { bucket, region, hasExplicitCreds } = getS3Config();

  if (!bucket) {
    const err = new Error(
      "S3 sync is not configured. Set S3_BUCKET (and AWS credentials) in your environment or .env file."
    );
    err.code = "S3_NOT_CONFIGURED";
    throw err;
  }

  const clientConfig = { region };
  if (hasExplicitCreds) {
    clientConfig.credentials = {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    };
  }

  return {
    s3: new S3Client(clientConfig),
    bucket,
    region,
  };
}

module.exports = { getS3Config, createS3Client };
