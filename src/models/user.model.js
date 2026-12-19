import mongoose from "mongoose";

//todo: Define the User Schema
const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 50,
    },

    // email: {
    //   type: String,
    //   required: [true, "Email is required"],
    //   unique: true,
    //   lowercase: true,
    //   trim: true,
    // },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },

    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address",
      ],
    },

    pendingEmailVerificationTokenHash: {
      type: String,
      select: false,
    },

    pendingEmailVerificationTokenExpires: {
      type: Date,
      select: false,
    },

    // password: {
    //   type: String,
    //   required: [true, "Password is required"],
    //   minlength: 8,
    //   select: false,
    // },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      maxlength: 128,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerificationTokenHash: {
      type: String,
      select: false,
    },

    emailVerificationTokenExpires: {
      type: Date,
      select: false,
    },

    passwordResetTokenHash: {
      type: String,
      select: false,
    },

    passwordResetTokenExpires: {
      type: Date,
      select: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Stores a hash of the current refresh token
    refreshTokenHash: {
      type: String,
      select: false,
    },

    profileImageKey: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

//todo: Ensure pending email addresses are unique
userSchema.index(
  { pendingEmail: 1 },
  {
    unique: true,
    partialFilterExpression: {
      pendingEmail: { $type: "string" },
    },
    name: "uniq_pending_email",
  },
);

//todo: Create the User Model
const User = mongoose.model("User", userSchema);

export default User;

//! Understand Schema and Model

/* These two terms are very important in Mongoose.

//? What is a Schema?
-- A schema defines the structure of our documents.
  For example, every user should have a name, email and password.

//? What is a Model?
-- A model is created from a schema. We use it to perform database operations
 such as creating, reading, updating and deleting users.



Field	              Purpose
-----               -------
name	              User's full name
email	              User's email address
password	          User's hashed password
role	              User or admin
isEmailVerified	    Email verification status
isActive	          Account status
timestamps	        Automatically manages createdAt and updatedAt


//todo: A few important concepts:
- required: This field must be provided.
- unique: Creates a uniqueness constraint/index for the email. It is not a normal Mongoose validator.
- trim: Removes unnecessary spaces.
- lowercase: Converts email to lowercase.
- enum: Allows only predefined values.
- default: Sets a default value.
- select: false: Excludes the password from normal query results unless explicitly requested.
- timestamps: Automatically adds createdAt and updatedAt.

*/
