import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/user.model.js";

import Session from "../models/session.model.js";

import { sendEmail } from "../config/mail.js";

import { generateEmailVerificationToken } from "../utils/token.js";

import { getVerificationEmailTemplate } from "../utils/emailTemplates.js";

import { generateTokenPair, hashToken } from "../utils/token.js";

import { getCache, setCache } from "../services/cache.service.js";

import { cacheKeys } from "../utils/cacheKeys.js";

import { getCacheGeneration } from "../config/redis.js";

// ======================================
// REGISTER USER
// ======================================

export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // 1. Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    // 2. Normalize email
    const normalizedEmail = email.toLowerCase().trim();

    // 3. Validate password length
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    // 4. Check whether user already exists
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    // 5. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 6. Generate verification token
    const { verificationToken, hashedToken, expiresAt } =
      generateEmailVerificationToken();

    // 7. Create user
    const user = await User.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,

      isEmailVerified: false,

      emailVerificationTokenHash: hashedToken,
      emailVerificationTokenExpires: expiresAt,
    });

    // 8. Generate verification URL
    const verificationUrl = `${process.env.API_BASE_URL}/api/v1/auth/verify-email/${verificationToken}`;

    // 9. Prepare email
    const emailTemplate = getVerificationEmailTemplate({
      name: user.name,
      verificationUrl,
    });

    // 10. Send verification email
    try {
      await sendEmail({
        to: user.email,
        subject: emailTemplate.subject,
        text: emailTemplate.text,
        html: emailTemplate.html,
      });
    } catch (emailError) {
      console.error("Verification email delivery failed:", emailError.message);

      return res.status(503).json({
        success: false,
        message:
          "Your account was created, but the verification email could not be sent. Please try resending it later.",
      });
    }

    // 11. Send registration response
    return res.status(201).json({
      success: true,
      message:
        "Registration successful! Please check your email to verify your account.",

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    return next(error);
  }
};

// ======================================
// LOGIN USER
// ======================================

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive.",
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!user.isEmailVerified) {
      return res.status(403).json({
        success: false,
        message: "Please verify your email before logging in.",
      });
    }

    // Create a separate session for this login.
    const session = new Session({
      user: user._id,
      userAgent: req.get("user-agent") || "Unknown",
      ipAddress: req.ip || "Unknown",
    });

    // Include this session ID inside both JWTs.
    const { accessToken, refreshToken } = generateTokenPair(user, session._id);

    // Store only the hashed refresh token in MongoDB.
    session.refreshTokenHash = hashToken(refreshToken);

    // Match the session expiry with the refresh token expiry.
    const decodedRefreshToken = jwt.decode(refreshToken);

    if (!decodedRefreshToken?.exp) {
      throw new Error("Could not determine refresh token expiry.");
    }

    session.expiresAt = new Date(decodedRefreshToken.exp * 1000);
    session.lastUsedAt = new Date();

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
        },
        tokens: {
          accessToken,
          refreshToken,
        },
        session: {
          id: session._id,
          userAgent: session.userAgent,
          ipAddress: session.ipAddress,
          expiresAt: session.expiresAt,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ======================================
// REFRESH ACCESS TOKEN
// ======================================

export const refreshAccessToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: "Refresh token is required.",
      });
    }

    // Verify the refresh token.
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    // New session-based tokens must contain both user ID and session ID.
    if (!decoded.sub || !decoded.sid) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }

    // Find the exact session belonging to this user.
    const session = await Session.findOne({
      _id: decoded.sid,
      user: decoded.sub,
    }).select("+refreshTokenHash");

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return res.status(401).json({
        success: false,
        message: "Session is expired or revoked. Please log in again.",
      });
    }

    // Compare the submitted token with the stored hash.
    if (session.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }

    const user = await User.findById(decoded.sub);

    if (!user || !user.isActive || !user.isEmailVerified) {
      return res.status(401).json({
        success: false,
        message: "User account is unavailable.",
      });
    }

    // Generate a new token pair for this same session.
    const tokens = generateTokenPair(user, session._id);

    // Rotate the stored refresh-token hash.
    session.refreshTokenHash = hashToken(tokens.refreshToken);
    session.lastUsedAt = new Date();

    const newDecodedToken = jwt.decode(tokens.refreshToken);

    if (!newDecodedToken?.exp) {
      throw new Error("Could not determine refresh token expiry.");
    }

    session.expiresAt = new Date(newDecodedToken.exp * 1000);

    await session.save();

    return res.status(200).json({
      success: true,
      message: "Tokens refreshed successfully.",
      data: {
        tokens,
      },
    });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "CastError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token.",
      });
    }

    return next(error);
  }
};

