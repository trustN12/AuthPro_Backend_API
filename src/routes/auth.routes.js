import express from "express";

import {
  registerUser,
  loginUser,
  refreshAccessToken,
  logoutUser,
  getCurrentUser,
  logoutAllDevices,
} from "../controllers/auth.controller.js";

import {
  showVerificationPage,
  verifyEmail,
  showPendingEmailVerificationPage,
  verifyPendingEmail,
} from "../controllers/email.controller.js";

import { protect } from "../middlewares/auth.middleware.js";

import { loginLimiter } from "../middlewares/rateLimit.middleware.js";

import {
  validateRegister,
  validateLogin,
} from "../middlewares/validation.middleware.js";

const router = express.Router();

// Public routes
// router.post("/register", registerUser);

// router.post("/login", loginUser);

// router.post("/login", loginLimiter, loginUser);

router.post("/register", validateRegister, registerUser);

router.post("/login", loginLimiter, validateLogin, loginUser);

router.post("/refresh-token", refreshAccessToken);

router.post("/logout", logoutUser);

router.get("/verify-email/:token", showVerificationPage);

router.post("/verify-email/:token", verifyEmail);

// Pending email change verification
router.get("/verify-pending-email/:token", showPendingEmailVerificationPage);

router.post("/verify-pending-email/:token", verifyPendingEmail);

router.post("/logout-all", protect, logoutAllDevices);

// Protected route
router.get("/me", protect, getCurrentUser);

export default router;

/*

What is a route?
- A route connects an HTTP endpoint to a controller function.

For example: router.post("/register", registerUser);
- This means whenever a client sends a POST request to /register, 
Express executes registerUser.

*/
