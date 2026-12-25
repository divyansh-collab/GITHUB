const Repository = require("../models/repoModel");
const User = require("../models/userModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");
const { isValidObjectId } = require("../utils/validators");
const { logActivity } = require("../utils/activityLogger");

function canViewRepository(repository, requesterId) {
  if (!repository) return false;
  if (repository.visibility !== false) return true;
  const ownerId = repository.owner?._id ? String(repository.owner._id) : String(repository.owner);
  return Boolean(requesterId && ownerId === requesterId);
}

async function createRepository(req, res, next) {
  try {
    const owner = req.user.id;
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const description = typeof req.body.description === "string" ? req.body.description.trim() : "";
    const readme = typeof req.body.readme === "string" ? req.body.readme : "";
    const language = typeof req.body.language === "string" ? req.body.language.trim() : "";
    const visibility = typeof req.body.visibility === "boolean" ? req.body.visibility : true;
    const content = Array.isArray(req.body.content)
      ? req.body.content.filter((item) => typeof item === "string")
      : [];

    if (!name) {
      return res.status(400).json({ error: "Repository name is required." });
    }
    if (name.length > 100) {
      return res.status(400).json({ error: "Repository name must be at most 100 characters." });
    }

    const user = await User.findById(owner).select("_id");
    if (!user) {
      return res.status(404).json({ error: "Authenticated user not found." });
    }

    const result = await Repository.create({
      name,
      description,
      readme,
      language,
      visibility,
      owner,
      content,
      issues: [],
      starsCount: 0,
    });

    await User.findByIdAndUpdate(owner, { $addToSet: { repositories: result._id } });
    await logActivity({
      user: owner,
      type: "repo_created",
      repository: result._id,
      message: `Created repository ${result.name}`,
    });

    const populated = await Repository.findById(result._id).populate("owner", "username bio");
    return res.status(201).json({
      message: "Repository created.",
      repositoryID: result._id,
      repository: populated,
    });
  } catch (err) {
    return next(err);
  }
}

async function getAllRepositories(req, res, next) {
  try {
    const requesterId = req.user?.id || null;
    const rawQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const filter = requesterId
      ? { $or: [{ visibility: true }, { owner: requesterId }] }
      : { visibility: true };

    if (rawQuery) {
      const escaped = rawQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$and = [{ $or: [{ name: regex }, { description: regex }, { language: regex }] }];
    }

    const repositories = await Repository.find(filter)
      .populate("owner", "username bio")
      .populate("issues", "title status")
      .sort({ updatedAt: -1 })
      .limit(100);

    return res.json(repositories);
  } catch (err) {
    return next(err);
  }
}

async function fetchRepositoryById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid repository ID." });
    }

    const repository = await Repository.findById(id)
      .populate("owner", "username bio")
      .populate({
        path: "issues",
        options: { sort: { createdAt: -1 } },
        populate: { path: "author", select: "username" },
      });

    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!canViewRepository(repository, req.user?.id || null)) {
      return res.status(403).json({ error: "This repository is private." });
    }

    return res.json(repository);
  } catch (err) {
    return next(err);
  }
}

async function fetchRepositoryByName(req, res, next) {
  try {
    const { name } = req.params;
    const repository = await Repository.findOne({ name })
      .populate("owner", "username bio")
      .populate({
        path: "issues",
        options: { sort: { createdAt: -1 } },
        populate: { path: "author", select: "username" },
      });

    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!canViewRepository(repository, req.user?.id || null)) {
      return res.status(403).json({ error: "This repository is private." });
    }

    return res.json(repository);
  } catch (err) {
    return next(err);
  }
}

