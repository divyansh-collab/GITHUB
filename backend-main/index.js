const dotenv = require("dotenv");
const yargs = require("yargs");
const { hideBin } = require("yargs/helpers");

const { initRepo } = require("./controllers/init");
const { addRepo } = require("./controllers/add");
const { commitRepo } = require("./controllers/commit");
const { pushRepo } = require("./controllers/push");
const { pullRepo } = require("./controllers/pull");
const { revertRepo } = require("./controllers/revert");

dotenv.config();

async function runCliAction(fn) {
  try {
    await fn();
  } catch (err) {
    console.error(err.message || err);
    process.exitCode = 1;
  }
}

async function startServer() {
  const http = require("http");
  const mongoose = require("mongoose");
  const jwt = require("jsonwebtoken");
  const { Server } = require("socket.io");
  const { createApp, parseAllowedOrigins } = require("./app");

  const port = Number(process.env.PORT) || 3002;
  const mongoURI = process.env.MONGODB_URI;
  const jwtSecret = process.env.JWT_SECRET_KEY;

  if (!mongoURI) {
    console.error("Missing required environment variable: MONGODB_URI");
    process.exit(1);
  }
  if (!jwtSecret) {
    console.error("Missing required environment variable: JWT_SECRET_KEY");
    process.exit(1);
  }

  try {
    await mongoose.connect(mongoURI);
    console.log("MongoDB connected.");
  } catch (err) {
    console.error("Unable to connect to MongoDB:", err.message);
    process.exit(1);
  }

  const allowedOrigins = parseAllowedOrigins(process.env.FRONTEND_URL);
  const app = createApp({ allowedOrigins });
  const httpServer = http.createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      socket.userId = null;
      return next();
    }
    try {
      const decoded = jwt.verify(token, jwtSecret);
      socket.userId = decoded?.id ? String(decoded.id) : null;
      return next();
    } catch {
      return next(new Error("Unauthorized socket connection"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.userId) {
      socket.join(socket.userId);
    }
    socket.on("joinRoom", (roomId) => {
      if (socket.userId && String(roomId) === socket.userId) {
        socket.join(socket.userId);
      }
    });
  });

  httpServer.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`Port ${port} is already in use. Stop the existing process or change PORT.`);
    } else {
      console.error("HTTP server error:", err);
    }
    process.exit(1);
  });

  httpServer.listen(port, () => {
    console.log(`GitForge API server running on port ${port}`);
  });

  process.on("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
  });

  const shutdown = async (signal) => {
    console.log(`${signal} received, shutting down gracefully...`);
    io.close();
    httpServer.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

yargs(hideBin(process.argv))
  .command("start", "Start the GitForge API server", {}, () => startServer())
  .command("init", "Initialize a new .apnaGit repository", {}, () =>
    runCliAction(() => initRepo())
  )
  .command(
    "add <file>",
    "Stage a file for the next commit",
    (y) =>
      y.positional("file", {
        describe: "Path to the file to stage",
        type: "string",
      }),
    (argv) => runCliAction(() => addRepo(argv.file))
  )
  .command(
    "commit <message>",
    "Commit all staged files",
    (y) =>
      y.positional("message", {
        describe: "Commit message",
        type: "string",
      }),
    (argv) => runCliAction(() => commitRepo(argv.message))
  )
  .command("push", "Push unpushed commits to AWS S3", {}, () =>
    runCliAction(() => pushRepo())
  )
  .command("pull", "Pull commits from AWS S3", {}, () =>
    runCliAction(() => pullRepo())
  )
  .command(
    "revert <commitID>",
    "Restore working files from a specific commit",
    (y) =>
      y.positional("commitID", {
        describe: "Commit ID to revert to",
        type: "string",
      }),
    (argv) => runCliAction(() => revertRepo(argv.commitID))
  )
  .demandCommand(1, "You need to specify at least one command.")
  .strict()
  .help().argv;
