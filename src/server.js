
import { env } from "./config/env.js";
import mongoose from "mongoose";

import app from "./app.js";
import connectDB from "./config/db.js";
import {
  connectRedis,
  disconnectRedis,
} from "./config/redis.js";

let httpServer;
let isShuttingDown = false;

// Graceful shutdown
const shutdown = async (signal) => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`\n${signal} received. Starting graceful shutdown...`);

  try {
    // Step 1: Stop accepting new HTTP requests
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });

        // Close idle keep-alive connections
        httpServer.closeIdleConnections?.();
      });

      console.log("HTTP server closed.");
    }

    // Step 2: Disconnect Redis
    await disconnectRedis();
    console.log("Redis disconnected successfully.");

    // Step 3: Disconnect MongoDB
    await mongoose.disconnect();
    console.log("MongoDB disconnected successfully.");

    console.log("AuthPro shutdown completed.");
    process.exitCode = 0;
  } catch (error) {
    console.error("Graceful shutdown failed:", error.message);
    process.exitCode = 1;
  }
};

// Start server
const startServer = async () => {
  try {
    // Step 1: Connect MongoDB
    await connectDB();

    // Step 2: Connect Redis
    await connectRedis();

    // Step 3: Start HTTP server
    httpServer = app.listen(env.PORT, () => {
      console.log(`AuthPro server running on port ${env.PORT}`);
      console.log(`Environment: ${env.NODE_ENV}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);

    // Clean up connections if startup fails
    try {
      await disconnectRedis();
      await mongoose.disconnect();
    } catch (cleanupError) {
      console.error("Startup cleanup failed:", cleanupError.message);
    }

    process.exitCode = 1;
  }
};

// Handle shutdown signals
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

startServer();
