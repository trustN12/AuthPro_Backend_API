import Redis from "ioredis";
import { env } from "./env.js";

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,

  retryStrategy(times) {
    return Math.min(times * 500, 5000);
  },
});

// Redis connection events
redis.on("connect", () => {
  console.log("Redis connection established.");
});

redis.on("ready", () => {
  console.log("Redis is ready to accept commands.");
});

redis.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

redis.on("close", () => {
  console.log("Redis connection closed.");
});

// Connect Redis
export const connectRedis = async () => {
  try {
    // PING automatically connects Redis if it is not connected.
    // It also works if Redis is already connecting or connected.
    const response = await redis.ping();

    if (response !== "PONG") {
      throw new Error("Redis health check failed.");
    }

    console.log("Redis health check successful:", response);
  } catch (error) {
    console.error("Redis startup failed:", error.message);
    throw error;
  }
};

// Disconnect Redis
export const disconnectRedis = async () => {
  if (redis.status !== "end") {
    await redis.quit();
  }
};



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