const mongoose = require("mongoose");
const { Schema } = mongoose;

const ActivitySchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "repo_created",
        "repo_updated",
        "repo_starred",
        "issue_created",
        "issue_closed",
        "issue_reopened",
      ],
      required: true,
    },
    repository: {
      type: Schema.Types.ObjectId,
      ref: "Repository",
    },
    message: {
      type: String,
      default: "",
      maxlength: 240,
    },
  },
  { timestamps: true }
);

ActivitySchema.index({ user: 1, createdAt: -1 });

const Activity = mongoose.model("Activity", ActivitySchema);

module.exports = Activity;
