const express = require("express");
const userController = require("../controllers/userController");
const { verifyToken, optionalAuth } = require("../middleware/authMiddleware");
const { requireSelfParam } = require("../middleware/authorizeMiddleware");

const userRouter = express.Router();

userRouter.post("/signup", userController.signup);
userRouter.post("/login", userController.login);
userRouter.get("/me", verifyToken, userController.getCurrentUser);
userRouter.get("/activity/feed", verifyToken, userController.getActivityFeed);
userRouter.get("/allUsers", optionalAuth, userController.getAllUsers);
userRouter.get("/userProfile/:id/contributions", optionalAuth, userController.getUserContributions);
userRouter.get("/userProfile/:id", optionalAuth, userController.getUserProfile);
userRouter.get("/users/:id/starred", optionalAuth, userController.getStarredRepositories);
userRouter.post("/users/:id/follow", verifyToken, userController.toggleFollowUser);
userRouter.put("/updateProfile/:id", verifyToken, requireSelfParam("id"), userController.updateUserProfile);
userRouter.delete("/deleteProfile/:id", verifyToken, requireSelfParam("id"), userController.deleteUserProfile);

module.exports = userRouter;
