
import Redis from "ioredis";
import { env } from "./env.js";
import { clearUserProfileCache } from "../services/cacheRecovery.service.js";

// Cache recovery state
let cacheReady = false;
let connectionGeneration = 0;

// Create Redis client
export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,

  // Prevent unfinished commands from being automatically resent
  autoResendUnfulfilledCommands: false,

  retryStrategy(times) {
    return Math.min(times * 500, 5000);
  },
});



// Dedicated Redis client for security rate limiting
export const rateLimitRedis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,
  enableOfflineQueue: true,
  autoResendUnfulfilledCommands: false,

  retryStrategy(times) {
    return Math.min(times * 500, 5000);
  },
});

// Rate limiter Redis connection events
rateLimitRedis.on("connect", () => {
  console.log("Rate limiter Redis connection established.");
});

rateLimitRedis.on("ready", () => {
  console.log("Rate limiter Redis is ready.");
});

rateLimitRedis.on("error", (error) => {
  console.error(
    "Rate limiter Redis connection error:",
    error.message
  );
});

rateLimitRedis.on("close", () => {
  console.log("Rate limiter Redis connection closed.");
});



// Check whether caching is safe
export const isCacheReady = () => {
  return redis.status === "ready" && cacheReady;
};

// Get the current Redis connection generation
export const getCacheGeneration = () => {
  return connectionGeneration;
};


export const waitForCacheReady = async (timeoutMs = 10000) => {
  const startTime = Date.now();

  while (!isCacheReady()) {
    if (Date.now() - startTime >= timeoutMs) {
      throw new Error("Cache readiness timeout.");
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 100);
    });
  }
};


// Redis connection established
redis.on("connect", () => {
  console.log("Redis connection established.");
});

// Redis ready event
redis.on("ready", async () => {
  cacheReady = false;

  const currentGeneration = ++connectionGeneration;

  console.log("Redis is ready to accept commands.");
  console.log("Starting profile cache recovery...");

  try {
    await clearUserProfileCache(redis);

    if (
      redis.status === "ready" &&
      currentGeneration === connectionGeneration
    ) {
      cacheReady = true;

      console.log("Profile caching enabled.");
    }
  } catch (error) {
    console.error("Cache recovery failed:", error.message);
  }
});

// Redis connection error
redis.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

// Redis connection closed
redis.on("close", () => {
  cacheReady = false;
  connectionGeneration++;

  console.log("Redis connection closed.");
  console.log("Profile caching disabled.");
});

// Connect Redis

// Connect both Redis clients
export const connectRedis = async () => {
  try {
    // Check cache Redis connection
    const cacheResponse = await redis.ping();

    if (cacheResponse !== "PONG") {
      throw new Error("Cache Redis health check failed.");
    }

    console.log(
      "Cache Redis health check successful:",
      cacheResponse
    );

    // Check rate limiter Redis connection
    const rateLimitResponse = await rateLimitRedis.ping();

    if (rateLimitResponse !== "PONG") {
      throw new Error("Rate limiter Redis health check failed.");
    }

    console.log(
      "Rate limiter Redis health check successful:",
      rateLimitResponse
    );

    console.log("Both Redis clients connected successfully.");
  } catch (error) {
    console.error("Redis startup failed:", error.message);
    throw error;
  }
};


// Disconnect Redis
export async function disconnectRedis() {
  cacheReady = false;
  connectionGeneration++;

  await Promise.all([
    redis.status !== "end"
      ? redis.quit()
      : Promise.resolve(),

    rateLimitRedis.status !== "end"
      ? rateLimitRedis.quit()
      : Promise.resolve(),
  ]);

  console.log("Both Redis clients disconnected successfully.");
}




/*

Understand what we created

Feature	                    Purpose
------------         -----------------------
new Redis()	         Creates Redis client
lazyConnect	         Prevents automatic connection
retryStrategy	       Controls reconnection delay
redis.on("error")	   Handles connection errors
redis.ping()	       Checks Redis availability
redis.quit()	       Gracefully closes connection

*/