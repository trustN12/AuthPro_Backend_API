// import rateLimit from "express-rate-limit";

// export const resendVerificationLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000, // 15 minutes
//   limit: 3, // Maximum 3 requests
//   standardHeaders: true,
//   legacyHeaders: false,

//   message: {
//     success: false,
//     message:
//       "Too many verification requests. Please try again after 15 minutes.",
//   },
// });








// ! ----------------



import rateLimit from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { redis } from "../config/redis.js";

// Create a separate Redis store for each limiter
const createRedisStore = (prefix) => {
  return new RedisStore({
    sendCommand: (...args) => redis.call(...args),
    prefix,
  });
};

// Email verification protection
export const resendVerificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("authpro:rl:resend-verification:"),
  message: {
    success: false,
    message:
      "Too many verification requests. Please try again after 15 minutes.",
  },
});

// Login protection
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("authpro:rl:login:"),
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

// Forgot password protection
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("authpro:rl:forgot-password:"),
  message: {
    success: false,
    message: "Too many password recovery requests. Try again later.",
  },
});

// Reset password protection
export const resetPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRedisStore("authpro:rl:reset-password:"),
  message: {
    success: false,
    message: "Too many reset attempts. Please try again later.",
  },
});




export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,

  standardHeaders: true,
  legacyHeaders: false,

  store: new RedisStore({
    sendCommand: (...args) => redis.call(...args),
    prefix: "authpro:rl:ai:",
  }),

  message: {
    success: false,
    message: "Too many AI requests. Please try again later.",
  },
});

