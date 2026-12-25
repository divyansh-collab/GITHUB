const Activity = require("../models/activityModel");

async function logActivity({ user, type, repository = null, message = "" }) {
  try {
    if (!user || !type) return null;
    return await Activity.create({
      user,
      type,
      repository: repository || undefined,
      message: String(message).slice(0, 240),
    });
  } catch (err) {
    console.error("Failed to record activity:", err.message);
    return null;
  }
}

module.exports = { logActivity };