// ======================================
// LOGOUT USER
// ======================================

export const logoutUser = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        message: "Refresh token is required.",
      });
    }

    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    if (!decoded.sub || !decoded.sid) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }

    const session = await Session.findOne({
      _id: decoded.sid,
      user: decoded.sub,
    }).select("+refreshTokenHash");

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      return res.status(401).json({
        success: false,
        message: "Session is already expired or revoked.",
      });
    }

    if (session.refreshTokenHash !== hashToken(refreshToken)) {
      return res.status(401).json({
        success: false,
        message: "Invalid refresh token.",
      });
    }

    session.revokedAt = new Date();
    await session.save();

    return res.status(200).json({
      success: true,
      message: "You have been logged out from this device.",
    });
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError" ||
      error.name === "CastError"
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired refresh token.",
      });
    }

    return next(error);
  }
};

// ======================================
// GET CURRENT USER
// ======================================

// export const getCurrentUser = async (req, res, next) => {
//   try {
//     const user = await User.findById(req.user.id);

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       user: {
//         id: user._id,
//         name: user.name,
//         email: user.email,
//         role: user.role,
//         isEmailVerified: user.isEmailVerified,
//       },
//     });
//   }  catch (error) {
//     return next(error);
//   }
// };

export const getCurrentUser = async (req, res, next) => {
  try {
    const cacheKey = cacheKeys.userProfile(req.user.id);
    const expectedGeneration = getCacheGeneration();

    // Step 1: Check Redis
    let cachedUser = null;

    try {
      cachedUser = await getCache(cacheKey);
    } catch (cacheError) {
      console.error("Redis cache read failed:", cacheError.message);
    }

    // Step 2: Return cached profile if available
    if (cachedUser) {
      console.log("USER PROFILE: Redis Cache HIT");

      return res.status(200).json({
        success: true,
        user: cachedUser,
      });
    }

    console.log("USER PROFILE: Redis Cache MISS");

    // Step 3: Fetch profile from MongoDB
    const user = await User.findById(req.user.id).select(
      "name email role isEmailVerified",
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Step 4: Prepare safe user data
    const userProfile = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    };

    // Step 5: Save profile in Redis for 5 minutes
    try {
      await setCache(cacheKey, userProfile, 300, expectedGeneration);
    } catch (cacheError) {
      console.error("Redis cache write failed:", cacheError.message);
    }

    // Step 6: Return profile
    return res.status(200).json({
      success: true,
      user: userProfile,
    });
  } catch (error) {
    return next(error);
  }
};

//! LOGOUT FROM ALL DEVICES
export const logoutAllDevices = async (req, res, next) => {
  try {
    const result = await Session.updateMany(
      {
        user: req.user.id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
    );

    return res.status(200).json({
      success: true,
      message: "You have been logged out from all devices.",
      data: {
        revokedSessions: result.modifiedCount,
      },
    });
  } catch (error) {
    return next(error);
  }
};

//! Refresh-token rotation !//

/*

- Every successful refresh creates a new refresh token 
and replaces its stored hash. The previous refresh token can no longer be used.

- One limitation(FOR NOW): We store one active refresh token per user. 
Logging in on another device replaces the previous one.

*/
