const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const User = require("../models/userModel");
const Repository = require("../models/repoModel");
const Issue = require("../models/issueModel");
const Activity = require("../models/activityModel");
const { getJwtSecret } = require("../middleware/authMiddleware");
const {
  isValidObjectId,
  isValidEmail,
  sanitizeUser,
  buildContributionCalendar,
} = require("../utils/validators");

function signAuthToken(userId) {
  const secret = getJwtSecret();
  const expiresIn = (process.env.JWT_EXPIRES_IN || "").trim() || "7d";
  return jwt.sign({ id: String(userId) }, secret, { expiresIn });
}

async function signup(req, res, next) {
  try {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ error: "Username must be between 3 and 30 characters." });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters long." });
    }

    const existing = await User.findOne({ $or: [{ username }, { email }] });
    if (existing) {
      const conflictField = existing.email === email ? "email" : "username";
      return res.status(409).json({ error: `A user with that ${conflictField} already exists.` });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      username,
      email,
      password: hashedPassword,
      bio: "",
      repositories: [],
      followedUsers: [],
      followers: [],
      starRepos: [],
    });

    const token = signAuthToken(newUser._id);
    return res.status(201).json({
      token,
      userId: newUser._id,
      user: sanitizeUser(newUser, { includeEmail: true }),
    });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ error: "Email and password are required." });
    }

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signAuthToken(user._id);
    return res.json({
      token,
      userId: user._id,
      user: sanitizeUser(user, { includeEmail: true }),
    });
  } catch (err) {
    return next(err);
  }
}

async function getCurrentUser(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }
    return res.json(sanitizeUser(user, { includeEmail: true }));
  } catch (err) {
    return next(err);
  }
}

async function getAllUsers(_req, res, next) {
  try {
    const users = await User.find({})
      .select("username bio repositories followedUsers followers starRepos createdAt updatedAt")
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json(users.map((u) => sanitizeUser(u, { includeEmail: false })));
  } catch (err) {
    return next(err);
  }
}

async function getUserProfile(req, res, next) {
  try {
    const currentID = req.params.id;
    if (!isValidObjectId(currentID)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const user = await User.findById(currentID);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const isSelf = Boolean(req.user && req.user.id === currentID);
    return res.json(sanitizeUser(user, { includeEmail: isSelf }));
  } catch (err) {
    return next(err);
  }
}

async function updateUserProfile(req, res, next) {
  try {
    const currentID = req.params.id;
    const { email, password, bio } = req.body;
    const updateFields = {};

    if (email !== undefined) {
      const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (!isValidEmail(normalizedEmail)) {
        return res.status(400).json({ error: "Please provide a valid email address." });
      }
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: currentID } });
      if (existing) {
        return res.status(409).json({ error: "Email address is already in use." });
      }
      updateFields.email = normalizedEmail;
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 200) {
        return res.status(400).json({ error: "Bio must be at most 200 characters." });
      }
      updateFields.bio = bio.trim();
    }

    if (password !== undefined && password !== "") {
      if (typeof password !== "string" || password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters long." });
      }
      const salt = await bcrypt.genSalt(10);
      updateFields.password = await bcrypt.hash(password, salt);
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ error: "No valid fields provided for update." });
    }

    const updated = await User.findByIdAndUpdate(
      currentID,
      { $set: updateFields },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: "User not found." });
    }

    return res.json(sanitizeUser(updated, { includeEmail: true }));
  } catch (err) {
    return next(err);
  }
}

async function deleteUserProfile(req, res, next) {
  try {
    const currentID = req.params.id;
    const user = await User.findByIdAndDelete(currentID);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const [ownedRepos, authoredIssues] = await Promise.all([
      Repository.find({ owner: currentID }).select("_id"),
      Issue.find({ author: currentID }).select("_id"),
    ]);
    const repoIds = ownedRepos.map((r) => r._id);
    const authoredIssueIds = authoredIssues.map((i) => i._id);
    const starredRepoIds = user.starRepos || [];

    const tasks = [
      Issue.deleteMany({ $or: [{ repository: { $in: repoIds } }, { author: currentID }] }),
      Repository.deleteMany({ owner: currentID }),
      Activity.deleteMany({ $or: [{ user: currentID }, { repository: { $in: repoIds } }] }),
      User.updateMany(
        {},
        {
          $pull: {
            followedUsers: currentID,
            followers: currentID,
            starRepos: { $in: repoIds },
          },
        }
      ),
    ];

    if (authoredIssueIds.length > 0) {
      tasks.push(
        Repository.updateMany(
          { issues: { $in: authoredIssueIds } },
          { $pull: { issues: { $in: authoredIssueIds } } }
        )
      );
    }

    if (starredRepoIds.length > 0) {
      tasks.push(
        Repository.updateMany(
          { _id: { $in: starredRepoIds }, starsCount: { $gt: 0 } },
          { $inc: { starsCount: -1 } }
        )
      );
    }

    await Promise.all(tasks);

    return res.json({ message: "User profile deleted." });
  } catch (err) {
    return next(err);
  }
}

