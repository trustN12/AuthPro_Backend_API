
import {
  redis,
  isCacheReady,
  getCacheGeneration,
} from "../config/redis.js";
import { cacheKeys } from "../utils/cacheKeys.js";

// Check whether Redis is ready
// const isRedisReady = () => {
//   return redis.status === "ready";
// };

const isRedisReady = () => {
  return isCacheReady();
};


// Store data in Redis with generation protection
export const setCache = async (
  key,
  value,
  ttl = 300,
  expectedGeneration = getCacheGeneration()
) => {
  if (!isRedisReady()) {
    console.warn("Cache write skipped: Redis unavailable.");
    return false;
  }

  // Prevent outdated requests from writing to Redis
  if (expectedGeneration !== getCacheGeneration()) {
    console.warn("Cache write skipped: Connection generation changed.");
    return false;
  }

  try {
    if (!Number.isInteger(ttl) || ttl <= 0) {
      throw new Error("Cache TTL must be a positive integer.");
    }

    const serializedValue = JSON.stringify(value);

    if (serializedValue === undefined) {
      throw new Error("Cache value cannot be serialized.");
    }

    await redis.set(key, serializedValue, "EX", ttl);

    return true;
  } catch (error) {
    console.error("Redis cache write failed:", error.message);
    return false;
  }
};



// Retrieve data from Redis with generation protection
export const getCache = async (key) => {
  if (!isRedisReady()) {
    console.warn("Cache read skipped: Redis unavailable.");
    return null;
  }

  // Capture the current connection generation
  const expectedGeneration = getCacheGeneration();

  let cachedValue;

  try {
    cachedValue = await redis.get(key);
  } catch (error) {
    console.error("Redis cache read failed:", error.message);
    return null;
  }

  // Reject results from an outdated connection
  if (
    !isRedisReady() ||
    expectedGeneration !== getCacheGeneration()
  ) {
    console.warn(
      "Cache read discarded: Connection state changed."
    );

    return null;
  }

  if (cachedValue === null) {
    return null;
  }

  try {
    return JSON.parse(cachedValue);
  } catch (error) {
    console.error("Invalid cached JSON detected:", error.message);

    try {
      await redis.del(key);
      console.log("Corrupted cache entry removed:", key);
    } catch (deleteError) {
      console.error(
        "Failed to remove corrupted cache entry:",
        deleteError.message
      );
    }

    return null;
  }
};


// Delete one cache entry
export const deleteCache = async (key) => {
  return redis.del(key);
};

// Check whether a cache entry exists
export const cacheExists = async (key) => {
  return (await redis.exists(key)) === 1;
};

// Get remaining cache lifetime
export const getCacheTTL = async (key) => {
  return redis.ttl(key);
};

// Invalidate a user's profile cache
export const invalidateUserProfileCache = async (userId) => {
  if (!isRedisReady()) {
    console.warn("Cache invalidation skipped: Redis unavailable.");
    return false;
  }

  try {
    const cacheKey = cacheKeys.userProfile(userId);

    await redis.del(cacheKey);

    console.log("User profile cache invalidated:", userId);

    return true;
  } catch (error) {
    console.error(
      "User profile cache invalidation failed:",
      error.message
    );

    return false;
  }
};




/*

--- Understand the service ---

Function	               What it does
-------------        -------------------  
setCache()	      Saves JavaScript data as JSON
getCache()	      Retrieves and parses JSON
deleteCache()	    Deletes a cache entry
cacheExists()	    Checks whether a key exists
getCacheTTL()	    Returns remaining lifetime



The default expiration is 300 seconds (5 minutes).

*/