import express from "express";

import { protect } from "../middlewares/auth.middleware.js";

import { aiLimiter } from "../middlewares/rateLimit.middleware.js";

import { analyzeAccountSecurity } from "../controllers/ai.controller.js";

const router = express.Router();

router.post(
  "/security-analysis",
  protect,
  aiLimiter,
  analyzeAccountSecurity
);

export default router;