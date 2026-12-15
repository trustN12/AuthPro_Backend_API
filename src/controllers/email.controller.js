import User from "../models/user.model.js";
import { hashToken } from "../utils/token.js";

import { sendEmail } from "../config/mail.js";

import { generateEmailVerificationToken } from "../utils/token.js";

import { getVerificationEmailTemplate } from "../utils/emailTemplates.js";

import { invalidateUserProfileCache } from "../services/cache.service.js";

import Session from "../models/session.model.js";

// Display the email verification confirmation page
export const showVerificationPage = async (req, res) => {
  const { token } = req.params;

  // Validate token format
  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).send("Invalid verification link.");
  }

  return res.status(200).type("html").send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Verify AuthPro Email</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>

      <body style="font-family: Arial; text-align: center; padding: 50px;">

        <h2>Verify your AuthPro email</h2>

        <p>Click the button below to complete email verification.</p>

        <form method="POST">
          <button
            type="submit"
            style="
              padding: 12px 24px;
              background: #2563eb;
              color: white;
              border: none;
              border-radius: 6px;
              cursor: pointer;
            "
          >
            Verify My Email
          </button>
        </form>

      </body>
    </html>
  `);
};

// Verify the user's email address
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    // 1. Validate token format
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link",
      });
    }

    // 2. Hash the received token
    const hashedToken = hashToken(token);

    // 3. Find user with matching unexpired token
    const user = await User.findOne({
      emailVerificationTokenHash: hashedToken,
      emailVerificationTokenExpires: {
        $gt: new Date(),
      },
    }).select("+emailVerificationTokenHash +emailVerificationTokenExpires");

    // 4. Reject invalid or expired token
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link",
      });
    }

    // 5. Verify email
    user.isEmailVerified = true;

    // 6. Clear verification token
    user.emailVerificationTokenHash = undefined;
    user.emailVerificationTokenExpires = undefined;

    await user.save();

    // 7. Return success
    return res.status(200).json({
      success: true,
      message: "Your email has been verified successfully!",
    });
  } catch (error) {
    return next(error);
  }
};

// ======================================
// RESEND EMAIL VERIFICATION
// ======================================

export const resendVerificationEmail = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Find the user
    const user = await User.findOne({
      email: normalizedEmail,
    });

    // Use the same response for unknown and already verified accounts
    if (!user || user.isEmailVerified) {
      return res.status(200).json({
        success: true,
        message:
          "If an unverified account exists with this email, a new verification email will be sent.",
      });
    }

    // Generate a completely new verification token
    const { verificationToken, hashedToken, expiresAt } =
      generateEmailVerificationToken();

    // Replace the previous token
    user.emailVerificationTokenHash = hashedToken;
    user.emailVerificationTokenExpires = expiresAt;

    await user.save();

    // Build the new verification URL
    const verificationUrl = `${process.env.API_BASE_URL}/api/v1/auth/verify-email/${verificationToken}`;

    // Prepare email
    const emailTemplate = getVerificationEmailTemplate({
      name: user.name,
      verificationUrl,
    });

    // Send new verification email
    try {
      await sendEmail({
        to: user.email,
        subject: emailTemplate.subject,
        text: emailTemplate.text,
        html: emailTemplate.html,
      });
    } catch (emailError) {
      console.error("Resend verification email failed:", emailError.message);

      return res.status(503).json({
        success: false,
        message: "Unable to send verification email. Please try again later.",
      });
    }

    return res.status(200).json({
      success: true,
      message:
        "If an unverified account exists with this email, a new verification email will be sent.",
    });
  } catch (error) {
    return next(error);
  }
};

// ======================================
// SHOW PENDING EMAIL VERIFICATION PAGE
// ======================================

export const showPendingEmailVerificationPage = async (req, res) => {
  const { token } = req.params;

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).send("Invalid email verification link.");
  }

  return res.status(200).type("html").send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Verify New AuthPro Email</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>

      <body style="font-family: Arial; text-align: center; padding: 50px;">
        <h2>Verify your new email address</h2>

        <p>Click below to confirm your new email address.</p>

        <form method="POST">
          <button
            type="submit"
            style="
              padding: 12px 24px;
              background: #2563eb;
              color: white;
              border: none;
              border-radius: 6px;
              cursor: pointer;
            "
          >
            Confirm New Email
          </button>
        </form>
      </body>
    </html>
  `);
};

// ======================================
// VERIFY PENDING EMAIL ADDRESS
// ======================================

export const verifyPendingEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    // 1. Validate token format
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    // 2. Hash the received token
    const hashedToken = hashToken(token);

    // 3. Find the user with a valid pending email token
    const user = await User.findOne({
      pendingEmailVerificationTokenHash: hashedToken,
      pendingEmailVerificationTokenExpires: {
        $gt: new Date(),
      },
      pendingEmail: { $exists: true, $ne: null },
    }).select(
      "+pendingEmailVerificationTokenHash +pendingEmailVerificationTokenExpires",
    );

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired verification link.",
      });
    }

    // 4. Check whether another account already owns this email
    const existingUser = await User.findOne({
      email: user.pendingEmail,
      _id: { $ne: user._id },
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered.",
      });
    }

    // 5. Save the new email address
    user.email = user.pendingEmail;
    user.isEmailVerified = true;

    // 6. Clear pending email and verification token
    user.pendingEmail = undefined;
    user.pendingEmailVerificationTokenHash = undefined;
    user.pendingEmailVerificationTokenExpires = undefined;

    await user.save();

    // Revoke all active sessions after email change
    await Session.updateMany(
      {
        user: user._id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: new Date(),
        },
      },
    );

    // 7. Invalidate cached user profile
    try {
      await invalidateUserProfileCache(user._id.toString());
    } catch (cacheError) {
      console.error("Profile cache invalidation failed:", cacheError.message);
    }

    // 8. Send success response
    return res.status(200).json({
      success: true,
      message: "Your new email address has been verified successfully.",
    });
  } catch (error) {
    // Handle a duplicate email caused by a concurrent registration/change
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This email address is already registered.",
      });
    }

    return next(error);
  }
};
