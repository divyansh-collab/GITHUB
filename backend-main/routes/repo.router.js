const express = require("express");
const repoController = require("../controllers/repoController");
const { verifyToken, optionalAuth } = require("../middleware/authMiddleware");
const { requireRepoOwner } = require("../middleware/authorizeMiddleware");

const repoRouter = express.Router();

repoRouter.post("/repo/create", verifyToken, repoController.createRepository);
repoRouter.get("/repo/all", optionalAuth, repoController.getAllRepositories);
repoRouter.get("/repo/name/:name", optionalAuth, repoController.fetchRepositoryByName);
repoRouter.get("/repo/user/:userID", optionalAuth, repoController.fetchRepositoriesForCurrentUser);
repoRouter.post("/repo/:id/star", verifyToken, repoController.toggleStarRepository);
repoRouter.get("/repo/:id", optionalAuth, repoController.fetchRepositoryById);
repoRouter.put("/repo/update/:id", verifyToken, requireRepoOwner, repoController.updateRepositoryById);
repoRouter.delete("/repo/delete/:id", verifyToken, requireRepoOwner, repoController.deleteRepositoryById);
repoRouter.patch("/repo/toggle/:id", verifyToken, requireRepoOwner, repoController.toggleVisibilityById);

module.exports = repoRouter;
