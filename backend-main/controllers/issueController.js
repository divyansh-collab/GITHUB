const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const { isValidObjectId } = require("../utils/validators");
const { logActivity } = require("../utils/activityLogger");
const { canViewRepository } = require("./repoController");

async function createIssue(req, res, next) {
  try {
    const repoId = req.params.id || req.body.repository;
    const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
    const description = typeof req.body.description === "string" ? req.body.description.trim() : "";

    if (!isValidObjectId(repoId)) {
      return res.status(400).json({ error: "Valid repository ID is required." });
    }
    if (!title) {
      return res.status(400).json({ error: "Issue title is required." });
    }
    if (!description) {
      return res.status(400).json({ error: "Issue description is required." });
    }

    const repository = await Repository.findById(repoId);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!canViewRepository(repository, req.user.id)) {
      return res.status(403).json({ error: "Cannot open an issue on a private repository." });
    }

    const issue = await Issue.create({
      title,
      description,
      repository: repoId,
      author: req.user.id,
      status: "open",
    });

    await Repository.findByIdAndUpdate(repoId, { $addToSet: { issues: issue._id } });
    await logActivity({
      user: req.user.id,
      type: "issue_created",
      repository: repoId,
      message: `Opened issue "${title}" in ${repository.name}`,
    });

    const populated = await Issue.findById(issue._id).populate("author", "username");
    return res.status(201).json(populated);
  } catch (err) {
    return next(err);
  }
}

async function updateIssueById(req, res, next) {
  try {
    const issue = req.issue;
    const { title, description, status } = req.body;
    const prevStatus = issue.status;
    let changed = false;

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({ error: "Issue title cannot be empty." });
      }
      issue.title = title.trim();
      changed = true;
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({ error: "Issue description cannot be empty." });
      }
      issue.description = description.trim();
      changed = true;
    }

    if (status !== undefined) {
      if (!["open", "closed"].includes(status)) {
        return res.status(400).json({ error: "Status must be 'open' or 'closed'." });
      }
      issue.status = status;
      changed = true;
    }

    if (!changed) {
      return res.status(400).json({ error: "No valid fields provided for update." });
    }

    await issue.save();

    if (prevStatus !== issue.status) {
      await logActivity({
        user: req.user.id,
        type: issue.status === "closed" ? "issue_closed" : "issue_reopened",
        repository: issue.repository,
        message: `${issue.status === "closed" ? "Closed" : "Reopened"} issue "${issue.title}"`,
      });
    }

    const populated = await Issue.findById(issue._id).populate("author", "username");
    return res.json({ message: "Issue updated.", issue: populated });
  } catch (err) {
    return next(err);
  }
}

async function deleteIssueById(req, res, next) {
  try {
    const { id } = req.params;
    const issue = await Issue.findByIdAndDelete(id);
    if (!issue) {
      return res.status(404).json({ error: "Issue not found." });
    }

    await Repository.findByIdAndUpdate(issue.repository, { $pull: { issues: issue._id } });
    return res.json({ message: "Issue deleted." });
  } catch (err) {
    return next(err);
  }
}

async function getAllIssues(req, res, next) {
  try {
    const repoId = req.params.id || req.query.repository;
    if (!isValidObjectId(repoId)) {
      return res.status(400).json({ error: "Valid repository ID is required." });
    }

    const repository = await Repository.findById(repoId);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!canViewRepository(repository, req.user?.id || null)) {
      return res.status(403).json({ error: "This repository is private." });
    }

    const filter = { repository: repoId };
    if (req.query.status === "open" || req.query.status === "closed") {
      filter.status = req.query.status;
    }

    const issues = await Issue.find(filter)
      .populate("author", "username")
      .sort({ createdAt: -1 });

    return res.status(200).json(issues);
  } catch (err) {
    return next(err);
  }
}

async function getIssueById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid issue ID." });
    }

    const issue = await Issue.findById(id).populate("author", "username");
    if (!issue) {
      return res.status(404).json({ error: "Issue not found." });
    }

    const repository = await Repository.findById(issue.repository);
    if (!canViewRepository(repository, req.user?.id || null)) {
      return res.status(403).json({ error: "This repository is private." });
    }

    return res.json(issue);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createIssue,
  updateIssueById,
  deleteIssueById,
  getAllIssues,
  getIssueById,
};