async function toggleFollowUser(req, res, next) {
  try {
    const targetID = req.params.id;
    const actorID = req.user.id;

    if (!isValidObjectId(targetID)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }
    if (targetID === actorID) {
      return res.status(400).json({ error: "You cannot follow yourself." });
    }

    const [targetUser, actorUser] = await Promise.all([
      User.findById(targetID),
      User.findById(actorID),
    ]);
    if (!targetUser || !actorUser) {
      return res.status(404).json({ error: "User not found." });
    }

    const alreadyFollowing = actorUser.followedUsers.some((id) => String(id) === targetID);
    if (alreadyFollowing) {
      await Promise.all([
        User.findByIdAndUpdate(actorID, { $pull: { followedUsers: targetID } }),
        User.findByIdAndUpdate(targetID, { $pull: { followers: actorID } }),
      ]);
    } else {
      await Promise.all([
        User.findByIdAndUpdate(actorID, { $addToSet: { followedUsers: targetID } }),
        User.findByIdAndUpdate(targetID, { $addToSet: { followers: actorID } }),
      ]);
    }

    const refreshedTarget = await User.findById(targetID).select("followers followedUsers");
    return res.json({
      following: !alreadyFollowing,
      followersCount: refreshedTarget.followers.length,
      followingCount: refreshedTarget.followedUsers.length,
    });
  } catch (err) {
    return next(err);
  }
}

async function getStarredRepositories(req, res, next) {
  try {
    const targetID = req.params.id;
    if (!isValidObjectId(targetID)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const user = await User.findById(targetID).select("starRepos");
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const requesterId = req.user?.id || null;
    const visibilityQuery = requesterId
      ? { _id: { $in: user.starRepos }, $or: [{ visibility: true }, { owner: requesterId }] }
      : { _id: { $in: user.starRepos }, visibility: true };

    const repositories = await Repository.find(visibilityQuery)
      .populate("owner", "username bio")
      .sort({ updatedAt: -1 });

    return res.json({ repositories });
  } catch (err) {
    return next(err);
  }
}

async function getUserContributions(req, res, next) {
  try {
    const targetID = req.params.id;
    if (!isValidObjectId(targetID)) {
      return res.status(400).json({ error: "Invalid user ID." });
    }

    const userExists = await User.exists({ _id: targetID });
    if (!userExists) {
      return res.status(404).json({ error: "User not found." });
    }

    const since = new Date();
    since.setUTCDate(since.getUTCDate() - 364);
    since.setUTCHours(0, 0, 0, 0);

    const events = await Activity.find({
      user: targetID,
      createdAt: { $gte: since },
    })
      .select("type repository message createdAt")
      .populate("repository", "name visibility owner")
      .sort({ createdAt: -1 });

    const requesterId = req.user?.id || null;
    const visibleEvents = events.filter((e) => {
      if (!e.repository) return true;
      return e.repository.visibility !== false || String(e.repository.owner) === requesterId;
    });

    const calendar = buildContributionCalendar(visibleEvents, 365);
    return res.json({
      ...calendar,
      recentActivity: visibleEvents.slice(0, 15),
    });
  } catch (err) {
    return next(err);
  }
}

async function getActivityFeed(req, res, next) {
  try {
    const actor = await User.findById(req.user.id).select("followedUsers");
    if (!actor) {
      return res.status(404).json({ error: "User not found." });
    }

    const userIds = [req.user.id, ...actor.followedUsers];
    const events = await Activity.find({ user: { $in: userIds } })
      .populate("user", "username")
      .populate("repository", "name visibility owner")
      .sort({ createdAt: -1 })
      .limit(20);

    const visibleEvents = events.filter((e) => {
      if (!e.repository) return true;
      return e.repository.visibility !== false || String(e.repository.owner) === req.user.id;
    });

    return res.json({ activities: visibleEvents });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAllUsers,
  getCurrentUser,
  signup,
  login,
  getUserProfile,
  updateUserProfile,
  deleteUserProfile,
  toggleFollowUser,
  getStarredRepositories,
  getUserContributions,
  getActivityFeed,
};