async function fetchRepositoriesForCurrentUser(req, res, next) {
  try {
    const { userID } = req.params;
    if (!isValidObjectId(userID)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const requesterId = req.user?.id || null;
    const filter = requesterId === userID ? { owner: userID } : { owner: userID, visibility: true };

    const repositories = await Repository.find(filter)
      .populate("owner", "username bio")
      .sort({ updatedAt: -1 });

    return res.json({
      message: repositories.length > 0 ? "Repositories found." : "No repositories yet.",
      repositories,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateRepositoryById(req, res, next) {
  try {
    const repository = req.repository;
    const { content, description, readme, language } = req.body;
    let changed = false;

    if (typeof content === "string" && content.trim() !== "") {
      repository.content.push(content);
      changed = true;
    }
    if (description !== undefined) {
      if (typeof description !== "string" || description.length > 500) {
        return res.status(400).json({ error: "Description must be at most 500 characters." });
      }
      repository.description = description.trim();
      changed = true;
    }
    if (readme !== undefined) {
      if (typeof readme !== "string" || readme.length > 20000) {
        return res.status(400).json({ error: "README must be at most 20,000 characters." });
      }
      repository.readme = readme;
      changed = true;
    }
    if (language !== undefined) {
      if (typeof language !== "string" || language.length > 40) {
        return res.status(400).json({ error: "Language must be at most 40 characters." });
      }
      repository.language = language.trim();
      changed = true;
    }

    if (!changed) {
      return res.status(400).json({ error: "No valid fields provided for update." });
    }

    const updatedRepository = await repository.save();
    await logActivity({
      user: req.user.id,
      type: "repo_updated",
      repository: updatedRepository._id,
      message: `Updated repository ${updatedRepository.name}`,
    });

    const populated = await Repository.findById(updatedRepository._id).populate("owner", "username bio");
    return res.json({
      message: "Repository updated successfully.",
      repository: populated,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleVisibilityById(req, res, next) {
  try {
    const repository = req.repository;
    repository.visibility = !repository.visibility;
    const updatedRepository = await repository.save();
    const populated = await Repository.findById(updatedRepository._id).populate("owner", "username bio");

    return res.json({
      message: "Repository visibility toggled successfully.",
      repository: populated,
    });
  } catch (err) {
    return next(err);
  }
}

async function toggleStarRepository(req, res, next) {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ error: "Invalid repository ID." });
    }

    const [repository, userExists] = await Promise.all([
      Repository.findById(id),
      User.exists({ _id: userId }),
    ]);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }
    if (!canViewRepository(repository, userId)) {
      return res.status(403).json({ error: "Cannot star a private repository." });
    }
    if (!userExists) {
      return res.status(404).json({ error: "User not found." });
    }

    // Atomic conditional toggle prevents starsCount drift on rapid double-clicks
    const addResult = await User.updateOne(
      { _id: userId, starRepos: { $ne: id } },
      { $addToSet: { starRepos: id } }
    );

    let starred = false;
    if (addResult.modifiedCount === 1) {
      starred = true;
      await Repository.findByIdAndUpdate(id, { $inc: { starsCount: 1 } });
      await logActivity({
        user: userId,
        type: "repo_starred",
        repository: repository._id,
        message: `Starred ${repository.name}`,
      });
    } else {
      const pullResult = await User.updateOne(
        { _id: userId, starRepos: id },
        { $pull: { starRepos: id } }
      );
      if (pullResult.modifiedCount === 1) {
        await Repository.updateOne(
          { _id: id, starsCount: { $gt: 0 } },
          { $inc: { starsCount: -1 } }
        );
      }
    }

    const refreshed = await Repository.findById(id).select("starsCount");
    return res.json({
      starred,
      starsCount: refreshed.starsCount,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteRepositoryById(req, res, next) {
  try {
    const { id } = req.params;
    const repository = await Repository.findByIdAndDelete(id);
    if (!repository) {
      return res.status(404).json({ error: "Repository not found." });
    }

    await Promise.all([
      Issue.deleteMany({ repository: id }),
      Activity.deleteMany({ repository: id }),
      User.updateMany({}, { $pull: { repositories: id, starRepos: id } }),
    ]);

    return res.json({ message: "Repository deleted successfully." });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createRepository,
  getAllRepositories,
  fetchRepositoryById,
  fetchRepositoryByName,
  fetchRepositoriesForCurrentUser,
  updateRepositoryById,
  toggleVisibilityById,
  toggleStarRepository,
  deleteRepositoryById,
  canViewRepository,
};
