import User from "../models/user.model.js";

import { invalidateUserProfileCache } from "../services/cache.service.js";

import { generateEmailVerificationToken } from "../utils/token.js";

import { sendEmail } from "../config/mail.js";

import { getVerificationEmailTemplate } from "../utils/emailTemplates.js";

// ======================================
// UPDATE USER PROFILE
// ======================================

export const updateUserProfile = async (req, res, next) => {
  try {
    const { name, email } = req.body;

    // 1. Find the authenticated user
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    let nameUpdated = false;
    let emailVerificationRequired = false;
    let emailVerificationToken = null;
    let pendingEmailTokenHash = null;
    let pendingEmailAddress = null;

    // 2. Update name if provided
    if (name !== undefined) {
      const normalizedName = name.trim();

      if (normalizedName !== user.name) {
        user.name = normalizedName;
        nameUpdated = true;
      }
    }

    // 3. Handle email change if provided
    if (email !== undefined) {
      const normalizedEmail = email.trim().toLowerCase();

      if (normalizedEmail !== user.email) {
        if (user.pendingEmail && normalizedEmail === user.pendingEmail) {
          return res.status(409).json({
            success: false,
            message: "This email is already awaiting verification.",
          });
        }

        const existingUser = await User.findOne({
          email: normalizedEmail,
          _id: { $ne: user._id },
        });

        if (existingUser) {
          return res.status(409).json({
            success: false,
            message: "This email is already registered.",
          });
        }

        // Generate a new email verification token
        const {
          verificationToken: generatedToken,
          hashedToken,
          expiresAt,
        } = generateEmailVerificationToken();

        emailVerificationToken = generatedToken;
        pendingEmailTokenHash = hashedToken;
        pendingEmailAddress = normalizedEmail;

        user.pendingEmail = pendingEmailAddress;
        user.pendingEmailVerificationTokenHash = pendingEmailTokenHash;
        user.pendingEmailVerificationTokenExpires = expiresAt;

        emailVerificationRequired = true;

        // Store the token temporarily for sending the email
        // req.emailVerificationToken = verificationToken;
      }
    }

    // 4. Save profile changes
    if (nameUpdated || emailVerificationRequired) {
      await user.save();

      // 5. Invalidate Redis profile cache
      try {
        await invalidateUserProfileCache(user._id.toString());
      } catch (cacheError) {
        console.error("Profile cache invalidation failed:", cacheError.message);
      }
    }

    // 6. Send verification email for the new address
    if (emailVerificationRequired) {
      try {
        const verificationUrl = `${process.env.API_BASE_URL}/api/v1/auth/verify-pending-email/${emailVerificationToken}`;

        const emailTemplate = getVerificationEmailTemplate({
          name: user.name,
          verificationUrl,
        });

        await sendEmail({
          to: pendingEmailAddress,
          subject: emailTemplate.subject,
          text: emailTemplate.text,
          html: emailTemplate.html,
        });
      } catch (emailError) {
        console.error(
          "Profile email verification delivery failed:",
          emailError.message,
        );

        // Remove only this failed email-change request
        try {
          const cleanupResult = await User.updateOne(
            {
              _id: user._id,
              pendingEmail: pendingEmailAddress,
              pendingEmailVerificationTokenHash: pendingEmailTokenHash,
            },
            {
              $unset: {
                pendingEmail: "",
                pendingEmailVerificationTokenHash: "",
                pendingEmailVerificationTokenExpires: "",
              },
            },
          );

          console.log("CLEANUP RESULT:", {
            acknowledged: cleanupResult.acknowledged,
            matchedCount: cleanupResult.matchedCount,
            modifiedCount: cleanupResult.modifiedCount,
          });

          if (cleanupResult.modifiedCount === 0) {
            console.log(
              "Pending email cleanup skipped: a newer request may exist.",
            );
          }
        } catch (cleanupError) {
          console.error("Pending email cleanup failed:", cleanupError.message);
        }

        return res.status(503).json({
          success: false,
          message: "Unable to send verification email. Please try again.",
        });
      }
    }

    // 7. Prepare response
    return res.status(200).json({
      success: true,
      message: emailVerificationRequired
        ? "Name updated. Please check your new email address for verification."
        : "Profile updated successfully.",
      data: {
        name: user.name,
        email: user.email,
        pendingEmail: user.pendingEmail || null,
        emailVerificationRequired,
      },
    });
  } catch (error) {
    return next(error);
  }
};
