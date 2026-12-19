
import User from "../models/user.model.js";

import {
  uploadProfileImage,
  getProfileImageUrl,
  deleteProfileImage,
} from "../services/s3.service.js";

import {
  invalidateUserProfileCache,
} from "../services/cache.service.js";

// Helper: clean up unused S3 objects
async function cleanupImage(key) {
  if (!key) return;

  try {
    await deleteProfileImage(key);
  } catch (error) {
    console.error("S3 cleanup failed:", key, error.message);
  }
}

// 1. Upload or replace profile picture
export async function uploadProfilePicture(req, res, next) {
  let newImageKey;
  let updateCompleted = false;
  let updateAttempted = false;

  try {
    const user = await User.findById(req.user.id)
      .select("profileImageKey");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const oldImageKey = user.profileImageKey ?? null;

    newImageKey = await uploadProfileImage({
      userId: req.user.id,
      buffer: req.file.buffer,
      mimetype: req.file.mimetype,
    });

    updateAttempted = true;

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        profileImageKey: oldImageKey,
      },
      {
        $set: {
          profileImageKey: newImageKey,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      await cleanupImage(newImageKey);

      return res.status(409).json({
        success: false,
        message: "Profile changed. Please try again",
      });
    }

    updateCompleted = true;

    await invalidateUserProfileCache(req.user.id);

    await cleanupImage(oldImageKey);

    const imageUrl = await getProfileImageUrl(newImageKey);

    return res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully",
      data: {
        profileImageUrl: imageUrl,
        expiresIn: 300,
      },
    });
  } catch (error) {
    if (newImageKey && !updateCompleted && !updateAttempted) {
      await cleanupImage(newImageKey);
    }

    // If the database update outcome is uncertain,
    // preserve the image to avoid a broken DB reference.
    if (newImageKey && updateAttempted && !updateCompleted) {
      console.error("Image update outcome uncertain:", newImageKey);
    }

    next(error);
  }
}

// 2. Retrieve profile picture
export async function getProfilePicture(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select("profileImageKey");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.profileImageKey) {
      return res.status(404).json({
        success: false,
        message: "Profile picture not found",
      });
    }

    const imageUrl = await getProfileImageUrl(
      user.profileImageKey
    );

    return res.status(200).json({
      success: true,
      data: {
        profileImageUrl: imageUrl,
        expiresIn: 300,
      },
    });
  } catch (error) {
    next(error);
  }
}

// 3. Delete profile picture
export async function deleteProfilePicture(req, res, next) {
  try {
    const user = await User.findById(req.user.id)
      .select("profileImageKey");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.profileImageKey) {
      return res.status(404).json({
        success: false,
        message: "Profile picture not found",
      });
    }

    const oldImageKey = user.profileImageKey;

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: req.user.id,
        profileImageKey: oldImageKey,
      },
      {
        $set: {
          profileImageKey: null,
        },
      },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(409).json({
        success: false,
        message: "Profile changed. Please try again",
      });
    }

    await invalidateUserProfileCache(req.user.id);

    await cleanupImage(oldImageKey);

    return res.status(200).json({
      success: true,
      message: "Profile picture removed successfully",
    });
  } catch (error) {
    next(error);
  }
}
