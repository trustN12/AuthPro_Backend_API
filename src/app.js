import express from "express";
import cors from "cors";
import helmet from "helmet";
// import dotenv from "dotenv";
// import mongoSanitize from "express-mongo-sanitize";

import { notFound, errorHandler } from "./middlewares/error.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import emailRoutes from "./routes/email.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import userRoutes from "./routes/user.routes.js";

import passwordRoutes from "./routes/password.routes.js";

import { sanitizeRequest } from "./middlewares/sanitize.middleware.js";


import aiRoutes from "./routes/ai.routes.js";

// import User from "./models/user.model.js";

// dotenv.config();

//todo: express() creates our application.
const app = express();

//todo: Allowed frontend origins
const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (allowedOrigins.length === 0) {
  throw new Error("CLIENT_URL is missing from environment variables.");
}

//security middleware
//todo: helmet() adds security-related HTTP headers.
app.use(
  helmet({
    // Enable HSTS only in production over HTTPS.
    strictTransportSecurity:
      process.env.NODE_ENV === "production"
        ? {
            maxAge: 31536000,
            includeSubDomains: true,
          }
        : false,
  }),
);

// CORS configuration
//todo: cors() controls which frontend origins can access our API.
const corsOptions = {
  origin: (origin, callback) => {
    // Allow requests without an Origin header (Postman, curl, server-to-server).
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    // Do not grant CORS access to unapproved browser origins.
    return callback(null, false);
  },

  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

  allowedHeaders: ["Content-Type", "Authorization"],

  credentials: false,

  maxAge: 600,
};

app.use(cors(corsOptions));

// Parse incoming JSON requests
//todo: express.json() reads JSON request bodies.
app.use(express.json({ limit: "10kb" }));

// Parse URL-encoded requests
app.use(express.urlencoded({ extended: true }));

// app.use(mongoSanitize());
app.use(sanitizeRequest);

// Health check API
//todo: res.status(200) sends a successful HTTP response.
app.get("/api/v1/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AuthPro API is running successfully!",
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Authentication routes
app.use("/api/v1/auth", authRoutes);

app.use("/api/v1/email", emailRoutes);

app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/user", userRoutes);

app.use("/api/v1/password", passwordRoutes);

//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
//!!!!!!!!!! Temporary error testing route !!!!!!!!!!!!!!!!!!!!
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

//! TEST 1
// app.get("/api/v1/test-error", (req, res, next) => {
//   next(new Error("This is a test internal server error."));
// });

//! TEST 2
// app.get("/api/v1/test-error", (req, res, next) => {
//   next(new Error("Sensitive internal test information."));
// });

//! TEST 3
// app.get("/api/v1/test-validation", async (req, res, next) => {
//   try {
//     const testUser = new User({
//       name: "A",
//       email: "invalid-email",
//       password: "123",
//     });

//     await testUser.validate();

//     res.status(200).json({
//       success: true,
//       message: "Mongoose validation passed.",
//     });
//   } catch (error) {
//     next(error);
//   }
// });

//! TEST 4
// app.get("/api/v1/test-server-error", (req, res, next) => {
//   const error = new Error("Simulated database failure");
//   next(error);
// });

//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
//!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!


app.use("/api/v1/ai", aiRoutes);

// Handle unknown routes
app.use(notFound);

// Centralized error handler
app.use(errorHandler);

export default app;

// import express from "express";
// import dotenv from "dotenv";

// dotenv.config();

// const app = express();

// app.use(express.json());

// // Temporary test route
// app.get("/api/v1/health", (req, res) => {
//   console.log("Health check route was reached!");

//   res.status(200).json({
//     success: true,
//     message: "AuthPro API is working!",
//   });
// });

// export default app;
