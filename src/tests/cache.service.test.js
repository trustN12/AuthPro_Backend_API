
import {
  setCache,
  getCache,
  deleteCache,
  cacheExists,
  getCacheTTL,
} from "../services/cache.service.js";

import { redis, waitForCacheReady } from "../config/redis.js";

const testCacheService = async () => {
  const cacheKey = "authpro:test:cache-service";

  try {

     // Establish Redis connection
     await redis.ping();
    await waitForCacheReady();

    // 1. Store data
    const stored = await setCache(
      cacheKey,
      {
        name: "AuthPro",
        technology: "Node.js",
        database: "MongoDB",
      },
      120
    );

    console.log("SET:", stored);

    // 2. Retrieve data
    const cachedData = await getCache(cacheKey);
    console.log("GET:", cachedData);

    // 3. Check existence
    const exists = await cacheExists(cacheKey);
    console.log("EXISTS:", exists);

    // 4. Check TTL
    const ttl = await getCacheTTL(cacheKey);
    console.log("TTL:", ttl, "seconds");

    // 5. Delete data
    await deleteCache(cacheKey);

    const deletedData = await getCache(cacheKey);
    console.log("AFTER DELETE:", deletedData);
  } catch (error) {
    console.error("Cache service test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await redis.quit();
  }
};

testCacheService();
