const express = require("express");
const issueController = require("../controllers/issueController");
const { verifyToken, optionalAuth } = require("../middleware/authMiddleware");
const { requireIssueOwnerOrRepoOwner } = require("../middleware/authorizeMiddleware");

const issueRouter = express.Router();

issueRouter.post("/issue/create/:id", verifyToken, issueController.createIssue);
issueRouter.post("/issue/create", verifyToken, issueController.createIssue);
issueRouter.get("/issue/all/:id", optionalAuth, issueController.getAllIssues);
issueRouter.get("/issue/all", optionalAuth, issueController.getAllIssues);
issueRouter.get("/issue/:id", optionalAuth, issueController.getIssueById);
issueRouter.put("/issue/update/:id", verifyToken, requireIssueOwnerOrRepoOwner, issueController.updateIssueById);
issueRouter.delete("/issue/delete/:id", verifyToken, requireIssueOwnerOrRepoOwner, issueController.deleteIssueById);

module.exports = issueRouter;
