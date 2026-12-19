
import multer from "multer";
import { fileTypeFromBuffer } from "file-type";

const allowedTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const upload = multer({
  storage: multer.memoryStorage(),

  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 1,
    fields: 0,
  },
});

// 1. Receive profile image
export function uploadProfilePicture(req, res, next) {
  upload.single("profileImage")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      console.log("Multer error code:", error.code);
console.log("Multer error field:", error.field);
console.log("Multer error message:", error.message);
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
          success: false,
          message: "Image size must not exceed 2 MB",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Invalid file upload",
      });
    }

    if (error) return next(error);

    next();
  });
}

// 2. Validate actual image type
export async function validateProfileImage(req, res, next) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Profile image is required",
    });
  }

  let detectedType;

  try {
    detectedType = await fileTypeFromBuffer(req.file.buffer);
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid image file",
    });
  }

  if (
    !detectedType ||
    !allowedTypes.has(detectedType.mime)
  ) {
    return res.status(415).json({
      success: false,
      message: "Only JPEG, PNG and WebP images are allowed",
    });
  }

  // Use detected MIME type instead of client-provided type
  req.file.mimetype = detectedType.mime;

  next();
}
