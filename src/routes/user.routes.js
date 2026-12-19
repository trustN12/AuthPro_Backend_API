import express from "express";

import { protect } from "../middlewares/auth.middleware.js";

import { authorizeRoles } from "../middlewares/role.middleware.js";

import { updateUserProfile } from "../controllers/profile.controller.js";

import { validateUpdateProfile } from "../middlewares/validation.middleware.js";

import {
  uploadProfilePicture as receiveProfilePicture,
  validateProfileImage,
} from "../middlewares/upload.middleware.js";

import {
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
} from "../controllers/profileImage.controller.js";

const router = express.Router();

// User dashboard
router.get("/dashboard", protect, authorizeRoles("user"), (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to the User Dashboard!",
    user: {
      id: req.user.id,
      role: req.user.role,
    },
  });
});

// Update user profile
router.patch("/profile", protect, validateUpdateProfile, updateUserProfile);


// Upload or replace profile picture
router.post(
  "/profile-image",
  protect,
  receiveProfilePicture,
  validateProfileImage,
  uploadProfilePicture
);

// Retrieve profile picture
router.get(
  "/profile-image",
  protect,
  getProfilePicture
);

// Delete profile picture
router.delete(
  "/profile-image",
  protect,
  deleteProfilePicture
);

export default router;
