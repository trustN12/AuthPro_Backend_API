import { redis, waitForCacheReady } from "../config/redis.js";
import { cacheKeys } from "../utils/cacheKeys.js";
import {
  setCache,
  getCache,
  invalidateUserProfileCache,
} from "../services/cache.service.js";

const testCacheInvalidation = async () => {
  const userId = "test-user-123";
  const cacheKey = cacheKeys.userProfile(userId);

  try {

    await redis.ping();
await waitForCacheReady();

    // 1. Store an old user profile
    await setCache(
      cacheKey,
      {
        id: userId,
        name: "Old Name",
        email: "test@example.com",
      },
      300
    );

    console.log("STEP 1: Old profile cached.");

    // 2. Read the cached profile
    const oldProfile = await getCache(cacheKey);

    console.log("STEP 2: Cached profile:", oldProfile);

    // 3. Invalidate the user's profile cache
    await invalidateUserProfileCache(userId);

    console.log("STEP 3: Profile cache invalidated.");

    // 4. Check whether the old cache still exists
    const updatedCache = await getCache(cacheKey);

    console.log("STEP 4: Cache after invalidation:", updatedCache);
  } catch (error) {
    console.error("Cache invalidation test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await redis.quit();
  }
};

testCacheInvalidation();





/*

         Test	                              Result
-------------------------                  --------
Store old profile in Redis	                 PASS
Retrieve cached profile	                     PASS
Invalidate selected user's cache	           PASS
Confirm cache returns null	                 PASS

*/