const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const { isValidObjectId } = require("../utils/validators");

function requireSelfParam(paramName = "id") {
  return (req, res, next) => {
    const targetId = req.params[paramName];
    if (!isValidObjectId(targetId)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    if (!req.user || req.user.id !== targetId) {
      return res.status(403).json({ error: "Forbidden: you can only modify your own account." });
    }
    return next();
  };
}

async function requireRepoOwner(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid repository ID." });
    }
    const repository = await Repository.findById(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!req.user || String(repository.owner) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden: only the repository owner can perform this action." });
    }
    req.repository = repository;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function requireIssueOwnerOrRepoOwner(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid issue ID." });
    }
    const issue = await Issue.findById(id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found." });
    }
    const repository = await Repository.findById(issue.repository);
    const isAuthor = req.user && String(issue.author) === req.user.id;
    const isRepoOwner = req.user && repository && String(repository.owner) === req.user.id;

    if (!isAuthor && !isRepoOwner) {
      return res.status(403).json({ error: "Forbidden: only the issue author or repository owner can modify this issue." });
    }
    req.issue = issue;
    req.repository = repository;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  requireSelfParam,
  requireRepoOwner,
  requireIssueOwnerOrRepoOwner,
};
